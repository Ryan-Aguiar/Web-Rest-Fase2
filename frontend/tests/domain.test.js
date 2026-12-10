import test from "node:test";
import assert from "node:assert/strict";
import { criarDadosIniciais } from "./fixtures/seed.js";
import {
  calcularClassificacao,
  calcularArtilharia,
  paginar,
  validarResultado,
} from "../src/utils/domain.js";

test("classificação aplica 3/1/0, saldo e desempate a partidas finalizadas", () => {
  const d = criarDadosIniciais(),
    r = calcularClassificacao(d.times, d.partidas, "c1");
  assert.deepEqual(
    r.map((x) => [x.time._id, x.pontos, x.jogos, x.saldo]),
    [
      ["t1", 6, 2, 4],
      ["t2", 3, 2, -1],
      ["t4", 1, 2, -1],
      ["t3", 1, 2, -2],
    ],
  );
  assert.equal(
    r.reduce((s, x) => s + x.golsPro, 0),
    r.reduce((s, x) => s + x.golsContra, 0),
  );
});
test("cancelamento retira a partida tanto da tabela quanto da artilharia", () => {
  const d = criarDadosIniciais();
  d.partidas[0].status = "cancelada";
  assert.equal(
    calcularClassificacao(d.times, d.partidas, "c1").find(
      (r) => r.time._id === "t1",
    ).pontos,
    3,
  );
  assert.equal(
    calcularArtilharia(d.jogadores, d.times, d.partidas, "c1").find(
      (r) => r.jogador._id === "j1",
    ).gols,
    1,
  );
});
test("artilharia conta gols sem duplicar jogador e isola campeonatos", () => {
  const d = criarDadosIniciais();
  const r = calcularArtilharia(d.jogadores, d.times, d.partidas, "c1");
  assert.equal(r[0].jogador._id, "j1");
  assert.equal(r[0].gols, 3);
  assert.equal(
    r.reduce((s, j) => s + j.gols, 0),
    11,
  );
  assert.deepEqual(
    calcularArtilharia(d.jogadores, d.times, d.partidas, "c2"),
    [],
  );
});
test("resultado rejeita gols alocados ao time errado, mesmo com total correto", () => {
  const d = criarDadosIniciais(),
    p = d.partidas[4];
  assert.match(
    validarResultado(
      p,
      {
        placarCasa: 1,
        placarFora: 0,
        gols: [{ jogador: "j13", time: "t4", minuto: 10 }],
      },
      d.jogadores,
    ),
    /cada time/,
  );
  assert.match(
    validarResultado(
      p,
      {
        placarCasa: 1,
        placarFora: 0,
        gols: [{ jogador: "j13", time: "t1", minuto: 10 }],
      },
      d.jogadores,
    ),
    /pertencer/,
  );
  assert.equal(
    validarResultado(
      p,
      {
        placarCasa: 1,
        placarFora: 0,
        gols: [{ jogador: "j1", time: "t1", minuto: 10 }],
      },
      d.jogadores,
    ),
    null,
  );
});
test("empate sem gols é válido e placares fracionários são rejeitados", () => {
  const d = criarDadosIniciais(),
    p = d.partidas[4];
  assert.equal(
    validarResultado(
      p,
      { placarCasa: 0, placarFora: 0, gols: [] },
      d.jogadores,
    ),
    null,
  );
  assert.match(
    validarResultado(
      p,
      { placarCasa: 1.5, placarFora: 0, gols: [] },
      d.jogadores,
    ),
    /inteiros/,
  );
});
test("paginação limita página após remoção ou filtro e trata lista vazia", () => {
  const r = paginar([1, 2, 3], { page: 9, limit: 2 });
  assert.deepEqual(r.data, [3]);
  assert.equal(r.page, 2);
  assert.deepEqual(paginar([], { page: 5 }).data, []);
  assert.equal(paginar([], { page: 5 }).page, 1);
});
