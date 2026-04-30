import "dotenv/config"
import Database from 'better-sqlite3'

const dbPath = process.env.DB_PATH || './humidifier.db'
console.log('DB_PATH is:', dbPath)
const db = new Database(dbPath);
db.pragma('foreign_keys = ON')

db.exec(`
    -- master table, everything references this
    CREATE TABLE IF NOT EXISTS devices (
      device_id TEXT PRIMARY KEY,    
      mac_address TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      location_name TEXT,
      latitude REAL,
      longitude REAL,
      location_updated_at INTEGER,
      registered_at INTEGER NOT NULL,
      last_seen_at INTEGER           -- update this on every reading received
    );
  
    CREATE TABLE IF NOT EXISTS readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      humidity REAL NOT NULL,
      temperature REAL,
      recorded_at INTEGER NOT NULL,
      FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE
    );
  
    CREATE TABLE IF NOT EXISTS settings (
      device_id TEXT PRIMARY KEY,
      humidity_min REAL DEFAULT 45,
      humidity_max REAL DEFAULT 65,
      FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE
    );
  
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      action TEXT NOT NULL,
      triggered_by TEXT NOT NULL,
      happened_at INTEGER NOT NULL,
      FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS timers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      action TEXT NOT NULL,
      run_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      fired_at INTEGER,
      cancelled_at INTEGER,
      FOREIGN KEY (device_id) REFERENCES devices(device_id) ON DELETE CASCADE
    );
`)

const deviceColumns = db.pragma('table_info(devices)').map((column) => column.name)
if (!deviceColumns.includes('name')) {
  db.exec('ALTER TABLE devices ADD COLUMN name TEXT')
}
if (!deviceColumns.includes('location_name')) {
  db.exec('ALTER TABLE devices ADD COLUMN location_name TEXT')
}
if (!deviceColumns.includes('latitude')) {
  db.exec('ALTER TABLE devices ADD COLUMN latitude REAL')
}
if (!deviceColumns.includes('longitude')) {
  db.exec('ALTER TABLE devices ADD COLUMN longitude REAL')
}
if (!deviceColumns.includes('location_updated_at')) {
  db.exec('ALTER TABLE devices ADD COLUMN location_updated_at INTEGER')
}

function getDefaultDeviceName(device_id, mac_address = '') {
  const suffix = (mac_address || device_id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()
  return suffix ? `HumiControl ${suffix}` : 'HumiControl Hub'
}

const devicesWithoutName = db.prepare(`
  SELECT device_id, mac_address
  FROM devices
  WHERE name IS NULL OR TRIM(name) = ''
`).all()
const backfillDeviceNameStmt = db.prepare('UPDATE devices SET name = ? WHERE device_id = ?')
for (const device of devicesWithoutName) {
  backfillDeviceNameStmt.run(getDefaultDeviceName(device.device_id, device.mac_address), device.device_id)
}



/*<---    METHODS TO WORK WITH DEVICES TABLE    --->*/
const registerDeviceStmt = db.prepare(
    `INSERT OR IGNORE INTO devices (device_id, mac_address, name, registered_at, last_seen_at) VALUES (?, ?, ?, ?, ?)`
);
function registerDevice(device){
    const name = device.name || getDefaultDeviceName(device.device_id, device.mac_address)
    registerDeviceStmt.run(device.device_id, device.mac_address, name, device.registered_at, device.last_seen_at);
    const savedDevice = getDeviceByMac(device.mac_address)
    createSettingsforDevice(savedDevice.device_id, 45, 65)
    return savedDevice
}

const updateLastSeenStmt = db.prepare(
    `UPDATE devices 
     SET last_seen_at = ? 
     WHERE device_id = ?
`);
function updateLastSeen(device_id) {
    updateLastSeenStmt.run(Date.now(), device_id);
}

const getDevicesStmt = db.prepare(
    'SELECT * FROM devices ORDER BY registered_at ASC'
  )  
function getDevices() {
    return getDevicesStmt.all()
}

const getDeviceStmt = db.prepare(
    'SELECT * FROM devices WHERE device_id = ?'
)
function getDevice(device_id) {
    return getDeviceStmt.get(device_id)
}

const getDeviceByMacStmt = db.prepare(
    'SELECT * FROM devices WHERE mac_address = ?'
)
function getDeviceByMac(mac_address) {
    return getDeviceByMacStmt.get(mac_address)
}

const updateDeviceNameStmt = db.prepare(`
    UPDATE devices
    SET name = ?
    WHERE device_id = ?
`)
function updateDeviceName(device_id, name) {
    const result = updateDeviceNameStmt.run(name, device_id)
    if (result.changes === 0) return null
    return getDevice(device_id)
}

const updateDeviceLocationStmt = db.prepare(`
    UPDATE devices
    SET location_name = ?, latitude = ?, longitude = ?, location_updated_at = ?
    WHERE device_id = ?
`)
function updateDeviceLocation(device_id, location) {
    const result = updateDeviceLocationStmt.run(
      location.location_name,
      location.latitude,
      location.longitude,
      Date.now(),
      device_id
    )
    if (result.changes === 0) return null
    return getDevice(device_id)
}

const deleteDeviceStmt = db.prepare(`
    DELETE 
    FROM devices
    WHERE device_id = ?
`);
function deleteDevice(device_id){
    const result = deleteDeviceStmt.run(device_id);
    return result.changes;
};



/*<---    METHODS TO WORK WITH READINGS TABLE   --->*/  
/// Method to push data into a device in the database
const insertReadingStmt = db.prepare(
  'INSERT INTO readings (device_id, humidity, temperature, recorded_at) VALUES (?,?,?,?)'
);
function insertReading(deviceId, humidity, temperature) {
    insertReadingStmt.run(deviceId, humidity, temperature, Date.now());
};


/// Method to get the record for a device
const getHistoryStmt = db.prepare(`
  SELECT humidity, temperature, recorded_at 
  FROM readings 
  WHERE device_id = ? AND recorded_at > ?
  ORDER BY recorded_at ASC
`);
function getHistory(deviceId, hours = 24) {
    const since = Date.now() - (hours * 60 * 60 * 1000);
    return getHistoryStmt.all(deviceId, since);
};


const getCurrentStmt = db.prepare(`
  SELECT * FROM readings 
  WHERE device_id = ? 
  ORDER BY recorded_at DESC 
  LIMIT 1
`)

function getCurrent(deviceId){
  return getCurrentStmt.get(deviceId);
}



/*<---     METHODS TO WORK WITH SETTINGS TABLE      --->*/
const createSettingsforDeviceStmt = db.prepare(`
    INSERT OR IGNORE INTO settings (device_id, humidity_min, humidity_max) VALUES (?, ?, ?)  
`)
function createSettingsforDevice(device_id, min ,max){
    createSettingsforDeviceStmt.run(device_id, min, max);
};
  
const updateSettingsforDeviceStmt = db.prepare(`
    UPDATE settings
    SET humidity_min = ?, humidity_max = ?
    WHERE device_id = ?
`)
function updateSettingsforDevice(device_id, min, max){
    const result = updateSettingsforDeviceStmt.run(min, max, device_id);
    return result.changes  
}

const getSettingsforDeviceStmt = db.prepare(`
       SELECT *
       FROM settings
       WHERE device_id = ? 
`);
function getSettingsforDevice(device_id){
    return getSettingsforDeviceStmt.get(device_id);
}


/*<---      METHODS TO WORK WITH EVENTS TABLE       --->*/
const insertEventStmt = db.prepare(`
  INSERT INTO events (device_id, action, triggered_by, happened_at)
  VALUES (?, ?, ?, ?)
`)

function insertEvent(device_id, action, triggered_by) {
  insertEventStmt.run(device_id, action, triggered_by, Date.now())
}

const getEventsStmt = db.prepare(`
  SELECT action, triggered_by, happened_at
  FROM events
  WHERE device_id = ?
  ORDER BY happened_at DESC
  LIMIT ?
`)

function getEvents(device_id, limit = 10) {
  return getEventsStmt.all(device_id, limit)
}

/*<---      METHODS TO WORK WITH TIMERS TABLE       --->*/
const getActiveTimerStmt = db.prepare(`
  SELECT *
  FROM timers
  WHERE device_id = ? AND status = 'pending'
  ORDER BY run_at ASC
  LIMIT 1
`)

function getActiveTimer(device_id) {
  return getActiveTimerStmt.get(device_id) || null
}

const cancelPendingTimersStmt = db.prepare(`
  UPDATE timers
  SET status = 'cancelled', cancelled_at = ?
  WHERE device_id = ? AND status = 'pending'
`)

function cancelPendingTimers(device_id) {
  return cancelPendingTimersStmt.run(Date.now(), device_id).changes
}

const insertTimerStmt = db.prepare(`
  INSERT INTO timers (device_id, action, run_at, status, created_at)
  VALUES (?, ?, ?, 'pending', ?)
`)

function createTimer(device_id, action, run_at) {
  cancelPendingTimers(device_id)
  const result = insertTimerStmt.run(device_id, action, run_at, Date.now())
  return getTimer(result.lastInsertRowid)
}

const getTimerStmt = db.prepare(`
  SELECT *
  FROM timers
  WHERE id = ?
`)

function getTimer(id) {
  return getTimerStmt.get(id) || null
}

const cancelTimerStmt = db.prepare(`
  UPDATE timers
  SET status = 'cancelled', cancelled_at = ?
  WHERE id = ? AND device_id = ? AND status = 'pending'
`)

function cancelTimer(device_id, id) {
  const result = cancelTimerStmt.run(Date.now(), id, device_id)
  return result.changes
}

const getDueTimersStmt = db.prepare(`
  SELECT *
  FROM timers
  WHERE status = 'pending' AND run_at <= ?
  ORDER BY run_at ASC
`)

function getDueTimers(now = Date.now()) {
  return getDueTimersStmt.all(now)
}

const markTimerFiredStmt = db.prepare(`
  UPDATE timers
  SET status = 'fired', fired_at = ?
  WHERE id = ? AND status = 'pending'
`)

function markTimerFired(id) {
  return markTimerFiredStmt.run(Date.now(), id).changes
}

export {registerDevice, updateLastSeen, getDevices, getDevice, updateDeviceName, updateDeviceLocation, deleteDevice, insertReading, getHistory, getCurrent, createSettingsforDevice, updateSettingsforDevice, getSettingsforDevice, insertEvent, getEvents, getActiveTimer, createTimer, cancelTimer, getDueTimers, markTimerFired}
