'use strict'

var express = require('express');
var notasController = require('../controllers/notas.controller');
var router = express.Router();
const auth = require('../middlewares/auth');

router.post('/registroNota', auth, notasController.registroNota);
router.get('/getNota', auth, notasController.getNota);
router.get('/getTodasNotas', auth, notasController.getTodasNotas);
router.put('/updateNota', auth, notasController.updateNota);
router.delete('/deleteNota', auth, notasController.deleteNota);
router.get('/getNotasByVehiculo', auth, notasController.getNotasByVehiculo);
router.get('/getNotasByContacto', auth, notasController.getNotasByContacto);
router.get('/getNotasAgregadas', auth, notasController.getNotasAgregadas);
router.post('/addNotaAgregada', auth, notasController.addNotaAgregada);
router.put('/updateNotasAgregadas', auth, notasController.updateNotasAgregadas);
router.get('/getMovNotas', auth, notasController.getMovNotas);

module.exports = router;
