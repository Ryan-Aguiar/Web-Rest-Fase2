import { Campeonato } from "../models/Campeonato.js";
import { Time } from "../models/Time.js";
import { Jogador } from "../models/Jogador.js";
import { Partida } from "../models/Partida.js";
import { erroCampo } from "../utils/AppError.js";
import { MODALIDADES, STATUS_CAMPEONATO } from "../utils/regras.js";
import { escaparRegex, normalizar, parametrosPagina } from "../utils/domain.js";
import { buscarOu404, consultarPagina, str } from "../middlewares/helpers.js";

export async function listar(req, res) {
  const filtro = {};
  const nome = normalizar(str(req.query.nome));
  if (nome) filtro.nomeChave = { $regex: escaparRegex(nome) };
  if (MODALIDADES.includes(str(req.query.modalidade))) filtro.modalidade = str(req.query.modalidade);
  if (STATUS_CAMPEONATO.includes(str(req.query.status))) filtro.status = str(req.query.status);
  const pg = parametrosPagina(req.query);
  res.json(await consultarPagina(Campeonato, filtro, pg, { _id: 1 }));
}

export async function obter(req, res) {
  const campeonato = await buscarOu404(Campeonato, req.params.id, "Campeonato");
  const times = await Time.find({ campeonato: campeonato._id }).sort({ _id: 1 });
  res.json({ ...campeonato.toJSON(), times });
}

export async function criar(req, res) {
  const valor = req.dados;
  if (valor.status !== "inscricoes")
    throw erroCampo(400, "status", "Todo campeonato novo começa em inscrições.");
  const c = await Campeonato.create({ ...valor, organizador: req.usuario._id });
  res.status(201).json(c);
}

export async function atualizar(req, res) {
  const c = await buscarOu404(Campeonato, req.params.id, "Campeonato");
  const valor = req.dados;
  if (valor.status === "em_andamento" && c.status !== "em_andamento") {
    const qtd = await Time.countDocuments({ campeonato: c._id });
    if (qtd < 4)
      throw erroCampo(409, "status", "O campeonato precisa de pelo menos 4 times para iniciar.");
  }
  if (c.status === "encerrado" && valor.status !== "encerrado")
    throw erroCampo(409, "status", "Um campeonato encerrado não pode ser reaberto.");
  if (c.status === "em_andamento" && valor.status === "inscricoes")
    throw erroCampo(409, "status", "Um campeonato iniciado não pode voltar às inscrições.");
  const limites = [["dataInicio", "$lt", valor.dataInicio], ["dataFim", "$gt", valor.dataFim]];
  for (const [campo, operador, data] of limites) {
    const limite = campo === "dataInicio" ? data : `${data}T23:59`;
    if (valor[campo] !== c[campo] && await Partida.exists({
      campeonato: c._id, dataHora: { [operador]: limite },
    })) throw erroCampo(409, campo, "O novo período deixaria uma partida fora do campeonato.");
  }
  c.set(valor);
  await c.save();
  res.json(c);
}

export async function excluir(req, res) {
  const c = await buscarOu404(Campeonato, req.params.id, "Campeonato");
  if (await Partida.exists({ campeonato: c._id, placarCasa: { $ne: null } }))
    throw erroCampo(409, "campeonato", "Campeonatos com resultado registrado não podem ser excluídos.");
  const ids = (await Time.find({ campeonato: c._id }).select("_id")).map((t) => t._id);
  await Partida.deleteMany({ campeonato: c._id });
  await Jogador.deleteMany({ time: { $in: ids } });
  await Time.deleteMany({ campeonato: c._id });
  await c.deleteOne();
  res.status(204).end();
}

// 3 pontos por vitória, 1 por empate; desempate: vitórias, saldo, gols pró.
export async function classificacao(req, res) {
  const c = await buscarOu404(Campeonato, req.params.id, "Campeonato");
  const campId = c._id;
  const contraTime = (campo) => ({ $cond: [{ $eq: ["$timeCasa", "$$tid"] }, campo[0], campo[1]] });
  const dados = await Time.aggregate([
    { $match: { campeonato: campId } },
    {
      $lookup: {
        from: Partida.collection.name,
        let: { tid: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$campeonato", campId] },
                  { $eq: ["$status", "finalizada"] },
                  { $or: [{ $eq: ["$timeCasa", "$$tid"] }, { $eq: ["$timeFora", "$$tid"] }] },
                ],
              },
            },
          },
          {
            $project: {
              pro: contraTime(["$placarCasa", "$placarFora"]),
              contra: contraTime(["$placarFora", "$placarCasa"]),
            },
          },
        ],
        as: "jogosDoTime",
      },
    },
    {
      $addFields: {
        jogos: { $size: "$jogosDoTime" },
        vitorias: { $size: { $filter: { input: "$jogosDoTime", as: "j", cond: { $gt: ["$$j.pro", "$$j.contra"] } } } },
        empates: { $size: { $filter: { input: "$jogosDoTime", as: "j", cond: { $eq: ["$$j.pro", "$$j.contra"] } } } },
        derrotas: { $size: { $filter: { input: "$jogosDoTime", as: "j", cond: { $lt: ["$$j.pro", "$$j.contra"] } } } },
        golsPro: { $sum: "$jogosDoTime.pro" },
        golsContra: { $sum: "$jogosDoTime.contra" },
      },
    },
    {
      $addFields: {
        pontos: { $add: [{ $multiply: ["$vitorias", 3] }, "$empates"] },
        saldo: { $subtract: ["$golsPro", "$golsContra"] },
      },
    },
    { $sort: { pontos: -1, vitorias: -1, saldo: -1, golsPro: -1, nome: 1 } },
    {
      $project: {
        _id: 0,
        time: { _id: "$_id", nome: "$nome", curso: "$curso", cor: "$cor", campeonato: "$campeonato", capitao: "$capitao" },
        pontos: 1, jogos: 1, vitorias: 1, empates: 1, derrotas: 1, golsPro: 1, golsContra: 1, saldo: 1,
      },
    },
  ]).collation({ locale: "pt", strength: 2 });
  res.json(dados);
}

export async function artilharia(req, res) {
  const c = await buscarOu404(Campeonato, req.params.id, "Campeonato");
  const dados = await Partida.aggregate([
    { $match: { campeonato: c._id, status: "finalizada" } },
    { $unwind: "$gols" },
    { $group: { _id: "$gols.jogador", gols: { $sum: 1 } } },
    { $lookup: { from: Jogador.collection.name, localField: "_id", foreignField: "_id", as: "jogador" } },
    { $unwind: "$jogador" },
    { $lookup: { from: Time.collection.name, localField: "jogador.time", foreignField: "_id", as: "time" } },
    { $unwind: "$time" },
    { $sort: { gols: -1, "jogador.nome": 1 } },
    {
      $project: {
        _id: 0,
        gols: 1,
        jogador: { _id: "$jogador._id", nome: "$jogador.nome", numeroCamisa: "$jogador.numeroCamisa", posicao: "$jogador.posicao", time: "$jogador.time" },
        time: { _id: "$time._id", nome: "$time.nome", curso: "$time.curso", cor: "$time.cor", campeonato: "$time.campeonato" },
      },
    },
  ]).collation({ locale: "pt", strength: 2 });
  res.json(dados);
}

