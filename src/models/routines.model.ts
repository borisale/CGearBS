import { Schema, model, type HydratedDocument, type Model, type Types } from "mongoose";
import { CLIMBINGTYPES, type ClimbingType } from "../config/constants.ts";


export interface IRoutine {
  name: string;
  errorMessage?: string;
  description: string;
  code?: string;
  climbingTypes: ClimbingType[];
  author: Types.ObjectId; // REFERENCIA a User (se rellena con populate)
}


export type RoutineDocument = HydratedDocument<IRoutine>;

// El tipo del modelo: Model<datos, consultas, métodos, virtuales, documento>
type RoutinesModelType = Model<IRoutine, {}, {}, {}, RoutineDocument>;

const routineSchema = new Schema<IRoutine, RoutinesModelType>(
  {
    name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      minlength: [3, "El nombre debe tener al menos 3 caracteres"],
      maxlength: [60, "El nombre no puede tener más de 60 caracteres"],
    },
    errorMessage: {
      type: String,
      trim: true,
      maxlength: [500, "El mensaje de error no puede tener más de 500 caracteres"],
    },
    description: {
      type: String,
      required: [true, "La descripción es obligatoria"],
      trim: true,
      maxlength: [2000, "La descripción no puede tener más de 2000 caracteres"],
    },
    code: {
      type: String,
      maxlength: [3000, "El código no puede tener más de 3000 caracteres"],
    },
    climbingTypes: {
      type: [{ type: String, enum: { values: CLIMBINGTYPES, message: 'El tipo de escalada "{VALUE}" no existe' } }],
      validate: {
        validator: (list: string[]) => list.length > 0,
        message: "Indica al menos un tipo de escalada",
      },
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false }, // sin __v en las respuestas
  },
);


export const RoutinesModel = model<IRoutine, RoutinesModelType>("Routines", routineSchema);

