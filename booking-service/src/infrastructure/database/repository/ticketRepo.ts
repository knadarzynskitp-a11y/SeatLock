import { pool } from '../db.js'
import type { IticketRepository } from '../../../application/ports/bookingPorts.js'
import type { Ticket } from '../../../domain/entities/entities.js'

export const ticketRepository: IticketRepository = {
    async takeUserTickets(userId) {
        const result = await pool.query<Ticket>(
            `SELECT * FROM tickets WHERE "userId"=$1 ORDER BY "eventStartDate" DESC, sector, row, "seatNumber"`,
            [userId]
        )

        return result.rows
    },

    async takeEventTickets(eventId) {
        const result = await pool.query<Ticket>(
            `SELECT * FROM tickets WHERE "eventId"=$1 ORDER BY "createdAt" DESC`,
            [eventId]
        )

        return result.rows
    },

    async takeEventRevenue(eventId) {
        const result = await pool.query<{revenue: string}>(
            `SELECT COALESCE(SUM(price), 0)::text AS revenue FROM tickets WHERE "eventId"=$1`,
            [eventId]
        )

        return result.rows[0]!.revenue
    }
}
