export interface Event {
    id: number | null;
    name: string;
    description?: string;
    startDate: Date;
    endDate: Date;
    hallId: number;
    createdAt: Date;
}

export interface SectorPrice {
    sector: string;
    price: string;
}

export type newEvent = Omit<Event, "id" | "createdAt"> & {
    prices: SectorPrice[];
}

export type EventListItem = Pick<Event, "id" | "name" | "startDate"> & {
    minPrice: string | null;
    hallName: string;
    hallCity: string;
}

export type EventDetails = Omit<Event, "createdAt"> & {
    hallName: string;
    hallCountry: string;
    hallZipCode: string;
    hallCity: string;
    hallStreet: string;
    hallNumber: string | null;
    hallInstitution: string | null;
    prices: SectorPrice[];
}

export interface EventSeat {
    id: number;
    sector: string;
    row: number;
    seatNumber: number;
    price: string;
}

export interface EventSeats {
    event: Pick<Event, "id" | "name" | "startDate" | "endDate">;
    seats: EventSeat[];
}

export interface Seat {
    id: number | null;
    hallId: number;
    sector: string;
    row: number;
    seatNumber: number;
    createdAt: Date;
}

export type newSeat = Omit<Seat, "id" | "createdAt">

export interface SeatRow {
    number: number;
    seatCount: number;
}

export interface Hall {
    id: number | null;
    name: string;
    country: string;
    zipCode: string;
    city: string;
    street: string;
    number: string | null;
    institution: string | null;
    createdAt: Date;
}

export type newHall = Omit<Hall, "id" | "createdAt">

export type HallListItem = Pick<Hall, "id" | "name" | "city"> & {
    sectors: string[];
    seatCount: number;
}
