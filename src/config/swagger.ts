import swaggerJSDoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { CLIMBINGTYPES } from "./constants.ts";
import { env } from "./env.ts";

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "CGearBS API",
      version: "1.0.0",
      description:
        "Una plataforma de entrenamiento para encontrar un entrenamiento adaptado a tu forma de escalar y a tu tipo de escalada preferido, " +
        "solo se elige un tipo de escalada y la web se ocupa de encontrar el entrenador.\n\n" +
        "Para encontrar el entrenaor, haz login: el navegador guarda la cookie con el token y la envía sola. Luego elige el tipo de escalada y " +
        "le saldrá al usuario la rutina que tendrá que realizar en su día a día." +
        "Para probar el inicio de sesión puedes copiar el token de la respuesta y pegarlo en **Authorize** (cabecera Authorization).\n\n" +
        "Usuarios de prueba (seed), todos con la contraseña `supersecreta`: " +
        "`admin@cgearbs.dev` (admin), `ana@cgear.com`, `ander@cgear.com`, `urko@cgear.com`.",
    },
    servers: [{ url: `http://localhost:${env.APP_PORT}`, description: "Desarrollo" }],
    tags: [
      { name: "Auth", description: "Registro, login y usuario actual" },
      { name: "Routines", description: "CRUD de routines" }
    ],
    components: {
      securitySchemes: {
        // Dos formas de enviar el token: cabecera "Authorization: Bearer <token>" o cookie "token"
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        cookieAuth: { type: "apiKey", in: "cookie", name: "token" },
      },
      schemas: {
        CLIMBINGTYPES: { type: "string", enum: [...CLIMBINGTYPES], example: "boulder" },
      },
    },
    security: [{ bearerAuth: [] }, { cookieAuth: [] }],
  },
  apis: ["./src/docs/*.yaml"],
};

const swaggerSpec = swaggerJSDoc(options);

export { swaggerUi, swaggerSpec };
