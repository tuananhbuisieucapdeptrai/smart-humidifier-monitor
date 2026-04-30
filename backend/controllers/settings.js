import {Router} from 'express'
import {updateSettingsforDevice, getSettingsforDevice} from '../db.js'
import { evaluateRules } from '../mqtt.js'


const settingsRouter = Router()


settingsRouter.get('/:id', (req,res)=>{
    try{
        const device_id = req.params.id;
        const data = getSettingsforDevice(device_id);
        if (!data){
            return res.status(404).json({error: "No settings found for this device"});
        }

        return res.json(data);
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

settingsRouter.put('/:id', (req,res)=>{
    try {
        const device_id = req.params.id;
        const {min, max} = req.body;

        if (!Number.isFinite(Number(min)) || !Number.isFinite(Number(max)) || Number(min) >= Number(max)) {
            return res.status(400).json({error: "min and max must be numbers, and min must be below max"})
        }

        const changes = updateSettingsforDevice(device_id, min, max);
        if (changes === 0){
            return res.status(404).json({error: "No updated field for the device settings"})
        }
        evaluateRules(device_id)
        res.json({ success: true })
    }
    catch(err){
        res.status(500).json({error: err.message})
    }
})

export {settingsRouter}
