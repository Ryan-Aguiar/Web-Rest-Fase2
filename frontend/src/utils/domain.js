export function calcularClassificacao(times, partidas, campeonatoId) {
  const tabela = new Map(
    times
      .filter((t) => t.campeonato === campeonatoId)
      .map((t) => [
        t._id,
        {
          time: t,
          pontos: 0,
          jogos: 0,
          vitorias: 0,
          empates: 0,
          derrotas: 0,
          golsPro: 0,
          golsContra: 0,
          saldo: 0,
        },
      ]),
  );
  for (const p of partidas.filter(
    (p) => p.campeonato === campeonatoId && p.status === "finalizada",
  )) {
    const casa = tabela.get(p.timeCasa),
      fora = tabela.get(p.timeFora);
    if (!casa || !fora) continue;
    for (const [linha, pro, contra] of [
      [casa, p.placarCasa, p.placarFora],
      [fora, p.placarFora, p.placarCasa],
    ]) {
      linha.jogos++;
      linha.golsPro += pro;
      linha.golsContra += contra;
      linha.saldo = linha.golsPro - linha.golsContra;
      if (pro > contra) {
        linha.vitorias++;
        linha.pontos += 3;
      } else if (pro === contra) {
        linha.empates++;
        linha.pontos++;
      } else linha.derrotas++;
    }
  }
  return [...tabela.values()].sort(
    (a, b) =>
      b.pontos - a.pontos ||
      b.vitorias - a.vitorias ||
      b.saldo - a.saldo ||
      b.golsPro - a.golsPro ||
      a.time.nome.localeCompare(b.time.nome, "pt-BR"),
  );
}

export function calcularArtilharia(jogadores, times, partidas, campeonatoId) {
  const gols = new Map();
  for (const p of partidas.filter(
    (p) => p.campeonato === campeonatoId && p.status === "finalizada",
  )) {
    for (const gol of p.gols)
      gols.set(gol.jogador, (gols.get(gol.jogador) || 0) + 1);
  }
  return jogadores
    .filter((j) => gols.has(j._id))
    .map((j) => ({
      jogador: j,
      time: times.find((t) => t._id === j.time),
      gols: gols.get(j._id),
    }))
    .sort(
      (a, b) =>
        b.gols - a.gols ||
        a.jogador.nome.localeCompare(b.jogador.nome, "pt-BR"),
    );
}

export function validarResultado(partida, dados, jogadores) {
  const a = Number(dados.placarCasa),
    b = Number(dados.placarFora);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0)
    return "Os placares devem ser números inteiros maiores ou iguais a zero.";
  const gols = dados.gols || [];
  if (
    gols.length !== a + b ||
    gols.filter((g) => g.time === partida.timeCasa).length !== a ||
    gols.filter((g) => g.time === partida.timeFora).length !== b
  )
    return "A quantidade de gols listados difere do placar informado para cada time.";
  for (const g of gols) {
    if (
      ![partida.timeCasa, partida.timeFora].includes(g.time) ||
      !jogadores.some((j) => j._id === g.jogador && j.time === g.time)
    )
      return "Cada autor de gol deve pertencer ao time informado na partida.";
    if (
      !Number.isInteger(Number(g.minuto)) ||
      Number(g.minuto) < 0 ||
      Number(g.minuto) > 120
    )
      return "Informe um minuto inteiro entre 0 e 120.";
  }
  return null;
}

export function paginar(lista, { page = 1, limit = 6 } = {}) {
  const tamanho = Math.max(1, Math.min(50, Number(limit) || 6));
  const totalPages = Math.max(1, Math.ceil(lista.length / tamanho));
  const atual = Math.max(1, Math.min(totalPages, Number(page) || 1));
  return {
    data: lista.slice((atual - 1) * tamanho, atual * tamanho),
    page: atual,
    limit: tamanho,
    total: lista.length,
    totalPages,
  };
}
export const normalizar = (valor) =>
  String(valor || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
