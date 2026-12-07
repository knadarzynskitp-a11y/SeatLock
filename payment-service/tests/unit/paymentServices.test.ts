import { payService } from '../../src/application/use-cases/paymentServices.js'
import { ValidationError } from '../../src/application/errors/errors.js'
import { test, expect, vi } from 'vitest'

function mocks()
{
    const saved: any[] = []
    const paymentRepository = {
        findSuccessByOrderId: vi.fn(async (orderId: number) => saved.find(payment => payment.orderId === orderId && payment.status === 'success') ?? null),
        savePayment: vi.fn(async (payment: any) => { saved.push(payment) })
    }
    let id = 0
    const cryptoId = {randomUUID: vi.fn(async () => `id-${++id}`)}

    return {paymentRepository, cryptoId}
}

test('sukces zapisuje płatność', async () => {
    const m = mocks()

    const payment = await payService(1, '100.00', 'success', m.paymentRepository, m.cryptoId)

    expect(payment.status).toBe('success')
    expect(m.paymentRepository.savePayment).toHaveBeenCalledTimes(1)
})

test('odrzucenie zwraca status rejected', async () => {
    const m = mocks()

    const payment = await payService(1, '100.00', 'reject', m.paymentRepository, m.cryptoId)

    expect(payment.status).toBe('rejected')
})

test('opóźnienie kończy się sukcesem po czasie', async () => {
    const m = mocks()
    process.env.PAYMENT_DELAY_MS = '50'
    const start = Date.now()

    const payment = await payService(1, '100.00', 'delay', m.paymentRepository, m.cryptoId)

    expect(payment.status).toBe('success')
    expect(Date.now() - start >= 45).toBe(true)
})

test('drugie obciążenie tego samego zamówienia zwraca pierwszą płatność', async () => {
    const m = mocks()

    const first = await payService(1, '100.00', 'success', m.paymentRepository, m.cryptoId)
    const second = await payService(1, '100.00', 'success', m.paymentRepository, m.cryptoId)

    expect(second.paymentId).toBe(first.paymentId)
    expect(m.paymentRepository.savePayment).toHaveBeenCalledTimes(1)
})

test('walidacja danych wejściowych', async () => {
    const m = mocks()

    await expect(payService(0, '100.00', 'success', m.paymentRepository, m.cryptoId)).rejects.toThrow(ValidationError)
    await expect(payService(1, '10,5', 'success', m.paymentRepository, m.cryptoId)).rejects.toThrow(ValidationError)
    await expect(payService(1, '100.00', 'x' as any, m.paymentRepository, m.cryptoId)).rejects.toThrow(ValidationError)
})
