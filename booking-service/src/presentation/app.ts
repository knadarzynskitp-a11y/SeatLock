import express from 'express'
import helmet from 'helmet'
import { connectDatabase } from '../infrastructure/database/db.js';
import reservationRoutes from './routes/reservationRoutes.js'
import ticketRoutes from './routes/ticketRoutes.js'

const app = express();
app.use(express.json())
app.use(helmet())

connectDatabase();

app.use(reservationRoutes)
app.use(ticketRoutes)

export default app;
