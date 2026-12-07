import type pg from 'pg'
import type { EventDetails, EventListItem, EventSeat, EventSeats, SectorPrice } from '../../../domain/entities/entities.js'
import { NotFoundError, ValidationError } from '../../../application/errors/errors.js'
import type { IeventRepository } from '../../../application/ports/eventPorts.js'
import { pool } from '../db.js'

export const eventRepository: IeventRepository = {
    async createEvent(event) {
        const client = await pool.connect()

        try
        {
            await client.query("BEGIN")

            const hall = await client.query(
                "SELECT id FROM halls WHERE id=$1 FOR KEY SHARE",
                [event.hallId]
            )

            if (hall.rowCount === 0)
            {
                throw new NotFoundError('Sala nie istnieje')
            }

            const sectors = await takeHallSectors(client, event.hallId)

            if (sectors.length === 0)
            {
                throw new ValidationError('Sala nie ma jeszcze dodanych miejsc')
            }

            checkSectors(sectors, event.prices)

            const missing = sectors.filter(sector => !event.prices.some(price => price.sector === sector))

            if (missing.length > 0)
            {
                throw new ValidationError(`Brak ceny dla sektorów: ${missing.join(', ')}`)
            }

            const result = await client.query<{id: number}>(
                `INSERT INTO events (name, description, "startDate", "endDate", "hallId") VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                [event.name, event.description, event.startDate, event.endDate, event.hallId]
            )

            const eventId = result.rows[0]!.id

            await savePrices(client, eventId, event.prices)

            await client.query("COMMIT")

            return eventId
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

    async takeEvents() {
        const result = await pool.query<EventListItem>(
            `SELECT e.id, e.name, e."startDate", MIN(p.price) AS "minPrice", h.name AS "hallName", h.city AS "hallCity" FROM events AS e
            INNER JOIN halls AS h ON e."hallId" = h.id
            LEFT JOIN eventPrices AS p ON p."eventId" = e.id
            WHERE e."endDate" > now()
            GROUP BY e.id, h.id
            ORDER BY e."startDate"`
        )

        return result.rows
    },

    async takeEventById(eventId) {
        const result = await pool.query<EventDetails>(
            `SELECT e.id, e.name, e.description, e."startDate", e."endDate", e."hallId", h.name AS "hallName", h.country AS "hallCountry", h."zipCode" AS "hallZipCode", h.city AS "hallCity", h.street AS "hallStreet", h.number AS "hallNumber", h.institution AS "hallInstitution" FROM events AS e INNER JOIN halls AS h ON e."hallId"=h.id WHERE e.id=$1`,
            [eventId]
        )

        const event = result.rows[0]

        if (!event)
        {
            return null
        }

        const prices = await pool.query<SectorPrice>(
            `SELECT sector, price FROM eventPrices WHERE "eventId"=$1 ORDER BY sector`,
            [eventId]
        )

        return {...event, prices: prices.rows}
    },

    async takeEventSeats(eventId) {
        const result = await pool.query<EventSeats["event"]>(
            `SELECT id, name, "startDate", "endDate" FROM events WHERE id=$1`,
            [eventId]
        )

        const event = result.rows[0]

        if (!event)
        {
            return null
        }

        const seats = await pool.query<EventSeat>(
            `SELECT s.id, s.sector, s.row, s."seatNumber", p.price FROM events AS e
            INNER JOIN seats AS s ON s."hallId" = e."hallId"
            INNER JOIN eventPrices AS p ON p."eventId" = e.id AND p.sector = s.sector
            WHERE e.id=$1
            ORDER BY s.sector, s.row, s."seatNumber"`,
            [eventId]
        )

        return {event, seats: seats.rows}
    },

    async updatePrices(eventId, prices) {
        const client = await pool.connect()

        try
        {
            await client.query("BEGIN")

            const event = await client.query<{hallId: number}>(
                `SELECT "hallId" FROM events WHERE id=$1 FOR UPDATE`,
                [eventId]
            )

            if (event.rowCount === 0)
            {
                throw new NotFoundError('Wydarzenie nie istnieje')
            }

            const sectors = await takeHallSectors(client, event.rows[0]!.hallId)

            checkSectors(sectors, prices)

            await savePrices(client, eventId, prices)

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
    }
}

async function takeHallSectors(client: pg.PoolClient, hallId: number)
{
    const result = await client.query<{sector: string}>(
        `SELECT DISTINCT sector FROM seats WHERE "hallId"=$1`,
        [hallId]
    )

    return result.rows.map(row => row.sector)
}

function checkSectors(sectors: string[], prices: SectorPrice[])
{
    const wrong = prices.filter(price => !sectors.includes(price.sector))

    if (wrong.length > 0)
    {
        throw new ValidationError(`Sala nie ma sektorów: ${wrong.map(price => price.sector).join(', ')}`)
    }
}

async function savePrices(client: pg.PoolClient, eventId: number, prices: SectorPrice[])
{
    await client.query(
        `INSERT INTO eventPrices ("eventId", sector, price)
         SELECT $1, sector, price FROM unnest($2::text[], $3::numeric[]) AS prices(sector, price)
         ON CONFLICT ("eventId", sector) DO UPDATE SET price = EXCLUDED.price`,
        [eventId, prices.map(price => price.sector), prices.map(price => price.price)]
    )
}
