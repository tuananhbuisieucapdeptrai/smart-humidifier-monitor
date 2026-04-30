import { formatNumber } from '../lib/formatters'

function OutdoorContextCard({ outdoor, loading, saving, error, onUseCurrentLocation, onRefresh }) {
  const hasOutdoor = outdoor && outdoor.temperature !== null && outdoor.humidity !== null

  return (
    <article className="card outdoor-card">
      <div className="outdoor-sheen" />
      <div className="outdoor-content">
        <p className="outdoor-kicker">Outdoor Condition</p>
        <h2>{outdoor?.location_name || 'Device location'}</h2>

        {hasOutdoor ? (
          <div className="outdoor-readings">
            <div>
              <span>Outside Temp</span>
              <strong>{formatNumber(outdoor.temperature)}°C</strong>
            </div>
            <div>
              <span>Outside Humidity</span>
              <strong>{Math.round(outdoor.humidity)}%</strong>
            </div>
          </div>
        ) : (
          <p className="outdoor-empty">
            Save this humidifier&apos;s location to compare indoor readings with outdoor conditions.
          </p>
        )}

        {error && <p className="outdoor-error">{error}</p>}

        <div className="outdoor-actions">
          <button type="button" onClick={onUseCurrentLocation} disabled={saving}>
            {saving ? 'Saving Location' : hasOutdoor ? 'Update Location' : 'Use Current Location'}
          </button>
          {hasOutdoor && (
            <button type="button" onClick={onRefresh} disabled={loading}>
              {loading ? 'Refreshing' : 'Refresh'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default OutdoorContextCard
