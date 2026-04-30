import { useCallback, useEffect, useState } from 'react'
import EventsCard from './components/EventsCard'
import DeviceNameEditor from './components/DeviceNameEditor'
import Footer from './components/Footer'
import Header from './components/Header'
import HistoryCard from './components/HistoryCard'
import HumidityHero from './components/HumidityHero'
import Notice from './components/Notice'
import OutdoorContextCard from './components/OutdoorContextCard'
import PairingState from './components/PairingState'
import PlugCard from './components/PlugCard'
import SmartAdvisoryCard from './components/SmartAdvisoryCard'
import TargetRangeCard from './components/TargetRangeCard'
import TemperatureCard from './components/TemperatureCard'
import { API_BASE_URL, request } from './lib/api'
import { DEFAULT_SETTINGS } from './lib/demoData'
import { getHumidityStatus, normalizeReading } from './lib/readings'
import './App.css'

const DEVICE_STORAGE_KEY = 'humicontrol.deviceId'
const EMPTY_READING = { humidity: 0, temperature: 0, recorded_at: Date.now() }

function getInitialDeviceId() {
  const params = new URLSearchParams(window.location.search)

  if (params.has('device')) {
    const urlDeviceId = params.get('device')?.trim() || ''
    if (urlDeviceId) {
      window.localStorage.setItem(DEVICE_STORAGE_KEY, urlDeviceId)
    } else {
      window.localStorage.removeItem(DEVICE_STORAGE_KEY)
    }
    return urlDeviceId
  }

  return window.localStorage.getItem(DEVICE_STORAGE_KEY) || ''
}

function App() {
  const [selectedDeviceId, setSelectedDeviceId] = useState(getInitialDeviceId)
  const [device, setDevice] = useState(null)
  const [reading, setReading] = useState(EMPTY_READING)
  const [hasReading, setHasReading] = useState(false)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [draftSettings, setDraftSettings] = useState(DEFAULT_SETTINGS)
  const [history, setHistory] = useState([])
  const [events, setEvents] = useState([])
  const [plug, setPlug] = useState({ status: 'UNKNOWN', mode: 'auto' })
  const [timer, setTimer] = useState(null)
  const [savingTimer, setSavingTimer] = useState(false)
  const [outdoor, setOutdoor] = useState(null)
  const [outdoorLoading, setOutdoorLoading] = useState(false)
  const [savingLocation, setSavingLocation] = useState(false)
  const [outdoorError, setOutdoorError] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingName, setSavingName] = useState(false)
  const [notice, setNotice] = useState('')
  const [pairingError, setPairingError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const deviceId = device?.device_id || selectedDeviceId
  const deviceName = device ? getDeviceDisplayName(device) : 'Unpaired'
  const isOnline = now - Number(device?.last_seen_at || 0) <= 15 * 60 * 1000
  const humidityStatus = getHumidityStatus(reading.humidity, settings)
  const themeClass = device && hasReading && humidityStatus.key !== 'good' ? 'theme-alert' : 'theme-comfort'

  const applyDashboardSnapshot = useCallback(({ current, deviceSettings, dayHistory, recentEvents, plugState, activeTimer }) => {
    if (current.status === 'fulfilled') {
      setReading(normalizeReading(current.value))
      setHasReading(true)
    } else {
      setNotice('Device is paired. Waiting for the first sensor reading.')
    }

    if (deviceSettings.status === 'fulfilled') {
      const next = {
        humidity_min: Number(deviceSettings.value.humidity_min ?? 45),
        humidity_max: Number(deviceSettings.value.humidity_max ?? 65),
      }
      setSettings(next)
      setDraftSettings(next)
    }

    if (dayHistory.status === 'fulfilled' && dayHistory.value.length) {
      setHistory(dayHistory.value.map(normalizeReading))
    }

    if (recentEvents.status === 'fulfilled') {
      setEvents(recentEvents.value.slice(0, 10))
    }

    if (plugState.status === 'fulfilled') {
      setPlug(plugState.value)
    }

    if (activeTimer.status === 'fulfilled') {
      setTimer(activeTimer.value)
    }
  }, [])

  const handleStreamMessage = useCallback((payload) => {
    if (payload.deviceId && payload.deviceId !== deviceId) return

    if (payload.type === 'reading') {
      const nextReading = normalizeReading(payload)
      setReading(nextReading)
      setHasReading(true)
      setDevice((current) => ({ ...current, last_seen_at: nextReading.recorded_at }))
      setHistory((items) => [...items.filter((item) => item.recorded_at > nextReading.recorded_at - 24 * 60 * 60 * 1000), nextReading])
    }

    if (payload.type === 'plug_status' || payload.type === 'plug_command') {
      setPlug((current) => ({
        status: payload.status || current.status,
        mode: payload.mode === 'manual' ? 'manual' : current.mode,
      }))
    }

    if (payload.type === 'automation_mode') {
      setPlug((current) => ({ ...current, mode: payload.mode || 'auto' }))
    }

    if (payload.type === 'timer_created') {
      setTimer(payload.timer)
    }

    if (payload.type === 'timer_cancelled' || payload.type === 'timer_fired') {
      setTimer((current) => current?.id === payload.timerId ? null : current)
    }

    if (payload.type === 'timer_fired') {
      setEvents((items) => [{
        action: payload.action,
        triggered_by: 'timer',
        happened_at: payload.timestamp || Date.now(),
      }, ...items].slice(0, 10))
    }
  }, [deviceId])

  useEffect(() => {
    if (!selectedDeviceId) {
      return
    }

    let active = true

    async function loadDashboard() {
      try {
        setHasReading(false)
        const selectedDevice = await request(`/api/devices/${selectedDeviceId}`)
        if (!active) return
        setDevice(selectedDevice)
        setPairingError('')
        window.localStorage.setItem(DEVICE_STORAGE_KEY, selectedDevice.device_id)

        const [current, deviceSettings, dayHistory, recentEvents, plugState, activeTimer] = await Promise.allSettled([
          request(`/api/sensors/current/${selectedDevice.device_id}`),
          request(`/api/settings/${selectedDevice.device_id}`),
          request(`/api/sensors/history/${selectedDevice.device_id}?hours=24`),
          request(`/api/sensors/events/${selectedDevice.device_id}?limit=10`),
          request(`/api/sensors/plug/${selectedDevice.device_id}`),
          request(`/api/timers/${selectedDevice.device_id}`),
        ])

        if (!active) return
        applyDashboardSnapshot({ current, deviceSettings, dayHistory, recentEvents, plugState, activeTimer })

        try {
          setOutdoorLoading(true)
          setOutdoorError('')
          const nextOutdoor = await request(`/api/devices/${selectedDevice.device_id}/outdoor`)
          if (!active) return
          setOutdoor(nextOutdoor)
        } catch {
          if (!active) return
          setOutdoor(null)
          setOutdoorError('Add a location to show outdoor temperature and humidity.')
        } finally {
          if (active) setOutdoorLoading(false)
        }
      } catch {
        if (!active) return
        setDevice(null)
        setTimer(null)
        setOutdoor(null)
        setOutdoorError('')
        setPairingError(`Could not find device "${selectedDeviceId}". Check the link or wait for firmware registration.`)
      }
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [applyDashboardSnapshot, selectedDeviceId])

  const loadOutdoorContext = useCallback(async (targetDeviceId = deviceId) => {
    if (!targetDeviceId) return

    setOutdoorLoading(true)
    setOutdoorError('')

    try {
      const nextOutdoor = await request(`/api/devices/${targetDeviceId}/outdoor`)
      setOutdoor(nextOutdoor)
    } catch {
      setOutdoor(null)
      setOutdoorError('Add a location to show outdoor temperature and humidity.')
    } finally {
      setOutdoorLoading(false)
    }
  }, [deviceId])

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!notice) return undefined

    const timeout = window.setTimeout(() => setNotice(''), 5_000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    document.body.classList.toggle('humidity-alert', themeClass === 'theme-alert')
    return () => document.body.classList.remove('humidity-alert')
  }, [themeClass])

  useEffect(() => {
    if (!deviceId) return undefined

    const stream = new EventSource(`${API_BASE_URL}/api/sensors/stream`)

    stream.onmessage = (event) => handleStreamMessage(JSON.parse(event.data))
    stream.onerror = () => stream.close()

    return () => stream.close()
  }, [deviceId, handleStreamMessage])

  function pairDevice(nextDeviceId) {
    if (!nextDeviceId) {
      setPairingError('Enter a device ID to open the dashboard.')
      return
    }

    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('device', nextDeviceId)
    window.history.replaceState(null, '', nextUrl)
    window.localStorage.setItem(DEVICE_STORAGE_KEY, nextDeviceId)
    setPairingError('')
    setSelectedDeviceId(nextDeviceId)
  }

  async function togglePlug() {
    const action = plug.status === 'ON' ? 'OFF' : 'ON'
    setPlug({ status: action, mode: 'manual' })
    setEvents((items) => [{ action, triggered_by: 'manual_override', happened_at: Date.now() }, ...items].slice(0, 10))

    try {
      await request(`/api/sensors/plug/${deviceId}`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      })
    } catch {
      setNotice('Plug command could not reach the backend.')
    }
  }

  async function returnToAuto() {
    setPlug((current) => ({ ...current, mode: 'auto' }))

    try {
      await request(`/api/sensors/plug/${deviceId}/auto`, { method: 'POST' })
    } catch {
      setNotice('Could not return automation mode on the backend.')
    }
  }

  async function saveSettings(event) {
    event.preventDefault()
    const min = Number(draftSettings.humidity_min)
    const max = Number(draftSettings.humidity_max)

    if (min >= max) {
      setNotice('Minimum humidity must stay below maximum humidity.')
      return
    }

    setSaving(true)
    setSettings({ humidity_min: min, humidity_max: max })

    try {
      await request(`/api/settings/${deviceId}`, {
        method: 'PUT',
        body: JSON.stringify({ min, max }),
      })
      setNotice('Automation rules saved.')
    } catch {
      setNotice('Settings saved locally, but the backend did not confirm.')
    } finally {
      setSaving(false)
    }
  }

  async function renameDevice(nextName) {
    setSavingName(true)

    try {
      const updatedDevice = await request(`/api/devices/${deviceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: nextName }),
      })
      setDevice(updatedDevice)
      setNotice('Device name updated.')
      return true
    } catch {
      setNotice('Could not update the device name.')
      return false
    } finally {
      setSavingName(false)
    }
  }

  async function useCurrentLocation() {
    if (!navigator.geolocation) {
      setOutdoorError('Geolocation is not available in this browser.')
      return
    }

    setSavingLocation(true)
    setOutdoorError('')

    try {
      const position = await getBrowserPosition()
      const updatedDevice = await request(`/api/devices/${deviceId}/location`, {
        method: 'PATCH',
        body: JSON.stringify({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          location_name: 'Saved outdoor location',
        }),
      })
      setDevice(updatedDevice)
      await loadOutdoorContext(updatedDevice.device_id)
      setNotice('Outdoor location saved.')
    } catch {
      setOutdoorError('Could not save location. Check browser permission and try again.')
    } finally {
      setSavingLocation(false)
    }
  }

  async function createPlugTimer(action, minutes) {
    setSavingTimer(true)
    const runAt = Date.now() + minutes * 60 * 1000

    try {
      const nextTimer = await request(`/api/timers/${deviceId}`, {
        method: 'POST',
        body: JSON.stringify({ action, run_at: runAt }),
      })
      setTimer(nextTimer)
      setNotice(`Timer set to turn ${action} in ${minutes} minutes.`)
    } catch {
      setNotice('Could not set plug timer.')
    } finally {
      setSavingTimer(false)
    }
  }

  async function cancelPlugTimer(timerId) {
    setSavingTimer(true)

    try {
      await request(`/api/timers/${deviceId}/${timerId}`, { method: 'DELETE' })
      setTimer(null)
      setNotice('Plug timer cancelled.')
    } catch {
      setNotice('Could not cancel plug timer.')
    } finally {
      setSavingTimer(false)
    }
  }

  return (
    <main className={`app-shell ${themeClass}`}>
      <Header device={device} deviceId={deviceId || 'Unpaired'} deviceName={deviceName} isOnline={Boolean(deviceId && isOnline)} />
      <Notice message={notice} onDismiss={() => setNotice('')} />

      {!device ? (
        <PairingState error={pairingError} onPair={pairDevice} />
      ) : (
        <>
          <header className="overview-header">
            <div>    
              <DeviceNameEditor name={deviceName} saving={savingName} onSave={renameDevice} />
            </div>
            <span className={`status-pill ${isOnline ? 'online' : 'offline'}`}>
              <span />
              {isOnline ? 'Connected' : 'Offline'}
            </span>
          </header>

          <section className="dashboard-grid">
            <HumidityHero reading={reading} status={humidityStatus} now={now} />
            <PlugCard
              deviceName={deviceName}
              plug={plug}
              timer={timer}
              now={now}
              savingTimer={savingTimer}
              onToggle={togglePlug}
              onReturnToAuto={returnToAuto}
              onCreateTimer={createPlugTimer}
              onCancelTimer={cancelPlugTimer}
            />
            <HistoryCard history={history} settings={settings} now={now} />
            <TargetRangeCard
              draftSettings={draftSettings}
              saving={saving}
              onChange={setDraftSettings}
              onSave={saveSettings}
            />
            <TemperatureCard history={history} />
            <EventsCard events={events} />
          </section>
          <section className="insight-grid">
            <SmartAdvisoryCard reading={reading} settings={settings} plug={plug} />
            <OutdoorContextCard
              outdoor={outdoor}
              loading={outdoorLoading}
              saving={savingLocation}
              error={outdoorError}
              onUseCurrentLocation={useCurrentLocation}
              onRefresh={() => loadOutdoorContext()}
            />
          </section>
        </>
      )}
      <Footer deviceId={deviceId || 'Unpaired'} deviceName={deviceName} isOnline={Boolean(deviceId && isOnline)} />
    </main>
  )
}

function getBrowserPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      maximumAge: 15 * 60 * 1000,
      timeout: 10_000,
    })
  })
}

function getDeviceDisplayName(device) {
  if (!device) return 'Unpaired'
  return device.name?.trim() || fallbackDeviceName(device.device_id)
}

function fallbackDeviceName(deviceId) {
  if (!deviceId) return 'HumiControl Hub'
  const suffix = deviceId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()
  return suffix ? `HumiControl ${suffix}` : 'HumiControl Hub'
}

export default App
