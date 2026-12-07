import { pool } from '../db.js'
import { ConflictError, NotFoundError } from '../../../application/errors/errors.js'
import type { IorderRepository } from '../../../application/ports/bookingPorts.js'
import type { Order, OrderSeat, SeatLock, Ticket } from '../../../domain/entities/entities.js'

export const orderRepository: IorderRepository = {
    async createReservation(order) {
        const client = await pool.connect()

        try
        {
            await client.query("BEGIN")

            const result = await client.query<{id: number, expiresAt: Date}>(
                `INSERT INTO orders ("userId", "eventId", "eventName", "eventStartDate", total, "expiresAt")
                 VALUES ($1, $2, $3, $4, $5, now() + make_interval(mins => $6)) RETURNING id, "expiresAt"`,
                [order.userId, order.eventId, order.eventName, order.eventStartDate, order.total, order.minutes]
            )

            const orderId = result.rows[0]!.id
            const expiresAt = result.rows[0]!.expiresAt

            for (const seat of order.seats)
            {
                const lock = await client.query(
                    `INSERT INTO seatLocks ("eventId", "seatId", "orderId", status, "expiresAt") VALUES ($1, $2, $3, 'reserved', $4)
                     ON CONFLICT ("eventId", "seatId") DO UPDATE SET "orderId" = EXCLUDED."orderId", status = 'reserved', "expiresAt" = EXCLUDED."expiresAt"
                     WHERE seatLocks.status = 'reserved' AND seatLocks."expiresAt" < now()`,
                    [order.eventId, seat.id, orderId, expiresAt]
                )

                if (lock.rowCount === 0)
                {
                    throw new ConflictError(`Miejsce ${seat.sector}, rząd ${seat.row}, miejsce ${seat.seatNumber} jest już zajęte`)
                }
            }

            await client.query(
                `INSERT INTO orderSeats ("orderId", "seatId", sector, row, "seatNumber", price)
                 SELECT $1, seat_id, sector, row_number, seat_number, price
                 FROM unnest($2::int[], $3::text[], $4::int[], $5::int[], $6::numeric[]) AS seats(seat_id, sector, row_number, seat_number, price)`,
                [
                    orderId,
                    order.seats.map(seat => seat.id),
                    order.seats.map(seat => seat.sector),
                    order.seats.map(seat => seat.row),
                    order.seats.map(seat => seat.seatNumber),
                    order.seats.map(seat => seat.price)
                ]
            )

            await client.query("COMMIT")

            return {orderId, expiresAt}
        }
        catch (err)
        {
            await client.query("ROLLBACK")
            throw err
        }
        finally
        {
            client.release()
        }
    },

    async takeOrder(orderId, userId) {
        const result = await pool.query<Order>(
            `SELECT * FROM orders WHERE id=$1 AND "userId"=$2`,
            [orderId, userId]
        )

        const order = result.rows[0]

        if (!order)
        {
            return null
        }

        const seats = await pool.query<OrderSeat>(
            `SELECT "seatId", sector, row, "seatNumber", price FROM orderSeats WHERE "orderId"=$1 ORDER BY sector, row, "seatNumber"`,
            [orderId]
        )

        return {...order, seats: seats.rows}
    },

    async cancelReservation(orderId, userId) {
        const client = await pool.connect()

        try
        {
            await client.query("BEGIN")

            const order = await client.query<Order>(
                `SELECT status FROM orders WHERE id=$1 AND "userId"=$2 FOR UPDATE`,
                [orderId, userId]
            )

            if (order.rowCount === 0)
            {
                throw new NotFoundError("Zamówienie nie istnieje")
            }

            if (order.rows[0]!.status !== "pending")
            {
                throw new ConflictError("Można anulować tylko nieopłaconą rezerwację")
            }

            await client.query(
                `DELETE FROM seatLocks WHERE "orderId"=$1 AND status='reserved'`,
                [orderId]
            )

            await client.query(
                `UPDATE orders SET status='cancelled' WHERE id=$1`,
                [orderId]
            )

            await client.query("COMMIT")
        }
        catch (err)
        {
            await client.query("ROLLBACK")
            throw err
        }
        finally
        {
            client.release()
        }
    },

    async payOrder(orderId, userId, charge) {
        const client = await pool.connect()

        try
        {
            await client.query("BEGIN")

            const result = await client.query<Order & {expired: boolean}>(
                `SELECT *, "expiresAt" < now() AS expired FROM orders WHERE id=$1 AND "userId"=$2 FOR UPDATE`,
                [orderId, userId]
            )

            const order = result.rows[0]

            if (!order)
            {
                throw new NotFoundError("Zamówienie nie istnieje")
            }

            if (order.status === "paid")
            {
                const tickets = await client.query<Ticket>(
                    `SELECT * FROM tickets WHERE "orderId"=$1 ORDER BY sector, row, "seatNumber"`,
                    [orderId]
                )

                await client.query("COMMIT")

                return {status: "paid", tickets: tickets.rows}
            }

            if (order.status !== "pending")
            {
                throw new ConflictError("Rezerwacja wygasła lub została anulowana")
            }

            const locks = await client.query(
                `SELECT "seatId" FROM seatLocks WHERE "orderId"=$1 AND status='reserved' FOR UPDATE`,
                [orderId]
            )

            const seats = await client.query<{count: number}>(
                `SELECT COUNT(*)::int AS count FROM orderSeats WHERE "orderId"=$1`,
                [orderId]
            )

            if (order.expired || locks.rowCount !== seats.rows[0]!.count)
            {
                await client.query(
                    `DELETE FROM seatLocks WHERE "orderId"=$1 AND status='reserved'`,
                    [orderId]
                )

                await client.query(
                    `UPDATE orders SET status='expired' WHERE id=$1`,
                    [orderId]
                )

                await client.query("COMMIT")

                throw new ConflictError("Czas na płatność minął, miejsca wróciły do sprzedaży")
            }

            const payment = await charge(order.total)

            await client.query(
                `INSERT INTO payments ("orderId", "paymentId", status, amount) VALUES ($1, $2, $3, $4)`,
                [orderId, payment.paymentId, payment.status, order.total]
            )

            if (payment.status !== "success")
            {
                await client.query("COMMIT")

                return {status: "rejected", tickets: []}
            }

            await client.query(
                `UPDATE seatLocks SET status='sold' WHERE "orderId"=$1`,
                [orderId]
            )

            const tickets = await client.query<Ticket>(
                `INSERT INTO tickets ("orderId", "userId", "eventId", "eventName", "eventStartDate", "seatId", sector, row, "seatNumber", price)
                 SELECT o.id, o."userId", o."eventId", o."eventName", o."eventStartDate", s."seatId", s.sector, s.row, s."seatNumber", s.price
                 FROM orders AS o
                 INNER JOIN orderSeats AS s ON s."orderId" = o.id
                 WHERE o.id=$1
                 RETURNING *`,
                [orderId]
            )

            await client.query(
                `UPDATE orders SET status='paid', "paidAt"=now() WHERE id=$1`,
                [orderId]
            )

            await client.query("COMMIT")

            return {status: "paid", tickets: tickets.rows}
        }
        catch (err)
        {
            await client.query("ROLLBACK")
            throw err
        }
        finally
        {
            client.release()
        }
    },

    async takeSeatLocks(eventId) {
        const result = await pool.query<SeatLock>(
            `SELECT "seatId", status FROM seatLocks WHERE "eventId"=$1 AND (status='sold' OR "expiresAt" > now())`,
            [eventId]
        )

        return result.rows
    },

    async releaseExpired() {
        await pool.query(
            `UPDATE orders SET status='expired' WHERE status='pending' AND "expiresAt" < now()`
        )

        const result = await pool.query(
            `DELETE FROM seatLocks WHERE status='reserved' AND "expiresAt" < now()`
        )

        return result.rowCount ?? 0
    }
}
