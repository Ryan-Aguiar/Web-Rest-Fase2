import mongoose from "mongoose";
import { normalizar } from "../utils/domain.js";

const campeonatoSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    nomeChave: { type: String, select: false }, // nome sem acento/caixa, usado nos filtros
    modalidade: { type: String, enum: ["futsal", "volei", "basquete"], required: true },
    dataInicio: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    dataFim: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: {
      type: String,
      enum: ["inscricoes", "em_andamento", "encerrado"],
      default: "inscricoes",
    },
    organizador: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.nomeChave;
        delete ret.__v;
        return ret;
      },
    },
  },
);
campeonatoSchema.pre("validate", function () {
  this.nomeChave = normalizar(this.nome);
});
campeonatoSchema.index({ status: 1, modalidade: 1 });

export const Campeonato = mongoose.model("Campeonato", campeonatoSchema);
