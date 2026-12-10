import mongoose from "mongoose";

const golSchema = new mongoose.Schema(
  {
    jogador: { type: mongoose.Schema.Types.ObjectId, ref: "Jogador", required: true },
    time: { type: mongoose.Schema.Types.ObjectId, ref: "Time", required: true },
    minuto: { type: Number, required: true, min: 0, max: 120 },
  },
  { _id: false },
);

const partidaSchema = new mongoose.Schema(
  {
    campeonato: { type: mongoose.Schema.Types.ObjectId, ref: "Campeonato", required: true },
    timeCasa: { type: mongoose.Schema.Types.ObjectId, ref: "Time", required: true },
    timeFora: { type: mongoose.Schema.Types.ObjectId, ref: "Time", required: true },
    dataHora: { type: String, required: true }, // AAAA-MM-DDTHH:mm
    local: { type: String, required: true, trim: true },
    rodada: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["agendada", "finalizada", "cancelada"], default: "agendada" },
    placarCasa: { type: Number, default: null },
    placarFora: { type: Number, default: null },
    gols: { type: [golSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);
partidaSchema.index({ campeonato: 1, status: 1, dataHora: 1 });
partidaSchema.index({ timeCasa: 1, dataHora: 1 });
partidaSchema.index({ timeFora: 1, dataHora: 1 });

export const Partida = mongoose.model("Partida", partidaSchema);
