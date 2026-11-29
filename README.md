# CGearBS API

API REST desarrollada con **Node.js**, **Express 5**, **TypeScript** y **MongoDB** para la gestión de rutinas de entrenamiento de escalada y montaña.

---

## Tabla de contenidos
1. [Descripción de la API](#1-descripción-de-la-api)
2. [Por qué MongoDB](#2-por-qué-mongodb)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Arquitectura](#4-arquitectura)
5. [Seguridad](#5-seguridad)
6. [Endpoints](#6-endpoints)
7. [Testing](#7-testing)
8. [Retos y soluciones](#8-retos-y-soluciones)
9. [Mejoras futuras](#9-mejoras-futuras)
10. [Arranque rápido e historial de desarrollo (Git)](#10-arranque-rápido-e-historial-de-desarrollo-git)

---

## 1. Descripción de la API

**CGearBS** es una API REST orientada al entrenamiento en escalada deportiva y alpinismo que conecta a escaladores con entrenadores especializados. El problema que resuelve es la centralización y estructuración de sesiones de entrenamiento específicas según la disciplina practicada (`boulder`, `lead`, `trad`, `big wall`, `psicobloc`, `free soloing`, `alpinism` y `speed`), permitiendo filtrar rutinas por modalidad y asegurando que solo usuarios autorizados puedan publicar y administrar dichos entrenamientos.

### Entidades principales
* **Usuarios (`User`):** Representa a los miembros de la plataforma con control de acceso basado en roles:
  * `user`: escaladores que consultan el catálogo de rutinas.
  * `trainer`: entrenadores que publican, editan y eliminan sus propias rutinas.
  * `admin`: administradores con control total sobre cualquier rutina del sistema.
* **Rutinas (`Routines`):** Representa cada sesión o plan de entrenamiento, compuesto por nombre, descripción detallada, código identificador de ejercicio, mensajes de advertencia/precaución técnica, lista de modalidades de escalada aplicables y referencia a su autor.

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
│   ├── types/                       # Extensión de tipos de Express (req.user)
│   ├── utils/                       # Clases y funciones auxiliares (HttpError y permisos)
│   └── index.ts                     # Punto de entrada, configuración de middlewares globales y servidor
├── tests/                           # Tests unitarios con Vitest
├── Dockerfile                       # Imagen de contenedor para la API
└── docker-compose.yml               # Orquestación de contenedores (API + MongoDB)