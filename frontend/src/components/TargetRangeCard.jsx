function TargetRangeCard({ draftSettings, saving, onChange, onSave }) {
  const min = Number(draftSettings.humidity_min)
  const max = Number(draftSettings.humidity_max)

  return (
    <article className="card target-card">
      <div className="section-title">
        <span className="title-icon">=</span>
        <h2>Target Range</h2>
      </div>
      <form onSubmit={onSave}>
        <RangeField
          label="Min Threshold"
          value={min}
          min={30}
          max={80}
          onChange={(value) => onChange((current) => ({ ...current, humidity_min: value }))}
        />
        <RangeField
          label="Max Threshold"
          value={max}
          min={30}
          max={80}
          onChange={(value) => onChange((current) => ({ ...current, humidity_max: value }))}
        />
        <p className="helper-text">Automatic triggers initiate humidification below {min}% and sustain until {max}% is achieved.</p>
        <button className="primary-button" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </article>
  )
}

function RangeField({ label, value, min, max, onChange }) {
  const progress = ((value - min) / (max - min)) * 100

  return (
    <label className="range-field">
      <span>
        {label}
        <strong>{value}%</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        style={{ '--range-percent': `${progress}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export default TargetRangeCard
