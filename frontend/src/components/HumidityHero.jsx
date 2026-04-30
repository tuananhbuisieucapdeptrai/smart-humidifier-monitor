import { formatNumber, timeAgo } from '../lib/formatters'

function HumidityHero({ reading, status, now }) {
  return (
    <article className={`card hero-card status-${status.key}`}>
      <div className="hero-topline">
       
        <div className="hero-sync">
          <strong>{status.key === 'good' ? 'Optimal' : status.label}</strong>
          <small>Sync: {timeAgo(reading.recorded_at, now)}</small>
        </div>
      </div>
      <h2>Current Humidity</h2>
      <div className="hero-reading">
        <div className="humidity-orb">
          <div className="humidity-orb-core">
            <svg className="humidity-drop" viewBox="0 0 80 100" aria-hidden="true">
              <path d="M40 6C27 22 16 35 12 50c-6 23 9 42 28 42s34-19 28-42C64 35 53 22 40 6Z" />
              <path d="M24 61c2 10 8 17 18 19" />
            </svg>
          </div>
        </div>
        <div className="humidity-value">
          {Math.round(reading.humidity)}
          <span>%</span>
        </div>
      </div>
      <div className="hero-metrics">
        <Metric icon="♨" label="Ambient Temp" value={`${formatNumber(reading.temperature)}°C`} />
        <Metric icon="≋" label="Air Purity" value={status.key === 'good' ? 'Pristine' : 'Adjusting'} />
      </div>
      <div className="humidity-wave" />
    </article>
  )
}

function Metric({ icon, label, value }) {
  return (
    <div className="metric">
      <span className="metric-icon">{icon}</span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

export default HumidityHero
