import type { Payment } from '../../domain/entities/entities.js'
import type { IpaymentRepository } from '../../application/ports/paymentPorts.js'

const payments = new Map<number, Payment[]>()

export const paymentRepository: IpaymentRepository = {
    async findSuccessByOrderId(orderId) {
        return payments.get(orderId)?.find(payment => payment.status === "success") ?? null
    },

    async savePayment(payment) {
        payments.set(payment.orderId, [...(payments.get(payment.orderId) ?? []), payment])
    }
}
