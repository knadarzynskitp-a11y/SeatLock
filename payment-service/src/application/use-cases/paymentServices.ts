import type { Payment, PaymentMode } from '../../domain/entities/entities.js'
import { ValidationError } from '../errors/errors.js'
import type { Icrypto, IpaymentRepository } from '../ports/paymentPorts.js'

const modes: PaymentMode[] = ["success", "reject", "delay"]

export async function payService(
    orderId: number,
    amount: string,
    mode: PaymentMode,
    paymentRepository: IpaymentRepository,
    cryptoId: Icrypto
)
{
    if (!Number.isInteger(orderId) || orderId < 1)
    {
        throw new ValidationError("Podaj prawidłowe ID zamówienia")
    }

    if (typeof amount !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(amount))
    {
        throw new ValidationError("Podaj prawidłową kwotę")
    }

    if (!modes.includes(mode))
    {
        throw new ValidationError("Tryb płatności musi być jednym z: success, reject, delay")
    }

    const paid = await paymentRepository.findSuccessByOrderId(orderId)

    if (paid)
    {
        return paid
    }

    if (mode === "delay")
    {
        await new Promise(resolve => setTimeout(resolve, Number(process.env.PAYMENT_DELAY_MS) || 3000))
    }

    const payment: Payment = {
        paymentId: await cryptoId.randomUUID(),
        orderId,
        amount,
        status: mode === "reject" ? "rejected" : "success",
        createdAt: new Date()
    }

    await paymentRepository.savePayment(payment)

    return payment
}
