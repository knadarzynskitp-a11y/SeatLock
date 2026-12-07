import { releaseExpiredService } from '../../application/use-cases/reservationServices.js'
import { orderRepository } from '../database/repository/orderRepo.js'

export function startReleaseExpired()
{
    setInterval(async () => {
        try
        {
            await releaseExpiredService(orderRepository)
        }
        catch (err)
        {
            console.error(err)
        }
    }, 60 * 1000)
}
