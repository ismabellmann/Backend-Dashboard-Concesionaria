"use strict";

var pool = require("../services/postgresconfig.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const conexionMail = require("../services/nodemailer.service");

var controller = {

    registroVehiculo: async function (req, res) {
        const { id_contacto, fabricante, modelo, color, tipo_caja, precio_info, precio_vidriera, precio_cliente, patente, tipo_combustible, tipo_consecion, kilometros } = req.body;

        try {
            const result = await pool.query(
                `INSERT INTO vehiculos (id_contacto, fabricante, modelo, color, tipo_caja, precio_info, precio_vidriera, precio_cliente, patente, tipo_combustible, tipo_consecion, kilometros, id_usuario) 
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
                [id_contacto, fabricante, modelo, color, tipo_caja, precio_info, precio_vidriera, precio_cliente, patente, tipo_combustible, tipo_consecion, kilometros, req.usuario.id]
            );
            res.status(201).json(result.rows[0]);
        } catch (error) {
            console.error("Error al registrar el vehículo:", error);
            res.status(500).json({ message: "Error al registrar el vehículo" });
        }
    },

    getAuto: async function (req, res) {
        const { id } = req.query;
        try {
            const result = await pool.query("SELECT * FROM vehiculos WHERE id_vehiculo = $1 and id_usuario = $2", [id, req.usuario.id]);
            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Vehículo no encontrado" });
            }
            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("Error al obtener el vehículo:", error);
            res.status(500).json({ message: "Error al obtener el vehículo" });
        }
    },
    updateAuto: async function (req, res) {},
    getTodosAutos: async function (req, res) {
        try {
            const result = await pool.query("SELECT * FROM vehiculos where id_usuario = $1", [req.usuario.id]);
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("Error al obtener los vehículos:", error);
            res.status(500).json({ message: "Error al obtener los vehículos" });
        }
    },

    };

module.exports = controller;
