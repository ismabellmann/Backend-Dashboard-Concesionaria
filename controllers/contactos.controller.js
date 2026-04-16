"use strict";

var pool = require("../services/postgresconfig.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const conexionMail = require("../services/nodemailer.service");

var controller = {

    registroContacto: async function (req, res) {
        const { nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto  } = req.body;
        const id_usuario = req.usuario.id;


        console.log(req.usuario);
        try {
            const result = await pool.query(
                `INSERT INTO contactos (nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto, id_usuario) 
                VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
                [nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto, id_usuario]
            );
            res.status(201).json(result.rows[0]);
        } catch (error) {
            console.error("Error al registrar el contacto:", error);
            res.status(500).json({ message: "Error al registrar el contacto" });
        }
    },

    getContacto: async function (req, res) {
        const { id_contacto } = req.query;
        const id_usuario = req.usuario.id;
        try {
            const result = await pool.query("SELECT * FROM contactos WHERE id_contacto = $1 and id_usuario = $2", [id_contacto, id_usuario]);
            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Contacto no encontrado" });
            }
            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("Error al obtener el contacto:", error);
            res.status(500).json({ message: "Error al obtener el contacto" });
        }
    },

    updateContacto: async function (req, res) {
        const { id_contacto, nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto } = req.body;
        const id_usuario = req.usuario.id;

        try {
            const result = await pool.query(
                `UPDATE contactos SET nombre_completo = $1, email = $2, telefono = $3, cuil = $4, fecha_nac = $5, estado_contacto = $6 WHERE id_contacto = $7 and id_usuario = $8 RETURNING *`,
                [nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto, id_contacto, id_usuario]
            );
            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Contacto no encontrado" });
            }
            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("Error al actualizar el contacto:", error);
            res.status(500).json({ message: "Error al actualizar el contacto" });
        }
    },

    getTodosContactos: async function (req, res) {
        const id_usuario = req.usuario.id;
        try {
            const result = await pool.query("SELECT * FROM contactos WHERE id_usuario = $1", [id_usuario]);
            res.status(200).json(result.rows);
        } catch (error) {
            console.error("Error al obtener los contactos:", error);
            res.status(500).json({ message: "Error al obtener los contactos" });
        }
    }
};

module.exports = controller;