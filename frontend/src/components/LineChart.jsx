import { useMemo } from 'react'
import { formatTime } from '../lib/formatters'

const DAY_MS = 24 * 60 * 60 * 1000
const AXIS_STEPS = 4

function LineChart({ points, valueKey, minValue, maxValue, band, compact = false, now }) {
  const windowStart = now - DAY_MS

  const chartPath = useMemo(() => {
    const usable = points.filter((point) => Number(point.recorded_at) >= windowStart && Number(point.recorded_at) <= now)
    const coords = usable.map((point) => {
      const x = ((Number(point.recorded_at) - windowStart) / DAY_MS) * 100
      const rawY = Number(point[valueKey] || 0)
      const y = 100 - ((rawY - minValue) / (maxValue - minValue)) * 100
      return `${Math.min(100, Math.max(0, x))},${Math.min(100, Math.max(0, y))}`
    })

    return coords.join(' ')
  }, [maxValue, minValue, now, points, valueKey, windowStart])

  const axisLabels = useMemo(() => (
    Array.from({ length: AXIS_STEPS + 1 }, (_, index) => {
      const timestamp = windowStart + (DAY_MS / AXIS_STEPS) * index
      return index === AXIS_STEPS ? 'Now' : formatTime(timestamp)
    })
  ), [windowStart])

  const bandTop = band ? 100 - ((band[1] - minValue) / (maxValue - minValue)) * 100 : null
  const bandHeight = band ? ((band[1] - band[0]) / (maxValue - minValue)) * 100 : null

  return (
    <div className={`chart-box ${compact ? 'compact' : ''}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {band && <rect className="target-band" x="0" y={bandTop} width="100" height={bandHeight} />}
        {band && <line className="target-line" x1="0" x2="100" y1={bandTop} y2={bandTop} />}
        {band && <line className="target-line" x1="0" x2="100" y1={bandTop + bandHeight} y2={bandTop + bandHeight} />}
        {chartPath && <polyline className="chart-line" points={chartPath} />}
      </svg>
      {!compact && (
        <div className="axis-labels">
          {axisLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}
        </div>
      )}
    </div>
  )
}

export default LineChart
