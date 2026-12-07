import express from 'express'
import { createEventController, takeEventByIdController, takeEventSeatsController, takeEventsController, updatePricesController } from '../controllers/eventController.js'
import { checkLogged } from '../middleware/checkLogged.js'

const router = express.Router()

router.get('/', takeEventsController)
router.get('/:eventId', takeEventByIdController)
router.get('/:eventId/seats', takeEventSeatsController)
router.post('/event', checkLogged, createEventController)
router.put('/:eventId/prices', checkLogged, updatePricesController)

export default router
