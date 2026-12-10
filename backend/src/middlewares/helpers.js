import { AppError } from "../utils/AppError.js";
import { montarPagina } from "../utils/domain.js";

export const ah = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);

// Serializa escritas que dependem de consultas a outras coleções.
let ultimaEscrita = Promise.resolve();
export const alterar = (fn) => ah((req, res) => {
  const atual = ultimaEscrita.then(() => fn(req, res));
  ultimaEscrita = atual.catch(() => {});
  return atual;
});

export const ehId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

export const str = (v) => (typeof v === "string" ? v.trim() : "");

export async function consultarPagina(Model, filtro, pg, ordem, { lean = false, popular } = {}) {
  const total = await Model.countDocuments(filtro);
  const pagina = montarPagina([], total, pg);
  const busca = Model.find(filtro).sort(ordem).skip((pagina.page - 1) * pagina.limit).limit(pagina.limit);
  if (popular) busca.populate(popular);
  pagina.data = await (lean ? busca.lean() : busca);
  return pagina;
}

export async function buscarOu404(Model, id, rotulo = "Registro") {
  const doc = ehId(String(id)) ? await Model.findById(id) : null;
  if (!doc) throw new AppError(404, `${rotulo} não encontrado.`);
  return doc;
}
