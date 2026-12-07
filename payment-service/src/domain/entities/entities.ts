export type PaymentMode = "success" | "reject" | "delay"

export type PaymentStatus = "success" | "rejected"

export interface Payment {
    paymentId: string;
    orderId: number;
    amount: string;
    status: PaymentStatus;
    createdAt: Date;
}
