import type { Payment } from '../../domain/entities/entities.js'

export interface IpaymentRepository
{
    findSuccessByOrderId(orderId: number): Promise<Payment | null>;
    savePayment(payment: Payment): Promise<void>;
}

export interface Icrypto
{
    randomUUID(): Promise<string>;
}
