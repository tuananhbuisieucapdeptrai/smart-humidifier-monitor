import { Router } from 'express'
import { addClient, removeClient } from '../src/sse.js'
import { getCurrent, getEvents, getHistory } from '../db.js'
import { lastCommand, manualOverrides, returnToAuto, sendManualPlugCommand } from '../mqtt.js'

const sensorsRouter = Router()

sensorsRouter.get('/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })

  res.write('event: connected\ndata: {"ok":true}\n\n')
  addClient(res)
  req.on('close', () => removeClient(res))
})

sensorsRouter.get('/current/:id', (req, res) => {
  const current = getCurrent(req.params.id)
  if (!current) return res.status(404).json({ error: 'No readings found for this device' })
  return res.json(current)
})

sensorsRouter.get('/history/:id', (req, res) => {
  const hours = Number(req.query.hours) || 24
  return res.json(getHistory(req.params.id, hours))
})

sensorsRouter.get('/events/:id', (req, res) => {
  const limit = Number(req.query.limit) || 10
  return res.json(getEvents(req.params.id, limit))
})

sensorsRouter.get('/plug/:id', (req, res) => {
  const deviceId = req.params.id
  return res.json({
    status: lastCommand[deviceId] || 'OFF',
    mode: manualOverrides[deviceId] ? 'manual' : 'auto',
  })
})

sensorsRouter.post('/plug/:id', (req, res) => {
  const action = String(req.body.action || '').toUpperCase()
  if (!['ON', 'OFF'].includes(action)) {
    return res.status(400).json({ error: 'action must be ON or OFF' })
  }

  sendManualPlugCommand(req.params.id, action)
  return res.json({ action, mode: 'manual' })
})

sensorsRouter.post('/plug/:id/auto', (req, res) => {
  returnToAuto(req.params.id)
  return res.json({ mode: 'auto' })
})

export { sensorsRouter }
