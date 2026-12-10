export const normalizar = (valor) =>
  String(valor || "")
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export const escaparRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function inteiro(valor) {
  if (typeof valor === "number") return valor;
  if (typeof valor === "string" && /^-?\d+$/.test(valor.trim())) return Number(valor);
  return NaN;
}

export function parametrosPagina({ page, limit } = {}, padrao = 6) {
  const tamanho = Math.max(1, Math.min(100, inteiro(limit) || padrao));
  const pagina = Math.max(1, inteiro(page) || 1);
  return { page: pagina, limit: tamanho };
}
export function montarPagina(data, total, { page, limit }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { data, page: Math.min(page, totalPages), limit, total, totalPages };
}

// Retorna { mensagem, campo } ou null.
export function validarResultado(partida, dados, jogadores) {
  const placares = ["placarCasa", "placarFora"];
  for (const campo of placares) {
    const valor = inteiro(dados[campo]);
    if (!Number.isSafeInteger(valor) || valor < 0)
      return { campo, mensagem: "Informe um número inteiro maior ou igual a zero." };
  }
  const a = inteiro(dados.placarCasa),
    b = inteiro(dados.placarFora);
  const gols = dados.gols;
  if (!Array.isArray(gols) || gols.some((g) =>
    !g || typeof g.jogador !== "string" || typeof g.time !== "string"
  ))
    return { campo: "gols", mensagem: "Lista de gols inválida." };
  const casa = String(partida.timeCasa),
    fora = String(partida.timeFora);
  if (
    gols.length !== a + b ||
    gols.filter((g) => String(g.time) === casa).length !== a ||
    gols.filter((g) => String(g.time) === fora).length !== b
  )
    return {
      campo: "gols",
      mensagem:
        "A quantidade de gols listados difere do placar informado para cada time.",
    };
  for (const g of gols) {
    if (
      ![casa, fora].includes(String(g.time)) ||
      !jogadores.some(
        (j) =>
          String(j._id) === String(g.jogador) &&
          String(j.time) === String(g.time),
      )
    )
      return {
        campo: "gols",
        mensagem: "Cada autor de gol deve pertencer ao time informado na partida.",
      };
    const m = inteiro(g.minuto);
    if (!Number.isInteger(m) || m < 0 || m > 120)
      return { campo: "gols", mensagem: "Informe um minuto inteiro entre 0 e 120." };
  }
  return null;
}
