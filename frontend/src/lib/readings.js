export function normalizeReading(reading) {
  return {
    humidity: Number(reading.humidity ?? 0),
    temperature: Number(reading.temperature ?? 0),
    recorded_at: Number(reading.recorded_at || reading.timestamp || Date.now()),
  }
}

export function getHumidityStatus(humidity, settings) {
  if (humidity < Number(settings.humidity_min)) return { key: 'dry', label: 'Too Dry' }
  if (humidity > Number(settings.humidity_max)) return { key: 'humid', label: 'Too Humid' }
  return { key: 'good', label: 'Good' }
}
