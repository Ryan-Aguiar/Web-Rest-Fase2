import { AppError } from "../utils/AppError.js";

export function naoEncontrado(req, _res, next) {
  next(new AppError(404, `Rota não encontrada: ${req.method} ${req.originalUrl}`));
}

// Formato padrão de erro: { message, erros: [{ campo, mensagem }] }
export function tratarErros(err, _req, res, _next) {
  if (err instanceof AppError)
    return res.status(err.status).json({ message: err.message, erros: err.erros });

  if (err?.type === "entity.parse.failed" || err?.type === "entity.too.large") {
    const message = err.status === 413
      ? "O corpo da requisição excede 100 KB."
      : "JSON inválido no corpo da requisição.";
    return res.status(err.status).json({ message, erros: [{ campo: "body", mensagem: message }] });
  }

  if (err?.name === "ValidationError") {
    const erros = Object.values(err.errors).map((e) => ({
      campo: e.path,
      mensagem: e.message,
    }));
    return res.status(400).json({ message: "Dados inválidos.", erros });
  }
  if (err?.name === "CastError")
    return res
      .status(400)
      .json({ message: "Identificador ou valor inválido.", erros: [{ campo: err.path, mensagem: "Valor inválido." }] });

  // Índice único violado (corrida entre duas requisições): 409.
  if (err?.code === 11000) {
    const campo = Object.keys(err.keyPattern || err.keyValue || {}).find(
      (k) => !["campeonato", "time"].includes(k),
    ) || "valor";
    const nomes = { email: "Este e-mail já está cadastrado.", nomeChave: "Já existe um time com este nome no campeonato.", numeroCamisa: "Esta camisa já está em uso no time." };
    const mensagem = nomes[campo] || "Registro duplicado.";
    return res.status(409).json({
      message: mensagem,
      erros: [{ campo: campo === "nomeChave" ? "nome" : campo, mensagem }],
    });
  }
  console.error(err);
  res.status(500).json({ message: "Erro interno do servidor.", erros: [] });
}
