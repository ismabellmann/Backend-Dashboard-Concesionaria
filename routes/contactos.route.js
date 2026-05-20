'use strict'

var express = require('express');
var contactosController = require('../controllers/contactos.controller');
var router = express.Router();
const auth = require('../middlewares/auth');

router.post('/registroContacto',auth,  contactosController.registroContacto);
router.get('/getContacto', auth, contactosController.getContacto);
router.put('/updateContacto', auth, contactosController.updateContacto)
router.get('/getTodosContactos', auth, contactosController.getTodosContactos);
router.post('/registroMasivoContactos', auth, contactosController.registroMultiplesContactos)
router.delete('/deleteContacto', auth, contactosController.deleteContacto)
router.put('/updateEstadoContacto', auth, contactosController.updateEstadoContacto)

module.exports = router;

