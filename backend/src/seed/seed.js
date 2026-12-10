// Use um banco dedicado à demonstração. As reexecuções preservam registros existentes.
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { env, exigirConfiguracao } from "../config/env.js";
import { conectarBanco } from "../config/db.js";
import { Usuario } from "../models/Usuario.js";
import { Campeonato } from "../models/Campeonato.js";
import { Time } from "../models/Time.js";
import { Jogador } from "../models/Jogador.js";
import { Partida } from "../models/Partida.js";
import { normalizar } from "../utils/domain.js";

export const SENHA_DEMO = "Arena@123";
const oid = (chave) => new mongoose.Types.ObjectId(
  createHash("sha256").update(`arenauni/demo/v2/${chave}`).digest("hex").slice(0, 24),
);

export function montarDados(senhaHash) {
  const U = { org: oid("organizador"), lucas: oid("lucas"), marina: oid("marina") };
  const usuarios = [
    { _id: U.org, nome: "Organizador ArenaUni", email: "organizador@arenauni.demo", perfil: "organizador", senhaHash },
    { _id: U.lucas, nome: "Lucas Pereira", email: "capitao@arenauni.demo", perfil: "capitao", senhaHash },
    { _id: U.marina, nome: "Marina Costa", email: "marina@arenauni.demo", perfil: "capitao", senhaHash },
  ];
  const camp = (chave, nome, modalidade, status, dataInicio, dataFim) => ({
    _id: oid(chave), chave, nome, modalidade, status, dataInicio, dataFim, organizador: U.org,
  });
  const campeonatos = [
    camp("c1", "Copa Universitária 2026", "futsal", "em_andamento", "2026-11-01", "2026-12-15"),
    camp("c2", "Intercursos de Futsal", "futsal", "inscricoes", "2026-12-01", "2026-12-20"),
    camp("c3", "Copa Atléticas de Vôlei", "volei", "inscricoes", "2026-12-05", "2026-12-18"),
    camp("c4", "Desafio Universitário 3x3", "basquete", "inscricoes", "2026-12-08", "2026-12-12"),
    camp("c5", "Torneio dos Calouros", "futsal", "encerrado", "2026-09-10", "2026-09-25"),
    camp("c6", "Liga Campus de Vôlei", "volei", "encerrado", "2026-10-02", "2026-10-28"),
    camp("c7", "Copa Integração", "futsal", "inscricoes", "2027-02-10", "2027-03-15"),
  ];
  const modelos = [
    ["Engenharia FC", "Engenharia", U.lucas, "#cae9a3"],
    ["Direito United", "Direito", U.marina, "#d8cdf5"],
    ["Medicina EC", "Medicina", U.marina, "#ffc9b5"],
    ["Computação SC", "Sistemas de Informação", U.lucas, "#b7ddf5"],
  ];
  const times = ["c1", "c2"].flatMap((c, ci) =>
    modelos.map(([nome, curso, capitao, cor], i) => ({
      _id: oid(`t${ci * 4 + i + 1}`), chave: `t${ci * 4 + i + 1}`, nome, nomeChave: normalizar(nome), curso,
      cursoChave: normalizar(curso), capitao, cor, campeonato: campeonatos.find((x) => x.chave === c)._id,
    })),
  );
  const nomes = ["Lucas Pereira", "Gabriel Lima", "Pedro Santos", "Rafael Dias", "Marina Costa", "João Almeida", "Caio Rocha", "Daniel Melo", "Vinícius Alves", "Bruno Souza", "André Nunes", "Felipe Gomes", "Arthur Silva", "Diego Martins", "Gustavo Reis", "Henrique Costa"];
  const jogadores = times.flatMap((t, i) =>
    [0, 1, 2, 3].map((n) => ({
      _id: oid(`j${i * 4 + n + 1}`), chave: `j${i * 4 + n + 1}`, nome: nomes[(i * 4 + n) % nomes.length],
      numeroCamisa: [10, 7, 9, 1][n], posicao: ["Pivô", "Ala", "Fixo", "Goleiro"][n], time: t._id,
    })),
  );
  const t = (k) => times.find((x) => x.chave === k)._id;
  const j = (k) => jogadores.find((x) => x.chave === k);
  const jogo = (casa, fora, rodada, dataHora, placar, autores = []) => ({
    _id: oid(`partida-${rodada}-${casa}`), campeonato: campeonatos[0]._id, timeCasa: t(casa), timeFora: t(fora), rodada, dataHora,
    local: "Ginásio Central · Campus", status: placar ? "finalizada" : "agendada",
    placarCasa: placar?.[0] ?? null, placarFora: placar?.[1] ?? null,
    gols: autores.map((k, i) => ({ jogador: j(k)._id, time: j(k).time, minuto: 4 + i * 6 })),
  });
  const partidas = [
    jogo("t1", "t2", 1, "2026-11-01T19:00", [3, 1], ["j1", "j1", "j2", "j5"]),
    jogo("t3", "t4", 1, "2026-11-01T20:30", [2, 2], ["j9", "j10", "j13", "j14"]),
    jogo("t1", "t3", 2, "2026-11-08T19:00", [2, 0], ["j1", "j3"]),
    jogo("t2", "t4", 2, "2026-11-08T20:30", [1, 0], ["j5"]),
    jogo("t1", "t4", 3, "2026-11-17T19:00"),
    jogo("t2", "t3", 3, "2026-11-17T20:30"),
  ];
  return { usuarios, campeonatos, times, jogadores, partidas };
}

export async function popularBancoDemo() {
  const d = montarDados(await bcrypt.hash(SENHA_DEMO, env.bcryptRounds));
  const lotes = [
    [Usuario, d.usuarios], [Campeonato, d.campeonatos], [Time, d.times],
    [Jogador, d.jogadores], [Partida, d.partidas],
  ];
  const adminDemo = await Usuario.findById(d.usuarios[0]._id).select("_id");
  if (!adminDemo && (await Promise.all(lotes.map(([model]) => model.exists({})))).some(Boolean))
    throw new Error("Use um banco de demonstração vazio. Nenhum registro existente foi apagado.");

  const agora = new Date();
  for (const [model, registros] of lotes) {
    for (const { chave, _id, ...dados } of registros) {
      if (model === Campeonato) dados.nomeChave = normalizar(dados.nome);
      const inicial = { ...dados, createdAt: agora, updatedAt: agora };
      await model.updateOne({ _id }, { $setOnInsert: inicial }, { upsert: true, timestamps: false });
    }
  }
  return d;
}

async function executar() {
  exigirConfiguracao();
  await conectarBanco();
  const d = await popularBancoDemo();
  console.log(
    `Dados de demonstração disponíveis: ${d.usuarios.length} usuários, ${d.campeonatos.length} campeonatos, ${d.times.length} times, ${d.jogadores.length} jogadores, ${d.partidas.length} partidas.`,
  );
  console.log("Contas de teste (senha Arena@123): organizador@arenauni.demo | capitao@arenauni.demo");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  executar()
    .catch((e) => {
      console.error("Falha no seed:", e.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
