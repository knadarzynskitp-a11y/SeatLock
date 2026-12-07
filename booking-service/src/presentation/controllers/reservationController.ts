import type { Request, Response } from 'express'
import * as Service from '../../application/use-cases/reservationServices.js'
import { orderRepository } from '../../infrastructure/database/repository/orderRepo.js'
import { eventClient } from '../../infrastructure/http/eventClient.js'
import { paymentGateway } from '../../infrastructure/http/paymentClient.js'
import { errorFunction } from '../middleware/errors/errorFunction.js'

export async function takeSeatMapController(req: Request, res: Response)
{
    try
    {
        const eventId = Number(req.params.eventId)

        const data = await Service.takeSeatMapService(eventId, eventClient, orderRepository)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}

export async function reserveSeatsController(req: Request, res: Response)
{
    try
    {
        const {eventId, seatIds} = req.body

        const data = await Service.reserveSeatsService(res.locals.user_id, eventId, seatIds, eventClient, orderRepository)

        return res.status(201).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}

export async function takeOrderController(req: Request, res: Response)
{
    try
    {
        const orderId = Number(req.params.orderId)

        const data = await Service.takeOrderService(res.locals.user_id, orderId, orderRepository)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}

export async function cancelReservationController(req: Request, res: Response)
{
    try
    {
        const orderId = Number(req.params.orderId)

        await Service.cancelReservationService(res.locals.user_id, orderId, orderRepository)

        return res.status(200).json({success: true})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}

export async function payOrderController(req: Request, res: Response)
{
    try
    {
        const orderId = Number(req.params.orderId)
        const {mode} = req.body

        const data = await Service.payOrderService(res.locals.user_id, orderId, mode, orderRepository, paymentGateway)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}
