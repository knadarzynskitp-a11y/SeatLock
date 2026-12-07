import type { SectorSummary } from '../../domain/entities/entities.js'
import { ValidationError } from '../errors/errors.js'
import type { IeventClient, IorderRepository, IticketRepository } from '../ports/bookingPorts.js'
import { takeSeatMapService } from './reservationServices.js'

export async function takeUserTicketsService(userId: number, ticketRepository: IticketRepository)
{
    return await ticketRepository.takeUserTickets(userId)
}

export async function takeEventTicketsService(eventId: number, ticketRepository: IticketRepository)
{
    checkEventId(eventId)

    return await ticketRepository.takeEventTickets(eventId)
}

export async function takeEventSummaryService(
    eventId: number,
    eventClient: IeventClient,
    orderRepository: IorderRepository,
    ticketRepository: IticketRepository
)
{
    checkEventId(eventId)

    const map = await takeSeatMapService(eventId, eventClient, orderRepository)
    const revenue = await ticketRepository.takeEventRevenue(eventId)
    const sectors = new Map<string, SectorSummary>()

    for (const seat of map.seats)
    {
        const sector = sectors.get(seat.sector) ?? {sector: seat.sector, totalSeats: 0, soldSeats: 0, reservedSeats: 0, freeSeats: 0}

        sector.totalSeats++

        if (seat.status === "sold") sector.soldSeats++
        if (seat.status === "reserved") sector.reservedSeats++
        if (seat.status === "free") sector.freeSeats++

        sectors.set(seat.sector, sector)
    }

    const list = [...sectors.values()]

    return {
        event: map.event,
        totalSeats: map.seats.length,
        soldSeats: list.reduce((sum, sector) => sum + sector.soldSeats, 0),
        reservedSeats: list.reduce((sum, sector) => sum + sector.reservedSeats, 0),
        freeSeats: list.reduce((sum, sector) => sum + sector.freeSeats, 0),
        revenue,
        sectors: list
    }
}

function checkEventId(eventId: number)
{
    if (!Number.isInteger(eventId) || eventId < 1 || eventId > 2147483647)
    {
        throw new ValidationError("Podaj prawidłowe ID wydarzenia")
    }
}
