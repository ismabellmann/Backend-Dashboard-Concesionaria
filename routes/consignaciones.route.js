"use strict";

var express = require("express");
var consignacionesController = require("../controllers/consignaciones.controller");
var router = express.Router();
const auth = require("../middlewares/auth");

router.post(
  "/establezcoconsignacion",
  auth,
  consignacionesController.establezoConsignacion,
);
router.get(
  "/buscoconsignaciones",
  auth,
  consignacionesController.buscoConsignaciones,
);
module.exports = router;
