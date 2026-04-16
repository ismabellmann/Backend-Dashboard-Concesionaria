'use strict'

var express = require('express');
var vehiculosController = require('../controllers/vehiculos.controller');
var router = express.Router();
const auth = require('../middlewares/auth');

router.post('/registroVehiculo', vehiculosController.registroVehiculo);
router.get('/getAuto', auth, vehiculosController.getAuto);
router.put('/updateAuto', vehiculosController.updateAuto)
router.get('/getTodosAutos', auth, vehiculosController.getTodosAutos);



module.exports = router;