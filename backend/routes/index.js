import { Router } from "express";
import { ah, alterar } from "../middlewares/helpers.js";
import { autenticar, exigirPerfil } from "../middlewares/auth.js";
import { validarAgenda, validarCampeonatoId, validarDados, validarId, validarLogin } from "../middlewares/validacao.js";
import { validarCadastro, validarCampeonato, validarJogador, validarTime } from "../utils/regras.js";
import * as auth from "../controllers/authController.js";
import * as camp from "../controllers/campeonatoController.js";
import * as time from "../controllers/timeController.js";
import * as jog from "../controllers/jogadorController.js";
import * as part from "../controllers/partidaController.js";
import * as geral from "../controllers/geralController.js";

const r = Router();
const organizador = [autenticar, exigirPerfil("organizador")];
const dadosCampeonato = validarDados(validarCampeonato);
const dadosTime = validarDados(validarTime);
const dadosJogador = validarDados(validarJogador);

r.get("/health", (_req, res) => res.json({ status: "ok", servico: "ArenaUni API" }));

// Autenticação
r.post("/auth/register", validarDados(validarCadastro), ah(auth.registrar));
r.post("/auth/login", validarLogin, ah(auth.login));
r.get("/auth/me", autenticar, ah(auth.eu));

// Visão geral
r.get("/catalogo", ah(geral.obterCatalogo));
r.get("/dashboard", ...organizador, ah(geral.dashboard));

// Campeonatos
r.get("/campeonatos", ah(camp.listar));
r.post("/campeonatos", organizador, dadosCampeonato, alterar(camp.criar));
r.get("/campeonatos/:id", validarId, ah(camp.obter));
r.put("/campeonatos/:id", organizador, validarId, dadosCampeonato, alterar(camp.atualizar));
r.delete("/campeonatos/:id", organizador, validarId, alterar(camp.excluir));
r.get("/campeonatos/:id/classificacao", validarId, ah(camp.classificacao));
r.get("/campeonatos/:id/artilharia", validarId, ah(camp.artilharia));

// Times
r.get("/times", autenticar, ah(time.listar));
r.post("/times", autenticar, validarCampeonatoId, dadosTime, alterar(time.criar));
r.get("/times/:id", autenticar, validarId, ah(time.obter));
r.put("/times/:id", autenticar, validarId, dadosTime, alterar(time.atualizar));
r.delete("/times/:id", autenticar, validarId, alterar(time.excluir));

// Jogadores
r.get("/jogadores", ah(jog.listar));
r.get("/jogadores/:id", validarId, ah(jog.obter));
r.post("/times/:id/jogadores", autenticar, validarId, dadosJogador, alterar(jog.criar));
r.put("/jogadores/:id", autenticar, validarId, dadosJogador, alterar(jog.atualizar));
r.delete("/jogadores/:id", autenticar, validarId, alterar(jog.excluir));

// Partidas
r.get("/partidas", ah(part.listar));
r.post("/partidas", organizador, validarAgenda, alterar(part.criar));
r.get("/partidas/:id", validarId, ah(part.obter));
r.put("/partidas/:id", organizador, validarId, validarAgenda, alterar(part.atualizar));
r.delete("/partidas/:id", organizador, validarId, alterar(part.excluir));
r.post("/partidas/:id/resultado", organizador, validarId, alterar(part.lancarResultado));
r.patch("/partidas/:id/cancelar", organizador, validarId, alterar(part.cancelar));

export default r;
