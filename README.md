# CGearBS API

API RESTful desarrollada con **Node.js**, **Express 5**, **TypeScript** y **MongoDB** para la gestión y consulta de rutinas de entrenamiento de escalada por modalidad (`boulder`, `lead`, `trad`, `big wall`, `psicobloc`, `free soloing`, `alpinism` y `speed`).

> Para consultar la arquitectura interna, decisiones de diseño y análisis técnico detallado del proyecto, revisa el archivo [`MEMORIA.md`](./MEMORIA.md).

---

## Requisitos previos

* **Docker** y **Docker Compose** (recomendado para levantar la API y MongoDB con los datos iniciales).
* Opcional para desarrollo local sin Docker: **Node.js >= 22.18** y una instancia de **MongoDB 8**.

---

## Puesta en marcha con Docker

1. **Configurar variables de entorno:**
   Copia el archivo de ejemplo y asegúrate de definir un `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```

2. **Levantar los contenedores:**
   ```bash
   docker compose up --build
   ```
   * **API base:** `http://localhost:3001/api`
   * **Documentación Swagger UI:** `http://localhost:3001/docs`

3. **Reiniciar la base de datos desde cero (recargar el seed):**
   El script `database/scripts/01-seed.js` se ejecuta automáticamente la primera vez que se crea el volumen de MongoDB. Si necesitas reiniciar los datos:
   ```bash
   docker compose down -v && docker compose up --build
   ```

---

## Usuarios de prueba (Seed)

Todos los usuarios precargados comparten la contraseña **`supersecreta`**:

| Usuario | Email | Rol | Permisos |
| :--- | :--- | :--- | :--- |
| `profe` | `borisale@cgearbs.dev` | `admin` | Gestión total sobre cualquier rutina |
| `ander` | `ander@cgearbs.com` | `trainer` | Crear rutinas y editar/borrar las suyas (4 rutinas precargadas) |
| `urko` | `urko@cgearbs.com` | `trainer` | Crear rutinas y editar/borrar las suyas (4 rutinas precargadas) |
| `ana` | `ana@ejem.com` | `user` | Consulta pública de rutinas |
| `carlos` | `carlos@ejem.com` | `user` | Consulta pública de rutinas |

---

## Scripts disponibles

```bash
npm run dev            # Arranca el servidor en modo observación (node --watch src/index.ts)
npm start              # Arranca el servidor en modo normal
npm run type-check     # Comprueba los tipos de TypeScript sin emitir archivos
npm test               # Ejecuta los tests unitarios con Vitest en modo watch
npm run test:run       # Ejecuta toda la suite de tests una sola vez
npm run test:coverage  # Genera el informe de cobertura de código
```

---

## Endpoints principales

* **Sistema:**
  * `GET /api/health` — Comprobación de estado de la API.
* **Autenticación (`/api/auth`):**
  * `POST /api/auth/register` — Registro de nuevo usuario (`role: "user"`).
  * `POST /api/auth/login` — Inicio de sesión (devuelve JWT en JSON y cookie `httpOnly`).
  * `POST /api/auth/logout` — Cierre de sesión (limpia la cookie).
  * `GET /api/auth/me` — Perfil del usuario autenticado.
* **Rutinas (`/api/routines`):**
  * `GET /api/routines` — Listado público de rutinas (admite filtro `?climbingType=boulder`).
  * `GET /api/routines/:id` — Detalle de una rutina específica.
  * `POST /api/routines` — Crear una nueva rutina (requiere autenticación como `trainer` o `admin`).
  * `PATCH /api/routines/:id` — Editar una rutina (solo su autor o `admin`).
  * `DELETE /api/routines/:id` — Eliminar una rutina (solo su autor o `admin`).

---

## Pruebas con Postman

En `postman/routines-api.postman_collection.json` se incluye una colección lista para importar en Postman. Ejecutando las carpetas en orden (`1. Auth` → `2. Routines` → `3. Limpieza`), los tokens JWT y el `routineId` se guardan automáticamente en las variables de la colección.