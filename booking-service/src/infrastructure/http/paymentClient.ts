import { AppError } from '../../application/errors/errors.js'
import type { IpaymentGateway } from '../../application/ports/bookingPorts.js'

export const paymentGateway: IpaymentGateway = {
    async pay(orderId, amount, mode) {
        const response = await fetch(`${process.env.PAYMENT_SERVICE_URL ?? "http://payment-service:3004"}/pay`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({orderId, amount, mode}),
            signal: AbortSignal.timeout(10000)
        })

        if (!response.ok)
        {
            throw new AppError("Operator płatności nie odpowiada, spróbuj ponownie", 502)
        }

        const result = await response.json()

        return {paymentId: result.data.paymentId, status: result.data.status}
    }
}
