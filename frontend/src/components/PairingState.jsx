import { useState } from 'react'

function PairingState({ error, onPair }) {
  const [value, setValue] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    onPair(value.trim())
  }

  return (
    <section className="pairing-state">
      <div className="pairing-orb">◆</div>
      <p className="pairing-eyebrow">Device Pairing</p>
      <h2>No humidifier selected</h2>
      <p>
        Open this dashboard with a device link, or enter the device ID saved by the ESP32 after registration.
      </p>
      <form onSubmit={handleSubmit} className="pairing-form">
        <input
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste device ID"
          aria-label="Device ID"
        />
        <button type="submit">Open Dashboard</button>
      </form>
      {error && <p className="pairing-error">{error}</p>}
      <small>Example: {window.location.origin}/?device=&lt;device_id&gt;</small>
    </section>
  )
}

export default PairingState
