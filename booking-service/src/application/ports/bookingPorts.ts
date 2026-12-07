import type { EventSeats, newOrder, OrderDetails, PaymentMode, PaymentResult, PayResult, SeatLock, Ticket } from '../../domain/entities/entities.js'

export interface IorderRepository
{
    createReservation(order: newOrder): Promise<{orderId: number, expiresAt: Date}>;
    takeOrder(orderId: number, userId: number): Promise<OrderDetails | null>;
    cancelReservation(orderId: number, userId: number): Promise<void>;
    payOrder(orderId: number, userId: number, charge: (amount: string) => Promise<PaymentResult>): Promise<PayResult>;
    takeSeatLocks(eventId: number): Promise<SeatLock[]>;
    releaseExpired(): Promise<number>;
}

export interface IticketRepository
{
    takeUserTickets(userId: number): Promise<Ticket[]>;
    takeEventTickets(eventId: number): Promise<Ticket[]>;
    takeEventRevenue(eventId: number): Promise<string>;
}

export interface IeventClient
{
    takeEventSeats(eventId: number): Promise<EventSeats>;
}

export interface IpaymentGateway
{
    pay(orderId: number, amount: string, mode: PaymentMode): Promise<PaymentResult>;
}
