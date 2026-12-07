import type { EventDetails, EventListItem, EventSeats, newEvent, SectorPrice } from '../../domain/entities/entities.js'

export interface IeventRepository
{
    createEvent(event: newEvent): Promise<number>
    takeEvents(): Promise<EventListItem[]>
    takeEventById(eventId: number): Promise<EventDetails | null>
    takeEventSeats(eventId: number): Promise<EventSeats | null>
    updatePrices(eventId: number, prices: SectorPrice[]): Promise<void>
}
