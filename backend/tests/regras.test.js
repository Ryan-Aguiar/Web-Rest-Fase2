import test from "node:test";
import assert from "node:assert/strict";
import {
  validarCadastro, validarCampeonato, validarJogador, validarPartida, validarTime,
} from "../src/utils/regras.js";
import { montarPagina, normalizar, parametrosPagina, validarResultado } from "../src/utils/domain.js";
import { AppError, lancarSeInvalido } from "../src/utils/AppError.js";

const campos = (r) => r.erros.map((e) => e.campo);

test("cadastro exige nome, e-mail válido e senha forte; e-mail vai em minúsculas", () => {
  assert.deepEqual(campos(validarCadastro({ nome: "Al", email: "x", senha: "123" })), ["nome", "email", "senha"]);
  const ok = validarCadastro({ nome: "Ana Souza", email: " ANA@Exemplo.com ", senha: "Senha123" });
  assert.equal(ok.erros.length, 0);
  assert.equal(ok.valor.email, "ana@exemplo.com");
});

test("campeonato valida modalidade, datas e período", () => {
  const base = { nome: "Copa", modalidade: "futsal", dataInicio: "2026-11-01", dataFim: "2026-12-01" };
  assert.equal(validarCampeonato(base).erros.length, 0);
  assert.deepEqual(campos(validarCampeonato({ ...base, dataFim: "2026-11-01" })), ["dataFim"]);
  assert.deepEqual(campos(validarCampeonato({ ...base, modalidade: "xadrez", status: "x" })), ["modalidade", "status"]);
  assert.deepEqual(campos(validarCampeonato({ ...base, dataInicio: "01/11/2026" })), ["dataInicio"]);
});

test("time e jogador: tamanhos, camisa inteira de 1 a 99", () => {
  assert.deepEqual(campos(validarTime({ nome: "A", curso: "" })), ["nome", "curso"]);
  for (const n of [0, 100, 1.5, "", "abc", null])
    assert.deepEqual(campos(validarJogador({ nome: "Pedro", numeroCamisa: n })), ["numeroCamisa"], String(n));
  const ok = validarJogador({ nome: "Pedro", numeroCamisa: "10" });
  assert.equal(ok.erros.length, 0);
  assert.equal(ok.valor.numeroCamisa, 10);
  assert.equal(ok.valor.posicao, "Não informada");
});

test("partida valida times distintos, período, rodada e local", () => {
  const camp = { dataInicio: "2026-11-01", dataFim: "2026-12-15" };
  const base = { timeCasa: "a", timeFora: "b", dataHora: "2026-11-24T19:00", local: "Ginásio", rodada: 4 };
  assert.equal(validarPartida(base, camp).erros.length, 0);
  assert.deepEqual(campos(validarPartida({ ...base, timeFora: "a" }, camp)), ["timeFora"]);
  assert.deepEqual(campos(validarPartida({ ...base, dataHora: "2027-01-01T10:00" }, camp)), ["dataHora"]);
  assert.deepEqual(campos(validarPartida({ ...base, rodada: 0, local: "x" }, camp)), ["rodada", "local"]);
  assert.deepEqual(campos(validarPartida({ ...base, dataHora: "" }, camp)), ["dataHora"]);
});

test("resultado: gols coerentes por time, autor do time certo, minuto 0-120", () => {
  const partida = { timeCasa: "t1", timeFora: "t2" };
  const jogadores = [{ _id: "j1", time: "t1" }, { _id: "j2", time: "t2" }];
  const gol = (jogador, time, minuto = 10) => ({ jogador, time, minuto });
  assert.equal(validarResultado(partida, { placarCasa: 1, placarFora: 1, gols: [gol("j1", "t1"), gol("j2", "t2")] }, jogadores), null);
  assert.equal(validarResultado(partida, { placarCasa: 0, placarFora: 0, gols: [] }, jogadores), null);
  assert.equal(validarResultado(partida, { placarCasa: 1, placarFora: 0, gols: [] }, jogadores).campo, "gols");
  assert.equal(validarResultado(partida, { placarCasa: 1, placarFora: 0, gols: [gol("j2", "t1")] }, jogadores).campo, "gols");
  assert.match(validarResultado(partida, { placarCasa: 1, placarFora: 0, gols: [gol("j1", "t1", 121)] }, jogadores).mensagem, /minuto/);
  assert.equal(validarResultado(partida, { placarCasa: -1, placarFora: 0, gols: [] }, jogadores).campo, "placarCasa");
  assert.equal(validarResultado(partida, { placarCasa: 1, placarFora: 0, gols: [null] }, jogadores).campo, "gols");
  assert.equal(validarResultado(partida, { placarCasa: "", placarFora: 0, gols: [] }, jogadores).campo, "placarCasa");
});

test("paginação e normalização", () => {
  assert.deepEqual(parametrosPagina({ page: "2", limit: "500" }), { page: 2, limit: 100 });
  assert.deepEqual(parametrosPagina({}, 4), { page: 1, limit: 4 });
  assert.deepEqual(montarPagina([1], 7, { page: 2, limit: 6 }), { data: [1], page: 2, limit: 6, total: 7, totalPages: 2 });
  assert.equal(normalizar("  Vôlei CAMPUS "), "volei campus");
});

test("lancarSeInvalido gera AppError 400 com erros por campo", () => {
  assert.doesNotThrow(() => lancarSeInvalido([]));
  assert.throws(
    () => lancarSeInvalido([{ campo: "a", mensagem: "m1" }, { campo: "b", mensagem: "m2" }]),
    (e) => e instanceof AppError && e.status === 400 && e.erros.length === 2,
  );
});
