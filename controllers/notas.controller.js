"use strict";

var pool = require("../services/postgresconfig.service");

const DUMMY_CONTACT_PATTERN = '--- Sin Contacto ---';
const DUMMY_VEHICLE_PATENTE = 'SIN-VEHICULO';

async function getOrCreateDummyContact(userId) {
    const existing = await pool.query(
        "SELECT id_contacto FROM contactos WHERE nombre_completo = $1 AND id_usuario = $2 LIMIT 1",
        [DUMMY_CONTACT_PATTERN, userId]
    );
    if (existing.rows.length > 0) {
        return existing.rows[0].id_contacto;
    }
    const result = await pool.query(
        `INSERT INTO contactos (nombre_completo, email, telefono, cuil, fecha_nac, estado_contacto, id_usuario, intencion)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id_contacto`,
        [DUMMY_CONTACT_PATTERN, 'dummy@placeholder.local', '0000000000', '00000000000', '2000-01-01', 0, userId, 'ninguna']
    );
    return result.rows[0].id_contacto;
}

async function getOrCreateDummyVehicle(userId) {
    const existing = await pool.query(
        "SELECT id_vehiculo FROM vehiculos WHERE patente = $1 AND id_usuario = $2 LIMIT 1",
        [DUMMY_VEHICLE_PATENTE, userId]
    );
    if (existing.rows.length > 0) {
        return existing.rows[0].id_vehiculo;
    }
    const result = await pool.query(
        `INSERT INTO vehiculos (id_contacto, fabricante, modelo, color, tipo_caja, precio_info, precio_vidriera, precio_cliente, patente, tipo_combustible, tipo_consecion, kilometros, anio_fabricacion, id_usuario, tipos_precios, activo)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING id_vehiculo`,
        [null, '---', 'Sin Vehiculo', 'N/A', 'manual', '0', '0', '0', DUMMY_VEHICLE_PATENTE, 'nafta', 'concesionario', '0', 2000, userId, 0, 's']
    );
    return result.rows[0].id_vehiculo;
}

var controller = {

    registroNota: async function (req, res) {
        const { contenido_nota, id_contacto, id_vehiculo } = req.body;
        const id_usuario = req.usuario.id;

        try {
            if (!contenido_nota || contenido_nota.trim() === '') {
                return res.status(400).json({ message: "El contenido de la nota es requerido" });
            }

            let finalContactId = id_contacto;
            let finalVehicleId = id_vehiculo;

            if (!finalContactId || finalContactId.trim() === '') {
                finalContactId = await getOrCreateDummyContact(id_usuario);
            }
            if (!finalVehicleId || finalVehicleId.trim() === '') {
                finalVehicleId = await getOrCreateDummyVehicle(id_usuario);
            }

            const result = await pool.query(
                `INSERT INTO notas (id_usuario, id_contacto, id_vehiculo, contenido_nota)
                 VALUES ($1, $2, $3, $4) RETURNING *`,
                [id_usuario, finalContactId, finalVehicleId, contenido_nota]
            );

            await pool.query(
                "INSERT INTO mov_notas (id_notas, id_usuario, contenido_anterior, contenido_nuevo, fecha_cambio) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)",
                [result.rows[0].id_nota, id_usuario, '', contenido_nota]
            );

            res.status(201).json(result.rows[0]);
        } catch (error) {
            console.error("Error al registrar la nota:", error);
            res.status(500).json({ message: "Error al registrar la nota" });
        }
    },

    getNota: async function (req, res) {
        const { id } = req.query;

        try {
            const result = await pool.query(
                "SELECT n.*, na.id_notas as subnote_id, na.contenido_nota as subnote_contenido, na.fecha_creacion as subnote_fecha " +
                "FROM notas n " +
                "LEFT JOIN notas_agregadas na ON n.id_nota = na.id_notas " +
                "WHERE n.id_nota = $1 AND n.id_usuario = $2 " +
                "ORDER BY na.fecha_creacion ASC",
                [id, req.usuario.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Nota no encontrada" });
            }

            const note = {
                ...result.rows[0],
                notas_agregadas: result.rows.filter(r => r.subnote_id !== null).map(r => ({
                    id_notas: r.subnote_id,
                    id_usuarios: r.id_usuario,
                    contenido_nota: r.subnote_contenido,
                    fecha_creacion: r.subnote_fecha
                }))
            };
            delete note.subnote_id;
            delete note.subnote_contenido;
            delete note.subnote_fecha;

            res.status(200).json(note);
        } catch (error) {
            console.error("Error al obtener la nota:", error);
            res.status(500).json({ message: "Error al obtener la nota" });
        }
    },

    getTodasNotas: async function (req, res) {
        try {
            const result = await pool.query(
                "SELECT * FROM notas WHERE id_usuario = $1 ORDER BY fecha_modificacion DESC NULLS LAST, fecha_creacion DESC",
                [req.usuario.id]
            );

            const notes = result.rows;

            for (let i = 0; i < notes.length; i++) {
                const subResult = await pool.query(
                    "SELECT * FROM notas_agregadas WHERE id_notas = $1 ORDER BY fecha_creacion ASC",
                    [notes[i].id_nota]
                );
                notes[i].notas_agregadas = subResult.rows;
            }

            res.status(200).json(notes);
        } catch (error) {
            console.error("Error al obtener las notas:", error);
            res.status(500).json({ message: "Error al obtener las notas" });
        }
    },

    updateNota: async function (req, res) {
        const { id_nota, contenido_nota } = req.body;
        const id_usuario = req.usuario.id;

        try {
            if (!contenido_nota || contenido_nota.trim() === '') {
                return res.status(400).json({ message: "El contenido de la nota es requerido" });
            }

            const existing = await pool.query(
                "SELECT * FROM notas WHERE id_nota = $1 AND id_usuario = $2",
                [id_nota, id_usuario]
            );

            if (existing.rows.length === 0) {
                return res.status(404).json({ message: "Nota no encontrada" });
            }

            const oldContent = existing.rows[0].contenido_nota;

            const result = await pool.query(
                `UPDATE notas SET contenido_nota = $1, fecha_modificacion = CURRENT_DATE
                 WHERE id_nota = $2 AND id_usuario = $3 RETURNING *`,
                [contenido_nota, id_nota, id_usuario]
            );

            await pool.query(
                "INSERT INTO mov_notas (id_notas, id_usuario, contenido_anterior, contenido_nuevo, fecha_cambio) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)",
                [id_nota, id_usuario, oldContent, contenido_nota]
            );

            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("Error al actualizar la nota:", error);
            res.status(500).json({ message: "Error al actualizar la nota" });
        }
    },

    addNotaAgregada: async function (req, res) {
        const { id_nota, contenido_nota } = req.body;
        const id_usuario = req.usuario.id;

        try {
            if (!contenido_nota || contenido_nota.trim() === '') {
                return res.status(400).json({ message: "El contenido de la nota es requerido" });
            }

            const existing = await pool.query(
                "SELECT * FROM notas WHERE id_nota = $1 AND id_usuario = $2",
                [id_nota, id_usuario]
            );

            if (existing.rows.length === 0) {
                return res.status(404).json({ message: "Nota no encontrada" });
            }

            await pool.query(
                "UPDATE notas SET fecha_modificacion = CURRENT_DATE WHERE id_nota = $1 AND id_usuario = $2",
                [id_nota, id_usuario]
            );

            const subResult = await pool.query(
                `INSERT INTO notas_agregadas (id_notas, id_usuarios, contenido_nota)
                 VALUES ($1, $2, $3) RETURNING *`,
                [id_nota, id_usuario, contenido_nota]
            );

            await pool.query(
                "INSERT INTO mov_notas (id_notas, id_usuario, contenido_anterior, contenido_nuevo, fecha_cambio) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)",
                [id_nota, id_usuario, '', contenido_nota]
            );

            res.status(201).json(subResult.rows[0]);
        } catch (error) {
            console.error("Error al agregar nota agregada:", error);
            res.status(500).json({ message: "Error al agregar nota agregada" });
        }
    },

    deleteNota: async function (req, res) {
        const { id } = req.query;

        try {
            await pool.query(
                "DELETE FROM notas_agregadas WHERE id_notas = $1",
                [id]
            );

            const result = await pool.query(
                "DELETE FROM notas WHERE id_nota = $1 AND id_usuario = $2 RETURNING *",
                [id, req.usuario.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "Nota no encontrada" });
            }

            res.status(200).json({ message: "Nota eliminada exitosamente" });
        } catch (error) {
            console.error("Error al eliminar la nota:", error);
            res.status(500).json({ message: "Error al eliminar la nota" });
        }
    },

    getNotasByVehiculo: async function (req, res) {
        const { id_vehiculo } = req.query;

        try {
            const result = await pool.query(
                "SELECT * FROM notas WHERE id_vehiculo = $1 AND id_usuario = $2 ORDER BY fecha_creacion DESC",
                [id_vehiculo, req.usuario.id]
            );

            const notes = result.rows;
            for (let i = 0; i < notes.length; i++) {
                const subResult = await pool.query(
                    "SELECT * FROM notas_agregadas WHERE id_notas = $1 ORDER BY fecha_creacion ASC",
                    [notes[i].id_nota]
                );
                notes[i].notas_agregadas = subResult.rows;
            }

            res.status(200).json(notes);
        } catch (error) {
            console.error("Error al obtener notas del vehículo:", error);
            res.status(500).json({ message: "Error al obtener notas del vehículo" });
        }
    },

    getNotasByContacto: async function (req, res) {
        const { id_contacto } = req.query;

        try {
            const result = await pool.query(
                "SELECT * FROM notas WHERE id_contacto = $1 AND id_usuario = $2 ORDER BY fecha_creacion DESC",
                [id_contacto, req.usuario.id]
            );

            const notes = result.rows;
            for (let i = 0; i < notes.length; i++) {
                const subResult = await pool.query(
                    "SELECT * FROM notas_agregadas WHERE id_notas = $1 ORDER BY fecha_creacion ASC",
                    [notes[i].id_nota]
                );
                notes[i].notas_agregadas = subResult.rows;
            }

            res.status(200).json(notes);
        } catch (error) {
            console.error("Error al obtener notas del contacto:", error);
            res.status(500).json({ message: "Error al obtener notas del contacto" });
        }
    },

    getNotasAgregadas: async function (req, res) {
        const { id_nota } = req.query;

        try {
            const result = await pool.query(
                `SELECT na.* FROM notas_agregadas na 
                JOIN notas n ON n.id_nota = na.id_notas 
                WHERE na.id_notas = $1 AND n.id_usuario = $2 
                ORDER BY na.fecha_creacion ASC`,
                [id_nota, req.usuario.id]
            );

            res.status(200).json(result.rows);
        } catch (error) {
            console.error("Error al obtener subnotas:", error);
            res.status(500).json({ message: "Error al obtener subnotas" });
        }
    },

    updateNotasAgregadas: async function (req, res) {
        const { id_agregados, contenido_nota } = req.body;
        const id_usuario = req.usuario.id;

        try {
            if (!contenido_nota || contenido_nota.trim() === '') {
                return res.status(400).json({ message: "El contenido de la nota es requerido" });
            }

            const existing = await pool.query(
                "SELECT na.* FROM notas_agregadas na " +
                "JOIN notas n ON n.id_nota = na.id_notas " +
                "WHERE na.id_agregados = $1 AND n.id_usuario = $2",
                [id_agregados, id_usuario]
            );

            if (existing.rows.length === 0) {
                return res.status(404).json({ message: "Nota agregada no encontrada" });
            }

            const oldContent = existing.rows[0].contenido_nota;

            const result = await pool.query(
                "UPDATE notas_agregadas SET contenido_nota = $1, fecha_modificacion = CURRENT_DATE WHERE id_agregados = $2 RETURNING *",
                [contenido_nota, id_agregados]
            );

            await pool.query(
                "INSERT INTO mov_notas (id_notas, id_usuario, contenido_anterior, contenido_nuevo, fecha_cambio) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)",
                [existing.rows[0].id_notas, id_usuario, oldContent, contenido_nota]
            );

            res.status(200).json(result.rows[0]);
        } catch (error) {
            console.error("Error al actualizar la nota agregada:", error);
            res.status(500).json({ message: "Error al actualizar la nota agregada" });
        }
    },

    getMovNotas: async function (req, res) {
        const { id_notas } = req.query;

        try {
            const result = await pool.query(
                "SELECT mn.*, u.nombre_completo FROM mov_notas mn " +
                "JOIN users u ON u.id_usuarios = mn.id_usuario " +
                "JOIN notas n ON n.id_nota = mn.id_notas " +
                "WHERE mn.id_notas = $1 AND n.id_usuario = $2 " +
                "ORDER BY mn.fecha_cambio ASC",
                [id_notas, req.usuario.id]
            );

            res.status(200).json(result.rows);
        } catch (error) {
            console.error("Error al obtener movimientos de notas:", error);
            res.status(500).json({ message: "Error al obtener movimientos de notas" });
        }
    }
};

module.exports = controller;
