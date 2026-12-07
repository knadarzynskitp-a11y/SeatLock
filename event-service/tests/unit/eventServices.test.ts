import { createEventService, updatePricesService } from '../../src/application/use-cases/eventServices.js'
import { ValidationError } from '../../src/application/errors/errors.js'
import { test, expect, vi } from 'vitest'

function repository()
{
    return {
        createEvent: vi.fn(async () => 1),
        takeEvents: vi.fn(),
        takeEventById: vi.fn(),
        takeEventSeats: vi.fn(),
        updatePrices: vi.fn()
    }
}

test('tworzy wydarzenie z cennikiem per sektor', async () => {
    const repo = repository()

    const result = await createEventService('Koncert', [{sector: ' VIP ', price: '300,5'}, {sector: 'A', price: '100'}], 'Opis', '2030-01-01T19:00:00Z', '2030-01-01T22:00:00Z', 1, repo)

    expect(result.eventId).toBe(1)
    expect((repo.createEvent.mock.calls[0] as any)[0].prices).toEqual([{sector: 'VIP', price: '300.5'}, {sector: 'A', price: '100'}])
})

test('odrzuca pusty cennik, złą cenę i powtórzony sektor', async () => {
    const repo = repository()

    await expect(createEventService('Koncert', [], undefined, '2030-01-01T19:00:00Z', '2030-01-01T22:00:00Z', 1, repo)).rejects.toThrow(ValidationError)
    await expect(createEventService('Koncert', [{sector: 'A', price: '-1'}], undefined, '2030-01-01T19:00:00Z', '2030-01-01T22:00:00Z', 1, repo)).rejects.toThrow(ValidationError)
    await expect(createEventService('Koncert', [{sector: 'A', price: '1'}, {sector: 'A', price: '2'}], undefined, '2030-01-01T19:00:00Z', '2030-01-01T22:00:00Z', 1, repo)).rejects.toThrow(ValidationError)
    expect(repo.createEvent).toHaveBeenCalledTimes(0)
})

test('odrzuca koniec przed początkiem', async () => {
    const repo = repository()

    await expect(createEventService('Koncert', [{sector: 'A', price: '1'}], undefined, '2030-01-01T22:00:00Z', '2030-01-01T19:00:00Z', 1, repo)).rejects.toThrow(ValidationError)
})

test('zmiana cen waliduje ID wydarzenia', async () => {
    const repo = repository()

    await expect(updatePricesService(0, [{sector: 'A', price: '1'}], repo)).rejects.toThrow(ValidationError)
    await updatePricesService(2, [{sector: 'A', price: '15.50'}], repo)
    expect(repo.updatePrices).toHaveBeenCalledTimes(1)
})
