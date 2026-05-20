'use strict'

var express = require('express');
var vehiculosController = require('../controllers/vehiculos.controller');
var router = express.Router();
const auth = require('../middlewares/auth');

router.post('/registroVehiculo',auth,  vehiculosController.registroVehiculo);
router.get('/getAuto', auth, vehiculosController.getAuto);
router.put('/actualizoVehiculo', auth, vehiculosController.updateAuto)
router.get('/getTodosAutos', auth, vehiculosController.getTodosAutos);
//router.put('/valorDolar', auth, vehiculosController.valorDolar)
router.post('/regisroMasivoAutos', auth, vehiculosController.registroMultiplesVehiculos)
router.post('/vehiculo/imagenes', auth, vehiculosController.uploadImagenes);
router.get('/vehiculo/:id/imagenes', auth, vehiculosController.getImagenes);
router.delete('/vehiculo/:id_vehiculo/imagenes/:id_foto', auth, vehiculosController.deleteImagen);
router.post('/vehiculo/:id_vehiculo/imagenes/delete-multiple', auth, vehiculosController.deleteMultipleImagenes);
router.put('/vehiculo/:id_vehiculo/imagenes/:id_foto/default', auth, vehiculosController.setDefaultImagen);
router.put('/eliminarVehiculo', auth, vehiculosController.deleteVehiculo);
router.get('/getMovVehiculo', auth, vehiculosController.getMovVehiculo);
router.put('/venderVehiculo', auth, vehiculosController.venderVehiculo);

module.exports = router;