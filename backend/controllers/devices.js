import {Router} from 'express'
import { v4 as uuidv4 } from 'uuid'
import { registerDevice, getDevices, getDevice, updateDeviceName, updateDeviceLocation, deleteDevice } from '../db.js'


const devicesRouter = Router()

devicesRouter.get('/', (req, res)=>{
    try{
        const result = getDevices()
        return res.json(result)
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

devicesRouter.get('/:id/outdoor', async (req, res)=>{
    try{
        const device = getDevice(req.params.id)
        if (!device) {
            return res.status(404).json({ error: 'device not found' })
        }

        if (!Number.isFinite(Number(device.latitude)) || !Number.isFinite(Number(device.longitude))) {
            return res.status(404).json({ error: 'device location not set' })
        }

        const outdoor = await getOutdoorContext(device)
        return res.json(outdoor)
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

devicesRouter.get('/:id', (req, res)=>{
    try{
        const result = getDevice(req.params.id)
        if (!result) {
            return res.status(404).json({ error: 'device not found' })
        }
        return res.json(result)
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

devicesRouter.patch('/:id', (req, res)=>{
    try{
        const name = String(req.body?.name || '').trim()

        if (!name) {
            return res.status(400).json({ error: 'name is required' })
        }

        if (name.length > 48) {
            return res.status(400).json({ error: 'name must be 48 characters or fewer' })
        }

        const result = updateDeviceName(req.params.id, name)

        if (!result) {
            return res.status(404).json({ error: 'device not found' })
        }

        return res.json(result)
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

devicesRouter.patch('/:id/location', (req, res)=>{
    try{
        const latitude = Number(req.body?.latitude)
        const longitude = Number(req.body?.longitude)
        const location_name = String(req.body?.location_name || 'Saved outdoor location').trim().slice(0, 80)

        if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
            return res.status(400).json({ error: 'latitude must be between -90 and 90' })
        }

        if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            return res.status(400).json({ error: 'longitude must be between -180 and 180' })
        }

        const result = updateDeviceLocation(req.params.id, { latitude, longitude, location_name })

        if (!result) {
            return res.status(404).json({ error: 'device not found' })
        }

        return res.json(result)
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})


devicesRouter.post('/register', (req, res)=>{
    try{
        const {mac_address}  = req.body;
        if (!mac_address) {
            return res.status(400).json({ error: 'mac_address is required' })
        }
        const device = {
            device_id: uuidv4(),   
            mac_address,
            name: req.body.name,
            registered_at: Date.now(),
            last_seen_at: Date.now()
        }
        const savedDevice = registerDevice(device);
        
        res.json({device_id: savedDevice.device_id, name: savedDevice.name})
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})


devicesRouter.delete('/:id', (req, res)=>{
    try{
        const device_id = req.params.id
        const changes = deleteDevice(device_id)

        if (changes === 0) {
            return res.status(404).json({ error: 'device not found' })
        }

    res.json({ success: true })
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

export {devicesRouter}

async function getOutdoorContext(device) {
    const params = new URLSearchParams({
        latitude: String(device.latitude),
        longitude: String(device.longitude),
        current: 'temperature_2m,relative_humidity_2m',
        timezone: 'auto',
    })
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)

    if (!response.ok) {
        throw new Error('Could not load outdoor weather')
    }

    const data = await response.json()
    return {
        location_name: device.location_name || 'Saved outdoor location',
        latitude: device.latitude,
        longitude: device.longitude,
        temperature: data.current?.temperature_2m ?? null,
        humidity: data.current?.relative_humidity_2m ?? null,
        time: data.current?.time,
        timezone: data.timezone,
        updated_at: Date.now(),
    }
}
