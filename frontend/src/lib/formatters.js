export function timeAgo(timestamp, now) {
  const seconds = Math.max(1, Math.round((now - Number(timestamp || now)) / 1000))
  if (seconds < 60) return `${seconds}s ago`

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`

  return `${Math.round(minutes / 60)}h ago`
}

export function formatTime(timestamp) {
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(Number(timestamp || Date.now()))
}

export function formatNumber(value) {
  return Number(value || 0).toFixed(1).replace('.0', '')
}
