import express from 'express'
import helmet from 'helmet'
import paymentRoutes from './routes/paymentRoutes.js'

const app = express();
app.use(express.json())
app.use(helmet())

app.use(paymentRoutes)

export default app;
