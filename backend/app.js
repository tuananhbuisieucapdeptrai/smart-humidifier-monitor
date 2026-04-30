import express from 'express'
import cors from 'cors'
import { devicesRouter } from './controllers/devices.js'
import { sensorsRouter } from './controllers/sensors.js'
import { settingsRouter } from './controllers/settings.js'
import { timersRouter } from './controllers/timers.js'
import './mqtt.js'
import './timerScheduler.js'


const app = express()
app.use(express.json()) 
app.use(cors())


app.use('/api/devices', devicesRouter)
app.use('/api/sensors', sensorsRouter)
app.use('/api/settings', settingsRouter)
app.use('/api/timers', timersRouter)


export default app
