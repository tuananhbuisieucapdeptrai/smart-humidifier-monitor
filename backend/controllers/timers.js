import { Router } from 'express'
import { cancelTimer, createTimer, getActiveTimer, getDevice } from '../db.js'
import { pushToAll } from '../src/sse.js'

const timersRouter = Router()

timersRouter.get('/:id', (req, res) => {
  try {
    const device = getDevice(req.params.id)
    if (!device) return res.status(404).json({ error: 'device not found' })

    return res.json(getActiveTimer(req.params.id))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

timersRouter.post('/:id', (req, res) => {
  try {
    const deviceId = req.params.id
    const device = getDevice(deviceId)
    if (!device) return res.status(404).json({ error: 'device not found' })

    const action = String(req.body?.action || '').toUpperCase()
    const runAt = Number(req.body?.run_at)

    if (!['ON', 'OFF'].includes(action)) {
      return res.status(400).json({ error: 'action must be ON or OFF' })
    }

    if (!Number.isFinite(runAt) || runAt <= Date.now()) {
      return res.status(400).json({ error: 'run_at must be a future timestamp' })
    }

    const timer = createTimer(deviceId, action, runAt)
    pushToAll({ type: 'timer_created', deviceId, timer })
    return res.status(201).json(timer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

timersRouter.delete('/:id/:timerId', (req, res) => {
  try {
    const deviceId = req.params.id
    const timerId = Number(req.params.timerId)
    const changes = cancelTimer(deviceId, timerId)

    if (changes === 0) {
      return res.status(404).json({ error: 'active timer not found' })
    }

    pushToAll({ type: 'timer_cancelled', deviceId, timerId })
    return res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export { timersRouter }
