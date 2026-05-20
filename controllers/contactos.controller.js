"use strict";

var pool = require("../services/postgresconfig.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { ConexionMail: conexionMail } = require("../services/nodemailer.service");
const { normalizeDate } = require("../utils/date");

var controller = {
  registroContacto: async function (req, res) {
    const {
      nombre_completo,
      email,
      telefono,
      cuil,
      fecha_nac,
      estado_contacto,
      intencion,
    } = req.body;
    const id_usuario = req.usuario.id;

    console.log(req.usuario);
    try {
      const result = await pool.query(
        `INSERT INTO contactos (nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto, id_usuario, intencion)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [
          nombre_completo,
          email,
          telefono,
          cuil,
          normalizeDate(fecha_nac),
          estado_contacto,
          id_usuario,
          intencion,
        ],
      );
      res.status(201).json(result.rows[0]);

      const transporter = conexionMail();
      const mailOptions = {
        from: process.env.SMTP_USERNAME,
        to: email,
        subject: "Registro Exitoso - Concesionaria",
        text: `Hola ${nombre_completo},\n\nTu registro en nuestro sistema se ha completado exitosamente.\n\nDatos registrados:\n- Nombre: ${nombre_completo}\n- Email: ${email}\n- Teléfono: ${telefono}\n- CUIL: ${cuil}\n\nGracias por contactarnos.\n\nSaludos,\nEl equipo de la Concesionaria`,
      };
      transporter.sendMail(mailOptions).catch((err) =>
        console.error("Error al enviar email de confirmación:", err)
      );
    } catch (error) {
      console.error("Error al registrar el contacto:", error);
      res.status(500).json({ message: "Error al registrar el contacto" });
    }
  },

  getContacto: async function (req, res) {
    const { id_contacto } = req.query;
    const id_usuario = req.usuario.id;
    try {
      const result = await pool.query(
        "SELECT * FROM contactos WHERE id_contacto = $1 and id_usuario = $2",
        [id_contacto, id_usuario],
      );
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
    const {
      id_contacto,
      nombre_completo,
      email,
      telefono,
      cuil,
      fecha_nac,
      estado_contacto,
      intencion,
    } = req.body;
    const id_usuario = req.usuario.id;

    try {
      const result = await pool.query(
        `UPDATE contactos SET nombre_completo = $1, email = $2, telefono = $3, cuil = $4, fecha_nac = $5, estado_contacto = $6, intencion = $9 WHERE id_contacto = $7 and id_usuario = $8  RETURNING *`,
        [
          nombre_completo,
          email,
          telefono,
          cuil,
          normalizeDate(fecha_nac),
          estado_contacto,
          id_contacto,
          id_usuario,
          intencion,
        ],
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
      const result = await pool.query(
        "SELECT * FROM contactos WHERE id_usuario = $1",
        [id_usuario],
      );
      res.status(200).json(result.rows);
    } catch (error) {
      console.error("Error al obtener los contactos:", error);
      res.status(500).json({ message: "Error al obtener los contactos" });
    }
  },

  registroMultiplesContactos: async function (req, res) {
    const { contactos } = req.body;
    if (!contactos || !Array.isArray(contactos) || contactos.length === 0) {
      return res
        .status(400)
        .json({ message: "Se requiere un array de contactos" });
    }
    try {
      const inserted = [];
      const errors = [];
      for (let i = 0; i < contactos.length; i++) {
        const c = contactos[i];
        const {
          nombre_completo,
          email,
          telefono,
          cuil,
          fecha_nac,
          intencion,
        } = c;
        try {
          if (cuil) {
            const existing = await pool.query(
              "SELECT id_contacto FROM contactos WHERE cuil = $1 AND id_usuario = $2 LIMIT 1",
              [cuil, req.usuario.id]
            );
            if (existing.rows.length > 0) {
              errors.push({ index: i, error: `El CUIL ${cuil} ya existe (contacto duplicado)` });
              continue;
            }
          }
          const result = await pool.query(
            `INSERT INTO contactos (nombre_completo, email, telefono, cuil, fecha_nac, intencion, id_usuario)
                        VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [
              nombre_completo,
              email,
              telefono,
              cuil,
               normalizeDate(fecha_nac),
               intencion || "ninguna",
              req.usuario.id,
            ],
          );
          inserted.push(result.rows[0]);
        } catch (err) {
          errors.push({ index: i, error: err.message });
        }
      }
      res.status(201).json({ inserted, errors });
    } catch (error) {
      console.error("Error al registrar múltiples contactos:", error);
      res
        .status(500)
        .json({ message: "Error al registrar múltiples contactos" });
    }
  },

  deleteContacto: async function (req, res) {
    const { id_contacto } = req.query;
    const id_usuario = req.usuario.id;

    try {
      const result = await pool.query(
        "DELETE FROM contactos WHERE id_contacto = $1 AND id_usuario = $2 RETURNING *",
        [id_contacto, id_usuario]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Contacto no encontrado" });
      }

      res.status(200).json({ message: "Contacto eliminado exitosamente" });
    } catch (error) {
      console.error("Error al eliminar el contacto:", error);
      if (error.code === '23503') {
        return res.status(409).json({ message: "No se puede eliminar el contacto porque tiene vehículos asociados" });
      }
      res.status(500).json({ message: "Error al eliminar el contacto" });
    }
  },

  updateEstadoContacto: async function (req, res) {
    const { id_contacto, estado_contacto } = req.body;
    const id_usuario = req.usuario.id;

    try {
      const result = await pool.query(
        `UPDATE contactos SET estado_contacto = $1 WHERE id_contacto = $2 AND id_usuario = $3 RETURNING *`,
        [estado_contacto, id_contacto, id_usuario]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Contacto no encontrado" });
      }
      res.status(200).json(result.rows[0]);
    } catch (error) {
      console.error("Error al actualizar el estado del contacto:", error);
      res.status(500).json({ message: "Error al actualizar el estado del contacto" });
    }
  },
};

module.exports = controller;
