import type { Request, Response } from 'express'
import { payService } from '../../application/use-cases/paymentServices.js'
import { paymentRepository } from '../../infrastructure/storage/paymentStore.js'
import { cryptoId } from '../../infrastructure/security/crypto.js'
import { errorFunction } from '../middleware/errors/errorFunction.js'

export async function payController(req: Request, res: Response)
{
    try
    {
        const {orderId, amount, mode} = req.body

        const data = await payService(orderId, amount, mode, paymentRepository, cryptoId)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}
