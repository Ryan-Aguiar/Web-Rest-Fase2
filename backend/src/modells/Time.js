import mongoose from "mongoose";
import { normalizar } from "../utils/domain.js";

const timeSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    nomeChave: { type: String, select: false },
    curso: { type: String, required: true, trim: true },
    cursoChave: { type: String, select: false },
    cor: { type: String, default: "#cae9a3" },
    campeonato: { type: mongoose.Schema.Types.ObjectId, ref: "Campeonato", required: true },
    capitao: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.nomeChave;
        delete ret.cursoChave;
        delete ret.__v;
        return ret;
      },
    },
  },
);
timeSchema.pre("validate", function () {
  this.nomeChave = normalizar(this.nome);
  this.cursoChave = normalizar(this.curso);
});
timeSchema.index({ campeonato: 1, nomeChave: 1 }, { unique: true });
timeSchema.index({ capitao: 1 });

export const Time = mongoose.model("Time", timeSchema);
