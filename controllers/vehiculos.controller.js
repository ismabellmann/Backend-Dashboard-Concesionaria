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
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, "temp-" + uniqueSuffix + ext);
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

      await pool.query(
        "INSERT INTO mov_vehiculo (id_usuario, id_vehiculo, id_contacto, observacion) VALUES ($1, $2, $3, $4)",
        [req.usuario.id, result.rows[0].id_vehiculo, result.rows[0].id_contacto, 'Vehículo ingresado']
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

      await pool.query(
        "INSERT INTO mov_vehiculo (id_usuario, id_vehiculo, id_contacto, observacion) VALUES ($1, $2, $3, $4)",
        [id_usuario, id_vehiculo, result.rows[0].id_contacto, 'Vehículo modificado']
      );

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

  deleteVehiculo: async function (req, res) {
    const { id_vehiculo } = req.query;

    try {
      const result = await pool.query(
        "UPDATE vehiculos SET activo = 'n' WHERE id_vehiculo = $1 AND id_usuario = $2 RETURNING *",
        [id_vehiculo, req.usuario.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Vehículo no encontrado" });
      }

      await pool.query(
        "INSERT INTO mov_vehiculo (id_usuario, id_vehiculo, id_contacto, observacion) VALUES ($1, $2, $3, $4)",
        [req.usuario.id, id_vehiculo, result.rows[0].id_contacto, 'Vehículo desactivado']
      );

      res.status(200).json({ message: "Vehículo desactivado exitosamente", vehiculo: result.rows[0] });
    } catch (error) {
      console.error("Error al desactivar el vehículo:", error);
      res.status(500).json({ message: "Error al desactivar el vehículo" });
    }
  },

  venderVehiculo: async function (req, res) {
    const { id_vehiculo, id_contacto } = req.body;
    const id_usuario = req.usuario.id;

    try {
      if (!id_vehiculo || !id_contacto) {
        return res.status(400).json({ message: "id_vehiculo e id_contacto son requeridos" });
      }

      const contactoExists = await pool.query(
        "SELECT id_contacto FROM contactos WHERE id_contacto = $1 AND id_usuario = $2",
        [id_contacto, id_usuario]
      );

      if (contactoExists.rows.length === 0) {
        return res.status(404).json({ message: "El contacto especificado no existe o no pertenece al usuario" });
      }

      const vehiculo = await pool.query(
        "SELECT * FROM vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id_vehiculo, id_usuario]
      );

      if (vehiculo.rows.length === 0) {
        return res.status(404).json({ message: "Vehículo no encontrado" });
      }

      if (vehiculo.rows[0].activo === 'V') {
        return res.status(409).json({ message: "El vehículo ya se encuentra vendido" });
      }

      const result = await pool.query(
        `UPDATE vehiculos SET id_contacto = $1, activo = 'V'
         WHERE id_vehiculo = $2 AND id_usuario = $3 RETURNING *`,
        [id_contacto, id_vehiculo, id_usuario]
      );

      await pool.query(
        "INSERT INTO mov_vehiculo (id_usuario, id_vehiculo, id_contacto, observacion) VALUES ($1, $2, $3, $4)",
        [id_usuario, id_vehiculo, id_contacto, 'Vehículo vendido']
      );

      res.status(200).json({ message: "Vehículo vendido exitosamente", vehiculo: result.rows[0] });
    } catch (error) {
      console.error("Error al vender el vehículo:", error);

      if (error.code === '23503') {
        return res.status(409).json({ message: "El contacto especificado no existe en la base de datos" });
      }

      res.status(500).json({ message: "Error al vender el vehículo" });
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
        for (const file of req.files || []) {
          const tempPath = path.join(__dirname, "../uploads/vehiculos", file.filename);
          if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        }
        return res.status(400).json({ message: "id_vehiculo es requerido" });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "No se han subido imágenes" });
      }

      try {
        const baseUrl = `${req.protocol}://${req.get("host")}`;
        const uploadPath = path.join(__dirname, "../uploads/vehiculos");

        for (const file of req.files) {
          const ext = path.extname(file.filename);
          const newFilename = "vehiculo-" + id_vehiculo + "-" + Date.now() + "-" + Math.round(Math.random() * 1e9) + ext;
          const oldPath = path.join(uploadPath, file.filename);
          const newPath = path.join(uploadPath, newFilename);
          if (fs.existsSync(oldPath)) {
            fs.renameSync(oldPath, newPath);
          }
          file.filename = newFilename;
        }

        const hasExistingDefault = await pool.query(
          "SELECT id_foto FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2 AND predeterminada = true LIMIT 1",
          [id_vehiculo, req.usuario.id],
        );

        const setFirstAsDefault = hasExistingDefault.rows.length === 0;

        for (let i = 0; i < req.files.length; i++) {
          const isDefault = setFirstAsDefault && i === 0;
          await pool.query(
            "INSERT INTO imagenes_vehiculos (id_vehiculo, id_usuario, nombre_imagen, predeterminada) VALUES ($1, $2, $3, $4)",
            [id_vehiculo, req.usuario.id, req.files[i].filename, isDefault],
          );
        }

        if (setFirstAsDefault) {
          const defaultUrl = `${baseUrl}/uploads/vehiculos/${req.files[0].filename}`;
          await pool.query(
            "UPDATE vehiculos SET imagenes = $1 WHERE id_vehiculo = $2 AND id_usuario = $3",
            [JSON.stringify(defaultUrl), id_vehiculo, req.usuario.id],
          );
        }

        const allUrls = req.files.map((file) => `${baseUrl}/uploads/vehiculos/${file.filename}`);

        res.status(200).json({
          message: "Imágenes subidas exitosamente",
          imagenes: allUrls,
          count: req.files.length,
          main_imagen: setFirstAsDefault ? allUrls[0] : null,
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
        "SELECT id_foto, nombre_imagen, predeterminada FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2 ORDER BY id_foto ASC",
        [id, req.usuario.id],
      );

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const imagenes = result.rows.map((row) => ({
        id_foto: row.id_foto,
        url: `${baseUrl}/uploads/vehiculos/${row.nombre_imagen}`,
        predeterminada: row.predeterminada,
      }));

      res.status(200).json({ imagenes });
    } catch (error) {
      console.error("Error al obtener imágenes:", error);
      res.status(500).json({ message: "Error al obtener imágenes" });
    }
  },

  deleteAllImagenes: async function (req, res) {
    const { id_vehiculo } = req.params;

    try {
      const oldImages = await pool.query(
        "SELECT nombre_imagen FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id_vehiculo, req.usuario.id],
      );

      for (const row of oldImages.rows) {
        const imagePath = path.join(__dirname, "../uploads/vehiculos", row.nombre_imagen);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }

      await pool.query(
        "DELETE FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id_vehiculo, req.usuario.id],
      );

      await pool.query(
        "UPDATE vehiculos SET imagenes = NULL WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id_vehiculo, req.usuario.id],
      );

      res.status(200).json({
        message: "Todas las imágenes fueron eliminadas",
        deletedCount: oldImages.rows.length,
      });
    } catch (error) {
      console.error("Error al eliminar todas las imágenes:", error);
      res.status(500).json({ message: "Error al eliminar todas las imágenes" });
    }
  },

  deleteImagen: async function (req, res) {
    const { id_vehiculo, id_foto } = req.params;

    try {
      const result = await pool.query(
        "DELETE FROM imagenes_vehiculos WHERE id_foto = $1 AND id_vehiculo = $2 AND id_usuario = $3 RETURNING nombre_imagen, predeterminada",
        [id_foto, id_vehiculo, req.usuario.id],
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Imagen no encontrada" });
      }

      const { nombre_imagen, predeterminada } = result.rows[0];

      const imagePath = path.join(__dirname, "../uploads/vehiculos", nombre_imagen);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }

      if (predeterminada) {
        const newDefault = await pool.query(
          "SELECT id_foto, nombre_imagen FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2 ORDER BY id_foto ASC LIMIT 1",
          [id_vehiculo, req.usuario.id],
        );

        if (newDefault.rows.length > 0) {
          await pool.query(
            "UPDATE imagenes_vehiculos SET predeterminada = true WHERE id_foto = $1",
            [newDefault.rows[0].id_foto],
          );

          const baseUrl = `${req.protocol}://${req.get("host")}`;
          const newDefaultUrl = `${baseUrl}/uploads/vehiculos/${newDefault.rows[0].nombre_imagen}`;
          await pool.query(
            "UPDATE vehiculos SET imagenes = $1 WHERE id_vehiculo = $2 AND id_usuario = $3",
            [JSON.stringify(newDefaultUrl), id_vehiculo, req.usuario.id],
          );
        } else {
          await pool.query(
            "UPDATE vehiculos SET imagenes = NULL WHERE id_vehiculo = $1 AND id_usuario = $2",
            [id_vehiculo, req.usuario.id],
          );
        }
      }

      res.status(200).json({ message: "Imagen eliminada exitosamente" });
    } catch (error) {
      console.error("Error al eliminar imagen:", error);
      res.status(500).json({ message: "Error al eliminar imagen" });
    }
  },

  deleteMultipleImagenes: async function (req, res) {
    const { id_vehiculo } = req.params;
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: "Se requiere un array de ids de imágenes" });
    }

    try {
      const imagesToDelete = await pool.query(
        "SELECT id_foto, nombre_imagen, predeterminada FROM imagenes_vehiculos WHERE id_foto = ANY($1::uuid[]) AND id_vehiculo = $2 AND id_usuario = $3",
        [ids, id_vehiculo, req.usuario.id],
      );

      if (imagesToDelete.rows.length === 0) {
        return res.status(404).json({ message: "Ninguna imagen encontrada" });
      }

      const deletedIds = [];
      let defaultDeleted = false;

      for (const row of imagesToDelete.rows) {
        const imagePath = path.join(__dirname, "../uploads/vehiculos", row.nombre_imagen);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
        deletedIds.push(row.id_foto);
        if (row.predeterminada) {
          defaultDeleted = true;
        }
      }

      await pool.query(
        "DELETE FROM imagenes_vehiculos WHERE id_foto = ANY($1::uuid[]) AND id_vehiculo = $2 AND id_usuario = $3",
        [ids, id_vehiculo, req.usuario.id],
      );

      if (defaultDeleted) {
        const newDefault = await pool.query(
          "SELECT id_foto, nombre_imagen FROM imagenes_vehiculos WHERE id_vehiculo = $1 AND id_usuario = $2 ORDER BY id_foto ASC LIMIT 1",
          [id_vehiculo, req.usuario.id],
        );

        if (newDefault.rows.length > 0) {
          await pool.query(
            "UPDATE imagenes_vehiculos SET predeterminada = true WHERE id_foto = $1",
            [newDefault.rows[0].id_foto],
          );

          const baseUrl = `${req.protocol}://${req.get("host")}`;
          const newDefaultUrl = `${baseUrl}/uploads/vehiculos/${newDefault.rows[0].nombre_imagen}`;
          await pool.query(
            "UPDATE vehiculos SET imagenes = $1 WHERE id_vehiculo = $2 AND id_usuario = $3",
            [JSON.stringify(newDefaultUrl), id_vehiculo, req.usuario.id],
          );
        } else {
          await pool.query(
            "UPDATE vehiculos SET imagenes = NULL WHERE id_vehiculo = $1 AND id_usuario = $2",
            [id_vehiculo, req.usuario.id],
          );
        }
      }

      res.status(200).json({
        message: "Imágenes eliminadas exitosamente",
        deletedIds,
        deletedCount: deletedIds.length,
      });
    } catch (error) {
      console.error("Error al eliminar imágenes:", error);
      res.status(500).json({ message: "Error al eliminar imágenes" });
    }
  },

  setDefaultImagen: async function (req, res) {
    const { id_vehiculo, id_foto } = req.params;

    try {
      const image = await pool.query(
        "SELECT nombre_imagen FROM imagenes_vehiculos WHERE id_foto = $1 AND id_vehiculo = $2 AND id_usuario = $3",
        [id_foto, id_vehiculo, req.usuario.id],
      );

      if (image.rows.length === 0) {
        return res.status(404).json({ message: "Imagen no encontrada" });
      }

      await pool.query(
        "UPDATE imagenes_vehiculos SET predeterminada = false WHERE id_vehiculo = $1 AND id_usuario = $2",
        [id_vehiculo, req.usuario.id],
      );

      await pool.query(
        "UPDATE imagenes_vehiculos SET predeterminada = true WHERE id_foto = $1",
        [id_foto],
      );

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const defaultUrl = `${baseUrl}/uploads/vehiculos/${image.rows[0].nombre_imagen}`;

      await pool.query(
        "UPDATE vehiculos SET imagenes = $1 WHERE id_vehiculo = $2 AND id_usuario = $3",
        [JSON.stringify(defaultUrl), id_vehiculo, req.usuario.id],
      );

      res.status(200).json({
        message: "Imagen predeterminada actualizada",
        id_foto,
        url: defaultUrl,
      });
    } catch (error) {
      console.error("Error al establecer imagen predeterminada:", error);
      res.status(500).json({ message: "Error al establecer imagen predeterminada" });
    }
  },

  getMovVehiculo: async function (req, res) {
    const { id_vehiculo } = req.query;

    try {
      const result = await pool.query(
        "SELECT mv.*, u.nombre_usuario FROM mov_vehiculo mv " +
        "JOIN users u ON u.id_usuarios = mv.id_usuario " +
        "WHERE mv.id_vehiculo = $1 " +
        "ORDER BY mv.fecha_creacion ASC",
        [id_vehiculo]
      );

      res.status(200).json(result.rows);
    } catch (error) {
      console.error("Error al obtener movimientos del vehículo:", error);
      res.status(500).json({ message: "Error al obtener movimientos del vehículo" });
    }
  },
};

module.exports = controller;
