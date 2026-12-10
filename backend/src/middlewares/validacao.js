import { body, param, validationResult } from "express-validator";
import { lancarSeInvalido } from "../utils/AppError.js";
import { emailValido, validarPartida } from "../utils/regras.js";
import { ehId, str } from "./helpers.js";

function conferirCampos(req, _res, next) {
  const erros = validationResult(req).array({ onlyFirstError: true });
  lancarSeInvalido(erros.map(({ path, msg }) => ({ campo: path, mensagem: msg })));
  next();
}

export const validarId = [
  param("id").isMongoId().withMessage("ID inválido."),
  conferirCampos,
];

export const validarLogin = [
  body("email").isString().withMessage("Informe um e-mail válido.")
    .bail().trim().custom(emailValido).withMessage("Informe um e-mail válido.")
    .bail().customSanitizer((email) => email.toLowerCase()),
  body("senha").isString().withMessage("Informe a senha.")
    .bail().custom((senha) => senha.trim().length > 0).withMessage("Informe a senha.")
    .bail().custom((senha) => Buffer.byteLength(senha, "utf8") <= 72)
    .withMessage("A senha pode ter até 72 bytes."),
  conferirCampos,
];

export const validarCampeonatoId = [
  body("campeonato").custom(ehId).withMessage("Selecione um campeonato."),
  conferirCampos,
];

export function validarDados(regra) {
  return (req, _res, next) => {
    const { valor, erros } = regra(req.body ?? {});
    lancarSeInvalido(erros);
    req.dados = valor;
    next();
  };
}

export const validarAgenda = [
  validarCampeonatoId,
  body("timeCasa").custom((id) => ehId(str(id))).withMessage("Selecione o time da casa."),
  body("timeFora").custom((id) => ehId(str(id))).withMessage("Selecione o time visitante."),
  conferirCampos,
  validarDados(validarPartida),
];
