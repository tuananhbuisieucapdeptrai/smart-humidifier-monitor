function Header({ device, deviceId, deviceName, isOnline }) {
  const isPaired = deviceId !== 'Unpaired'
  const sensorLabel = isPaired ? shortDeviceId(deviceId) : 'Not paired'
  const displayName = isPaired ? deviceName : 'Not paired'

  return (
    <header className="app-header">
      <a className="header-brand" href="/" aria-label="HumiControl home">
        <span className="header-brand-icon" aria-hidden="true">◒</span>
        <span>HumiControl</span>
      </a>

      <div className="header-device">
        <span>Device</span>
        <strong title={sensorLabel}>{displayName}</strong>
      </div>

      <div className="header-actions">
        <span className={`header-status ${isOnline ? 'online' : 'offline'}`}>
          <span className="header-status-dot" />
          {isOnline ? 'Connected' : 'Offline'}
        </span>
        <button type="button" aria-label="Open alerts">⌁</button>
        <button type="button" aria-label="Open settings">⚙</button>
        <span className="header-avatar" title={device?.mac_address || 'HumiControl'}>HC</span>
      </div>
    </header>
  )
}

function shortDeviceId(deviceId) {
  if (!deviceId || deviceId === 'Unpaired') return 'Unpaired'
  return deviceId.length > 12 ? `${deviceId.slice(0, 8)}...${deviceId.slice(-4)}` : deviceId
}

export default Header
