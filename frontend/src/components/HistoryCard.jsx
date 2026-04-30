import LineChart from './LineChart'

function HistoryCard({ history, settings, now }) {
  return (
    <article className="card history-card">
      <div className="chart-heading">
        <div>
          <h2>Humidity History</h2>
          <p>Last 24 hours trend</p>
        </div>
        <div className="legend">
          <span>Humid</span>
          <span>Range</span>
        </div>
      </div>
      <LineChart points={history} valueKey="humidity" minValue={30} maxValue={85} band={[settings.humidity_min, settings.humidity_max]} now={now} />
    </article>
  )
}

export default HistoryCard
