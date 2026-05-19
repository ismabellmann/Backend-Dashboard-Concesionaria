"use strict";

var pool = require("../services/postgresconfig.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const conexionMail = require("../services/nodemailer.service");

var controller = {
  registerUser: async function (req, res) {
    const { email, clave, nombre_completo, telefono } = req.body;

    try {
      if (!email || !clave || !nombre_completo || !telefono) {
        return res
          .status(400)
          .json({ message: "Todos los campos son requeridos" });
      }

      const usuarioExistente = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email],
      );
      if (usuarioExistente.rows.length > 0) {
        return res.status(400).json({ message: "El usuario ya existe" });
      }
      
      const largoClaveHash = 14;
      const claveHash = await bcrypt.hash(clave, largoClaveHash);

      const nuevoUsuario = await pool.query(
        "INSERT INTO users (email, clave, nombre_completo, telefono) VALUES ($1, $2, $3, $4) RETURNING *",
        [email, claveHash, nombre_completo, telefono],
      );

      const token = jwt.sign(
        { id: nuevoUsuario.rows[0].id_usuarios },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN },
      );

      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000,
      });

      return res.status(201).json({
        message: "Usuario registrado exitosamente",
        user: {
          id: nuevoUsuario.rows[0].id,
          nombre: nuevoUsuario.rows[0].nombre,
          email: nuevoUsuario.rows[0].email,
        },
      });
    } catch (error) {
      console.error("Error en registerUser:", error);
      return res.status(500).json({ message: "Error interno del servidor" });
    }
  },

  logUser: async function (req, res) {
    const { email, clave } = req.body;

    if (!email || !clave) {
      return res.status(400).json({ message: "Email y clave son requeridos" });
    }

    try {
      const usuario = await pool.query("SELECT * FROM users WHERE email = $1", [
        email,
      ]);
      if (usuario.rows.length === 0) {
        return res.status(400).json({ message: "Usuario no encontrado" });
      } else {
        const claveValidada = await bcrypt.compare(
          clave,
          usuario.rows[0].clave,
        );
        if (!claveValidada) {
          return res.status(400).json({ message: "Clave incorrecta" });
        }

        const token = jwt.sign(
          { id: usuario.rows[0].id_usuarios },
          process.env.JWT_SECRET,
          { expiresIn: process.env.JWT_EXPIRES_IN },
        );

        res.cookie("token", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 24 * 60 * 60 * 1000,
        });
        return res.json({
          message: "Login exitoso",
          user: {
            id: usuario.rows[0].id,
            nombre: usuario.rows[0].nombre,
            email: usuario.rows[0].email,
            token: token,
          },
        });
      }
    } catch (error) {
      console.error("Error en logUser:", error);
      return res.status(500).json({ message: "Error interno del servidor" });
    }
  },

  getUser: async function (req, res) {
    const userId = req.usuario.id;

    try {
      const usuario = await pool.query(
        "SELECT id_usuarios, email, nombre_completo, nombre_concesionaria, telefono FROM users WHERE id_usuarios = $1",
        [userId],
      );
      if (usuario.rows.length === 0) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }
      return res.json({ user: usuario.rows[0] });
    } catch (error) {
      console.error("Error en getUser:", error);
      return res.status(500).json({ message: "Error interno del servidor" });
    }
  },

  updateUser: async function (req, res) {
    const userId = req.usuario.id;
    const { nombre_completo, telefono, nombre_concesionaria } = req.body;

    try {
      const usuario = await pool.query(
        "SELECT id_usuarios FROM users WHERE id_usuarios = $1",
        [userId],
      );
      if (usuario.rows.length === 0) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      await pool.query(
        "UPDATE users SET nombre_completo = $1, telefono = $2, nombre_concesionaria = $3 WHERE id_usuarios = $4",
        [nombre_completo, telefono, nombre_concesionaria, userId],
      );

      return res.json({ message: "Usuario actualizado exitosamente" });
    } catch (error) {
      console.error("Error en updateUser:", error);
      return res.status(500).json({ message: "Error interno del servidor" });
    }
  },

  cambioPass: async function (req, res) {
    const userId = req.usuario.id;
    const { clave_actual, clave_nueva } = req.body;

    if (!clave_actual || !clave_nueva) {
      return res.status(400).json({ message: "Clave actual y nueva clave son requeridas" });
    }

    try {
      const usuario = await pool.query(
        "SELECT id_usuarios, clave FROM users WHERE id_usuarios = $1",
        [userId],
      );
      if (usuario.rows.length === 0) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      const claveValida = await bcrypt.compare(clave_actual, usuario.rows[0].clave);
      if (!claveValida) {
        return res.status(400).json({ message: "Clave actual incorrecta" });
      }

      const largoClaveHash = 14;
      const claveHash = await bcrypt.hash(clave_nueva, largoClaveHash);

      await pool.query(
        "UPDATE users SET clave = $1 WHERE id_usuarios = $2",
        [claveHash, userId],
      );

      return res.json({ message: "Contraseña actualizada exitosamente" });
    } catch (error) {
      console.error("Error en cambioPass:", error);
      return res.status(500).json({ message: "Error interno del servidor" });
    }
  },
};

module.exports = controller;
