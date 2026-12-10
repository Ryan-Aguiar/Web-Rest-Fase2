import { inteiro, normalizar } from "./domain.js";

export const MODALIDADES = ["futsal", "volei", "basquete"];
export const STATUS_CAMPEONATO = ["inscricoes", "em_andamento", "encerrado"];

const texto = (v) => (typeof v === "string" ? v.trim() : "");
export const emailValido = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const dataValida = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const dia = new Date(`${s}T00:00:00Z`);
  return Number.isFinite(dia.getTime()) && dia.toISOString().slice(0, 10) === s;
};
const dataHoraValida = (s) =>
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(s) && dataValida(s.slice(0, 10));

export function validarCadastro(d = {}) {
  const erros = [];
  const nome = texto(d.nome),
    email = texto(d.email).toLowerCase(),
    senha = typeof d.senha === "string" ? d.senha : "";
  if (nome.length < 3)
    erros.push({ campo: "nome", mensagem: "O nome deve ter no mínimo 3 caracteres." });
  if (!emailValido(email))
    erros.push({ campo: "email", mensagem: "Informe um e-mail válido." });
  if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha))
    erros.push({
      campo: "senha",
      mensagem: "A senha deve ter no mínimo 8 caracteres, com letras e números.",
    });
  else if (Buffer.byteLength(senha, "utf8") > 72)
    erros.push({ campo: "senha", mensagem: "A senha pode ter até 72 bytes." });
  return { valor: { nome, email, senha }, erros };
}

export function validarCampeonato(d = {}) {
  const erros = [];
  const v = {
    nome: texto(d.nome),
    modalidade: d.modalidade,
    dataInicio: texto(d.dataInicio),
    dataFim: texto(d.dataFim),
    status: d.status || "inscricoes",
  };
  if (v.nome.length < 3)
    erros.push({ campo: "nome", mensagem: "O nome deve ter no mínimo 3 caracteres." });
  if (!MODALIDADES.includes(v.modalidade))
    erros.push({ campo: "modalidade", mensagem: "Modalidade inválida (futsal, volei ou basquete)." });
  if (!dataValida(v.dataInicio))
    erros.push({ campo: "dataInicio", mensagem: "Informe a data inicial (AAAA-MM-DD)." });
  if (!dataValida(v.dataFim))
    erros.push({ campo: "dataFim", mensagem: "Informe a data final (AAAA-MM-DD)." });
  if (dataValida(v.dataInicio) && dataValida(v.dataFim) && v.dataFim <= v.dataInicio)
    erros.push({ campo: "dataFim", mensagem: "A data final deve ser posterior à data inicial." });
  if (!STATUS_CAMPEONATO.includes(v.status))
    erros.push({ campo: "status", mensagem: "Status inválido." });
  return { valor: v, erros };
}

export function validarTime(d = {}) {
  const erros = [];
  const v = { nome: texto(d.nome), curso: texto(d.curso) };
  if (v.nome.length < 2)
    erros.push({ campo: "nome", mensagem: "O nome deve ter no mínimo 2 caracteres." });
  if (v.curso.length < 2)
    erros.push({ campo: "curso", mensagem: "O curso deve ter no mínimo 2 caracteres." });
  return { valor: v, erros };
}

export function validarJogador(d = {}) {
  const erros = [];
  const numero = inteiro(d.numeroCamisa);
  const v = {
    nome: texto(d.nome),
    numeroCamisa: numero,
    posicao: texto(d.posicao) || "Não informada",
  };
  if (v.nome.length < 2)
    erros.push({ campo: "nome", mensagem: "O nome deve ter no mínimo 2 caracteres." });
  if (
    d.numeroCamisa === "" ||
    d.numeroCamisa == null ||
    !Number.isInteger(numero) ||
    numero < 1 ||
    numero > 99
  )
    erros.push({
      campo: "numeroCamisa",
      mensagem: "A camisa deve ser um número inteiro entre 1 e 99.",
    });
  return { valor: v, erros };
}

export function partidaNoPeriodo(dataHora, campeonato) {
  const dia = dataHora.slice(0, 10);
  return dia >= campeonato.dataInicio && dia <= campeonato.dataFim;
}

export const erroPeriodoPartida = "A partida deve ocorrer dentro do período do campeonato.";

export function validarPartida(d = {}, campeonato) {
  const erros = [];
  const v = {
    timeCasa: texto(d.timeCasa).toLowerCase(),
    timeFora: texto(d.timeFora).toLowerCase(),
    dataHora: texto(d.dataHora),
    local: texto(d.local),
    rodada: inteiro(d.rodada),
  };
  if (v.timeCasa && v.timeCasa === v.timeFora)
    erros.push({ campo: "timeFora", mensagem: "Os times da partida devem ser diferentes." });
  if (!dataHoraValida(v.dataHora))
    erros.push({ campo: "dataHora", mensagem: "Informe uma data e hora válidas." });
  else if (campeonato && !partidaNoPeriodo(v.dataHora, campeonato))
    erros.push({ campo: "dataHora", mensagem: erroPeriodoPartida });
  if (d.rodada === "" || d.rodada == null || !Number.isSafeInteger(v.rodada) || v.rodada < 1)
    erros.push({ campo: "rodada", mensagem: "Informe uma rodada inteira a partir de 1." });
  if (v.local.length < 3)
    erros.push({ campo: "local", mensagem: "Informe o local da partida." });
  return { valor: v, erros };
}

export const mesmoNome = (a, b) => normalizar(a) === normalizar(b);
