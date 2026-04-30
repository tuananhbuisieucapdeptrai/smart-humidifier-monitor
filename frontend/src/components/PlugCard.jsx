import { useState } from 'react'
import { formatTime } from '../lib/formatters'

const TIMER_PRESETS = [
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '1h', minutes: 60 },
  { label: '2h', minutes: 120 },
]

function PlugCard({ deviceName, plug, timer, now, savingTimer, onToggle, onReturnToAuto, onCreateTimer, onCancelTimer }) {
  const isOn = plug.status === 'ON'
  const isManual = plug.mode === 'manual'
  const stateText = getPlugStateText(plug.status)
  const [selectedPreset, setSelectedPreset] = useState(null)
  const remainingMs = timer ? Math.max(0, Number(timer.run_at) - now) : 0
  const remainingLabel = formatRemaining(remainingMs)

  function openTimerDialog(preset) {
    if (savingTimer) return
    setSelectedPreset(preset)
  }

  async function createTimer(action) {
    if (!selectedPreset) return
    await onCreateTimer(action, selectedPreset.minutes)
    setSelectedPreset(null)
  }

  return (
    <article className="card plug-card">
      <div className="card-eyebrow">
        <span>Main Device</span>
        <strong>↯</strong>
      </div>
      <div className="plug-heading">
        <div>
          <h2>{deviceName}</h2>
          <p>{stateText}</p>
        </div>
      </div>
      <div className={`plug-state ${isOn ? 'on' : 'off'}`}>
        <span />
        {isOn ? 'Active' : 'Inactive'}
        <button className={`switch ${isOn ? 'is-on' : ''}`} type="button" onClick={onToggle} aria-label="Toggle humidifier">
          <span />
        </button>
      </div>
      <div className={`mode-box ${isManual ? 'manual' : 'auto'}`}>
        <span>{isManual ? 'Manual Mode' : 'Auto Mode'}</span>
        {isManual && (
          <button type="button" onClick={onReturnToAuto}>
            Reset to Auto
          </button>
        )}
      </div>
      <div className="plug-timer">
        <div className="plug-timer-head">
          <span>Duration Timer</span>
          {timer && <strong>{remainingLabel} remaining</strong>}
        </div>
        {timer ? (
          <div className="plug-active-timer">
            <div>
              <span>Turns {timer.action}</span>
              <strong>{formatTime(timer.run_at)}</strong>
            </div>
            <button type="button" onClick={() => onCancelTimer(timer.id)} disabled={savingTimer}>
              Cancel
            </button>
          </div>
        ) : (
          <div className="plug-timer-presets">
            {TIMER_PRESETS.map((preset) => (
              <button key={preset.label} type="button" disabled={savingTimer} onClick={() => openTimerDialog(preset)}>
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {selectedPreset && (
        <div className="timer-modal-backdrop" role="presentation" onClick={() => setSelectedPreset(null)}>
          <div className="timer-modal" role="dialog" aria-modal="true" aria-labelledby="timer-modal-title" onClick={(event) => event.stopPropagation()}>
            <span className="timer-modal-eyebrow">Duration Timer</span>
            <h3 id="timer-modal-title">After {selectedPreset.label}, turn humidifier...</h3>
            <div className="timer-modal-actions">
              <button type="button" disabled={savingTimer} onClick={() => createTimer('ON')}>
                ON
              </button>
              <button type="button" disabled={savingTimer} onClick={() => createTimer('OFF')}>
                OFF
              </button>
            </div>
            <button className="timer-modal-cancel" type="button" onClick={() => setSelectedPreset(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

function getPlugStateText(status) {
  if (status === 'ON') return 'Humidifier is currently ON'
  if (status === 'OFF') return 'Humidifier is currently OFF'
  return 'Humidifier state is currently unknown'
}

function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours) return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export default PlugCard
