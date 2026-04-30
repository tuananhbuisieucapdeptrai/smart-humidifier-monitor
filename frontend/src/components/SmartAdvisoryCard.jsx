import { formatNumber } from '../lib/formatters'

function SmartAdvisoryCard({ reading, settings, plug }) {
  const advisory = getAdvisory(reading, settings, plug)

  return (
    <article className="card advisory-card">
      <div className="advisory-title">
        <span className="insight-icon">✚</span>
        <h2>Health Advisory</h2>
      </div>

      <div className="advisory-body">
        <div className="advisory-checks">
          {advisory.checks.map((item) => (
            <div className="advisory-check" key={item}>
              <span>{advisory.icon}</span>
              <p>{item}</p>
            </div>
          ))}
        </div>

        <div className="smart-tip">
          <div>
            <span>i</span>
            <strong>Smart Tip</strong>
          </div>
          <p>{advisory.tip}</p>
        </div>
      </div>
    </article>
  )
}

function getAdvisory(reading, settings, plug) {
  const humidity = Number(reading.humidity)
  const temperature = Number(reading.temperature)
  const min = Number(settings.humidity_min)
  const max = Number(settings.humidity_max)
  const modeText = plug.mode === 'manual' ? 'Manual mode is active until you return to auto.' : 'Automation is actively watching new readings.'

  if (humidity < min) {
    return {
      icon: '!',
      checks: [
        `Humidity is ${Math.round(humidity)}%, below your ${Math.round(min)}% comfort minimum.`,
        modeText,
      ],
      tip: `Target starts at ${Math.round(min)}%. Auto mode will help bring moisture back up.`,
    }
  }

  if (humidity > max) {
    return {
      icon: '!',
      checks: [
        `Humidity is ${Math.round(humidity)}%, above your ${Math.round(max)}% comfort maximum.`,
        modeText,
      ],
      tip: `Target ends at ${Math.round(max)}%. Consider ventilation while the system settles.`,
    }
  }

  return {
    icon: '✓',
    checks: [
      `Current environment is comfortable at ${Math.round(humidity)}% humidity.`,
      `${formatNumber(temperature)}°C temperature is suitable for everyday indoor use.`,
    ],
    tip: plug.mode === 'manual'
      ? 'Manual override is active. Return to auto when you want the rule engine to manage the humidifier.'
      : `Automation will react if humidity leaves the ${Math.round(min)}-${Math.round(max)}% range.`,
  }
}

export default SmartAdvisoryCard
