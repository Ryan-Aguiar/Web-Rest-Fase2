import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { Usuario } from "../models/Usuario.js";
import { AppError, erroCampo } from "../utils/AppError.js";
import { assinarToken } from "../middlewares/auth.js";

export async function registrar(req, res) {
  const { nome, email, senha } = req.dados;
  if (await Usuario.exists({ email }))
    throw erroCampo(409, "email", "Este e-mail já está cadastrado.");
  const senhaHash = await bcrypt.hash(senha, env.bcryptRounds);
  const usuario = await Usuario.create({
    nome,
    email,
    senhaHash,
    perfil: "capitao",
  });
  res.status(201).json(usuario);
}

export async function login(req, res) {
  const { email, senha } = req.body;
  const usuario = await Usuario.findOne({ email }).select("+senhaHash");
  const ok = usuario && await bcrypt.compare(senha, usuario.senhaHash);
  if (!ok) throw new AppError(401, "E-mail ou senha incorretos.");
  const { token, expiraEm } = assinarToken(usuario);
  res.json({ token, expiraEm, usuario });
}

export async function eu(req, res) {
  res.json(req.usuario);
}
