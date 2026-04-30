import { getDueTimers, markTimerFired } from './db.js'
import { sendManualPlugCommand } from './mqtt.js'
import { pushToAll } from './src/sse.js'

const TIMER_INTERVAL_MS = 10_000

function runDueTimers() {
  const dueTimers = getDueTimers(Date.now())

  for (const timer of dueTimers) {
    const claimed = markTimerFired(timer.id)
    if (!claimed) continue

    sendManualPlugCommand(timer.device_id, timer.action, 'timer')
    pushToAll({
      type: 'timer_fired',
      deviceId: timer.device_id,
      timerId: timer.id,
      action: timer.action,
      timestamp: Date.now(),
    })
  }
}

function startTimerScheduler() {
  runDueTimers()
  return setInterval(runDueTimers, TIMER_INTERVAL_MS)
}

const timerScheduler = startTimerScheduler()

export { runDueTimers, startTimerScheduler, timerScheduler }
