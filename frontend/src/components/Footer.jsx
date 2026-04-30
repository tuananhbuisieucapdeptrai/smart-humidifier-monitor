function Footer({ deviceId, deviceName, isOnline }) {
  const isPaired = deviceId && deviceId !== 'Unpaired'

  return (
    <footer className="app-footer">
      <div>
        <strong>HumiControl</strong>
        <span>{isPaired ? deviceName : 'No device selected'}</span>
      </div>

      <div className="footer-meta">
        <span className={isOnline ? 'footer-live' : 'footer-idle'}>{isOnline ? 'SSE Live' : 'Awaiting Signal'}</span>
        <span>Smart Humidifier Monitor</span>
      </div>
    </footer>
  )
}

export default Footer
