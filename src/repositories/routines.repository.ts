import { RoutinesModel, type RoutineDocument, type IRoutine } from "../models/routines.model.ts";
import type { ClimbingType, CLIMBINGTYPES } from "../config/constants.ts";

// populate("author", "username"): cambia el id del autor por { _id, username }.
// Solo pedimos el username: el email de otros usuarios nunca sale de la API.

/**
 * Lista los rutinas, las más recientes primero, con el nombre de su autor.
 *
 * @param climbingType - Si llega, solo los entrenamientos específicos de ese tipo de escalada
 * @returns La lista de rutinas (vacía si no hay ninguno)
 */
const getRoutines = async (climbingType?: ClimbingType): Promise<RoutineDocument[]> => {
  const filter = climbingType ? { climbingTypes: climbingType } : {};
  return RoutinesModel.find(filter).sort({ createdAt: -1 }).populate("author", "username");
};

/**
 *
 *
 * @param id - El _id de la rutina
 * @returns La rutina o null si no existe
 */
const getRoutineById = async (id: string): Promise<RoutineDocument | null> => {
  return RoutinesModel.findById(id).populate("author", "username");
};

/**
 * Crea una routine.
 *
 * @param data - Los datos de la rotuine, con el autor ya puesto
 * @returns La routine creada, con el nombre del autor
 */
const createRoutine = async (data: IRoutine): Promise<RoutineDocument> => {
  const routine = await RoutinesModel.create(data);
  return routine.populate("author", "username");
};

/**
 * Guarda los cambios de una routine. save() ejecuta las validaciones del esquema.
 *
 * @param routine - La routine modificado en memoria
 * @returns La routine guardada, con el nombre del autor
 */
const saveRoutine = async (routine: RoutineDocument): Promise<RoutineDocument> => {
  await routine.save();
  return routine.populate("author", "username");
};

/**
 * Borra un routine (y con él sus soluciones, que van dentro).
 *
 * @param routine - El routine a borrar
 */
const deleteRoutine = async (routine: RoutineDocument): Promise<void> => {
  await routine.deleteOne();
};

export { getRoutines, getRoutineById, createRoutine, saveRoutine, deleteRoutine };
