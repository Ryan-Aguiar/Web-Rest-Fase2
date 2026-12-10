// Erro de negócio com status HTTP e lista opcional de erros por campo.
// Formato de resposta: { message, erros: [{ campo, mensagem }] }
export class AppError extends Error {
  constructor(status, message, erros = []) {
    super(message);
    this.status = status;
    this.erros = erros;
  }
}
export const erroCampo = (status, campo, mensagem) =>
  new AppError(status, mensagem, [{ campo, mensagem }]);

// Converte uma lista de erros de campo em um único AppError 400.
export function lancarSeInvalido(erros) {
  if (!erros.length) return;
  throw new AppError(
    400,
    erros.length === 1
      ? erros[0].mensagem
      : "Corrija os campos destacados e tente novamente.",
    erros,
  );
}
