import mqtt from 'mqtt'
import "dotenv/config"
import { insertReading, updateLastSeen, getSettingsforDevice, getCurrent, insertEvent } from './db.js'
import { pushToAll } from './src/sse.js'

const client = mqtt.connect(process.env.MQTT_URL || 'mqtt://localhost')
const lastCommand = {}
const manualOverrides = {}

client.on('connect', () => {
  console.log('connected to MQTT broker')
  client.subscribe('sensor/+/humidity')
  client.subscribe('plug/+/status')
})

client.on('message', (topic, payload) => {
  try {
    const data = JSON.parse(payload.toString())
    const parts = topic.split('/')
    const deviceId = parts[1]
    const messageType = parts[0]

    if (messageType === 'sensor') handleSensorReading(deviceId, data)
    if (messageType === 'plug') handlePlugStatus(deviceId, data)
  }
  catch (err) {
    console.error('MQTT message error:', err.message)
  }
})

function handleSensorReading(deviceId, data) {
  insertReading(deviceId, data.humidity, data.temperature)
  updateLastSeen(deviceId)
  pushToAll({ type: 'reading', deviceId, humidity: data.humidity, temperature: data.temperature, timestamp: Date.now() })
  evaluateRules(deviceId, data.humidity)
}

function handlePlugStatus(deviceId, data) {
  pushToAll({ type: 'plug_status', deviceId, status: data.status })
}

function evaluateRules(deviceId, humidity) {
  if (manualOverrides[deviceId]) return

  const settings = getSettingsforDevice(deviceId)
  if (!settings) return

  const currentHumidity = Number(humidity ?? getCurrent(deviceId)?.humidity)
  if (!Number.isFinite(currentHumidity)) return

  if (currentHumidity < settings.humidity_min) sendPlugCommand(deviceId, 'ON')
  else if (currentHumidity > settings.humidity_max) sendPlugCommand(deviceId, 'OFF')
}

function sendPlugCommand(deviceId, action) {
  if (lastCommand[deviceId] === action) return
  lastCommand[deviceId] = action
  client.publish(`plug/${deviceId}/command`, JSON.stringify({ action }))
  insertEvent(deviceId, action, 'rule_engine')
  pushToAll({ type: 'plug_command', deviceId, status: action, mode: 'auto', timestamp: Date.now() })
  console.log(`sent ${action} to ${deviceId}`)
}

function sendManualPlugCommand(deviceId, action, triggeredBy = 'manual_override') {
  manualOverrides[deviceId] = true
  lastCommand[deviceId] = action
  client.publish(`plug/${deviceId}/command`, JSON.stringify({ action }))
  insertEvent(deviceId, action, triggeredBy)
  pushToAll({ type: 'plug_command', deviceId, status: action, mode: 'manual', triggered_by: triggeredBy, timestamp: Date.now() })
}

function returnToAuto(deviceId) {
  manualOverrides[deviceId] = false
  insertEvent(deviceId, 'AUTO', 'user')
  pushToAll({ type: 'automation_mode', deviceId, mode: 'auto', timestamp: Date.now() })
  evaluateRules(deviceId)
}

client.on('error', (err) => console.error('MQTT error:', err.message))

export { client, sendPlugCommand, sendManualPlugCommand, returnToAuto, evaluateRules, lastCommand, manualOverrides }
