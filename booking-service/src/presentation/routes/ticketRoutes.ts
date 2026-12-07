import express from 'express'
import * as Controllers from '../controllers/ticketController.js'
import { checkLogged } from '../middleware/checkLogged.js'

const router = express.Router()

router.get('/tickets/me', checkLogged, Controllers.takeUserTicketsController)
router.get('/admin/events/:eventId/summary', checkLogged, Controllers.takeEventSummaryController)
router.get('/admin/events/:eventId/tickets', checkLogged, Controllers.takeEventTicketsController)

export default router
