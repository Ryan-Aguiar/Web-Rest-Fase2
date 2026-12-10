export const DEMO_PASSWORD = "Arena@123";
// Contas exclusivas da demonstração; não use dados ou senhas reais.
export function criarDadosIniciais() {
  const usuarios = [
    {
      _id: "u1",
      nome: "Organizador ArenaUni",
      email: "organizador@arenauni.demo",
      perfil: "organizador",
      demo: true,
    },
    {
      _id: "u2",
      nome: "Lucas Pereira",
      email: "capitao@arenauni.demo",
      perfil: "capitao",
      demo: true,
    },
    {
      _id: "u3",
      nome: "Marina Costa",
      email: "marina@arenauni.demo",
      perfil: "capitao",
      demo: true,
    },
  ];
  const campeonatos = [
    {
      _id: "c1",
      nome: "Copa Universitária 2026",
      modalidade: "futsal",
      status: "em_andamento",
      dataInicio: "2026-11-01",
      dataFim: "2026-12-15",
      organizador: "u1",
    },
    {
      _id: "c2",
      nome: "Intercursos de Futsal",
      modalidade: "futsal",
      status: "inscricoes",
      dataInicio: "2026-12-01",
      dataFim: "2026-12-20",
      organizador: "u1",
    },
    {
      _id: "c3",
      nome: "Copa Atléticas de Vôlei",
      modalidade: "volei",
      status: "inscricoes",
      dataInicio: "2026-12-05",
      dataFim: "2026-12-18",
      organizador: "u1",
    },
    {
      _id: "c4",
      nome: "Desafio Universitário 3x3",
      modalidade: "basquete",
      status: "inscricoes",
      dataInicio: "2026-12-08",
      dataFim: "2026-12-12",
      organizador: "u1",
    },
    {
      _id: "c5",
      nome: "Torneio dos Calouros",
      modalidade: "futsal",
      status: "encerrado",
      dataInicio: "2026-09-10",
      dataFim: "2026-09-25",
      organizador: "u1",
    },
    {
      _id: "c6",
      nome: "Liga Campus de Vôlei",
      modalidade: "volei",
      status: "encerrado",
      dataInicio: "2026-10-02",
      dataFim: "2026-10-28",
      organizador: "u1",
    },
    {
      _id: "c7",
      nome: "Copa Integração",
      modalidade: "futsal",
      status: "inscricoes",
      dataInicio: "2027-02-10",
      dataFim: "2027-03-15",
      organizador: "u1",
    },
  ];
  const modelos = [
    ["Engenharia FC", "Engenharia", "u2", "#cae9a3"],
    ["Direito United", "Direito", "u3", "#d8cdf5"],
    ["Medicina EC", "Medicina", "u3", "#ffc9b5"],
    ["Computação SC", "Sistemas de Informação", "u2", "#b7ddf5"],
  ];
  const times = ["c1", "c2"].flatMap((c, ci) =>
    modelos.map(([nome, curso, capitao, cor], i) => ({
      _id: `t${ci * 4 + i + 1}`,
      nome,
      curso,
      capitao,
      cor,
      campeonato: c,
    })),
  );
  const nomes = [
    "Lucas Pereira",
    "Gabriel Lima",
    "Pedro Santos",
    "Rafael Dias",
    "Marina Costa",
    "João Almeida",
    "Caio Rocha",
    "Daniel Melo",
    "Vinícius Alves",
    "Bruno Souza",
    "André Nunes",
    "Felipe Gomes",
    "Arthur Silva",
    "Diego Martins",
    "Gustavo Reis",
    "Henrique Costa",
  ];
  const jogadores = times.flatMap((t, i) =>
    [0, 1, 2, 3].map((n) => ({
      _id: `j${i * 4 + n + 1}`,
      nome: nomes[(i * 4 + n) % nomes.length],
      numeroCamisa: [10, 7, 9, 1][n],
      posicao: ["Pivô", "Ala", "Fixo", "Goleiro"][n],
      time: t._id,
    })),
  );
  function jogo(id, casa, fora, rodada, dataHora, placar, autores = []) {
    return {
      _id: id,
      campeonato: "c1",
      timeCasa: casa,
      timeFora: fora,
      rodada,
      dataHora,
      local: "Ginásio Central · Campus",
      status: placar ? "finalizada" : "agendada",
      placarCasa: placar?.[0] ?? null,
      placarFora: placar?.[1] ?? null,
      gols: autores.map((j, i) => ({
        jogador: j,
        time: jogadores.find((x) => x._id === j).time,
        minuto: 4 + i * 6,
      })),
    };
  }
  const partidas = [
    jogo(
      "m1",
      "t1",
      "t2",
      1,
      "2026-11-01T19:00",
      [3, 1],
      ["j1", "j1", "j2", "j5"],
    ),
    jogo(
      "m2",
      "t3",
      "t4",
      1,
      "2026-11-01T20:30",
      [2, 2],
      ["j9", "j10", "j13", "j14"],
    ),
    jogo("m3", "t1", "t3", 2, "2026-11-08T19:00", [2, 0], ["j1", "j3"]),
    jogo("m4", "t2", "t4", 2, "2026-11-08T20:30", [1, 0], ["j5"]),
    jogo("m5", "t1", "t4", 3, "2026-11-17T19:00"),
    jogo("m6", "t2", "t3", 3, "2026-11-17T20:30"),
  ];
  return { usuarios, campeonatos, times, jogadores, partidas };
}
