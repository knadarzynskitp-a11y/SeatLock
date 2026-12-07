import { AppError, NotFoundError } from '../../application/errors/errors.js'
import type { IeventClient } from '../../application/ports/bookingPorts.js'

export const eventClient: IeventClient = {
    async takeEventSeats(eventId) {
        const response = await fetch(`${process.env.EVENT_SERVICE_URL ?? "http://event-service:3002"}/${eventId}/seats`, {
            signal: AbortSignal.timeout(5000)
        })

        if (response.status === 404)
        {
            throw new NotFoundError("Wydarzenie nie istnieje")
        }

        if (!response.ok)
        {
            throw new AppError("Nie udało się pobrać miejsc wydarzenia", 502)
        }

        const result = await response.json()

        return result.data
    }
}
