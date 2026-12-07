import express from 'express'
import * as Controllers from '../controllers/reservationController.js'
import { checkLogged } from '../middleware/checkLogged.js'

const router = express.Router()

router.get('/events/:eventId/seats', Controllers.takeSeatMapController)
router.post('/reservations', checkLogged, Controllers.reserveSeatsController)
router.get('/orders/:orderId', checkLogged, Controllers.takeOrderController)
router.delete('/orders/:orderId', checkLogged, Controllers.cancelReservationController)
router.post('/orders/:orderId/pay', checkLogged, Controllers.payOrderController)

export default router
