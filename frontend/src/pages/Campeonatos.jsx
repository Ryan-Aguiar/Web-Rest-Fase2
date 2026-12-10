import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Flag,
  Pencil,
  Plus,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDebounce, useFiltros, useResource } from "../hooks/useResource";
import {
  Back,
  Badge,
  ConfirmAction,
  CupIcon,
  Empty,
  Field,
  FormError,
  MatchCard,
  PageHead,
  Pagination,
  Resource,
  TeamMark,
  applyServerErrors,
  dataCurta,
  modalidadeLabel,
  required,
} from "../components/ui";

export function Campeonatos() {
  const { ehOrganizador } = useAuth();
  const { filtros, filtrar, paginar, limpar } = useFiltros({
    nome: "",
    modalidade: "",
    status: "",
    page: 1,
    limit: 6,
  });
  const busca = useDebounce(filtros.nome);
  const resource = useResource(
    () => api.listarCampeonatos({ ...filtros, nome: busca }),
    [busca, filtros.modalidade, filtros.status, filtros.page],
  );
  const catalogo = useResource(api.catalogo);
  const destaque = catalogo.data?.campeonatos.find(
    (c) => c.status === "em_andamento",
  );
  return (
    <>
      <PageHead
        eyebrow="DENTRO DO CAMPUS. DENTRO DO JOGO."
        title="O seu próximo jogo está aqui."
        description="Acompanhe as disputas, encontre seu time e viva cada rodada."
      >
        {ehOrganizador && (
          <Link className="btn primary" to="/campeonatos/novo">
            <Plus size={18} />
            Novo campeonato
          </Link>
        )}
      </PageHead>
      <section className="home-banner" aria-label="Campeonato em destaque">
        <div className="banner-content">
          <span className="banner-kicker">
            <span className="live-dot" />
            EM QUADRA
          </span>
          <h2>{destaque?.nome || "O campus é a nossa arena."}</h2>
          <p>
            Talento em quadra. Orgulho do seu curso.
            <br />
            Acompanhe a classificação e os próximos confrontos.
          </p>
          <Link
            className="btn lime"
            to={destaque ? `/campeonatos/${destaque._id}` : "/partidas"}
          >
            Acompanhar campeonato
            <ArrowRight size={17} />
          </Link>
        </div>
        <div className="court-art" aria-hidden="true">
          <div className="court-lines">
            <div className="court-circle" />
            <div className="court-mid" />
            <div className="court-goal left" />
            <div className="court-goal right" />
          </div>
          <div className="court-ball">
            <Trophy size={70} strokeWidth={1.25} />
          </div>
          <span className="court-caption">O JOGO CONECTA.</span>
        </div>
        <div className="banner-tag">
          TEMPORADA
          <br />
          <b>
            20<span>26</span>
          </b>
        </div>
      </section>
      <div className="stat-strip">
        <div>
          <span className="stat-icon">
            <Trophy size={20} />
          </span>
          <strong>{catalogo.data?.campeonatos.length ?? "—"}</strong>
          <span>campeonatos</span>
        </div>
        <div>
          <span className="stat-icon">
            <Users size={20} />
          </span>
          <strong>{catalogo.data?.times.length ?? "—"}</strong>
          <span>times na arena</span>
        </div>
        <div>
          <span className="stat-icon">
            <Flag size={20} />
          </span>
          <strong>
            {catalogo.data
              ? new Set(catalogo.data.campeonatos.map((c) => c.modalidade)).size
              : "—"}
          </strong>
          <span>modalidades</span>
        </div>
        <p>
          Cada curso, uma torcida.
          <br />
          <b>Uma arena para todos.</b>
        </p>
      </div>
      <div className="section-title">
        <div>
          <h2>Explore os campeonatos</h2>
          <p className="muted">Escolha sua modalidade e entre no clima.</p>
        </div>
        <span className="quiet-label">TEMPORADA 2026 / 27</span>
      </div>
      <section className="filters" aria-label="Filtros de campeonatos">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Buscar campeonato"
            placeholder="Buscar campeonato…"
            value={filtros.nome}
            onChange={(e) => filtrar("nome", e.target.value)}
          />
        </label>
        <select
          aria-label="Filtrar por modalidade"
          value={filtros.modalidade}
          onChange={(e) => filtrar("modalidade", e.target.value)}
        >
          <option value="">Todas as modalidades</option>
          {Object.entries(modalidadeLabel).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar por status"
          value={filtros.status}
          onChange={(e) => filtrar("status", e.target.value)}
        >
          <option value="">Todos os status</option>
          <option value="inscricoes">Inscrições abertas</option>
          <option value="em_andamento">Em andamento</option>
          <option value="encerrado">Encerrado</option>
        </select>
        {(filtros.nome || filtros.modalidade || filtros.status) && (
          <button className="text-button" onClick={limpar}>
            Limpar
          </button>
        )}
      </section>
      <Resource resource={resource}>
        {(data) => (
          <>
            {data.total ? (
              <div className="cup-grid">
                {data.data.map((c) => (
                  <Link
                    className="cup-card"
                    key={c._id}
                    to={`/campeonatos/${c._id}`}
                  >
                    <div className="card-top">
                      <CupIcon modalidade={c.modalidade} />
                      <Badge status={c.status} />
                    </div>
                    <span className="card-category">
                      {modalidadeLabel[c.modalidade]}
                    </span>
                    <h3>{c.nome}</h3>
                    <div className="card-info">
                      <span>
                        <CalendarDays size={15} />
                        {dataCurta(c.dataInicio)} — {dataCurta(c.dataFim)}
                      </span>
                      <span>
                        <Users size={15} />
                        {catalogo.data?.times.filter(
                          (t) => t.campeonato === c._id,
                        ).length ?? "—"}{" "}
                        times
                      </span>
                    </div>
                    <div className="card-bottom">
                      <span>Ver campeonato</span>
                      <span className="circle-arrow">
                        <ChevronRight size={17} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty onClear={limpar} />
            )}
            <Pagination data={data} onChange={paginar} />
          </>
        )}
      </Resource>
    </>
  );
}

export function CampeonatoDetalhe() {
  const { id } = useParams();
  const resource = useResource(() => api.detalheCampeonato(id), [id]);
  return (
    <Resource resource={resource}>
      {(data) => <CampeonatoView data={data} reload={resource.reload} />}
    </Resource>
  );
}
function CampeonatoView({ data, reload }) {
  const { campeonato: c, times, partidas, classificacao, artilharia } = data;
  const { ehOrganizador, usuario } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const aba = ["classificacao", "partidas", "artilharia"].includes(
    params.get("aba"),
  )
    ? params.get("aba")
    : "classificacao";
  return (
    <>
      <Back>Campeonatos</Back>
      <PageHead
        eyebrow={modalidadeLabel[c.modalidade]}
        title={c.nome}
        description={`${dataCurta(c.dataInicio)} a ${dataCurta(c.dataFim)} · ${times.length} times participantes`}
      >
        <Badge status={c.status} />
        {ehOrganizador && (
          <Link className="btn secondary" to={`/campeonatos/${c._id}/editar`}>
            <Pencil size={16} />
            Editar
          </Link>
        )}
        {usuario && c.status === "inscricoes" && (
          <Link className="btn primary" to={`/times/novo?campeonato=${c._id}`}>
            <Plus size={17} />
            Inscrever time
          </Link>
        )}
      </PageHead>
      <div className="championship-summary">
        <CupIcon modalidade={c.modalidade} large />
        <div>
          <span className="eyebrow">CADA RODADA CONTA</span>
          <h2>O caminho até o topo.</h2>
          <p className="muted">
            Resultados, classificação e os nomes que fazem a diferença.
          </p>
        </div>
        <div className="summary-number">
          <strong>
            {partidas.filter((p) => p.status === "finalizada").length}
          </strong>
          <span>jogos finalizados</span>
        </div>
      </div>
      <div
        className="tabs"
        role="tablist"
        aria-label="Informações do campeonato"
      >
        {[
          ["classificacao", "Classificação"],
          ["partidas", "Partidas"],
          ["artilharia", "Artilharia"],
        ].map(([v, l]) => (
          <button
            key={v}
            id={`tab-${v}`}
            role="tab"
            aria-selected={aba === v}
            aria-controls={`panel-${v}`}
            onClick={() => setParams({ aba: v })}
          >
            {l}
          </button>
        ))}
      </div>
      <section
        role="tabpanel"
        id={`panel-${aba}`}
        aria-labelledby={`tab-${aba}`}
      >
        {aba === "classificacao" && (
          <div className="panel">
            <div className="panel-heading">
              <h2>Tabela de classificação</h2>
              <span className="auto-label">
                <span />
                Atualização automática
              </span>
            </div>
            {classificacao.length ? (
              <>
                <div
                  className="table-scroll"
                  role="region"
                  aria-label="Tabela de classificação; deslize para ver todas as colunas"
                  tabIndex={0}
                >
                  <table className="standings">
                    <thead>
                      <tr>
                        <th scope="col">POS.</th>
                        <th scope="col">TIME</th>
                        {["PTS", "J", "V", "E", "D", "SG", "GP"].map((k) => (
                          <th scope="col" key={k}>
                            {k}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {classificacao.map((r, i) => (
                        <tr key={r.time._id}>
                          <td>
                            <span
                              className={`position ${i === 0 ? "first" : ""}`}
                            >
                              {String(i + 1).padStart(2, "0")}
                            </span>
                          </td>
                          <th scope="row">
                            <span className="team-cell">
                              <TeamMark time={r.time} small />
                              {usuario ? (
                                <Link to={`/times/${r.time._id}`}>
                                  {r.time.nome}
                                </Link>
                              ) : (
                                r.time.nome
                              )}
                            </span>
                          </th>
                          <td className="points">{r.pontos}</td>
                          {[
                            r.jogos,
                            r.vitorias,
                            r.empates,
                            r.derrotas,
                            r.saldo > 0 ? `+${r.saldo}` : r.saldo,
                            r.golsPro,
                          ].map((n, index) => (
                            <td key={index}>{n}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="table-legend">
                  <b>PTS</b> pontos · <b>J</b> jogos · <b>V/E/D</b> vitórias,
                  empates e derrotas · <b>SG</b> saldo · <b>GP</b> gols pró
                </p>
                <p className="scoring-note">
                  Vitória: 3 pontos · Empate: 1 ponto · Desempate: vitórias,
                  saldo e gols pró.
                </p>
              </>
            ) : (
              <Empty
                title="A disputa ainda vai começar"
                text="A classificação aparece quando os times são inscritos."
              />
            )}
          </div>
        )}
        {aba === "partidas" && (
          <>
            {ehOrganizador && (
              <div className="tab-action">
                <Link
                  className="btn primary"
                  to={`/partidas/nova?campeonato=${c._id}`}
                >
                  <Plus size={17} />
                  Agendar partida
                </Link>
              </div>
            )}
            {partidas.length ? (
              <div className="match-grid">
                {partidas.map((p) => (
                  <MatchCard key={p._id} partida={p} times={times} />
                ))}
              </div>
            ) : (
              <Empty
                title="Nenhuma partida agendada"
                text="Os confrontos serão exibidos aqui quando a tabela for definida."
              />
            )}
          </>
        )}
        {aba === "artilharia" && (
          <div className="panel">
            <div className="panel-heading">
              <h2>Quem faz a diferença</h2>
              <span className="muted small-text">
                Gols em partidas finalizadas
              </span>
            </div>
            {artilharia.length ? (
              <div className="scorers">
                {artilharia.map((r, i) => (
                  <div className="scorer-row" key={r.jogador._id}>
                    <span className={`position ${i === 0 ? "first" : ""}`}>
                      {i + 1}
                    </span>
                    <TeamMark time={r.time} />
                    <div>
                      <b>{r.jogador.nome}</b>
                      <small>
                        {r.time?.nome} · Camisa {r.jogador.numeroCamisa}
                      </small>
                    </div>
                    <strong>
                      {r.gols}
                      <small>{r.gols === 1 ? "gol" : "gols"}</small>
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="A artilharia começa no primeiro gol"
                text="Lance um resultado para acompanhar os artilheiros."
              />
            )}
          </div>
        )}
      </section>
      {ehOrganizador && (
        <div className="danger-zone">
          <div>
            <b>Gerenciar campeonato</b>
            <p>
              A exclusão remove também os times, elencos e partidas vinculados.
            </p>
          </div>
          <ConfirmAction
            title="Excluir campeonato?"
            message={`Deseja excluir ${c.nome} e seus registros relacionados? A exclusão é bloqueada se houver resultado registrado.`}
            onConfirm={() => api.excluirCampeonato(c._id)}
            onDone={() => navigate("/")}
            success="Campeonato excluído."
            confirmLabel="Excluir campeonato"
          >
            Excluir campeonato
          </ConfirmAction>
        </div>
      )}
    </>
  );
}

export function CampeonatoFormulario() {
  const { id } = useParams();
  const r = useResource(
    () =>
      id ? api.detalheCampeonato(id) : Promise.resolve({ campeonato: null }),
    [id],
  );
  return (
    <Resource resource={r}>
      {(data) => (
        <CampeonatoForm key={id || "novo"} campeonato={data.campeonato} />
      )}
    </Resource>
  );
}
function CampeonatoForm({ campeonato: c }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm({
    defaultValues: c || {
      nome: "",
      modalidade: "futsal",
      dataInicio: "",
      dataFim: "",
      status: "inscricoes",
    },
    mode: "onBlur",
  });
  const [erro, setErro] = useState("");
  const navigate = useNavigate(),
    toast = useToast();
  async function salvar(dados) {
    setErro("");
    try {
      const r = await api.salvarCampeonato(dados, c?._id);
      toast(c ? "Campeonato atualizado." : "Campeonato criado.");
      navigate(`/campeonatos/${r._id}`);
    } catch (e) {
      setErro(e.message);
      applyServerErrors(e, setError);
    }
  }
  return (
    <div className="form-container">
      <Back to={c ? `/campeonatos/${c._id}` : "/"}>Campeonatos</Back>
      <PageHead
        eyebrow="ORGANIZAÇÃO"
        title={c ? "Editar campeonato" : "Uma nova disputa começa."}
        description="Defina os detalhes do campeonato. Campos com * são obrigatórios."
      />
      <form
        className="panel form-panel"
        noValidate
        onSubmit={handleSubmit(salvar)}
      >
        <FormError message={erro} />
        <Field
          label="Nome do campeonato"
          name="nome"
          register={register}
          rules={{
            required,
            minLength: { value: 3, message: "Use no mínimo 3 caracteres." },
            validate: (v) => v.trim().length >= 3 || "Informe um nome válido.",
          }}
          errors={errors}
          placeholder="Ex.: Copa Universitária 2026"
        />
        <div className="form-grid">
          <Field
            label="Modalidade"
            name="modalidade"
            register={register}
            rules={{ required }}
            errors={errors}
          >
            {Object.entries(modalidadeLabel).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Field>
          <Field
            label="Status"
            name="status"
            register={register}
            errors={errors}
          >
            <option value="inscricoes">Inscrições abertas</option>
            <option value="em_andamento">Em andamento</option>
            <option value="encerrado">Encerrado</option>
          </Field>
          <Field
            label="Data de início"
            name="dataInicio"
            type="date"
            register={register}
            rules={{ required }}
            errors={errors}
          />
          <Field
            label="Data de encerramento"
            name="dataFim"
            type="date"
            register={register}
            rules={{
              required,
              validate: (v, all) =>
                v > all.dataInicio ||
                "A data final deve ser posterior à inicial.",
            }}
            errors={errors}
          />
        </div>
        <p className="info-note">
          O campeonato precisa de pelo menos 4 times para entrar em andamento.
        </p>
        <div className="form-actions">
          <Link
            className="btn secondary"
            to={c ? `/campeonatos/${c._id}` : "/"}
          >
            Cancelar
          </Link>
          <button className="btn primary" disabled={isSubmitting}>
            {isSubmitting
              ? "Salvando…"
              : c
                ? "Salvar alterações"
                : "Criar campeonato"}
          </button>
        </div>
      </form>
    </div>
  );
}
