export interface User {
    user_id: number;
    role: string;
}

export interface EventListItem {
    id: number;
    name: string;
    startDate: string;
    minPrice: string | null;
    hallName: string;
    hallCity: string;
}

export interface SectorPrice {
    sector: string;
    price: string;
}

export interface EventDetails {
    id: number;
    name: string;
    description: string | null;
    startDate: string;
    endDate: string;
    hallId: number;
    hallName: string;
    hallCity: string;
    hallStreet: string;
    hallNumber: string | null;
    prices: SectorPrice[];
}

export interface Seat {
    id: number;
    sector: string;
    row: number;
    seatNumber: number;
    price: string;
    status: "free" | "reserved" | "sold";
}

export interface SeatMap {
    event: {id: number, name: string, startDate: string, endDate: string};
    seats: Seat[];
}

export interface Order {
    id: number;
    eventId: number;
    eventName: string;
    eventStartDate: string;
    status: "pending" | "paid" | "expired" | "cancelled";
    total: string;
    expiresAt: string;
    seats: {seatId: number, sector: string, row: number, seatNumber: number, price: string}[];
}

export interface Ticket {
    id: string;
    orderId: number;
    userId: number;
    eventId: number;
    eventName: string;
    eventStartDate: string;
    sector: string;
    row: number;
    seatNumber: number;
    price: string;
    createdAt: string;
}

export interface Hall {
    id: number;
    name: string;
    city: string;
    sectors: string[];
    seatCount: number;
}

export interface Summary {
    totalSeats: number;
    soldSeats: number;
    reservedSeats: number;
    freeSeats: number;
    revenue: string;
    sectors: {sector: string, totalSeats: number, soldSeats: number, reservedSeats: number, freeSeats: number}[];
}

export type Page =
    | {name: "events"}
    | {name: "event", eventId: number}
    | {name: "order", orderId: number}
    | {name: "tickets"}
    | {name: "admin"}
    | {name: "login"}
    | {name: "register"}
