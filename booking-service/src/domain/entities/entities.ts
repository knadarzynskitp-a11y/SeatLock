export type OrderStatus = "pending" | "paid" | "expired" | "cancelled"

export type PaymentMode = "success" | "reject" | "delay"

export type SeatStatus = "free" | "reserved" | "sold"

export interface EventSeat {
    id: number;
    sector: string;
    row: number;
    seatNumber: number;
    price: string;
}

export interface EventSeats {
    event: {
        id: number;
        name: string;
        startDate: string;
        endDate: string;
    };
    seats: EventSeat[];
}

export type SeatWithStatus = EventSeat & {
    status: SeatStatus;
}

export interface Order {
    id: number;
    userId: number;
    eventId: number;
    eventName: string;
    eventStartDate: Date;
    status: OrderStatus;
    total: string;
    expiresAt: Date;
    paidAt: Date | null;
    createdAt: Date;
}

export type newOrder = Pick<Order, "userId" | "eventId" | "eventName" | "eventStartDate" | "total"> & {
    minutes: number;
    seats: EventSeat[];
}

export interface OrderSeat {
    seatId: number;
    sector: string;
    row: number;
    seatNumber: number;
    price: string;
}

export type OrderDetails = Order & {
    seats: OrderSeat[];
}

export interface SeatLock {
    seatId: number;
    status: "reserved" | "sold";
}

export interface Ticket {
    id: string;
    orderId: number;
    userId: number;
    eventId: number;
    eventName: string;
    eventStartDate: Date;
    seatId: number;
    sector: string;
    row: number;
    seatNumber: number;
    price: string;
    createdAt: Date;
}

export interface PaymentResult {
    paymentId: string;
    status: "success" | "rejected";
}

export interface PayResult {
    status: "paid" | "rejected";
    tickets: Ticket[];
}

export interface SectorSummary {
    sector: string;
    totalSeats: number;
    soldSeats: number;
    reservedSeats: number;
    freeSeats: number;
}
