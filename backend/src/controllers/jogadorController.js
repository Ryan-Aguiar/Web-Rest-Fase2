import { Time } from "../models/Time.js";
import { Jogador } from "../models/Jogador.js";
import { Partida } from "../models/Partida.js";
import { erroCampo } from "../utils/AppError.js";
import { buscarOu404, ehId, str } from "../middlewares/helpers.js";
import { exigirDonoOuOrganizador } from "../middlewares/auth.js";

const LIMITE_ELENCO = 15;

async function garantirCamisaLivre(time, numero, ignorarId) {
  const existe = await Jogador.exists({
    time,
    numeroCamisa: numero,
    ...(ignorarId ? { _id: { $ne: ignorarId } } : {}),
  });
  if (existe) throw erroCampo(409, "numeroCamisa", "Esta camisa já está em uso no time.");
}

export async function listar(req, res) {
  const ids = str(req.query.times)
    .split(",")
    .map((s) => s.trim())
    .filter(ehId);
  if (!ids.length) return res.json([]);
  res.json(await Jogador.find({ time: { $in: ids } }).sort({ _id: 1 }));
}

export async function obter(req, res) {
  res.json(await buscarOu404(Jogador, req.params.id, "Jogador"));
}

export async function criar(req, res) {
  const time = await buscarOu404(Time, req.params.id, "Time");
  exigirDonoOuOrganizador(req.usuario, time);
  const valor = req.dados;
  if ((await Jogador.countDocuments({ time: time._id })) >= LIMITE_ELENCO)
    throw erroCampo(409, "numeroCamisa", "O time já tem 15 jogadores.");
  await garantirCamisaLivre(time._id, valor.numeroCamisa);
  res.status(201).json(await Jogador.create({ ...valor, time: time._id }));
}

export async function atualizar(req, res) {
  const jogador = await buscarOu404(Jogador, req.params.id, "Jogador");
  const time = await buscarOu404(Time, jogador.time, "Time");
  exigirDonoOuOrganizador(req.usuario, time);
  const valor = req.dados;
  await garantirCamisaLivre(time._id, valor.numeroCamisa, jogador._id);
  jogador.set(valor);
  await jogador.save();
  res.json(jogador);
}

export async function excluir(req, res) {
  const jogador = await buscarOu404(Jogador, req.params.id, "Jogador");
  const time = await buscarOu404(Time, jogador.time, "Time");
  exigirDonoOuOrganizador(req.usuario, time);
  if (await Partida.exists({ placarCasa: { $ne: null }, $or: [{ timeCasa: time._id }, { timeFora: time._id }] }))
    throw erroCampo(409, "jogador", "Jogadores de times com resultado registrado não podem ser excluídos.");
  await jogador.deleteOne();
  res.status(204).end();
}
