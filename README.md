# HumiControl

HumiControl is a full-stack smart humidifier dashboard built for DTAP Team 3. The project connects an IoT humidity sensor and controllable plug to a live web interface, giving users a practical way to monitor indoor air quality, define comfort thresholds, automate humidifier behavior, and manually override the system when needed.

The core idea is simple: indoor humidity should stay inside a healthy, user-defined range. The system listens to device readings through MQTT, stores the data locally, evaluates automation rules on the backend, sends plug commands back through MQTT, and streams live state changes to the browser.

## Project Demo

Watch the project walkthrough here:


https://github.com/user-attachments/assets/ec2dadb4-e911-4757-b8f2-9046db3f467f





## Mission

The mission of this project is to make a small connected device feel understandable and trustworthy for everyday use. Instead of exposing raw sensor messages, HumiControl turns humidity, temperature, device state, timers, and outdoor context into an actionable control surface.

Key goals:

- Monitor real-time indoor humidity and temperature from a paired device.
- Keep humidity inside a configurable target range.
- Automatically turn the humidifier plug on or off based on sensor readings.
- Support manual override for user control.
- Provide short duration timers for delayed plug actions.
- Persist device metadata, readings, settings, events, and timers.
- Visualize recent history so users can understand trends, not just the latest value.
- Compare indoor conditions with outdoor weather based on the device location.

## Product Concept

HumiControl is designed around a paired device flow. A device registers with the backend, receives a UUID, and can then be opened in the dashboard using that device ID. Once paired, the dashboard becomes a live control panel:

- A hero panel shows the current humidity status: good, too dry, or too humid.
- A plug control panel shows whether the humidifier is active and whether control is automatic or manual.
- A target range card lets users adjust minimum and maximum humidity thresholds.
- A 24-hour history chart shows how humidity has moved over time.
- An event list records automatic, manual, and timer-triggered plug actions.
- An outdoor context card uses browser geolocation and Open-Meteo data to compare indoor readings with external conditions.

## Tech Stack

### Frontend

- React 19 for the user interface.
- Vite 8 for development, bundling, and local preview.
- Chart.js with react-chartjs-2 for humidity and temperature visualization.
- Fetch-based API helper for backend communication.
- Server-Sent Events through `EventSource` for live browser updates.
- Browser geolocation API for saving device location.
- ESLint with React Hooks and React Refresh rules.
- React Compiler preset through `@vitejs/plugin-react` and `@rolldown/plugin-babel`.

### Backend

- Node.js with native ES modules.
- Express 5 for the REST API.
- better-sqlite3 for local relational persistence.
- MQTT.js for IoT messaging with the broker.
- dotenv for environment-based configuration.
- uuid for stable device identifiers.
- Server-Sent Events for pushing realtime updates to connected dashboards.

### External Services

- MQTT broker, defaulting to `mqtt://localhost`.
- Open-Meteo Forecast API for outdoor temperature and humidity.

## Repository Structure

```text
.
+-- backend/
|   +-- app.js                  # Express app, middleware, route mounting
|   +-- index.js                # Backend server entrypoint
|   +-- db.js                   # SQLite schema, migrations, and data access helpers
|   +-- mqtt.js                 # MQTT subscriptions, rule evaluation, plug commands
|   +-- timerScheduler.js       # Polls and fires pending plug timers
|   +-- controllers/
|   |   +-- devices.js          # Device registration, naming, location, outdoor weather
|   |   +-- sensors.js          # Current/history readings, events, plug state, SSE stream
|   |   +-- settings.js         # Humidity threshold settings
|   |   +-- timers.js           # Create, read, and cancel plug timers
|   +-- src/sse.js              # Shared SSE client registry and push helper
+-- frontend/
|   +-- src/App.jsx             # Main dashboard state, data loading, live updates
|   +-- src/components/         # Dashboard cards and UI components
|   +-- src/lib/                # API, formatting, reading normalization, demo defaults
|   +-- src/App.css             # Main visual system
|   +-- src/index.css           # Global styles
|   +-- vite.config.js          # Vite + React compiler configuration
+-- template-1.html             # Earlier static design/reference artifact
```

## Architecture

```text
Sensor device
  -> MQTT topic: sensor/{deviceId}/humidity
  -> Backend MQTT client
  -> SQLite readings table
  -> Rule engine compares humidity against saved thresholds
  -> MQTT topic: plug/{deviceId}/command
  -> Smart plug / humidifier

Browser dashboard
  -> REST API for initial dashboard snapshot
  -> SSE stream for live readings, plug commands, mode changes, and timer events
  -> User actions call REST endpoints
  -> Backend publishes MQTT commands when needed
```

The backend acts as the coordination layer. It owns persistence, device registration, rule evaluation, timers, and the bridge between browser actions and MQTT commands. The frontend stays focused on interaction, visualization, optimistic updates, and realtime display.

## Data Model

The SQLite database is created automatically on backend startup. By default it is stored at `backend/humidifier.db`, unless `DB_PATH` is configured.

Main tables:

- `devices`: registered devices, MAC addresses, display names, location, registration time, and last seen time.
- `readings`: humidity and temperature readings with timestamps.
- `settings`: per-device humidity minimum and maximum thresholds.
- `events`: plug actions and whether they were triggered by the rule engine, manual override, timer, or user action.
- `timers`: pending, cancelled, and fired delayed plug actions.

The backend also performs lightweight schema backfills for newer device columns such as `name`, `latitude`, `longitude`, and `location_updated_at`.

## MQTT Contract

The backend subscribes to:

```text
sensor/+/humidity
plug/+/status
```

Expected sensor reading payload:

```json
{
  "humidity": 48,
  "temperature": 21.5
}
```

Expected plug status payload:

```json
{
  "status": "ON"
}
```

The backend publishes plug commands to:

```text
plug/{deviceId}/command
```

Command payload:

```json
{
  "action": "ON"
}
```

Valid plug actions are `ON` and `OFF`.

## Automation Logic

Each device has a configurable humidity range. The default range is 45-65%.

- If humidity drops below `humidity_min`, the backend sends `ON`.
- If humidity rises above `humidity_max`, the backend sends `OFF`.
- If manual mode is active, automatic rule evaluation is skipped.
- Returning to auto mode immediately evaluates the latest known reading.
- Duplicate plug commands are suppressed with an in-memory `lastCommand` map.
- Manual commands and timer commands are recorded as events.

Timers are stored in SQLite and checked every 10 seconds by `timerScheduler.js`. Creating a new timer cancels any pending timer for the same device, keeping the control model simple and predictable.

## API Overview

### Devices

- `GET /api/devices` - list all registered devices.
- `GET /api/devices/:id` - get one device.
- `POST /api/devices/register` - register a device by MAC address.
- `PATCH /api/devices/:id` - update the device display name.
- `PATCH /api/devices/:id/location` - save latitude, longitude, and location label.
- `GET /api/devices/:id/outdoor` - fetch outdoor context from Open-Meteo.
- `DELETE /api/devices/:id` - delete a device and cascading related data.

### Sensors and Plug

- `GET /api/sensors/current/:id` - latest reading.
- `GET /api/sensors/history/:id?hours=24` - historical readings.
- `GET /api/sensors/events/:id?limit=10` - recent plug events.
- `GET /api/sensors/plug/:id` - current plug command state and mode.
- `POST /api/sensors/plug/:id` - send manual `ON` or `OFF`.
- `POST /api/sensors/plug/:id/auto` - return the device to automatic control.
- `GET /api/sensors/stream` - SSE stream for live dashboard updates.

### Settings

- `GET /api/settings/:id` - get humidity thresholds.
- `PUT /api/settings/:id` - update thresholds with `{ "min": 45, "max": 65 }`.

### Timers

- `GET /api/timers/:id` - get the active timer for a device.
- `POST /api/timers/:id` - create a future timer with `{ "action": "OFF", "run_at": 1760000000000 }`.
- `DELETE /api/timers/:id/:timerId` - cancel a pending timer.

## Realtime Events

The browser connects to `GET /api/sensors/stream` using `EventSource`. The backend broadcasts JSON messages for:

- `reading`
- `plug_status`
- `plug_command`
- `automation_mode`
- `timer_created`
- `timer_cancelled`
- `timer_fired`

This avoids constant polling while keeping the dashboard responsive when physical readings, backend automation, or user actions change the device state.

## Getting Started

### Requirements

- Node.js 20 or newer is recommended.
- npm.
- An MQTT broker. A local Mosquitto broker works well for development.

### Backend Setup

```bash
cd backend
npm install
npm start
```

Default backend URL:

```text
http://localhost:3001
```

Backend environment variables:

```env
PORT=3001
MQTT_URL=mqtt://localhost
DB_PATH=./humidifier.db
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Default Vite URL:

```text
http://localhost:5173
```

Frontend environment variable:

```env
VITE_API_BASE_URL=http://localhost:3001/
```

## Local Development Flow

1. Start an MQTT broker.
2. Start the backend from `backend/`.
3. Start the frontend from `frontend/`.
4. Register a device through the API.
5. Open the dashboard with `?device={device_id}`.
6. Publish MQTT sensor readings to see the dashboard update in realtime.

Example device registration:

```bash
curl -X POST http://localhost:3001/api/devices/register \
  -H "Content-Type: application/json" \
  -d '{"mac_address":"AA:BB:CC:DD:EE:01","name":"Bedroom Humidifier"}'
```

Example sensor reading:

```bash
mosquitto_pub -h localhost \
  -t sensor/{deviceId}/humidity \
  -m '{"humidity":42,"temperature":21.4}'
```

Example plug status:

```bash
mosquitto_pub -h localhost \
  -t plug/{deviceId}/status \
  -m '{"status":"ON"}'
```

## Available Scripts

Backend:

```bash
npm start
```

Frontend:

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## Technical Choices

- Separate frontend and backend packages keep the UI and device/API layer independently runnable.
- SQLite was chosen for lightweight persistence without requiring a separate database server.
- MQTT is a natural fit for IoT-style publish/subscribe messaging between sensors, plugs, and backend logic.
- Server-Sent Events provide a simple one-way realtime channel from backend to browser without introducing WebSocket complexity.
- Express route modules separate device, sensor, settings, and timer concerns.
- The rule engine lives near the MQTT integration so backend automation can respond immediately when new readings arrive.
- The dashboard performs optimistic UI updates for plug commands and settings, then shows notices if backend confirmation fails.
- Open-Meteo provides outdoor context without requiring an API key, keeping setup lightweight.

## Current Limitations and Future Improvements

- Manual override and last known plug command are currently stored in memory, so they reset when the backend restarts.
- There is no authentication layer yet; device IDs act as the dashboard access key.
- Automated tests are not yet implemented.
- MQTT payload validation is intentionally lightweight and could be hardened.
- The timer scheduler uses polling every 10 seconds; a priority queue or job scheduler could be added later.
- Multi-device dashboard switching could be expanded beyond URL/localStorage pairing.
- Deployment configuration is not included yet.

## Project Status

This project is an active DTAP Team 3 prototype for a smart humidifier control system. It already demonstrates the main end-to-end concept: device registration, MQTT sensor ingestion, live dashboard updates, threshold-based automation, manual control, timers, persistence, and outdoor context.
