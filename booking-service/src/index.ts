import 'dotenv/config'
import app from './presentation/app.js'
import { startReleaseExpired } from './infrastructure/jobs/releaseExpired.js'

const PORT = process.env.PORT || 3003;

startReleaseExpired()

app.listen(PORT , () => {
    console.log(`Server is running on port: ${PORT}`)
})
