import crypto from 'crypto'
import type { Icrypto } from '../../application/ports/paymentPorts.js'

export const cryptoId: Icrypto = {
    async randomUUID() {
        return crypto.randomUUID()
    }
}
