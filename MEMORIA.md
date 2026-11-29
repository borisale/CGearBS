# Memoria del Proyecto — CGearBS API

## 1. Descripción de la API

**CGearBS** es una API REST orientada al mundo de la escalada deportiva y de montaña que conecta a escaladores con entrenadores especializados. El problema que resuelve es la centralización y estructuración de rutinas de entrenamiento específicas según la modalidad de escalada practicada (`boulder`, `lead`, `trad`, `big wall`, `psicobloc`, `free soloing`, `alpinism` y `speed`), permitiendo filtrar sesiones de entrenamiento por disciplina y garantizar que solo entrenadores verificados o administradores puedan publicarlas y gestionarlas.

La API gestiona dos entidades principales:
* **Usuarios (`User`):** Representa a los miembros de la plataforma, diferenciados por roles (`user` para escaladores que consultan rutinas, `trainer` para entrenadores que publican y mantienen sus propias rutinas, y `admin` para la gestión global).
* **Rutinas (`Routines`):** Representa cada sesión o plan de entrenamiento publicado por un entrenador, con título, descripción detallada, código identificador de ejercicio, advertencias/mensajes de error o precaución, modalidades de escalada aplicables y referencia a su autor.

---

## 2. Por qué MongoDB

Se ha elegido **MongoDB** (junto con Mongoose como ODM) por los siguientes motivos técnicos:
* **Modelado natural de listas y atributos variables:** Cada rutina puede pertenecer simultáneamente a varias modalidades de escalada (`climbingTypes: ["boulder", "lead"]`) y contar con campos opcionales como `code` o `errorMessage`. En MongoDB, almacenar este array directamente dentro del documento permite filtrar de forma nativa e indexable sin necesidad de tablas intermedias.
* **Integración directa con el ecosistema Node.js/TypeScript:** Los documentos BSON/JSON viajan de forma prácticamente transparente desde la base de datos hasta las respuestas HTTP de Express, evitando mapeos objeto-relacionales complejos.

**¿Qué habría cambiado con una base de datos SQL (PostgreSQL / MySQL)?**
De haber utilizado un motor relacional, habría sido necesario normalizar la relación muchos-a-muchos entre rutinas y modalidades de escalada creando al menos tres tablas (`users`, `routines` y una tabla pivote `routine_climbing_types`, o un catálogo `climbing_types`), además de realizar `JOIN` en cada consulta de listado y detalle. Asimismo, cualquier evolución futura del esquema (como añadir bloques de series/repeticiones heterogéneos por rutina) habría exigido migraciones estrictas de esquema (`ALTER TABLE`).

---

## 3. Modelo de datos

El diseño de datos combina **embebido** para atributos propios del documento y **referencias** para la relación con los usuarios:

### Esquema `User` (`src/models/user.model.ts`)
* `username` (`String`, único, 3-20 caracteres, obligatorio).
* `email` (`String`, único, en minúsculas, formato validado, obligatorio).
* `password` (`String`, hash generado con `bcrypt`, obligatorio y excluido por defecto en las consultas mediante `select: false`).
* `role` (`String`, enumerado `["user", "trainer", "admin"]`, por defecto `"user"`).
* `createdAt` / `updatedAt` (`Date`, gestionados automáticamente por `timestamps: true`).

### Esquema `Routines` (`src/models/routines.model.ts`)
* `name` (`String`, 3-60 caracteres, obligatorio).
* `description` (`String`, hasta 2000 caracteres, obligatorio).
* `errorMessage` (`String`, hasta 500 caracteres, opcional — advertencias técnicas o de seguridad).
* `code` (`String`, hasta 3000 caracteres, opcional — código de referencia de la sesión).
* `climbingTypes` (`[String]`, **embebido**, array obligatorio con al menos 1 elemento validado contra `CLIMBINGTYPES`).
* `author` (`ObjectId`, **referenciado** al modelo `User`, obligatorio).
* `createdAt` / `updatedAt` (`Date`, gestionados automáticamente por `timestamps: true`).

**Justificación de embebido vs. referenciado:**
* **Embebido (`climbingTypes`):** Se embebe como array de strings dentro de la rutina porque es una lista acotada de valores constantes que siempre se leen y editan junto con la rutina. No tiene sentido hacer una consulta adicional para obtener las modalidades de un entrenamiento.
* **Referenciado (`author`):** Se referencia mediante `ObjectId` (`ref: "User"`) en lugar de copiar los datos del usuario dentro de cada rutina para evitar duplicidad de información y mantener una única fuente de verdad. Si un entrenador actualiza su nombre o se gestiona su cuenta, `populate("author", "username")` refleja siempre el dato actual exponiendo únicamente el `username` (nunca su email ni su contraseña).

---

## 4. Arquitectura

El proyecto sigue una **arquitectura por capas** sobre Node.js (v24 con soporte nativo para ejecución directa de TypeScript), Express 5 y Mongoose:

```text
CGearBS/
├── database/scripts/01-seed.js   # Script de inicialización de datos de prueba en Mongo
├── postman/                      # Colección de Postman para pruebas funcionales
├── src/
│   ├── config/                   # Configuración global: env.ts, db.ts, constants.ts, swagger.ts
│   ├── controllers/              # Lógica HTTP: validación de entrada, llamadas a repositorios y respuestas
│   ├── docs/                     # Especificación OpenAPI/Swagger en archivos YAML
│   ├── middlewares/              # Interceptores: autenticación JWT, autorización y errores globales
│   ├── models/                   # Esquemas, interfaces y validaciones de Mongoose
│   ├── repositories/             # Capa de acceso a datos (única capa que interactúa con Mongoose)
│   ├── routes/                   # Definición de endpoints y asignación de middlewares
│   ├── types/                    # Ampliación de tipos globales de Express (req.user)
│   ├── utils/                    # Utilidades reutilizables (HttpError y comprobación de permisos)
│   └── index.ts                  # Punto de entrada de la aplicación
└── tests/                        # Batería de tests unitarios con Vitest