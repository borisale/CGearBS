import { Router } from "express";
import routinesController from "../controllers/routines.controller.ts";
import { isAuthenticated, isAdmin, isTrainerOrAdmin } from "../middlewares/auth.middleware.ts";

// Documentación de estas rutas (Swagger): src/docs/auth.yaml
const routinesRouter = Router();

// Routines: leer es público; crear, editar y borrar requiere login
routinesRouter.get("/", routinesController.getAll);
routinesRouter.get("/:id", routinesController.getById);
routinesRouter.post("/", isAuthenticated, isTrainerOrAdmin, routinesController.create);
routinesRouter.patch("/:id", isAuthenticated, routinesController.update);
routinesRouter.delete("/:id", isAuthenticated, routinesController.remove);


export default routinesRouter;
