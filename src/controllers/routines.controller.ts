import type { Request, Response } from "express";
import { Types } from "mongoose";
import { getRoutines, getRoutineById, createRoutine, saveRoutine, deleteRoutine } from "../repositories/routines.repository.ts";
import type { IRoutine } from "../models/routines.model.ts";
import { isClimbingType } from "../config/constants.ts";
import { isOwnerOrAdmin } from "../utils/permissions.ts";
import { HttpError } from "../utils/HttpError.ts";

// Los campos que el usuario puede escribir. Nunca author ni solutions
const EDITABLE_FIELDS = ["name", "errorMessage", "description", "code", "climbingTypes"] as const;

type RoutineBody = Pick<IRoutine, typeof EDITABLE_FIELDS[number]>;

// Los parámetros de la URL: /routines/:id
type RoutineParams = { id: string };

/**
 * Lista las rutinas, filtrados por tipo de escalada GET /api/routines?climbingType=boulder
 *
 * @param req - query.climbingType (opcional): una de climbingTypes
 * @param res - 200 con la lista de los tipos de escalada, los más recientes primero
 * @throws {HttpError} 400 si el tipo de escalada no existe
 */
const getAll = async (req: Request, res: Response): Promise<void> => {
  const { climbingType } = req.query;

  if (climbingType !== undefined && !isClimbingType(climbingType)) {
    throw new HttpError(400, `La tecnología "${climbingType}" no existe`);
  }

  const routine = await getRoutines(climbingType);
  res.json({ data: routine });
};

/**
 * Devuelve un entrenamiento con el nombre de su autor y sus entrenamientos específicos para el tipo de escalada. GET /api/climbingTypes/:id
 *
 * @param req - params.id: el _id del tipo de escalada
 * @param res - 200 con el tipo de escalada
 * @throws {HttpError} 404 si el entrenador no realiza entrenamientos para ese tipo de escalada
 */
const getById = async (req: Request<RoutineParams>, res: Response): Promise<void> => {
  const routine = await getRoutineById(req.params.id);
  if (!routine) {
    throw new HttpError(404, "Este entrenador no realiza entrenamientos enfocados para ese tipo de escalada");
  }
  res.json({ data: routine });
};

/**
 * Registra un entreno nuevo. POST /api/routines
 *
 *
 * @param req - body: name, description, climbingType y, opcionales, errorMessage y code
 * @param res - 201 con la routine creado
 * @throws {mongoose.Error.ValidationError} 400 si algún campo no es válido (lo traduce el errorHandler)
 */
const create = async (req: Request<{}, {}, RoutineBody>, res: Response): Promise<void> => {
  // Cogemos SOLO los campos permitidos (si envían author o solutions, se ignoran)
  const { name, errorMessage, description, code, climbingTypes } = req.body;

  const routine = await createRoutine({
    name,
    errorMessage,
    description,
    code,
    climbingTypes,
    author: new Types.ObjectId(req.user!._id), // el autor sale del token, nunca del body
  });

  res.status(201).json({ data: routine });
};

/**
 * Edita una routine: solo el autor o un admin. PATCH /api/routines/:id
 *
 *
 * @param req - params.id y, en el body, los campos a cambiar
 * @param res - 200 con la routine actualizado
 * @throws {HttpError} 404 si la rutina no existe
 * @throws {HttpError} 403 si el usuario no es el autor ni admin
 */
const update = async (req: Request<RoutineParams, {}, Partial<RoutineBody>>, res: Response): Promise<void> => {
  const routine = await getRoutineById(req.params.id);
  if (!routine) {
    throw new HttpError(404, "Esa rutina no existe");
  }
  if (!isOwnerOrAdmin(req.user!, routine.author)) {
    throw new HttpError(403, "Solo el autor o un admin pueden editar esta rutina");
  }

  // Solo cambiamos los campos permitidos que hayan llegado en el body
  for (const field of EDITABLE_FIELDS) {
    if (req.body[field] !== undefined) {
      routine.set(field, req.body[field]);
    }
  }

  const updatedRoutine = await saveRoutine(routine); // save() ejecuta las validaciones del esquema
  res.json({ data: updatedRoutine });
};

/**
 * Borra una routine: solo el autor o un admin. DELETE /api/routines/:id
 *
 * @param req - params.id: el _id de la routine
 * @param res - 200 con un mensaje de confirmación
 * @throws {HttpError} 404 si la routine no existe
 * @throws {HttpError} 403 si el usuario no es el autor ni admin
 */
const remove = async (req: Request<RoutineParams>, res: Response): Promise<void> => {
  const routine = await getRoutineById(req.params.id);
  if (!routine) {
    throw new HttpError(404, "Esa rutina no existe");
  }
  if (!isOwnerOrAdmin(req.user!, routine.author)) {
    throw new HttpError(403, "Solo el autor o un admin pueden borrar esta rutina");
  }

  await deleteRoutine(routine);
  res.json({ message: "Rutina eliminada del sistema" });
};

export default { getAll, getById, create, update, remove };
