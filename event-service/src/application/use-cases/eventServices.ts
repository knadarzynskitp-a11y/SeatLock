import type { newEvent, SectorPrice } from '../../domain/entities/entities.js'
import { NotFoundError, ValidationError } from '../errors/errors.js'
import type { IeventRepository } from '../ports/eventPorts.js'

export async function createEventService(
    name: string,
    prices: SectorPrice[],
    description: string | undefined,
    startDate: string,
    endDate: string,
    hallId: number,
    eventRepository: IeventRepository
)
{
    if (typeof name !== 'string' || !name.trim())
    {
        throw new ValidationError('Podaj nazwę wydarzenia')
    }

    if (description !== undefined && typeof description !== 'string')
    {
        throw new ValidationError('Opis wydarzenia musi być tekstem')
    }

    if (!Number.isInteger(hallId) || hallId < 1 || hallId > 2147483647)
    {
        throw new ValidationError('Podaj prawidłowe ID sali')
    }

    if (typeof startDate !== 'string' || typeof endDate !== 'string')
    {
        throw new ValidationError('Podaj datę rozpoczęcia i zakończenia wydarzenia')
    }

    const start = new Date(startDate)
    const end = new Date(endDate)

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    {
        throw new ValidationError('Podaj poprawne daty wydarzenia')
    }

    if (end <= start)
    {
        throw new ValidationError('Wydarzenie musi kończyć się po rozpoczęciu')
    }

    const event: newEvent = {
        name: name.trim(),
        description: description?.trim(),
        startDate: start,
        endDate: end,
        hallId,
        prices: checkPrices(prices)
    }

    const eventId = await eventRepository.createEvent(event)

    return {eventId}
}

export async function takeEventsService(eventRepository: IeventRepository)
{
    return await eventRepository.takeEvents()
}

export async function takeEventByIdService(eventId: number, eventRepository: IeventRepository)
{
    checkEventId(eventId)

    const event = await eventRepository.takeEventById(eventId)

    if (!event)
    {
        throw new NotFoundError('Wydarzenie nie istnieje')
    }

    return event
}

export async function takeEventSeatsService(eventId: number, eventRepository: IeventRepository)
{
    checkEventId(eventId)

    const data = await eventRepository.takeEventSeats(eventId)

    if (!data)
    {
        throw new NotFoundError('Wydarzenie nie istnieje')
    }

    return data
}

export async function updatePricesService(eventId: number, prices: SectorPrice[], eventRepository: IeventRepository)
{
    checkEventId(eventId)

    await eventRepository.updatePrices(eventId, checkPrices(prices))
}

function checkEventId(eventId: number)
{
    if (!Number.isInteger(eventId) || eventId < 1 || eventId > 2147483647)
    {
        throw new ValidationError('Podaj prawidłowe ID wydarzenia')
    }
}

function checkPrices(prices: SectorPrice[])
{
    if (!Array.isArray(prices) || prices.length === 0)
    {
        throw new ValidationError('Podaj cennik: cenę dla każdego sektora')
    }

    const sectors = new Set<string>()
    const result: SectorPrice[] = []

    for (const item of prices)
    {
        if (typeof item?.sector !== 'string' || !item.sector.trim())
        {
            throw new ValidationError('Podaj nazwę sektora w cenniku')
        }

        const price = typeof item.price === 'number' ? String(item.price) : item.price

        if (typeof price !== 'string' || !/^\d+(?:[.,]\d{1,2})?$/.test(price.trim()))
        {
            throw new ValidationError('Podaj cenę od 0 z maksymalnie dwoma miejscami po przecinku')
        }

        const sector = item.sector.trim()

        if (sectors.has(sector))
        {
            throw new ValidationError('Sektory w cenniku nie mogą się powtarzać')
        }

        sectors.add(sector)
        result.push({sector, price: price.trim().replace(',', '.')})
    }

    return result
}
