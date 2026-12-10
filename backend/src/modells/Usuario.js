import mongoose from "mongoose";

const usuarioSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true, minlength: 3 },
    email: { type: String, required: true, trim: true, lowercase: true },
    senhaHash: { type: String, required: true, select: false },
    perfil: { type: String, enum: ["organizador", "capitao"], default: "capitao" },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.senhaHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);
usuarioSchema.index({ email: 1 }, { unique: true });

export const Usuario = mongoose.model("Usuario", usuarioSchema);
