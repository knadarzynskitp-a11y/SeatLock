import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { authProxy, bookingProxy, eventProxy } from './proxy/proxy.js'
import { authLimiter, bookingLimiter, eventLimiter } from "./middleware/rateLimit.js";

const PORT = process.env.PORT || 3000;

const app = express();
app.use(helmet())
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}))
app.use('/auth', authLimiter, authProxy)
app.use('/events', eventLimiter, eventProxy)
app.use('/booking', bookingLimiter, bookingProxy)

app.listen(PORT, () => {
    console.log(`Server api-getaway is running on port ${PORT}`)
});