function TopBar({ device, deviceId, isOnline }) {
  const hubLabel = deviceId === 'Unpaired' ? 'Not paired' : `${deviceId}-BETA`

  return (
    <nav className="topbar">
      <div className="brand-group">
        <div className="brand-mark">◆</div>
        <div>
          <h1>HumiControl</h1>
        </div>
      </div>
      <div className="hub-id">
        <span>Hub Identity</span>
        <strong>{hubLabel}</strong>
      </div>
      <div className="device-state">
        <span className={`status-pill ${isOnline ? 'online' : 'offline'}`}>
          <span />
          {isOnline ? 'Connected' : 'Offline'}
        </span>
        <div className="nav-actions" aria-hidden="true">
          <span>⌁</span>
          <span>⚙</span>
          <span className="avatar">HC</span>
        </div>
        <small>{device?.mac_address || 'Smart humidifier'}</small>
      </div>
    </nav>
  )
}

export default TopBar
