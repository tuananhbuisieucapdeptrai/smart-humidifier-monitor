import { formatNumber } from '../lib/formatters'

function TemperatureCard({ history }) {
  const latest = history.at(-1)?.temperature ?? 22
  const first = history[0]?.temperature ?? latest
  const delta = latest - first
  const bars = getTemperatureBars(history)

  return (
    <article className="card temperature-card">
      <div className="temperature-card-head">
        <span className="card-eyebrow">Temperature</span>
        <strong>{formatNumber(latest)}°C</strong>
      </div>
      <div className="temperature-bars" aria-label="Temperature history">
        {bars.map((bar, index) => (
          <span
            key={`${bar.value}-${index}`}
            style={{ '--bar-height': `${bar.height}%`, '--bar-opacity': bar.opacity }}
            title={`${formatNumber(bar.value)}°C`}
          />
        ))}
      </div>
      <div className="temperature-card-foot">
        <span>24h trend</span>
        <strong className={delta >= 0 ? 'delta up' : 'delta down'}>
          {delta >= 0 ? '+' : ''}
          {delta.toFixed(1)}°C
        </strong>
      </div>
    </article>
  )
}

function getTemperatureBars(history) {
  const source = history.length ? history : [{ temperature: 22 }]
  const bucketCount = 8
  const sampled = Array.from({ length: bucketCount }, (_, index) => {
    const sourceIndex = source.length === 1 ? 0 : Math.round((index / (bucketCount - 1)) * (source.length - 1))
    return Number(source[sourceIndex]?.temperature ?? 22)
  })
  const min = Math.min(...sampled, 16)
  const max = Math.max(...sampled, 30)
  const spread = Math.max(1, max - min)

  return sampled.map((value, index) => ({
    value,
    height: 28 + ((value - min) / spread) * 58,
    opacity: 0.45 + (index / Math.max(1, bucketCount - 1)) * 0.45,
  }))
}

export default TemperatureCard
