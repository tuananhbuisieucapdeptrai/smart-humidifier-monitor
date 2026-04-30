import { formatTime } from '../lib/formatters'

function EventsCard({ events }) {
  return (
    <article className="card events-card">
      <h2>Activity Log</h2>
      <div className="event-list">
        {events.slice(0, 10).map((event, index) => (
          <EventRow event={event} key={`${event.happened_at}-${index}`} />
        ))}
      </div>
    </article>
  )
}

function EventRow({ event }) {
  const isOn = event.action === 'ON'
  const isManual = event.triggered_by === 'manual_override'
  const isTimer = event.triggered_by === 'timer'
  const title = isManual
    ? `Humidifier turned ${event.action} - manual override`
    : isTimer
      ? `Humidifier turned ${event.action} - timer`
      : event.action === 'AUTO'
        ? 'Automation mode restored'
        : `Humidifier turned ${event.action} - rule engine`

  return (
    <div className="event-row">
      <span className={`event-icon ${isManual || isTimer ? 'manual' : isOn ? 'on' : 'off'}`}>{isManual ? 'M' : isTimer ? 'T' : isOn ? 'I' : 'O'}</span>
      <div>
        <strong>{title}</strong>
        <p>{isManual ? 'Plug state changed by the dashboard.' : isTimer ? 'Scheduled timer reached its target time.' : 'Automation responded to the humidity range.'}</p>
      </div>
      <time>{formatTime(event.happened_at)}</time>
    </div>
  )
}

export default EventsCard
