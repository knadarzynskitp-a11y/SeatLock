import type { HallListItem, newHall, newSeat } from "../../domain/entities/entities.js"

export interface IhallRepository
{
    createHall(hall: newHall): Promise<void>;
    takeHalls(): Promise<HallListItem[]>;
}

export interface IseatRepository
{
    createSeats(hallId: number, sector: string, seats: newSeat[]): Promise<void>;
}
