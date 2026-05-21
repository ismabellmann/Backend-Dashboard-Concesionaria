Backend desarrollado en Node.js + Express para la administración integral de una concesionaria de vehículos. Proporciona una API REST que permite gestionar el inventario de unidades, los contactos y clientes, las notas asociadas, el registro de movimientos y la autenticación de usuarios.

## Funcionalidades principales

- **Autenticación y usuarios**  
  Registro, inicio de sesión, consulta y actualización de perfil, y cambio de contraseña. Todo el acceso a recursos está protegido mediante tokens JWT.

- **Gestión de vehículos**  
  Alta, consulta individual y masiva, actualización, baja lógica y venta de unidades. Cada vehículo registra datos como fabricante, modelo, color, transmisión, combustible, kilometraje, año, patente y precios (informativos, vidriera y cliente). Incluye importación masiva desde listados con detección de patentes duplicadas.

- **Imágenes de vehículos**  
  Carga, listado, eliminación individual y múltiple, y selección de imagen predeterminada. Las imágenes se almacenan en el servidor con validación de tipo y tamaño.

- **Gestión de contactos**  
  Alta, consulta individual y masiva, actualización, eliminación y cambio de estado. Los contactos representan clientes o prospectos con datos como nombre, email, teléfono, CUIL y fecha de nacimiento. Incluye importación masiva con detección de CUIL duplicados y envío automático de email de bienvenida al registrarse.

- **Notas y seguimiento**  
  Creación de notas vinculadas a vehículos o contactos, consulta por entidad asociada, edición y eliminación. Soporta respuestas en hilo (subnotas) para mantener conversaciones contextuales dentro de cada registro.

- **Historial de movimientos**  
  Auditoría completa de cambios sobre vehículos y notas, registrando usuario responsable, descripción de la operación y marcas de tiempo.

- **Consignaciones**  
  Funcionalidad prevista para la gestión de vehículos en consignación (estructura base implementada).

## Stack tecnológico

| Capa          | Tecnología                          |
|---------------|-------------------------------------|
| Entorno       | Node.js                             |
| Framework     | Express                             |
| Base de datos | PostgreSQL                          |
| Autenticación | JWT + bcrypt                        |
| Archivos      | Multer                              |
| Correos       | Nodemailer                          |
| Middleware    | CORS, cookie-parser, body-parser    |

## Estructura del proyecto

```
index.js                  — Punto de entrada del servidor
controllers/              — Lógica de negocio por dominio
routes/                   — Definición de rutas con Express Router
middlewares/              — Middleware de autenticación JWT
services/                 — Configuración de conexión a BD y servicio de correo
utils/                    — Utilidades (normalización de fechas)
uploads/                  — Almacenamiento de imágenes
```

## Requisitos

- Node.js
- PostgreSQL
- Variables de entorno configuradas en un archivo `.env`

## Instalación y uso

```bash
npm install
npm run dev     # Entorno de desarrollo con nodemon
npm start       # Entorno de producción
```
