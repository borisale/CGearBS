# Memoria del Proyecto — CGearBS API

## 1. Descripción de la API

**CGearBS** es una API REST orientada al entrenamiento en escalada deportiva y alpinismo que conecta a escaladores con entrenadores especializados. El problema que resuelve es la centralización y estructuración de sesiones de entrenamiento específicas según la disciplina practicada (`boulder`, `lead`, `trad`, `big wall`, `psicobloc`, `free soloing`, `alpinism` y `speed`), permitiendo filtrar rutinas por modalidad y asegurando que solo entrenadores autorizados o administradores puedan publicar y administrar dichos entrenamientos.

### Entidades principales

* **Usuarios (`User`):** Representa a los miembros de la plataforma con control de acceso basado en roles:
  * `user`: escaladores que consultan el catálogo de rutinas.
  * `trainer`: entrenadores que publican, editan y eliminan sus propias rutinas.
  * `admin`: administradores con control total sobre cualquier rutina del sistema.
* **Rutinas (`Routines`):** Representa cada sesión o plan de entrenamiento, compuesto por nombre, descripción detallada, código identificador de ejercicio, mensajes de advertencia o precaución técnica, lista de modalidades de escalada aplicables y referencia a su autor.

---

## 2. Por qué MongoDB

Se ha seleccionado **MongoDB** (junto con **Mongoose** como ODM) por los siguientes motivos técnicos:

* **Modelado natural de arrays y campos opcionales:** Una misma rutina puede aplicarse a varias modalidades de escalada simultáneamente (`climbingTypes: ["boulder", "lead"]`) y disponer de campos opcionales como `code` o `errorMessage`. Almacenar este array directamente dentro del documento permite realizar consultas y filtros directos sin necesidad de cruzar múltiples colecciones.
* **Fluidez con TypeScript y JSON:** Los documentos BSON de MongoDB se serializan de forma nativa a JSON en las respuestas HTTP de Express, reduciendo la fricción entre la capa de persistencia y la capa de transporte.

### ¿Qué habría cambiado de haberlo hecho con SQL?

De haber utilizado un motor relacional (PostgreSQL o MySQL), habría sido necesario:

1. Normalizar la relación muchos-a-muchos entre rutinas y modalidades creando al menos tres tablas (`users`, `routines` y una tabla intermedia `routine_climbing_types` o catálogo `climbing_types`).
2. Ejecutar consultas con `JOIN` o subconsultas cada vez que se listan o consultan rutinas para reconstruir el listado de modalidades y el nombre del autor.
3. Gestionar migraciones estrictas de esquema (`ALTER TABLE`) ante cualquier evolución futura en la estructura de los entrenamientos (por ejemplo, añadir series, repeticiones o tiempos de descanso personalizados).

---

## 3. Modelo de datos

El diseño combina datos **embebidos** para atributos propios de la rutina y **referencias** para la relación con los usuarios:

### Esquema `User` (`src/models/user.model.ts`)

| Campo | Tipo | Restricciones / Detalles |
| :--- | :--- | :--- |
| `username` | `String` | Obligatorio, único, `trim`, entre 3 y 20 caracteres. |
| `email` | `String` | Obligatorio, único, `lowercase`, `trim`, validado con expresión regular. |
| `password` | `String` | Obligatorio, hash generado con `bcrypt`, excluido por defecto (`select: false`). |
| `role` | `String` | Enumerado `["user", "trainer", "admin"]`, valor por defecto `"user"`. |
| `createdAt` / `updatedAt` | `Date` | Generados automáticamente mediante `timestamps: true`. |

### Esquema `Routines` (`src/models/routines.model.ts`)

| Campo | Tipo | Restricciones / Detalles |
| :--- | :--- | :--- |
| `name` | `String` | Obligatorio, `trim`, entre 3 y 60 caracteres. |
| `description` | `String` | Obligatorio, `trim`, máximo 2000 caracteres. |
| `errorMessage` | `String` | Opcional, `trim`, máximo 500 caracteres (advertencias o precauciones). |
| `code` | `String` | Opcional, máximo 3000 caracteres (código identificador de la sesión). |
| `climbingTypes` | `[String]` | **Embebido.** Array obligatorio con al menos 1 elemento validado contra `CLIMBINGTYPES`. |
| `author` | `ObjectId` | **Referenciado** a `User` (`ref: "User"`), obligatorio. |
| `createdAt` / `updatedAt` | `Date` | Generados automáticamente mediante `timestamps: true`. |

### Decisiones de diseño: Embebido vs. Referenciado

* **Embebido (`climbingTypes`):** Se embebe como un array de cadenas dentro de cada documento `Routine` porque es un conjunto acotado de valores constantes que siempre se consultan y modifican junto con la rutina. Evita consultas adicionales innecesarias.
* **Referenciado (`author`):** Se referencia el `_id` del usuario en lugar de incrustar sus datos dentro de cada rutina para evitar duplicidad de información y mantener una única fuente de verdad. Al consultar rutinas, se utiliza `.populate("author", "username")` para devolver únicamente el identificador y el nombre de usuario del entrenador, protegiendo datos sensibles como su correo electrónico o contraseña.

---

## 4. Arquitectura

El proyecto implementa una **arquitectura por capas** ejecutada sobre Node.js (soporte nativo para TypeScript sin paso previo de transpilación en tiempo de ejecución), Express 5 y Mongoose:

```text
CGearBS/
├── database/scripts/01-seed.js      # Carga inicial de usuarios y rutinas de ejemplo en MongoDB
├── postman/                         # Colección de Postman con pruebas funcionales y variables
├── src/
│   ├── config/                      # Variables de entorno (env.ts), conexión DB (db.ts), constantes y Swagger
│   ├── controllers/                 # Gestión de peticiones HTTP, validación de entrada y respuestas
│   ├── docs/                        # Especificación OpenAPI 3.0 en archivos YAML
│   ├── middlewares/                 # Interceptores de autenticación JWT, roles y manejo de errores
│   ├── models/                      # Interfaces TypeScript, esquemas y validaciones de Mongoose
│   ├── repositories/                # Capa de acceso a datos (única capa que consulta a Mongoose)
│   ├── routes/                      # Definición de endpoints y encadenamiento de middlewares
│   ├── types/                       # Ampliación de tipos de Express (req.user)
│   ├── utils/                       # Clases y funciones auxiliares (HttpError y permisos)
│   └── index.ts                     # Punto de entrada, configuración de middlewares globales y servidor
├── tests/                           # Tests unitarios con Vitest
├── Dockerfile                       # Imagen de contenedor para la API
└── docker-compose.yml               # Orquestación de contenedores (API + MongoDB)
```

### Responsabilidad de cada capa

* **Rutas (`src/routes/`):** Definen las URLs de la API (`/api/auth`, `/api/routines`, `/api/health`) y asocian los middlewares de seguridad antes de delegar en el controlador.
* **Middlewares (`src/middlewares/`):** Interceptan las peticiones antes o después de los controladores:
  * `auth.middleware.ts`: verifica el JWT (`isAuthenticated`) y valida roles (`isAdmin` / `isTrainerOrAdmin`).
  * `error.middleware.ts`: captura rutas inexistentes (`notFound` -> 404) y centraliza todos los errores (`errorHandler`), traduciendo errores de Mongoose, sintaxis JSON y `HttpError` a respuestas HTTP uniformes.
* **Controladores (`src/controllers/`):** Extraen parámetros, cabeceras y cuerpo de la petición, validan reglas de negocio (como coincidencia de contraseñas o propiedad del recurso), invocan al repositorio y devuelven el código HTTP y JSON adecuados.
* **Repositorios (`src/repositories/`):** Encapsulan todas las operaciones contra MongoDB (`find`, `findById`, `create`, `save`, `deleteOne`) y aplican `.populate()` o filtros, aislando la lógica de base de datos del resto de la aplicación.
* **Modelos (`src/models/`):** Definen la estructura de los documentos en Mongoose, reglas de validación (`required`, `minlength`, `maxlength`, `enum`, `unique`) y transformaciones de salida (`toJSON` para ocultar `__v` y `password`).

---

## 5. Seguridad

### Autenticación (JWT dual: Cabecera Bearer + Cookie `httpOnly`)

1. **Cifrado de contraseñas:** En el registro (`POST /api/auth/register`), las contraseñas se cifran con `bcrypt` (factor de coste 10) antes de almacenarse. El esquema oculta el campo `password` por defecto (`select: false`) y lo elimina en `toJSON`.
2. **Emisión del token:** Al iniciar sesión (`POST /api/auth/login`), se genera un **JSON Web Token (JWT)** firmado con `JWT_SECRET` y validez de **24 horas**, incluyendo `{ _id, role, username }`.
3. **Transporte flexible:** El servidor entrega el token tanto en el cuerpo de la respuesta JSON (para clientes móviles o Postman vía cabecera `Authorization: Bearer <token>`) como en una cookie llamada `token` configurada con `httpOnly: true` (protección frente a XSS), `sameSite: "strict"` (protección frente a CSRF) y `secure: true` en producción.
4. **Verificación:** El middleware `isAuthenticated` prioriza la cabecera `Authorization` si está presente y, en su defecto, lee la cookie `token`. Si el token falta, está manipulado o ha caducado, devuelve `401 Unauthorized`.

### Autorización y Roles

* **Prevención de escalada de privilegios:** En el registro público se ignora cualquier campo `role` enviado en el body y se asigna forzosamente `"user"`. De igual forma, al crear una rutina se ignora el campo `author` del body y se extrae siempre de `req.user._id`.
* **Control de propiedad (`src/utils/permissions.ts`):** Para editar (`PATCH`) o eliminar (`DELETE`) una rutina, la función `isOwnerOrAdmin` comprueba que el usuario autenticado sea el autor original de la rutina o tenga rol `"admin"`. En caso contrario, responde con `403 Forbidden`.
* **Protección básica frente a inyección NoSQL:** En el login se valida explícitamente que `email` y `password` sean de tipo `string` antes de consultar a MongoDB.

---

## 6. Endpoints

Todos los endpoints cuelgan del prefijo `/api` (documentación interactiva disponible en `/docs` mediante Swagger UI).

### Salud y Autenticación

| Método | Ruta | Acceso | Descripción | Respuesta esperada |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Público | Comprueba que el servidor está activo. | `200 OK` `{ message: "API en funcionamiento" }` |
| `POST` | `/api/auth/register` | Público | Registra un nuevo usuario con rol `user`. | `201 Created` `{ data: User }` (sin password) |
| `POST` | `/api/auth/login` | Público | Autentica al usuario, devuelve el JWT y fija cookie `token`. | `200 OK` `{ data: { token, user } }` |
| `POST` | `/api/auth/logout` | Público | Elimina la cookie `httpOnly` de sesión. | `200 OK` `{ message: "Sesión cerrada" }` |
| `GET` | `/api/auth/me` | Autenticado | Devuelve los datos actualizados del usuario logueado. | `200 OK` `{ data: User }` |

### Rutinas de Escalada

| Método | Ruta | Acceso | Descripción | Respuesta esperada |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/routines` | Público | Lista todas las rutinas ordenadas por fecha (`createdAt` desc). Admite `?climbingType=<tipo>`. | `200 OK` `{ data: Routine[] }` |
| `GET` | `/api/routines/:id` | Público | Obtiene el detalle de una rutina por su `ObjectId` junto con el `username` de su autor. | `200 OK` `{ data: Routine }` |
| `POST` | `/api/routines` | `trainer` o `admin` | Crea una nueva rutina asignando el autor desde el token. | `201 Created` `{ data: Routine }` |
| `PATCH` | `/api/routines/:id` | Autor o `admin` | Actualiza parcialmente los campos permitidos de una rutina existente. | `200 OK` `{ data: Routine }` |
| `DELETE` | `/api/routines/:id` | Autor o `admin` | Elimina una rutina de la base de datos. | `200 OK` `{ message: "Rutina eliminada del sistema" }` |

---

## 7. Testing

Se ha implementado una estrategia de pruebas en dos niveles: **tests unitarios automatizados** con **Vitest** y **pruebas funcionales end-to-end** con **Postman**.

### Batería de tests unitarios (`tests/`)

Se han probado de forma aislada las piezas críticas de seguridad y manejo de errores mediante *mocks* de `Request`, `Response` y `NextFunction` (`tests/helpers.ts`):

* **`tests/isAuthenticated.test.ts`:** Verifica el rechazo (`401`) ante ausencia de token, formato `Bearer` incorrecto, firma inválida, tokens caducados o malformados; valida la extracción correcta tanto desde cabecera como desde cookie, y confirma que la cabecera tiene prioridad si se envían ambas.
* **`tests/isAdmin.test.ts`:** Comprueba que devuelve `401` si no hay `req.user`, `403` si el rol es `user` y permite el paso (`next()`) si el rol es `admin` sin enviar respuestas prematuras.
* **`tests/permissions.test.ts`:** Valida `isOwnerOrAdmin` comparando tanto instancias `ObjectId` de Mongoose como cadenas `string`, asegurando que solo el creador o un administrador tengan permiso.
* **`tests/errorHandler.test.ts`:** Verifica la traducción centralizada de errores: `HttpError` (status personalizado), `CastError` de Mongoose (`400`), clave duplicada Mongo `11000` (`409` indicando el campo conflictivo), JSON malformado (`400`) y errores inesperados (`500` ocultando detalles internos).
* **`tests/logout.test.ts`:** Comprueba el borrado correcto de la cookie `token` con bandera `httpOnly` y la respuesta de confirmación.

### Pruebas funcionales (`postman/routines-api.postman_collection.json`)

Incluye escenarios positivos y negativos automatizados con scripts de Postman para capturar tokens (`token`, `tokenAnder`, `tokenUrko`, `adminToken`) y el `routineId` creado, verificando flujos completos de registro, bloqueo de escalada de roles, CRUD de rutinas, permisos cruzados entre entrenadores (`403`) y limpieza.

---

## 8. Retos y soluciones

1. **Soporte simultáneo para clientes SPA/navegador y clientes API/móvil:**
   * *Reto:* Los navegadores se benefician de cookies `httpOnly` por seguridad frente a XSS, mientras que herramientas como Postman o aplicaciones móviles prefieren cabeceras `Authorization: Bearer`.
   * *Solución:* Implementar emisión dual en `login` y un extractor unificado `getToken` en `auth.middleware.ts` que soporta ambos mecanismos dando prioridad explícita a la cabecera `Authorization`.
2. **Orquestación de arranque entre la API y MongoDB en Docker:**
   * *Reto:* Al levantar los servicios con Docker Compose, el contenedor de Node.js arrancaba antes de que MongoDB estuviera listo para aceptar conexiones y antes de que se ejecutara el script de inicialización (`01-seed.js`).
   * *Solución:* Configurar un `healthcheck` mediante `mongosh --eval "db.adminCommand('ping')"` en `docker-compose.yml` y condicionar el servicio `app` con `depends_on: mongo: condition: service_healthy`.
3. **Ejecución directa de TypeScript en Node.js moderno sin paso de build complejo:**
   * *Reto:* Mantener tipado estricto en todo el proyecto sin complicar el flujo de desarrollo dentro del contenedor Docker.
   * *Solución:* Utilizar Node.js 24 con soporte nativo para archivos `.ts` (`node --watch src/index.ts`), apoyándose en `tsc --noEmit` (`npm run type-check`) con `erasableSyntaxOnly` y `verbatimModuleSyntax` para garantizar compatibilidad total.
4. **Coherencia entre esquemas de Mongoose y documentación OpenAPI:**
   * *Reto:* Evitar discrepancias entre los valores permitidos de modalidades de escalada en el código y en Swagger.
   * *Solución:* Centralizar `CLIMBINGTYPES` en `src/config/constants.ts` e inyectarlo dinámicamente en la definición de `src/config/swagger.ts`.

---

## 9. Mejoras futuras

Con más tiempo de desarrollo, las siguientes mejoras aportarían mayor robustez y funcionalidad al proyecto:

* **Paginación, ordenación y búsqueda avanzada en `GET /api/routines`:** Añadir soporte para `page`, `limit`, búsqueda por texto en `name`/`description` y filtrado por `author` o múltiples `climbingTypes`.
* **Gestión de usuarios por parte del administrador:** Añadir endpoints protegidos por `isAdmin` (`/api/users`) para listar usuarios, promocionar escaladores a `trainer` o desactivar cuentas.
* **Tests de integración con base de datos en memoria:** Ampliar la suite de Vitest utilizando `mongodb-memory-server` y `supertest` para probar los endpoints HTTP completos de extremo a extremo.
* **Rate Limiting y cabeceras de seguridad:** Incorporar `express-rate-limit` (especialmente en `/api/auth/login` y `/api/auth/register`) y `helmet` para reforzar la seguridad en producción.
* **Validación de esquemas de entrada con Zod:** Validar los `req.body` y `req.query` antes de llegar a los controladores para ofrecer mensajes de error aún más detallados y tipado inferido automáticamente.

---

## 10. Evolución del proyecto (Logs de Git)

El desarrollo del repositorio se ha estructurado de forma incremental a través de los siguientes hitos:

* **`c3a1299` (20 nov 2026):** *Initial commit* — Inicialización del repositorio y estructura base.
* **`1c002cb` (23 nov 2026):** *base de proyecto* — Configuración inicial de Express/TypeScript e implementación del sistema base de autenticación.
* **`bb0ba66` (29 nov 2026):** *archivos generales* — Incorporación de `Dockerfile` y `docker-compose.yml`, ajustes en paquetes, autenticación y estructuración de rutas.
* **`a514e69` (29 nov 2026):** *cambios para postman* — Creación y ajuste de la colección de pruebas funcionales en Postman (`routines-api.postman_collection.json`).
* **`fd1199e` (29 nov 2026):** *datos* — Incorporación del script de inicialización de MongoDB (`database/scripts/01-seed.js`) con usuarios y rutinas de escalada.
* **`f1c4a30` y `f957795` (29 nov 2026):** *cambios en swagger / más cambios en swagger* — Documentación completa de endpoints, esquemas y respuestas en OpenAPI (`src/docs/*.yaml` y `src/config/swagger.ts`).