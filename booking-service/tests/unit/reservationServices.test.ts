import { reserveSeatsService, payOrderService, takeSeatMapService } from '../../src/application/use-cases/reservationServices.js'
import { takeEventSummaryService } from '../../src/application/use-cases/ticketServices.js'
import { ValidationError, PaymentError } from '../../src/application/errors/errors.js'
import { test, expect, vi } from 'vitest'

const eventSeats = {
    event: {id: 1, name: 'Koncert', startDate: new Date(Date.now() + 86400000).toISOString(), endDate: new Date(Date.now() + 90000000).toISOString()},
    seats: [
        {id: 1, sector: 'VIP', row: 1, seatNumber: 1, price: '300.50'},
        {id: 2, sector: 'A', row: 1, seatNumber: 1, price: '99.99'},
        {id: 3, sector: 'A', row: 1, seatNumber: 2, price: '99.99'}
    ]
}

function mocks()
{
    const eventClient = {takeEventSeats: vi.fn(async () => eventSeats)}
    const orderRepository = {
        createReservation: vi.fn(async () => ({orderId: 7, expiresAt: new Date()})),
        takeOrder: vi.fn(),
        cancelReservation: vi.fn(),
        payOrder: vi.fn(async (orderId: number, userId: number, charge: (amount: string) => Promise<any>) => {
            const payment = await charge('100.00')
            return {status: payment.status === 'success' ? 'paid' : 'rejected', tickets: []}
        }),
        takeSeatLocks: vi.fn(async () => [{seatId: 1, status: 'sold'}, {seatId: 2, status: 'reserved'}]),
        releaseExpired: vi.fn()
    }
    const ticketRepository = {takeUserTickets: vi.fn(), takeEventTickets: vi.fn(), takeEventRevenue: vi.fn(async () => '300.50')}
    const paymentGateway = {pay: vi.fn(async (orderId: number, amount: string, mode: string) => ({paymentId: 'p1', status: mode === 'reject' ? 'rejected' : 'success'}))}

    return {eventClient, orderRepository, ticketRepository, paymentGateway} as any
}

test('rezerwuje miejsca na 10 minut i liczy sumę bez błędów zaokrągleń', async () => {
    const m = mocks()

    const result = await reserveSeatsService(5, 1, [3, 2], m.eventClient, m.orderRepository)

    expect(result.total).toBe('199.98')
    expect(m.orderRepository.createReservation).toHaveBeenCalledTimes(1)
    const order = m.orderRepository.createReservation.mock.calls[0][0]
    expect(order.minutes).toBe(10)
    expect(order.seats.map((seat: any) => seat.id)).toEqual([2, 3])
})

test('odrzuca puste, powtórzone i zbyt liczne miejsca', async () => {
    const m = mocks()

    await expect(reserveSeatsService(5, 1, [], m.eventClient, m.orderRepository)).rejects.toThrow(ValidationError)
    await expect(reserveSeatsService(5, 1, [2, 2], m.eventClient, m.orderRepository)).rejects.toThrow(ValidationError)
    await expect(reserveSeatsService(5, 1, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], m.eventClient, m.orderRepository)).rejects.toThrow(ValidationError)
    expect(m.orderRepository.createReservation).toHaveBeenCalledTimes(0)
})

test('odrzuca miejsce spoza wydarzenia', async () => {
    const m = mocks()

    await expect(reserveSeatsService(5, 1, [99], m.eventClient, m.orderRepository)).rejects.toThrow(ValidationError)
})

test('nie pozwala rezerwować po rozpoczęciu wydarzenia', async () => {
    const m = mocks()
    m.eventClient.takeEventSeats = vi.fn(async () => ({...eventSeats, event: {...eventSeats.event, startDate: new Date(Date.now() - 1000).toISOString()}}))

    await expect(reserveSeatsService(5, 1, [2], m.eventClient, m.orderRepository)).rejects.toThrow(ValidationError)
})

test('mapa miejsc łączy miejsca z blokadami', async () => {
    const m = mocks()

    const map = await takeSeatMapService(1, m.eventClient, m.orderRepository)

    expect(map.seats.map(seat => seat.status)).toEqual(['sold', 'reserved', 'free'])
})

test('płatność odrzucona zwraca błąd 402', async () => {
    const m = mocks()

    await expect(payOrderService(5, 7, 'reject', m.orderRepository, m.paymentGateway)).rejects.toThrow(PaymentError)
})

test('płatność wymaga poprawnego trybu symulatora', async () => {
    const m = mocks()

    await expect(payOrderService(5, 7, 'abc' as any, m.orderRepository, m.paymentGateway)).rejects.toThrow(ValidationError)
    expect(m.orderRepository.payOrder).toHaveBeenCalledTimes(0)
})

test('podsumowanie organizatora liczy miejsca per sektor', async () => {
    const m = mocks()

    const summary = await takeEventSummaryService(1, m.eventClient, m.orderRepository, m.ticketRepository)

    expect(summary.totalSeats).toBe(3)
    expect(summary.soldSeats).toBe(1)
    expect(summary.reservedSeats).toBe(1)
    expect(summary.freeSeats).toBe(1)
    expect(summary.revenue).toBe('300.50')
})
