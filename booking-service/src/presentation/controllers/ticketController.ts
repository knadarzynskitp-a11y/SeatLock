import type { Request, Response } from 'express'
import { NoAccess } from '../../application/errors/errors.js'
import * as Service from '../../application/use-cases/ticketServices.js'
import { orderRepository } from '../../infrastructure/database/repository/orderRepo.js'
import { ticketRepository } from '../../infrastructure/database/repository/ticketRepo.js'
import { eventClient } from '../../infrastructure/http/eventClient.js'
import { errorFunction } from '../middleware/errors/errorFunction.js'

export async function takeUserTicketsController(req: Request, res: Response)
{
    try
    {
        const data = await Service.takeUserTicketsService(res.locals.user_id, ticketRepository)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}

export async function takeEventSummaryController(req: Request, res: Response)
{
    try
    {
        if (res.locals.user_role !== 'Admin')
        {
            throw new NoAccess('Brak dostępu do panelu organizatora')
        }

        const eventId = Number(req.params.eventId)

        const data = await Service.takeEventSummaryService(eventId, eventClient, orderRepository, ticketRepository)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}

export async function takeEventTicketsController(req: Request, res: Response)
{
    try
    {
        if (res.locals.user_role !== 'Admin')
        {
            throw new NoAccess('Brak dostępu do panelu organizatora')
        }

        const eventId = Number(req.params.eventId)

        const data = await Service.takeEventTicketsService(eventId, ticketRepository)

        return res.status(200).json({success: true, data})
    }
    catch (err)
    {
        return errorFunction(res, err)
    }
}
