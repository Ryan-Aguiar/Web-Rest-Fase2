import { Link } from "react-router-dom";
import { useState } from "react";
import { CalendarPlus, FlaskConical, Plus, Trophy, Users } from "lucide-react";
import { api, getDemoMode, setDemoMode } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useResource } from "../hooks/useResource";
import { MatchCard, PageHead, Resource } from "../components/ui";

export function Dashboard() {
  const r = useResource(api.dashboard);
  return (
    <>
      <PageHead
        eyebrow="VISÃO DO ORGANIZADOR"
        title="Tudo pronto para o próximo apito?"
        description="Acompanhe sua arena e cuide de cada etapa da competição."
      >
        <Link className="btn primary" to="/campeonatos/novo">
          <Plus size={17} />
          Novo campeonato
        </Link>
      </PageHead>
      <Resource resource={r}>
        {(d) => (
          <>
            <div className="dashboard-stats">
              {[
                [d.ativos, "campeonatos em andamento", Trophy],
                [d.times, "times inscritos", Users],
                [d.jogadores, "jogadores na arena", Users],
                [d.partidas.length, "partidas agendadas", CalendarPlus],
              ].map(([n, l, Icon]) => (
                <div className="panel metric" key={l}>
                  <Icon size={22} />
                  <strong>{n}</strong>
                  <span>{l}</span>
                </div>
              ))}
            </div>
            <div className="section-title">
              <div>
                <h2>Na agenda</h2>
                <p className="muted">
                  Revise os jogos e lance os resultados quando as partidas
                  terminarem.
                </p>
              </div>
              <Link className="btn secondary small" to="/partidas/nova">
                <Plus size={16} />
                Agendar partida
              </Link>
            </div>
            {d.partidas.length ? (
              <div className="match-grid">
                {d.partidas.map((p) => (
                  <MatchCard
                    key={p._id}
                    partida={p}
                    times={d.catalogo.times}
                    action={
                      <Link
                        className="btn primary small full"
                        to={`/partidas/${p._id}/resultado`}
                      >
                        Lançar resultado
                      </Link>
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="panel empty">
                <h3>Nenhuma partida pendente</h3>
                <p>Agende o próximo confronto para continuar.</p>
              </div>
            )}
          </>
        )}
      </Resource>
    </>
  );
}

const DOCS_URL = `${(import.meta.env?.VITE_API_URL || "").replace(/\/api\/v1\/?$/, "")}/docs`;

export function Demonstracao() {
  const [modo, setModo] = useState(getDemoMode);
  const toast = useToast();
  function mudar(valor) {
    setDemoMode(valor);
    setModo(valor);
    toast("Modo atualizado. Abra uma listagem para demonstrar.");
  }
  return (
    <div className="form-container">
      <PageHead
        eyebrow="APRESENTAÇÃO DO PROJETO"
        title="Pronto para demonstrar."
        description="Recursos para apresentar os estados da interface e testar os perfis."
      />
      <div className="panel form-panel">
        <h2>
          <FlaskConical size={22} /> Estados de carregamento
        </h2>
        <p className="muted">
          Selecione o comportamento e abra Campeonatos ou Partidas. Para
          recuperar uma falha, volte aqui, escolha Normal e clique em Tentar
          novamente.
        </p>
        <fieldset className="demo-modes">
          <legend>Comportamento das consultas</legend>
          {[
            ["normal", "Normal", "Carregamento de 280 ms."],
            [
              "lento",
              "Conexão lenta",
              "Exibe o carregamento por 2,2 segundos.",
            ],
            [
              "erro",
              "Falha de comunicação",
              "Exibe erro e a ação Tentar novamente.",
            ],
          ].map(([v, l, desc]) => (
            <label key={v}>
              <input
                type="radio"
                name="modo"
                checked={modo === v}
                onChange={() => mudar(v)}
              />
              <span>
                <b>{l}</b>
                <small>{desc}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="info-note">
          Para mostrar uma lista vazia, busque um nome inexistente, como “Sem
          resultados”.
        </p>
        <Link className="btn primary" to="/">
          Abrir campeonatos
        </Link>
      </div>
      <div className="panel form-panel">
        <h2>Contas para testar</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Perfil</th>
                <th>E-mail</th>
                <th>Senha</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Organizador</td>
                <td>organizador@arenauni.demo</td>
                <td>Arena@123</td>
              </tr>
              <tr>
                <td>Capitão</td>
                <td>capitao@arenauni.demo</td>
                <td>Arena@123</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted">
          O capitão Lucas gerencia Engenharia FC e Computação SC. Para testar
          bloqueio de propriedade (403 da API), tente editar Direito United
          pelo Swagger com o token do capitão.
        </p>
        <Link className="btn secondary" to="/login">
          Abrir login
        </Link>
      </div>
      <div className="panel form-panel">
        <h2>API e documentação</h2>
        <p className="muted">
          Os dados vêm da API REST (Node, Express e MongoDB), protegida por JWT
          com validade de 2 horas. Use a documentação Swagger para testar os
          endpoints, inclusive as respostas 401, 403 e 409.
        </p>
        <a className="btn secondary" href={DOCS_URL} target="_blank" rel="noreferrer">
          Abrir Swagger (/docs)
        </a>
      </div>
    </div>
  );
}
