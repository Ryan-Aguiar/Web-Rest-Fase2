import { Campeonato } from "../models/Campeonato.js";
import { Time } from "../models/Time.js";
import { Jogador } from "../models/Jogador.js";
import { Partida } from "../models/Partida.js";

const catalogo = async () => {
  const [campeonatos, times] = await Promise.all([
    Campeonato.find().sort({ _id: 1 }),
    Time.find().sort({ _id: 1 }),
  ]);
  return { campeonatos, times };
};

export async function obterCatalogo(_req, res) {
  res.json(await catalogo());
}

export async function dashboard(_req, res) {
  const [cat, ativos, jogadores, partidas] = await Promise.all([
    catalogo(),
    Campeonato.countDocuments({ status: "em_andamento" }),
    Jogador.countDocuments(),
    Partida.find({ status: "agendada" }).sort({ dataHora: 1, _id: 1 }),
  ]);
  res.json({
    ativos,
    campeonatos: cat.campeonatos.length,
    times: cat.times.length,
    jogadores,
    partidas,
    catalogo: cat,
  });
}
