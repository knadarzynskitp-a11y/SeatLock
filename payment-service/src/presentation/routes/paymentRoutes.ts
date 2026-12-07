import express from 'express'
import { payController } from '../controllers/paymentController.js'

const router = express.Router()

router.post('/pay', payController)

export default router
