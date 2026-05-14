"use strict";

var pool = require("../services/postgresconfig.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, "../uploads/vehiculos");
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, res, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(res.originalname);
    cb(null, "vehiculo-" + req.body.id_vehiculo + "-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 20, // Max 20 files
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Solo se permiten archivos JPG, JPEG y PNG"));
    }
  },
});

var controller = {
  registroVehiculo: async function (req, res) {
    const {
      id_contacto,
      fabricante,
      modelo,
      color,
      tipo_caja,
      precio_info,
      precio_vidriera,
      precio_cliente,
      patente,
      tipo_combustible,
      tipo_consecion,
      kilometros,
      anio_fabricacion,
      tipos_precios,
    } = req.body;
    //tipos precios 0 para USD y 1 para ARS, se guarda el valor del dolar en la tabla vehiculos para no tener que hacer la conversion cada vez que se consulta el valor del dolar, y asi evitar problemas de rendimiento
    try {
      const result = await pool.query(
        `INSERT INTO vehiculos (id_contacto, fabricante, modelo, color, tipo_caja, precio_info, precio_vidriera, precio_cliente, patente, tipo_combustible, tipo_consecion, kilometros, anio_fabricacion, id_usuario, tipos_precios) 
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING *`,
        [
          id_contacto,
          fabricante,
          modelo,
          color,
          tipo_caja,
          precio_info,
          precio_vidriera,
          precio_cliente,
          patente,
          tipo_combustible,
          tipo_consecion,
          kilometros,
          anio_fabricacion,
          req.usuario.id,
          tipos_precios,
        ],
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
      const result = await pool.query(
        "SELECT * FROM vehiculos WHERE id_vehiculo = $1 and id_usuario = $2",
        [id, req.usuario.id],
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Vehículo no encontrado" });
      }
      res.status(200).json(result.rows[0]);
    } catch (error) {
      console.error("Error al obtener el vehículo:", error);
      res.status(500).json({ message: "Error al obtener el vehículo" });
    }
  },

  updateAuto: async function (req, res) {
    const {
      id_contacto,
      fabricante,
      modelo,
      color,
      tipo_caja,
      precio_info,
      precio_vidriera,
      precio_cliente,
      patente,
      tipo_combustible,
      tipo_consecion,
      kilometros,
      id_vehiculo,
      anio_fabricacion,
    } = req.body;
    const id_usuario = req.usuario.id;

    try {
      const result = await pool.query(
        `UPDATE vehiculos SET id_contacto = $1, fabricante = $2, modelo = $3, color = $4, tipo_caja = $5, precio_info = $6, precio_vidriera = $7, precio_cliente = $8, patente = $9, tipo_combustible = $10, tipo_consecion = $11, kilometros = $12, anio_fabricacion = $13
                WHERE id_vehiculo = $14 and id_usuario = $15 RETURNING *`,
        [
          id_contacto,
          fabricante,
          modelo,
          color,
          tipo_caja,
          precio_info,
          precio_vidriera,
          precio_cliente,
          patente,
          tipo_combustible,
          tipo_consecion,
          kilometros,
          anio_fabricacion,
          id_vehiculo,
          id_usuario,
        ],
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Vehículo no encontrado" });
      }
      res.status(200).json(result.rows[0]);
    } catch (error) {
      console.error("Error al actualizar el vehículo:", error);
      res.status(500).json({ message: "Error al actualizar el vehículo" });
    }
  },

  getTodosAutos: async function (req, res) {
    try {
      const result = await pool.query(
        "SELECT * FROM vehiculos where id_usuario = $1",
        [req.usuario.id],
      );
      res.status(200).json(result.rows);
    } catch (error) {
      console.error("Error al obtener los vehículos:", error);
      res.status(500).json({ message: "Error al obtener los vehículos" });
    }
  },

  registroMultiplesVehiculos: async function (req, res) {
    const { vehiculos } = req.body;
    if (!vehiculos || !Array.isArray(vehiculos) || vehiculos.length === 0) {
      return res
        .status(400)
        .json({ message: "Se requiere un array de vehículos" });
    }
    try {
      const inserted = [];
      const errors = [];
      for (let i = 0; i < vehiculos.length; i++) {
        const v = vehiculos[i];
        const {
          id_contacto,
          fabricante,
          modelo,
          color,
          tipo_caja,
          precio_info,
          precio_vidriera,
          precio_cliente,
          patente,
          tipo_combustible,
          tipo_consecion,
          kilometros,
          anio_fabricacion,
          tipos_precios,
          activo,
          cuil_contacto,
        } = v;
        try {
          if (patente) {
            const existing = await pool.query(
              "SELECT id_vehiculo FROM vehiculos WHERE patente = $1 AND id_usuario = $2 LIMIT 1",
              [patente, req.usuario.id],
            );
            if (existing.rows.length > 0) {
              errors.push({
                index: i,
                error: `La patente ${patente} ya existe (vehículo duplicado)`,
              });
              continue;
            }
          }
          let resolvedContactId = id_contacto;
          if (cuil_contacto) {
            const contact = await pool.query(
              "SELECT id_contacto FROM contactos WHERE cuil = $1 AND id_usuario = $2 LIMIT 1",
              [cuil_contacto, req.usuario.id],
            );
            if (contact.rows.length > 0) {
              resolvedContactId = contact.rows[0].id_contacto;
            } else {
              errors.push({
                index: i,
                error: `No se encontró un contacto con CUIL ${cuil_contacto}`,
              });
              continue;
            }
          }
          const result = await pool.query(
            `INSERT INTO vehiculos (id_contacto, fabricante, modelo, color, tipo_caja, precio_info, precio_vidriera, precio_cliente, patente, tipo_combustible, tipo_consecion, kilometros, anio_fabricacion, id_usuario, tipos_precios, activo) 
                        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING *`,
            [
              resolvedContactId,
              fabricante,
              modelo,
              color,
              tipo_caja,
              precio_info,
              precio_vidriera,
              precio_cliente,
              patente,
              tipo_combustible,
              tipo_consecion,
              kilometros,
              anio_fabricacion,
              req.usuario.id,
              tipos_precios,
              activo || "s",
            ],
          );
          inserted.push(result.rows[0]);
        } catch (err) {
          errors.push({ index: i, error: err.message });
        }
      }
      res.status(201).json({ inserted, errors });
    } catch (error) {
      console.error("Error al registrar múltiples vehículos:", error);
      res
        .status(500)
        .json({ message: "Error al registrar múltiples vehículos" });
    }
  },

  precioDolar: async function (req, res) {
    const { valor_dolar } = req.body;
  },

  uploadImagenes: async function (req, res) {
    const uploadMiddleware = upload.array("imagenes", 20);

    uploadMiddleware(req, res, async function (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: err.message });
      } else if (err) {
        return res.status(400).json({ message: err.message });
      }

      const { id_vehiculo } = req.body;

      if (!id_vehiculo) {
        return res.status(400).json({ message: "id_vehiculo es requerido" });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "No se han subido imágenes" });
      }

      try {
        const baseUrl = `${req.protocol}://${req.get("host")}`;

        const imagenes = req.files.map((file) => {
          return `${baseUrl}/uploads/vehiculos/${file.filename}`;
        });

        const oldImages = await pool.query(
          "SELECT nombre_imagen FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
          [id_vehiculo, req.usuario.id],
        );

        for (const row of oldImages.rows) {
          const oldPath = path.join(__dirname, "../uploads/vehiculos", row.nombre_imagen);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }

        await pool.query(
          "DELETE FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
          [id_vehiculo, req.usuario.id],
        );

        for (const file of req.files) {
          await pool.query(
            "INSERT INTO imagenes_vehiculos (id_vehiculo, id_usuario, nombre_imagen) VALUES ($1, $2, $3)",
            [id_vehiculo, req.usuario.id, file.filename],
          );
        }

        const result = await pool.query(
          "UPDATE vehiculos SET imagenes = $1 WHERE id_vehiculo = $2 AND id_usuario = $3 RETURNING imagenes",
          [JSON.stringify(imagenes), id_vehiculo, req.usuario.id],
        );

        if (result.rows.length === 0) {
          return res.status(404).json({ message: "Vehículo no encontrado" });
        }

        res.status(200).json({
          message: "Imágenes subidas exitosamente",
          imagenes: imagenes,
          count: imagenes.length,
        });
      } catch (error) {
        console.error("Error al subir imágenes:", error);
        res.status(500).json({ message: "Error al subir imágenes" });
      }
    });
  },

  getImagenes: async function (req, res) {
    const { id } = req.params;

    try {
      const result = await pool.query(
        "SELECT imagenes FROM vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id, req.usuario.id],
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Vehículo no encontrado" });
      }

      const imagenes = result.rows[0].imagenes || [];
      res.status(200).json({ imagenes: imagenes });
    } catch (error) {
      console.error("Error al obtener imágenes:", error);
      res.status(500).json({ message: "Error al obtener imágenes" });
    }
  },

  deleteImagen: async function (req, res) {
    const { id_foto } = req.params;

    try {
      const result = await pool.query(
        "DELETE FROM imagenes_vehiculos WHERE nombre_imagen = $1 AND id_usuario = $2 RETURNING nombre_imagen, id_vehiculo",
        [id_foto, req.usuario.id],
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Imagen no encontrada" });
      }

      const { nombre_imagen, id_vehiculo } = result.rows[0];

      const imagePath = path.join(
        __dirname,
        "../uploads/vehiculos",
        nombre_imagen,
      );

      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const imagenUrl = `${baseUrl}/uploads/vehiculos/${nombre_imagen}`;

      const vehiculoResult = await pool.query(
        "SELECT imagenes FROM vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id_vehiculo, req.usuario.id],
      );

      if (vehiculoResult.rows.length > 0) {
        let imagenes = vehiculoResult.rows[0].imagenes || [];
        imagenes = imagenes.filter((img) => img !== imagenUrl);

        await pool.query(
          "UPDATE vehiculos SET imagenes = $1 WHERE id_vehiculo = $2 AND id_usuario = $3",
          [JSON.stringify(imagenes), id_vehiculo, req.usuario.id],
        );
      }

      res.status(200).json({ message: "Imagen eliminada exitosamente" });
    } catch (error) {
      console.error("Error al eliminar imagen:", error);
      res.status(500).json({ message: "Error al eliminar imagen" });
    }
  },
};

module.exports = controller;
