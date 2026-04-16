'use strict'

var express = require('express');
var vehiculosController = require('../controllers/vehiculos.controller');
var router = express.Router();
const auth = require('../middlewares/auth');

router.post('/registroVehiculo',auth,  vehiculosController.registroVehiculo);
router.get('/getAuto', auth, vehiculosController.getAuto);
router.put('/actualizoVehiculo', auth, vehiculosController.updateAuto)
router.get('/getTodosAutos', auth, vehiculosController.getTodosAutos);



module.exports = router;