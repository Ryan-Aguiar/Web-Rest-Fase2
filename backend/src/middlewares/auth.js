import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { Usuario } from "../models/Usuario.js";

export function assinarToken(usuario) {
  const token = jwt.sign({ sub: String(usuario._id), perfil: usuario.perfil }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  const { exp } = jwt.decode(token);
  return { token, expiraEm: exp * 1000 };
}

// 401: sem token, token inválido/expirado ou usuário inexistente.
export async function autenticar(req, _res, next) {
  try {
    const [tipo, token] = (req.headers.authorization || "").split(" ");
    if (tipo !== "Bearer" || !token)
      throw new AppError(401, "Autenticação necessária. Envie o cabeçalho Authorization: Bearer <token>.");
    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (e) {
      throw new AppError(
        401,
        e.name === "TokenExpiredError"
          ? "Sua sessão expirou. Faça login novamente."
          : "Token inválido. Faça login novamente.",
      );
    }
    const usuario = await Usuario.findById(payload.sub);
    if (!usuario) throw new AppError(401, "Usuário não encontrado. Faça login novamente.");
    req.usuario = usuario;
    next();
  } catch (e) {
    next(e);
  }
}

// 403: usuário autenticado, mas sem o perfil necessário.
export const exigirPerfil =
  (...perfis) =>
  (req, _res, next) =>
    perfis.includes(req.usuario?.perfil)
      ? next()
      : next(new AppError(403, "Você não tem permissão para esta ação."));

// 403: só o organizador ou o capitão dono do time.
export function exigirDonoOuOrganizador(usuario, time) {
  if (usuario.perfil !== "organizador" && String(time.capitao) !== String(usuario._id))
    throw new AppError(403, "Você só pode gerenciar o próprio time.");
}
