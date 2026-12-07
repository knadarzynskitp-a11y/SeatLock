import type { EventSeat, PaymentMode, SeatWithStatus } from '../../domain/entities/entities.js'
import { NotFoundError, PaymentError, ValidationError } from '../errors/errors.js'
import type { IeventClient, IorderRepository, IpaymentGateway } from '../ports/bookingPorts.js'

const reservationMinutes = 10
const maxSeats = 10
const modes: PaymentMode[] = ["success", "reject", "delay"]

export async function takeSeatMapService(eventId: number, eventClient: IeventClient, orderRepository: IorderRepository)
{
    checkId(eventId, "Podaj prawidłowe ID wydarzenia")

    const data = await eventClient.takeEventSeats(eventId)
    const locks = await orderRepository.takeSeatLocks(eventId)
    const statuses = new Map(locks.map(lock => [lock.seatId, lock.status]))

    const seats: SeatWithStatus[] = data.seats.map(seat => ({...seat, status: statuses.get(seat.id) ?? "free"}))

    return {event: data.event, seats}
}

export async function reserveSeatsService(
    userId: number,
    eventId: number,
    seatIds: number[],
    eventClient: IeventClient,
    orderRepository: IorderRepository
)
{
    checkId(eventId, "Podaj prawidłowe ID wydarzenia")

    if (!Array.isArray(seatIds) || seatIds.length === 0 || seatIds.length > maxSeats)
    {
        throw new ValidationError(`Wybierz od 1 do ${maxSeats} miejsc`)
    }

    if (seatIds.some(seatId => !Number.isInteger(seatId) || seatId < 1 || seatId > 2147483647))
    {
        throw new ValidationError("Podaj prawidłowe ID miejsc")
    }

    if (new Set(seatIds).size !== seatIds.length)
    {
        throw new ValidationError("Miejsca nie mogą się powtarzać")
    }

    const data = await eventClient.takeEventSeats(eventId)

    if (new Date(data.event.startDate) <= new Date())
    {
        throw new ValidationError("Sprzedaż na to wydarzenie została zakończona")
    }

    const seats: EventSeat[] = []

    for (const seatId of [...seatIds].sort((first, second) => first - second))
    {
        const seat = data.seats.find(item => item.id === seatId)

        if (!seat)
        {
            throw new ValidationError("Wybrane miejsce nie istnieje na tym wydarzeniu")
        }

        seats.push(seat)
    }

    const total = (seats.reduce((sum, seat) => sum + Math.round(Number(seat.price) * 100), 0) / 100).toFixed(2)

    const reservation = await orderRepository.createReservation({
        userId,
        eventId,
        eventName: data.event.name,
        eventStartDate: new Date(data.event.startDate),
        total,
        minutes: reservationMinutes,
        seats
    })

    return {orderId: reservation.orderId, expiresAt: reservation.expiresAt, total}
}

export async function takeOrderService(userId: number, orderId: number, orderRepository: IorderRepository)
{
    checkId(orderId, "Podaj prawidłowe ID zamówienia")

    const order = await orderRepository.takeOrder(orderId, userId)

    if (!order)
    {
        throw new NotFoundError("Zamówienie nie istnieje")
    }

    return order
}

export async function cancelReservationService(userId: number, orderId: number, orderRepository: IorderRepository)
{
    checkId(orderId, "Podaj prawidłowe ID zamówienia")

    await orderRepository.cancelReservation(orderId, userId)
}

export async function payOrderService(
    userId: number,
    orderId: number,
    mode: PaymentMode,
    orderRepository: IorderRepository,
    paymentGateway: IpaymentGateway
)
{
    checkId(orderId, "Podaj prawidłowe ID zamówienia")

    if (!modes.includes(mode))
    {
        throw new ValidationError("Tryb płatności musi być jednym z: success, reject, delay")
    }

    const result = await orderRepository.payOrder(orderId, userId, amount => paymentGateway.pay(orderId, amount, mode))

    if (result.status === "rejected")
    {
        throw new PaymentError("Płatność została odrzucona, spróbuj ponownie przed upływem czasu rezerwacji")
    }

    return result.tickets
}

export async function releaseExpiredService(orderRepository: IorderRepository)
{
    return await orderRepository.releaseExpired()
}

function checkId(id: number, message: string)
{
    if (!Number.isInteger(id) || id < 1 || id > 2147483647)
    {
        throw new ValidationError(message)
    }
}
