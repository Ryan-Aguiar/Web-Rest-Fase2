import { Campeonato } from "../models/Campeonato.js";
import { Time } from "../models/Time.js";
import { Jogador } from "../models/Jogador.js";
import { Partida } from "../models/Partida.js";
import { erroCampo } from "../utils/AppError.js";
import { escaparRegex, normalizar, parametrosPagina } from "../utils/domain.js";
import { buscarOu404, consultarPagina, ehId, str } from "../middlewares/helpers.js";
import { exigirDonoOuOrganizador } from "../middlewares/auth.js";

const CORES = ["#cae9a3", "#d8cdf5", "#ffc9b5", "#b7ddf5", "#ffe08a", "#f5b7d4"];

const dadosCampeonato = { path: "campeonato", select: "nome modalidade status dataInicio dataFim" };
const campeonatoNaLista = { ...dadosCampeonato, transform: (campeonato, id) => campeonato ?? id };

async function garantirNomeLivre(campeonato, nome, ignorarId) {
  const existe = await Time.exists({
    campeonato,
    nomeChave: normalizar(nome),
    ...(ignorarId ? { _id: { $ne: ignorarId } } : {}),
  });
  if (existe) throw erroCampo(409, "nome", "Já existe um time com este nome no campeonato.");
}

export async function listar(req, res) {
  const filtro = {};
  const nome = normalizar(str(req.query.nome)),
    curso = normalizar(str(req.query.curso));
  if (nome) filtro.nomeChave = { $regex: escaparRegex(nome) };
  if (curso) filtro.cursoChave = { $regex: escaparRegex(curso) };
  if (ehId(str(req.query.campeonato))) filtro.campeonato = str(req.query.campeonato);
  const pg = parametrosPagina(req.query);
  const pagina = await consultarPagina(Time, filtro, pg, { _id: 1 }, {
    lean: true,
    popular: campeonatoNaLista,
  });
  const times = pagina.data;
  const contagem = await Jogador.aggregate([
    { $match: { time: { $in: times.map((t) => t._id) } } },
    { $group: { _id: "$time", n: { $sum: 1 } } },
  ]);
  const data = times.map((t) => ({
    _id: t._id, nome: t.nome, curso: t.curso, cor: t.cor,
    campeonato: t.campeonato?._id ?? t.campeonato, capitao: t.capitao,
    campeonatoNome: t.campeonato?.nome,
    jogadores: contagem.find((c) => String(c._id) === String(t._id))?.n || 0,
  }));
  res.json({ ...pagina, data });
}

export async function obter(req, res) {
  const time = await buscarOu404(Time, req.params.id, "Time");
  const dados = time.toJSON();
  await time.populate([dadosCampeonato, { path: "capitao", select: "nome" }]);
  res.json({ ...dados, campeonatoInfo: time.campeonato, capitaoInfo: time.capitao });
}

export async function criar(req, res) {
  const valor = req.dados;
  const campeonato = await buscarOu404(Campeonato, req.body.campeonato, "Campeonato");
  if (campeonato.status !== "inscricoes")
    throw erroCampo(409, "campeonato", "As inscrições deste campeonato estão encerradas.");
  await garantirNomeLivre(campeonato._id, valor.nome);
  const qtd = await Time.countDocuments({ campeonato: campeonato._id });
  const time = await Time.create({
    ...valor,
    campeonato: campeonato._id,
    capitao: req.usuario._id,
    cor: CORES[qtd % CORES.length],
  });
  res.status(201).json(time);
}

export async function atualizar(req, res) {
  const time = await buscarOu404(Time, req.params.id, "Time");
  exigirDonoOuOrganizador(req.usuario, time);
  const valor = req.dados;
  await garantirNomeLivre(time.campeonato, valor.nome, time._id);
  time.set(valor);
  await time.save();
  res.json(time);
}

export async function excluir(req, res) {
  const time = await buscarOu404(Time, req.params.id, "Time");
  exigirDonoOuOrganizador(req.usuario, time);
  const ouTime = [{ timeCasa: time._id }, { timeFora: time._id }];
  if (await Partida.exists({ $or: ouTime, placarCasa: { $ne: null } }))
    throw erroCampo(409, "time", "Times com resultado registrado não podem ser excluídos.");
  await Partida.deleteMany({ $or: ouTime });
  await Jogador.deleteMany({ time: time._id });
  await time.deleteOne();
  res.status(204).end();
}
