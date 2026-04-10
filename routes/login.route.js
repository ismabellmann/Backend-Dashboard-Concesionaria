'use strict'

var express = require('express');
var usersController = require('../controllers/login.controller');
var router = express.Router();
const auth = require('../middlewares/auth');

router.post('/createUser', usersController.registerUser);
 router.post('/logUser', usersController.logUser);
// router.post('/verifyPass', auth, usersController.verifyPassword)
// router.post('/logout', auth, usersController.logoutUser);
// router.get('/user', auth, usersController.getUser);
// router.delete('/deleteUser', usersController.deleteUser);
// router.put('/updateUser', usersController.updateUser)
// router.put('/cambioPass', auth,usersController.cambioPass)
// router.put('/cambioEmail', auth, usersController.cambioMail)
// router.post('/olvidoPass', usersController.olvidoPass)
// router.get('/desactivoUser', usersController.desactivoUser)
// router.put('/cambioColor', auth, usersController.cambioColor)
module.exports = router;