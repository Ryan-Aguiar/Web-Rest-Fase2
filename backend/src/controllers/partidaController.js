import { Campeonato } from "../models/Campeonato.js";
import { Time } from "../models/Time.js";
import { Jogador } from "../models/Jogador.js";
import { Partida } from "../models/Partida.js";
import { erroCampo } from "../utils/AppError.js";
import { erroPeriodoPartida, partidaNoPeriodo } from "../utils/regras.js";
import { escaparRegex, parametrosPagina, validarResultado } from "../utils/domain.js";
import { buscarOu404, consultarPagina, ehId, str } from "../middlewares/helpers.js";

const STATUS = ["agendada", "finalizada", "cancelada"];

export async function listar(req, res) {
  const filtro = {};
  if (ehId(str(req.query.campeonato))) filtro.campeonato = str(req.query.campeonato);
  if (ehId(str(req.query.time)))
    filtro.$or = [{ timeCasa: str(req.query.time) }, { timeFora: str(req.query.time) }];
  if (STATUS.includes(str(req.query.status))) filtro.status = str(req.query.status);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str(req.query.data)))
    filtro.dataHora = { $regex: `^${escaparRegex(str(req.query.data))}` };
  const pg = parametrosPagina(req.query, 4);
  res.json(await consultarPagina(Partida, filtro, pg, { dataHora: 1, _id: 1 }));
}

export async function obter(req, res) {
  res.json(await buscarOu404(Partida, req.params.id, "Partida"));
}

async function prepararDados(valor, campeonatoId, existente) {
  const campeonato = await buscarOu404(Campeonato, campeonatoId, "Campeonato");
  if (!partidaNoPeriodo(valor.dataHora, campeonato))
    throw erroCampo(400, "dataHora", erroPeriodoPartida);
  if (campeonato.status !== "em_andamento")
    throw erroCampo(409, "campeonato", "Agende partidas em um campeonato em andamento.");
  if (existente && existente.status !== "agendada")
    throw erroCampo(409, "status", "Somente partidas agendadas podem ser editadas.");
  const [casa, fora] = await Promise.all([Time.findById(valor.timeCasa), Time.findById(valor.timeFora)]);
  if (!casa) throw erroCampo(400, "timeCasa", "Time da casa não encontrado.");
  if (!fora) throw erroCampo(400, "timeFora", "Time visitante não encontrado.");
  if (String(casa.campeonato) !== String(campeonato._id) || String(fora.campeonato) !== String(campeonato._id))
    throw erroCampo(400, "timeCasa", "Os times devem pertencer ao mesmo campeonato.");
  const conflito = await Partida.exists({
    ...(existente ? { _id: { $ne: existente._id } } : {}),
    status: { $ne: "cancelada" },
    dataHora: valor.dataHora,
    $or: [{ timeCasa: { $in: [casa._id, fora._id] } }, { timeFora: { $in: [casa._id, fora._id] } }],
  });
  if (conflito) throw erroCampo(409, "dataHora", "Um dos times já tem uma partida neste horário.");
  return { ...valor, campeonato: campeonato._id, timeCasa: casa._id, timeFora: fora._id };
}

export async function criar(req, res) {
  const dados = await prepararDados(req.dados, req.body.campeonato);
  res.status(201).json(await Partida.create({ ...dados, status: "agendada" }));
}

export async function atualizar(req, res) {
  const partida = await buscarOu404(Partida, req.params.id, "Partida");
  const dados = await prepararDados(req.dados, req.body.campeonato, partida);
  partida.set(dados);
  await partida.save();
  res.json(partida);
}

export async function lancarResultado(req, res) {
  const partida = await buscarOu404(Partida, req.params.id, "Partida");
  if (partida.status !== "agendada")
    throw erroCampo(409, "status", "Somente partidas agendadas podem receber resultado.");
  const jogadores = await Jogador.find({ time: { $in: [partida.timeCasa, partida.timeFora] } }).select("_id time");
  const erro = validarResultado(partida, req.body || {}, jogadores);
  if (erro) throw erroCampo(400, erro.campo, erro.mensagem);
  partida.set({
    placarCasa: Number(req.body.placarCasa),
    placarFora: Number(req.body.placarFora),
    gols: (req.body.gols || []).map((g) => ({ jogador: g.jogador, time: g.time, minuto: Number(g.minuto) })),
    status: "finalizada",
  });
  await partida.save();
  res.json(partida);
}

export async function cancelar(req, res) {
  const partida = await buscarOu404(Partida, req.params.id, "Partida");
  if (partida.status === "cancelada") throw erroCampo(409, "status", "A partida já está cancelada.");
  partida.status = "cancelada";
  await partida.save();
  res.json(partida);
}

export async function excluir(req, res) {
  const partida = await buscarOu404(Partida, req.params.id, "Partida");
  if (partida.status !== "agendada")
    throw erroCampo(409, "status", "Somente partidas agendadas podem ser excluídas.");
  await partida.deleteOne();
  res.status(204).end();
}
