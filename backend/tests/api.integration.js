import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { criarApp } from "../src/app.js";
import { conectarBanco } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import { popularBancoDemo, SENHA_DEMO } from "../src/seed/seed.js";

let banco;
let servidor;
let base;
let demo;
let admin;
let capitao;
const testUri = process.env.MONGODB_URI_TESTE || "mongodb://127.0.0.1:27017";
const nomeBanco = () => `arenauni_teste_${randomUUID().replaceAll("-", "")}`;

async function chamar(rota, status, { method = "GET", token, body } = {}) {
  const response = await fetch(`${base}/api/v1${rota}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const dados = response.status === 204 ? null : await response.json();
  assert.ok([status].flat().includes(response.status),
    `${method} ${rota}: esperado ${status}, recebido ${response.status} (${dados?.message || ""})`);
  return { status: response.status, dados };
}

async function entrar(email) {
  const { dados } = await chamar("/auth/login", 200, {
    method: "POST", body: { email, senha: SENHA_DEMO },
  });
  assert.ok(dados.token);
  assert.equal(dados.usuario.senhaHash, undefined);
  return dados.token;
}

before(async () => {
  env.mongoUri = testUri;
  env.jwtSecret = randomUUID();
  env.jwtExpiresIn = "2h";
  env.bcryptRounds = 4;
  banco = await conectarBanco({ dbName: nomeBanco() });
  demo = await popularBancoDemo();
  servidor = criarApp().listen(0, "127.0.0.1");
  await once(servidor, "listening");
  base = `http://127.0.0.1:${servidor.address().port}`;
  admin = await entrar("organizador@arenauni.demo");
  capitao = await entrar("capitao@arenauni.demo");
});

after(async () => {
  try {
    if (servidor?.listening) {
      const encerrado = once(servidor, "close");
      servidor.close();
      await encerrado;
    }
    if (banco) await banco.dropDatabase();
  } finally {
    await mongoose.disconnect();
  }
});

test("JWT de 2h, 401, 403, Swagger e persistência de usuário com bcrypt", async () => {
  const claims = jwt.decode(admin);
  assert.equal(claims.exp - claims.iat, 7200);
  const health = await fetch(`${base}/api/v1/health`);
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await health.json()).status, "ok");
  await chamar("/sem-rota", 404);
  const semCredenciais = await chamar("/auth/login", 400, { method: "POST", body: {} });
  assert.deepEqual(semCredenciais.dados.erros.map(({ campo }) => campo), ["email", "senha"]);
  await chamar("/auth/login", 401, {
    method: "POST", body: { email: "capitao@arenauni.demo", senha: "senha incorreta" },
  });
  await chamar("/auth/me", 401);
  await chamar("/auth/me", 401, { token: jwt.sign({ sub: claims.sub }, env.jwtSecret, { expiresIn: -1 }) });
  assert.equal((await chamar("/auth/me", 200, { token: admin })).dados.perfil, "organizador");
  await chamar("/dashboard", 403, { token: capitao });
  await chamar("/dashboard", 200, { token: admin });
  const docs = await fetch(`${base}/docs/`);
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /swagger-ui/);
  const resposta = await fetch(`${base}/openapi.json`);
  const spec = await resposta.json();
  assert.equal(spec.components.securitySchemes.bearerAuth.scheme, "bearer");
  assert.deepEqual(spec.paths["/auth/me"].get.security, [{ bearerAuth: [] }]);
  assert.ok(spec.paths["/health"].get);
  assert.ok(spec.paths["/jogadores/{id}"].get);

  const body = { nome: "Capitã Teste", email: "TESTE@example.org", senha: "Segredo123", perfil: "organizador" };
  const { dados } = await chamar("/auth/register", 201, { method: "POST", body });
  assert.equal(dados.perfil, "capitao");
  assert.equal(dados.senhaHash, undefined);
  const usuario = await banco.collection("usuarios").findOne({ email: "teste@example.org" });
  assert.match(usuario.senhaHash, /^\$2[aby]\$/);
  assert.ok(await bcrypt.compare(body.senha, usuario.senhaHash));
  const duplicado = await chamar("/auth/register", 409, { method: "POST", body });
  assert.equal(duplicado.dados.erros[0].campo, "email");
  const senhaLonga = await chamar("/auth/register", 400, {
    method: "POST", body: { ...body, senha: "Senha123" + "ã".repeat(40) },
  });
  assert.equal(senhaLonga.dados.erros[0].campo, "senha");
  assert.ok((await banco.collection("usuarios").indexes()).some((i) => i.unique && i.key.email));
});

test("Seed, filtros, páginas e índices de time e jogador", async () => {
  for (const rota of ["/campeonatos", "/times", "/partidas"]) {
    const p1 = (await chamar(`${rota}?page=1`, 200, { token: capitao })).dados;
    const p2 = (await chamar(`${rota}?page=2`, 200, { token: capitao })).dados;
    assert.equal(p1.totalPages, 2);
    assert.equal(p2.page, 2);
    assert.ok(p2.data.length > 0);
    assert.ok(p2.data.every((r) => !p1.data.some((a) => a._id === r._id)));
    const fora = (await chamar(`${rota}?page=99999999999`, 200, { token: capitao })).dados;
    assert.deepEqual(fora, p2);
    const invalida = (await chamar(`${rota}?page=1.5&limit=Infinity`, 200, { token: capitao })).dados;
    assert.deepEqual(invalida, p1);
  }
  const { dados } = await chamar("/campeonatos?nome=volei", 200);
  assert.equal(dados.total, 2);
  const { dados: times } = await chamar("/times?nome=Engenharia&limit=1&page=2", 200, { token: capitao });
  assert.equal(times.totalPages, 2);
  assert.equal(times.data[0].nome, "Engenharia FC");
  assert.ok(times.data[0].campeonatoNome);
  assert.ok((await banco.collection("times").indexes()).some((i) => i.unique && i.key.campeonato && i.key.nomeChave));
  assert.ok((await banco.collection("jogadores").indexes()).some((i) => i.unique && i.key.time && i.key.numeroCamisa));
  await popularBancoDemo();
  assert.ok(await banco.collection("usuarios").findOne({ email: "teste@example.org" }));
  assert.equal(await banco.collection("campeonatos").countDocuments(), 7);
});

test("CRUD de campeonato, time e jogador, 403 de dono, duplicidade e limite de elenco", async () => {
  const criar = (rota, body, token = admin) => chamar(rota, 201, { method: "POST", token, body });
  const body = { nome: "Copa Teste", modalidade: "futsal", dataInicio: "2027-01-01", dataFim: "2027-02-01" };
  await chamar("/campeonatos", 403, { method: "POST", token: capitao, body });
  const { dados: campeonato } = await criar("/campeonatos", body);
  const cPath = `/campeonatos/${campeonato._id}`;
  assert.equal((await chamar(cPath, 200)).dados.nome, body.nome);
  const dataInvalida = await chamar(cPath, 400, {
    method: "PUT", token: admin, body: { ...body, dataFim: "2027-02-30" },
  });
  assert.equal(dataInvalida.dados.erros[0].campo, "dataFim");
  assert.equal((await chamar(cPath, 200, {
    method: "PUT", token: admin, body: { ...body, nome: "Copa Revisada" },
  })).dados.nome, "Copa Revisada");
  await chamar(cPath, 409, { method: "PUT", token: admin, body: { ...body, status: "em_andamento" } });

  const timeBody = { campeonato: campeonato._id, nome: "Elétricos FC", curso: "Engenharia" };
  const { dados: time } = await criar("/times", timeBody, capitao);
  assert.ok(await banco.collection("times").findOne({ nome: time.nome }));
  const duplicado = await chamar("/times", 409, {
    method: "POST", token: capitao, body: { ...timeBody, nome: "eletricos FC" },
  });
  assert.equal(duplicado.dados.erros[0].campo, "nome");
  const outroTime = demo.times.find((t) => t.chave === "t2");
  await chamar(`/times/${outroTime._id}`, 403, { method: "PUT", token: capitao, body: timeBody });
  const tPath = `/times/${time._id}`;
  const idInvalido = await chamar("/times/123", 400, { token: capitao });
  assert.equal(idInvalido.dados.erros[0].campo, "id");
  const { dados: timeDetalhe } = await chamar(tPath, 200, { token: capitao });
  assert.equal(timeDetalhe.nome, timeBody.nome);
  assert.equal(timeDetalhe.campeonato, campeonato._id);
  assert.equal(timeDetalhe.campeonatoInfo.nome, "Copa Revisada");
  assert.ok(timeDetalhe.capitaoInfo.nome);
  const { dados: campeonatoDetalhe } = await chamar(cPath, 200);
  assert.deepEqual(campeonatoDetalhe.times.map(({ _id }) => _id), [time._id]);
  await chamar(tPath, 200, { method: "PUT", token: capitao, body: { ...timeBody, curso: "Física" } });

  const jPath = `${tPath}/jogadores`;
  const jBody = { nome: "Jogador Teste", numeroCamisa: 1 };
  const invalido = await chamar(jPath, 400, { method: "POST", token: capitao, body: { ...jBody, numeroCamisa: true } });
  assert.equal(invalido.dados.erros[0].campo, "numeroCamisa");
  const { dados: jogador } = await criar(jPath, jBody, capitao);
  const detalhe = `/jogadores/${jogador._id}`;
  assert.equal((await chamar(detalhe, 200)).dados.numeroCamisa, 1);
  const repetido = await chamar(jPath, 409, { method: "POST", token: capitao, body: jBody });
  assert.equal(repetido.dados.erros[0].campo, "numeroCamisa");
  await chamar(detalhe, 200, { method: "PUT", token: capitao, body: { ...jBody, numeroCamisa: 2 } });
  await chamar(detalhe, 204, { method: "DELETE", token: capitao });
  await chamar(detalhe, 404);
  const tentativas = await Promise.all(
    Array.from({ length: 16 }, (_, i) => chamar(jPath, [201, 409], {
      method: "POST", token: capitao, body: { ...jBody, numeroCamisa: i + 1 },
    })),
  );
  assert.equal(tentativas.filter((r) => r.status === 201).length, 15);
  assert.equal(tentativas.find((r) => r.status === 409).dados.erros[0].campo, "numeroCamisa");
  const elenco = (await chamar(`/jogadores?times=${time._id}`, 200)).dados;
  assert.equal(elenco.length, 15);
  const timeId = new mongoose.Types.ObjectId(time._id);
  assert.equal(await banco.collection("jogadores").countDocuments({ time: timeId }), 15);
  await chamar(tPath, 204, { method: "DELETE", token: capitao });
  await chamar(tPath, 404, { token: capitao });
  assert.equal(await banco.collection("jogadores").countDocuments({ time: timeId }), 0);
  await chamar(cPath, 204, { method: "DELETE", token: admin });
});

test("Agenda, concorrência, resultado único, aggregation e preservação do histórico", async () => {
  const [timeCasa, timeFora] = ["t1", "t2"].map((id) => demo.times.find((t) => t.chave === id)._id.toString());
  const c = demo.campeonatos[0];
  const campPath = `/campeonatos/${c._id}`;
  const body = {
    campeonato: c._id.toString(), timeCasa, timeFora,
    dataHora: "2026-11-24T20:00", local: "Ginásio Central", rodada: 4,
  };
  const agendar = (campos, status) => chamar("/partidas", status, { method: "POST", token: admin, body: { ...body, ...campos } });
  const mesmosTimes = await agendar({ timeFora: timeCasa.toUpperCase() }, 400);
  assert.equal(mesmosTimes.dados.erros[0].campo, "timeFora");
  const foraPeriodo = await agendar({ dataHora: "2027-01-01T19:00" }, 400);
  assert.equal(foraPeriodo.dados.erros[0].campo, "dataHora");

  const tentativas = await Promise.all([agendar({}, [201, 409]), agendar({ timeCasa: timeFora, timeFora: timeCasa }, [201, 409])]);
  const { dados: partida } = tentativas.find((r) => r.status === 201);
  assert.equal(tentativas.find((r) => r.status === 409).dados.erros[0].campo, "dataHora");
  const rota = `/partidas/${partida._id}`;
  await chamar(rota, 200);
  await chamar(rota, 200, { method: "PUT", token: admin, body: { ...body, local: "Ginásio Dois" } });
  const excluivel = await agendar({ dataHora: "2026-11-24T21:00" }, 201);
  await chamar(`/partidas/${excluivel.dados._id}`, 204, { method: "DELETE", token: admin });

  const j = demo.jogadores.find((jogador) => jogador.chave === "j1");
  const anterior = (await chamar(`${campPath}/classificacao`, 200)).dados.find((r) => r.time._id === timeCasa);
  const rankingAnterior = (await chamar(`${campPath}/artilharia`, 200)).dados.find((r) => r.jogador._id === String(j._id));
  const resultado = { placarCasa: 1, placarFora: 0, gols: [{ jogador: j._id, time: timeCasa, minuto: 7 }] };
  const postar = (body, status) => chamar(`${rota}/resultado`, status, { method: "POST", token: admin, body });
  const golsInvalidos = await postar({ ...resultado, placarCasa: 0, gols: {} }, 400);
  assert.equal(golsInvalidos.dados.erros[0].campo, "gols");
  const envios = await Promise.all([postar(resultado, [200, 409]), postar(resultado, [200, 409])]);
  assert.equal(envios.filter((r) => r.status === 200).length, 1);
  assert.equal(envios.find((r) => r.status === 409).dados.erros[0].campo, "status");
  const atual = (await chamar(`${campPath}/classificacao`, 200)).dados.find((r) => r.time._id === timeCasa);
  assert.equal(atual.pontos, anterior.pontos + 3);
  const rankingAtual = (await chamar(`${campPath}/artilharia`, 200)).dados.find((r) => r.jogador._id === String(j._id));
  assert.equal(rankingAtual.gols, rankingAnterior.gols + 1);
  await chamar(rota, 409, { method: "DELETE", token: admin });

  await chamar(`${rota}/cancelar`, 200, { method: "PATCH", token: admin });
  const depois = (await chamar(`${campPath}/classificacao`, 200)).dados.find((r) => r.time._id === timeCasa);
  assert.equal(depois.pontos, anterior.pontos);
  for (const caminho of [campPath, `/times/${timeCasa}`, `/jogadores/${j._id}`])
    await chamar(caminho, 409, { method: "DELETE", token: admin });
});
