export const AUTH_KEY = "arenauni:session:v1";
const MODE_KEY = "arenauni:demo-mode";
const BASE = (import.meta.env?.VITE_API_URL || "/api/v1").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 400, detalhes = []) {
    super(message);
    this.status = status;
    this.detalhes = detalhes; // [{ campo, mensagem }] vindo da API
  }
}

export function readSession() {
  try {
    const s = JSON.parse(localStorage.getItem(AUTH_KEY));
    if (s?.token && s?.usuario && s.expiraEm > Date.now()) return s;
  } catch {
    /* sessão inválida */
  }
  localStorage.removeItem(AUTH_KEY);
  return null;
}

export function setDemoMode(mode) {
  localStorage.setItem(MODE_KEY, mode);
}
export function getDemoMode() {
  return localStorage.getItem(MODE_KEY) || "normal";
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function simular(leitura) {
  const modo = getDemoMode();
  if (modo === "lento") await delay(2200);
  if (leitura && modo === "erro")
    throw new ApiError(
      "Não foi possível carregar os dados. Falha simulada para a apresentação.",
      503,
    );
}

function queryString(query = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query))
    if (v !== undefined && v !== null && v !== "") p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

async function http(method, caminho, { body, query, semSessao = false } = {}) {
  await simular(method === "GET");
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const sessao = readSession();
  if (sessao && !semSessao) headers.Authorization = `Bearer ${sessao.token}`;
  let resposta;
  try {
    resposta = await fetch(`${BASE}${caminho}${queryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Não foi possível conectar ao servidor. Verifique se a API está em execução.",
      503,
    );
  }
  if (resposta.status === 204) return null;
  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    /* resposta sem JSON */
  }
  if (!resposta.ok) {
    if (resposta.status === 401 && !semSessao && readSession()?.token === sessao?.token) {
      localStorage.removeItem(AUTH_KEY);
      window.dispatchEvent(new Event("arenauni:expired"));
    }
    throw new ApiError(
      dados?.message || `Erro ${resposta.status} ao falar com o servidor.`,
      resposta.status,
      dados?.erros || [],
    );
  }
  return dados;
}
const get = (c, query) => http("GET", c, { query });

async function listarTodasPartidas(filtro) {
  const primeira = await get("/partidas", { ...filtro, limit: 100 });
  const demais = [];
  for (let page = 2; page <= primeira.totalPages; page += 1)
    demais.push(...(await get("/partidas", { ...filtro, limit: 100, page })).data);
  return [...primeira.data, ...demais];
}
const pick = (obj, campos) =>
  Object.fromEntries(campos.filter((k) => k in obj).map((k) => [k, obj[k]]));

export const api = {
  // Autenticação
  login: (email, senha) =>
    http("POST", "/auth/login", { body: { email, senha }, semSessao: true }),
  cadastrar: ({ nome, email, senha }) =>
    http("POST", "/auth/register", {
      body: { nome, email, senha },
      semSessao: true,
    }),

  // Catálogo e campeonatos
  catalogo: () => get("/catalogo"),
  listarCampeonatos: (f = {}) =>
    get("/campeonatos", pick(f, ["nome", "modalidade", "status", "page", "limit"])),
  async detalheCampeonato(id) {
    const [campeonato, classificacao, artilharia, partidas] =
      await Promise.all([
        get(`/campeonatos/${id}`),
        get(`/campeonatos/${id}/classificacao`),
        get(`/campeonatos/${id}/artilharia`),
        listarTodasPartidas({ campeonato: id }),
      ]);
    return {
      campeonato,
      times: campeonato.times,
      partidas,
      classificacao,
      artilharia,
    };
  },
  salvarCampeonato: (dados, id) => {
    const body = pick(dados, ["nome", "modalidade", "dataInicio", "dataFim", "status"]);
    return id
      ? http("PUT", `/campeonatos/${id}`, { body })
      : http("POST", "/campeonatos", { body });
  },
  excluirCampeonato: (id) => http("DELETE", `/campeonatos/${id}`),

  // Times e jogadores
  listarTimes: (f = {}) =>
    get("/times", pick(f, ["nome", "curso", "campeonato", "page", "limit"])),
  async detalheTime(id) {
    const [time, jogadores, partidas, catalogo] = await Promise.all([
      get(`/times/${id}`),
      get("/jogadores", { times: id }),
      listarTodasPartidas({ time: id }),
      get("/catalogo"),
    ]);
    return {
      time,
      campeonato: time.campeonatoInfo,
      jogadores,
      partidas,
      times: catalogo.times,
      capitao: time.capitaoInfo || { nome: "—" },
    };
  },
  salvarTime: (dados, id) =>
    id
      ? http("PUT", `/times/${id}`, { body: pick(dados, ["nome", "curso"]) })
      : http("POST", "/times", {
          body: pick(dados, ["nome", "curso", "campeonato"]),
        }),
  excluirTime: (id) => http("DELETE", `/times/${id}`),
  salvarJogador: (dados, id) => {
    const body = pick(dados, ["nome", "numeroCamisa", "posicao"]);
    return id
      ? http("PUT", `/jogadores/${id}`, { body })
      : http("POST", `/times/${dados.time}/jogadores`, { body });
  },
  excluirJogador: (id) => http("DELETE", `/jogadores/${id}`),

  // Partidas
  listarPartidas: (f = {}) =>
    get("/partidas", pick(f, ["campeonato", "time", "status", "data", "page", "limit"])),
  async detalhePartida(id) {
    const partida = await get(`/partidas/${id}`);
    const [campeonato, jogadores, catalogo] = await Promise.all([
      get(`/campeonatos/${partida.campeonato}`),
      get("/jogadores", { times: `${partida.timeCasa},${partida.timeFora}` }),
      get("/catalogo"),
    ]);
    return { partida, campeonato, times: catalogo.times, jogadores };
  },
  salvarPartida: (dados, id) => {
    const body = pick(dados, ["campeonato", "timeCasa", "timeFora", "dataHora", "local", "rodada"]);
    return id
      ? http("PUT", `/partidas/${id}`, { body })
      : http("POST", "/partidas", { body });
  },
  resultado: (id, dados) =>
    http("POST", `/partidas/${id}/resultado`, {
      body: pick(dados, ["placarCasa", "placarFora", "gols"]),
    }),
  cancelarPartida: (id) => http("PATCH", `/partidas/${id}/cancelar`),
  excluirPartida: (id) => http("DELETE", `/partidas/${id}`),

  dashboard: () => get("/dashboard"),
};
