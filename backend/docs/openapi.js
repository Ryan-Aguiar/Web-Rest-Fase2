const ref = (nome) => ({ $ref: `#/components/schemas/${nome}` });
const json = (schema) => ({ "application/json": { schema } });
const resp = (descricao, schema) => ({ description: descricao, ...(schema ? { content: json(schema) } : {}) });
const id = { name: "id", in: "path", required: true, schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$", example: "665f1c2e8b3a4c0012a4b5c6" } };
const q = (name, description, schema = { type: "string" }) => ({ name, in: "query", description, schema });
const paginacao = (padrao = 6) => [
  q("page", "Página (padrão 1)", { type: "integer", minimum: 1 }),
  q("limit", `Itens por página (padrão ${padrao}, máximo 100)`, { type: "integer", minimum: 1, maximum: 100 }),
];
const protegido = [{ bearerAuth: [] }];
const erro401 = resp("401 — token ausente, inválido ou expirado", ref("Erro"));
const erro403 = resp("403 — perfil sem permissão ou time de outro capitão", ref("Erro"));
const erro404 = resp("404 — registro não encontrado", ref("Erro"));
const erro400 = resp("400 — dados inválidos (erros por campo)", ref("Erro"));
const erro409 = resp("409 — conflito com regra de negócio (duplicidade, limite, horário…)", ref("Erro"));
const corpo = (schema) => ({ required: true, content: json(schema) });

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "ArenaUni API",
    version: "2.0.0",
    description:
      "API REST para gestão de campeonatos universitários.\n\n" +
      "**Como testar rotas protegidas:** execute `POST /auth/login`, copie o campo `token`, clique em **Authorize** e cole o token (sem a palavra Bearer).\n\n" +
      "**Perfis:** `organizador` (campeonatos e partidas) e `capitao` (seus times e elencos).\n\n" +
      "**Erros:** sempre `{ message, erros: [{ campo, mensagem }] }`. 400 = dado inválido; 401 = não autenticado; 403 = sem permissão; 404 = não encontrado; 409 = conflito com regra de negócio.",
  },
  servers: [{ url: "/api/v1", description: "Servidor atual" }],
  tags: [
    { name: "Autenticação" }, { name: "Campeonatos" }, { name: "Times" },
    { name: "Jogadores" }, { name: "Partidas" }, { name: "Geral" },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Erro: {
        type: "object",
        properties: {
          message: { type: "string", example: "Esta camisa já está em uso no time." },
          erros: {
            type: "array",
            items: { type: "object", properties: { campo: { type: "string", example: "numeroCamisa" }, mensagem: { type: "string" } } },
          },
        },
      },
      Usuario: {
        type: "object",
        properties: { _id: { type: "string" }, nome: { type: "string" }, email: { type: "string" }, perfil: { type: "string", enum: ["organizador", "capitao"] } },
      },
      Cadastro: {
        type: "object", required: ["nome", "email", "senha"],
        properties: { nome: { type: "string", example: "Ana Souza" }, email: { type: "string", example: "ana@exemplo.com" }, senha: { type: "string", example: "Senha123" } },
      },
      Login: {
        type: "object", required: ["email", "senha"],
        properties: { email: { type: "string", example: "organizador@arenauni.demo" }, senha: { type: "string", example: "Arena@123" } },
      },
      LoginResposta: {
        type: "object",
        properties: { token: { type: "string" }, expiraEm: { type: "integer", description: "Instante de expiração (ms desde 1970); 2 horas após o login" }, usuario: ref("Usuario") },
      },
      Campeonato: {
        type: "object",
        properties: {
          _id: { type: "string" }, nome: { type: "string", example: "Copa Universitária 2026" },
          modalidade: { type: "string", enum: ["futsal", "volei", "basquete"] },
          dataInicio: { type: "string", example: "2026-11-01" }, dataFim: { type: "string", example: "2026-12-15" },
          status: { type: "string", enum: ["inscricoes", "em_andamento", "encerrado"] }, organizador: { type: "string" },
        },
      },
      CampeonatoEntrada: {
        type: "object", required: ["nome", "modalidade", "dataInicio", "dataFim"],
        properties: {
          nome: { type: "string", example: "Copa de Teste" }, modalidade: { type: "string", enum: ["futsal", "volei", "basquete"] },
          dataInicio: { type: "string", example: "2027-03-01" }, dataFim: { type: "string", example: "2027-03-20" },
          status: { type: "string", enum: ["inscricoes", "em_andamento", "encerrado"], default: "inscricoes" },
        },
      },
      CampeonatoDetalhe: {
        allOf: [
          ref("Campeonato"),
          { type: "object", properties: { times: { type: "array", items: ref("Time") } } },
        ],
      },
      Time: {
        type: "object",
        properties: { _id: { type: "string" }, nome: { type: "string" }, curso: { type: "string" }, cor: { type: "string" }, campeonato: { type: "string" }, capitao: { type: "string" } },
      },
      TimeDetalhe: {
        allOf: [
          ref("Time"),
          {
            type: "object",
            properties: {
              campeonatoInfo: { type: "object", nullable: true, properties: {
                _id: { type: "string" }, nome: { type: "string" }, modalidade: { type: "string" },
                status: { type: "string" }, dataInicio: { type: "string" }, dataFim: { type: "string" },
              } },
              capitaoInfo: { type: "object", nullable: true, properties: { _id: { type: "string" }, nome: { type: "string" } } },
            },
          },
        ],
      },
      TimeEntrada: {
        type: "object", required: ["nome", "curso"],
        properties: { nome: { type: "string", example: "Física FC" }, curso: { type: "string", example: "Física" }, campeonato: { type: "string", description: "Obrigatório apenas na criação" } },
      },
      Jogador: {
        type: "object",
        properties: { _id: { type: "string" }, nome: { type: "string" }, numeroCamisa: { type: "integer", minimum: 1, maximum: 99 }, posicao: { type: "string" }, time: { type: "string" } },
      },
      JogadorEntrada: {
        type: "object", required: ["nome", "numeroCamisa"],
        properties: { nome: { type: "string", example: "Carlos Lima" }, numeroCamisa: { type: "integer", example: 11 }, posicao: { type: "string", example: "Ala" } },
      },
      Gol: { type: "object", properties: { jogador: { type: "string" }, time: { type: "string" }, minuto: { type: "integer", minimum: 0, maximum: 120 } } },
      Partida: {
        type: "object",
        properties: {
          _id: { type: "string" }, campeonato: { type: "string" }, timeCasa: { type: "string" }, timeFora: { type: "string" },
          dataHora: { type: "string", example: "2026-11-24T19:00" }, local: { type: "string" }, rodada: { type: "integer" },
          status: { type: "string", enum: ["agendada", "finalizada", "cancelada"] },
          placarCasa: { type: "integer", nullable: true }, placarFora: { type: "integer", nullable: true }, gols: { type: "array", items: ref("Gol") },
        },
      },
      PartidaEntrada: {
        type: "object", required: ["campeonato", "timeCasa", "timeFora", "dataHora", "local", "rodada"],
        properties: {
          campeonato: { type: "string" }, timeCasa: { type: "string" }, timeFora: { type: "string" },
          dataHora: { type: "string", example: "2026-11-24T19:00" }, local: { type: "string", example: "Ginásio Central" }, rodada: { type: "integer", example: 4 },
        },
      },
      Resultado: {
        type: "object", required: ["placarCasa", "placarFora", "gols"],
        properties: { placarCasa: { type: "integer", example: 1 }, placarFora: { type: "integer", example: 0 }, gols: { type: "array", items: ref("Gol") } },
      },
      Pagina: {
        type: "object",
        properties: { data: { type: "array", items: {} }, page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, totalPages: { type: "integer" } },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Geral"], summary: "Consultar disponibilidade da API",
        responses: { 200: resp("API em execução", {
          type: "object", properties: { status: { type: "string", example: "ok" }, servico: { type: "string", example: "ArenaUni API" } },
        }) },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Autenticação"], summary: "Cadastrar capitão (público)", requestBody: corpo(ref("Cadastro")),
        responses: { 201: resp("Conta criada", ref("Usuario")), 400: erro400, 409: erro409 },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Autenticação"], summary: "Entrar e obter o JWT (expira em 2h)", requestBody: corpo(ref("Login")),
        responses: { 200: resp("Token JWT e dados do usuário", ref("LoginResposta")), 400: erro400, 401: resp("E-mail ou senha incorretos", ref("Erro")) },
      },
    },
    "/auth/me": {
      get: { tags: ["Autenticação"], summary: "Consultar usuário autenticado", security: protegido, responses: { 200: resp("Usuário atual", ref("Usuario")), 401: erro401 } },
    },
    "/catalogo": { get: { tags: ["Geral"], summary: "Todos os campeonatos e times (público)", responses: { 200: resp("Catálogo") } } },
    "/dashboard": {
      get: { tags: ["Geral"], summary: "Resumo do organizador", security: protegido, responses: { 200: resp("Indicadores e agenda"), 401: erro401, 403: erro403 } },
    },
    "/campeonatos": {
      get: {
        tags: ["Campeonatos"], summary: "Listar campeonatos (público, paginado)",
        parameters: [q("nome", "Contém (sem acento/caixa)"), q("modalidade", "futsal | volei | basquete"), q("status", "inscricoes | em_andamento | encerrado"), ...paginacao()],
        responses: { 200: resp("Página de campeonatos", ref("Pagina")) },
      },
      post: {
        tags: ["Campeonatos"], summary: "Criar campeonato (organizador)", security: protegido, requestBody: corpo(ref("CampeonatoEntrada")),
        responses: { 201: resp("Criado", ref("Campeonato")), 400: erro400, 401: erro401, 403: erro403 },
      },
    },
    "/campeonatos/{id}": {
      parameters: [id],
      get: { tags: ["Campeonatos"], summary: "Consultar campeonato e seus times", responses: { 200: resp("Campeonato", ref("CampeonatoDetalhe")), 400: erro400, 404: erro404 } },
      put: {
        tags: ["Campeonatos"], summary: "Editar campeonato (organizador)", security: protegido, requestBody: corpo(ref("CampeonatoEntrada")),
        responses: { 200: resp("Atualizado", ref("Campeonato")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
      delete: {
        tags: ["Campeonatos"], summary: "Excluir campeonato (organizador; bloqueado se houver resultado registrado)", security: protegido,
        responses: { 204: resp("Excluído"), 401: erro401, 403: erro403, 400: erro400, 404: erro404, 409: erro409 },
      },
    },
    "/campeonatos/{id}/classificacao": {
      parameters: [id],
      get: { tags: ["Campeonatos"], summary: "Classificação calculada por aggregation (3/1/0; desempate: vitórias, saldo, gols pró)", responses: { 200: resp("Tabela"), 400: erro400, 404: erro404 } },
    },
    "/campeonatos/{id}/artilharia": {
      parameters: [id],
      get: { tags: ["Campeonatos"], summary: "Artilharia calculada por aggregation", responses: { 200: resp("Ranking de gols"), 400: erro400, 404: erro404 } },
    },
    "/times": {
      get: {
        tags: ["Times"], summary: "Listar times (autenticado, paginado)", security: protegido,
        parameters: [q("nome", "Contém"), q("curso", "Contém"), q("campeonato", "Id do campeonato"), ...paginacao()],
        responses: { 200: resp("Página de times", ref("Pagina")), 401: erro401 },
      },
      post: {
        tags: ["Times"], summary: "Inscrever time (capitão ou organizador; campeonato em inscrições)", security: protegido, requestBody: corpo(ref("TimeEntrada")),
        responses: { 201: resp("Criado", ref("Time")), 400: erro400, 401: erro401, 404: erro404, 409: erro409 },
      },
    },
    "/times/{id}": {
      parameters: [id],
      get: { tags: ["Times"], summary: "Consultar time com campeonato e capitão", security: protegido, responses: { 200: resp("Time", ref("TimeDetalhe")), 400: erro400, 401: erro401, 404: erro404 } },
      put: {
        tags: ["Times"], summary: "Editar time (dono ou organizador)", security: protegido, requestBody: corpo(ref("TimeEntrada")),
        responses: { 200: resp("Atualizado", ref("Time")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
      delete: {
        tags: ["Times"], summary: "Excluir time (dono ou organizador)", security: protegido,
        responses: { 204: resp("Excluído"), 401: erro401, 403: erro403, 400: erro400, 404: erro404, 409: erro409 },
      },
    },
    "/times/{id}/jogadores": {
      parameters: [id],
      post: {
        tags: ["Jogadores"], summary: "Adicionar jogador ao elenco (máx. 15; camisa única)", security: protegido, requestBody: corpo(ref("JogadorEntrada")),
        responses: { 201: resp("Criado", ref("Jogador")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
    },
    "/jogadores": {
      get: {
        tags: ["Jogadores"], summary: "Listar jogadores de um ou mais times (público)",
        parameters: [q("times", "Ids de times separados por vírgula")],
        responses: { 200: resp("Jogadores", { type: "array", items: ref("Jogador") }) },
      },
    },
    "/jogadores/{id}": {
      parameters: [id],
      get: { tags: ["Jogadores"], summary: "Consultar jogador", responses: { 200: resp("Jogador", ref("Jogador")), 400: erro400, 404: erro404 } },
      put: {
        tags: ["Jogadores"], summary: "Editar jogador (dono ou organizador)", security: protegido, requestBody: corpo(ref("JogadorEntrada")),
        responses: { 200: resp("Atualizado", ref("Jogador")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
      delete: {
        tags: ["Jogadores"], summary: "Excluir jogador (bloqueado se o time tem resultado registrado)", security: protegido,
        responses: { 204: resp("Excluído"), 401: erro401, 403: erro403, 400: erro400, 404: erro404, 409: erro409 },
      },
    },
    "/partidas": {
      get: {
        tags: ["Partidas"], summary: "Listar partidas (público, paginado)",
        parameters: [q("campeonato", "Id"), q("time", "Id do time"), q("status", "agendada | finalizada | cancelada"), q("data", "AAAA-MM-DD"), ...paginacao(4)],
        responses: { 200: resp("Página de partidas", ref("Pagina")) },
      },
      post: {
        tags: ["Partidas"], summary: "Agendar partida (organizador)", security: protegido, requestBody: corpo(ref("PartidaEntrada")),
        responses: { 201: resp("Criada", ref("Partida")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
    },
    "/partidas/{id}": {
      parameters: [id],
      get: { tags: ["Partidas"], summary: "Consultar partida", responses: { 200: resp("Partida", ref("Partida")), 400: erro400, 404: erro404 } },
      put: {
        tags: ["Partidas"], summary: "Reagendar partida (organizador; só agendadas)", security: protegido, requestBody: corpo(ref("PartidaEntrada")),
        responses: { 200: resp("Atualizada", ref("Partida")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
      delete: {
        tags: ["Partidas"], summary: "Excluir partida agendada (organizador)", security: protegido,
        responses: { 204: resp("Excluída"), 401: erro401, 403: erro403, 400: erro400, 404: erro404, 409: erro409 },
      },
    },
    "/partidas/{id}/resultado": {
      parameters: [id],
      post: {
        tags: ["Partidas"], summary: "Lançar resultado e autores dos gols (organizador; uma única vez)", security: protegido, requestBody: corpo(ref("Resultado")),
        responses: { 200: resp("Partida finalizada", ref("Partida")), 400: erro400, 401: erro401, 403: erro403, 404: erro404, 409: erro409 },
      },
    },
    "/partidas/{id}/cancelar": {
      parameters: [id],
      patch: {
        tags: ["Partidas"], summary: "Cancelar partida (organizador)", security: protegido,
        responses: { 200: resp("Partida cancelada", ref("Partida")), 401: erro401, 403: erro403, 400: erro400, 404: erro404, 409: erro409 },
      },
    },
  },
};
