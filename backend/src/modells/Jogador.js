import mongoose from "mongoose";

const jogadorSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    numeroCamisa: { type: Number, required: true, min: 1, max: 99, validate: Number.isInteger },
    posicao: { type: String, default: "Não informada", trim: true },
    time: { type: mongoose.Schema.Types.ObjectId, ref: "Time", required: true },
  },
  {
    collection: "jogadores",
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);
jogadorSchema.index({ time: 1, numeroCamisa: 1 }, { unique: true });

export const Jogador = mongoose.model("Jogador", jogadorSchema);
