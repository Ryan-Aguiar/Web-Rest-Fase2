import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Search, Shirt, Trash2, Users } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDebounce, useFiltros, useResource } from "../hooks/useResource";
import {
  Back,
  Badge,
  ConfirmAction,
  Empty,
  Field,
  FormError,
  MatchCard,
  Modal,
  PageHead,
  Pagination,
  Resource,
  TeamMark,
  applyServerErrors,
  required,
} from "../components/ui";

export function Times() {
  const { filtros, filtrar, paginar, limpar } = useFiltros({
    nome: "",
    curso: "",
    campeonato: "",
    page: 1,
    limit: 6,
  });
  const busca = useDebounce(filtros.nome),
    curso = useDebounce(filtros.curso);
  const r = useResource(async () => {
    const [resultado, catalogo] = await Promise.all([
      api.listarTimes({ ...filtros, nome: busca, curso }),
      api.catalogo(),
    ]);
    return { resultado, catalogo };
  }, [busca, curso, filtros.campeonato, filtros.page]);
  return (
    <>
      <PageHead
        eyebrow="QUEM ENTRA EM QUADRA"
        title="Um curso. Uma identidade."
        description="Conheça os times e as pessoas por trás de cada camisa."
      >
        <Link className="btn primary" to="/times/novo">
          <Plus size={17} />
          Inscrever time
        </Link>
      </PageHead>
      <section className="filters" aria-label="Filtros de times">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Buscar time"
            placeholder="Buscar time…"
            value={filtros.nome}
            onChange={(e) => filtrar("nome", e.target.value)}
          />
        </label>
        <input
          aria-label="Filtrar por curso"
          placeholder="Filtrar por curso"
          value={filtros.curso}
          onChange={(e) => filtrar("curso", e.target.value)}
        />
        <select
          aria-label="Filtrar times por campeonato"
          value={filtros.campeonato}
          onChange={(e) => filtrar("campeonato", e.target.value)}
        >
          <option value="">Todos os campeonatos</option>
          {r.data?.catalogo.campeonatos.map((c) => (
            <option key={c._id} value={c._id}>
              {c.nome}
            </option>
          ))}
        </select>
        {(filtros.nome || filtros.curso || filtros.campeonato) && (
          <button className="text-button" onClick={limpar}>
            Limpar
          </button>
        )}
      </section>
      <Resource resource={r}>
        {({ resultado }) => (
          <>
            {resultado.total ? (
              <div className="cup-grid">
                {resultado.data.map((t) => (
                  <Link
                    className="team-card panel"
                    to={`/times/${t._id}`}
                    key={t._id}
                  >
                    <TeamMark time={t} />
                    <div>
                      <span className="card-category">{t.curso}</span>
                      <h3>{t.nome}</h3>
                      <p className="muted">{t.campeonatoNome}</p>
                    </div>
                    <div className="card-bottom">
                      <span>
                        <Users size={15} />
                        {t.jogadores}/15 jogadores
                      </span>
                      <span className="text-link">Ver elenco →</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty title="Nenhum time encontrado" onClear={limpar} />
            )}
            <Pagination data={resultado} onChange={paginar} />
          </>
        )}
      </Resource>
    </>
  );
}

export function TimeDetalhe({ editar = false }) {
  const { id } = useParams(),
    r = useResource(() => api.detalheTime(id), [id]);
  return (
    <Resource resource={r}>
      {(data) => (
        <TimeView key={id} data={data} editar={editar} reload={r.reload} />
      )}
    </Resource>
  );
}
function TimeView({ data, editar, reload }) {
  const { usuario, ehOrganizador } = useAuth();
  const navigate = useNavigate();
  const [jogador, setJogador] = useState(undefined);
  const { time: t, campeonato, jogadores, partidas, times, capitao } = data;
  const podeEditar = ehOrganizador || t.capitao === usuario?._id;
  if (editar && !podeEditar)
    return (
      <Empty title="Acesso negado" text="Você só pode editar o próprio time.">
        <Link className="btn primary" to={`/times/${t._id}`}>
          Ver time
        </Link>
      </Empty>
    );
  return (
    <>
      <Back to="/times">Times</Back>
      <PageHead
        eyebrow={campeonato.nome}
        title={editar ? `Editar ${t.nome}` : t.nome}
        description={`${t.curso} · Capitão: ${capitao.nome}`}
      >
        <Badge status={campeonato.status} />
        {podeEditar && !editar && (
          <Link className="btn primary" to={`/times/${t._id}/editar`}>
            <Pencil size={17} />
            Gerenciar time
          </Link>
        )}
      </PageHead>
      {editar && <TimeForm time={t} campeonatos={[campeonato]} />}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Quem veste essa camisa</h2>
            <p className="muted">
              {jogadores.length} de 15 jogadores inscritos
            </p>
          </div>
          {editar && (
            <button
              className="btn primary small"
              onClick={() => setJogador(null)}
              disabled={jogadores.length >= 15}
            >
              <Plus size={16} />
              Adicionar jogador
            </button>
          )}
        </div>
        {jogadores.length ? (
          <div className="players-grid">
            {jogadores.map((j) => (
              <div className="player-card" key={j._id}>
                <div className="jersey">
                  <Shirt size={42} strokeWidth={1} />
                  <b>{j.numeroCamisa}</b>
                </div>
                <div>
                  <b>{j.nome}</b>
                  <small>{j.posicao}</small>
                </div>
                {editar && (
                  <div className="inline-actions">
                    <button
                      className="icon-btn"
                      aria-label={`Editar ${j.nome}`}
                      onClick={() => setJogador(j)}
                    >
                      <Pencil size={16} />
                    </button>
                    <ConfirmAction
                      className="icon-btn danger-text"
                      title="Excluir jogador?"
                      message={`Deseja excluir ${j.nome}? A exclusão é bloqueada se o time tiver resultado registrado.`}
                      onConfirm={() => api.excluirJogador(j._id)}
                      onDone={reload}
                      success="Jogador excluído."
                      confirmLabel="Excluir jogador"
                    >
                      <Trash2 size={16} />
                      <span className="sr-only">Excluir {j.nome}</span>
                    </ConfirmAction>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="O elenco está tomando forma"
            text="Adicione os jogadores que vão representar seu curso."
          />
        )}
      </section>
      {jogador !== undefined && (
        <Modal
          title={jogador ? "Editar jogador" : "Adicionar jogador"}
          onClose={() => setJogador(undefined)}
        >
          <JogadorForm
            jogador={jogador}
            time={t}
            onDone={() => {
              setJogador(undefined);
              reload();
            }}
          />
        </Modal>
      )}
      <div className="section-title">
        <h2>Partidas do time</h2>
      </div>
      {partidas.length ? (
        <div className="match-grid">
          {partidas.map((p) => (
            <MatchCard key={p._id} partida={p} times={times} />
          ))}
        </div>
      ) : (
        <Empty
          title="Nenhuma partida por enquanto"
          text="Os jogos aparecem aqui quando o organizador definir os confrontos."
        />
      )}
      {podeEditar && (
        <div className="danger-zone">
          <div>
            <b>Excluir time</b>
            <p>O elenco e as partidas sem resultado também serão removidos.</p>
          </div>
          <ConfirmAction
            title="Excluir time e elenco?"
            message={`Deseja excluir ${t.nome}? Times com resultado registrado não podem ser excluídos.`}
            onConfirm={() => api.excluirTime(t._id)}
            onDone={() => navigate("/times")}
            success="Time excluído."
            confirmLabel="Excluir time"
          >
            Excluir time
          </ConfirmAction>
        </div>
      )}
    </>
  );
}

export function TimeNovo() {
  const r = useResource(api.catalogo);
  return (
    <div className="form-container">
      <Back to="/times">Times</Back>
      <PageHead
        eyebrow="VISTA A CAMISA"
        title="Leve seu time para a arena."
        description="Inscreva o time em um campeonato com inscrições abertas."
      />
      <Resource resource={r}>
        {(data) => <TimeForm campeonatos={data.campeonatos} />}
      </Resource>
    </div>
  );
}
function TimeForm({ time, campeonatos }) {
  const [params] = useSearchParams();
  const navigate = useNavigate(),
    toast = useToast(),
    [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: time || {
      nome: "",
      curso: "",
      campeonato: params.get("campeonato") || "",
    },
    mode: "onBlur",
  });
  const abertos = campeonatos.filter((c) => c.status === "inscricoes");
  async function enviar(dados) {
    setErro("");
    try {
      const t = await api.salvarTime(dados, time?._id);
      toast(
        time ? "Time atualizado." : "Time inscrito. Agora adicione seu elenco.",
      );
      navigate(`/times/${t._id}${time ? "" : "/editar"}`);
    } catch (e) {
      setErro(e.message);
      applyServerErrors(e, setError);
    }
  }
  return (
    <form
      className="panel form-panel"
      noValidate
      onSubmit={handleSubmit(enviar)}
    >
      <FormError message={erro} />
      <div className="form-grid">
        <Field
          label="Nome do time"
          name="nome"
          register={register}
          rules={{
            required,
            validate: (v) =>
              v.trim().length >= 2 || "Use no mínimo 2 caracteres.",
          }}
          errors={errors}
          placeholder="Ex.: Sistemas FC"
        />
        <Field
          label="Curso"
          name="curso"
          register={register}
          rules={{
            required,
            validate: (v) =>
              v.trim().length >= 2 || "Use no mínimo 2 caracteres.",
          }}
          errors={errors}
          placeholder="Ex.: Sistemas de Informação"
        />
      </div>
      {!time && (
        <Field
          label="Campeonato"
          name="campeonato"
          register={register}
          rules={{ required }}
          errors={errors}
        >
          <option value="">Selecione um campeonato</option>
          {abertos.map((c) => (
            <option key={c._id} value={c._id}>
              {c.nome}
            </option>
          ))}
        </Field>
      )}
      {!time && !abertos.length && (
        <p className="info-note">Não há campeonatos com inscrições abertas.</p>
      )}
      <div className="form-actions">
        <Link
          className="btn secondary"
          to={time ? `/times/${time._id}` : "/times"}
        >
          Cancelar
        </Link>
        <button
          className="btn primary"
          disabled={isSubmitting || (!time && !abertos.length)}
        >
          {isSubmitting ? "Salvando…" : time ? "Salvar time" : "Inscrever time"}
        </button>
      </div>
    </form>
  );
}
function JogadorForm({ jogador, time, onDone }) {
  const [erro, setErro] = useState(""),
    toast = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: jogador || { nome: "", numeroCamisa: "", posicao: "Ala" },
    mode: "onBlur",
  });
  async function enviar(dados) {
    setErro("");
    try {
      await api.salvarJogador({ ...dados, time: time._id }, jogador?._id);
      toast(jogador ? "Jogador atualizado." : "Jogador adicionado.");
      onDone();
    } catch (e) {
      setErro(e.message);
      applyServerErrors(e, setError);
    }
  }
  return (
    <form noValidate onSubmit={handleSubmit(enviar)}>
      <FormError message={erro} />
      <Field
        label="Nome do jogador"
        name="nome"
        register={register}
        rules={{
          required,
          validate: (v) =>
            v.trim().length >= 2 || "Use no mínimo 2 caracteres.",
        }}
        errors={errors}
      />
      <div className="form-grid">
        <Field
          label="Número da camisa"
          name="numeroCamisa"
          type="number"
          min="1"
          max="99"
          step="1"
          register={register}
          rules={{
            required,
            validate: (v) =>
              (Number.isInteger(Number(v)) &&
                Number(v) >= 1 &&
                Number(v) <= 99) ||
              "Informe um número inteiro entre 1 e 99.",
          }}
          errors={errors}
        />
        <Field
          label="Posição"
          name="posicao"
          register={register}
          errors={errors}
        >
          {[
            "Ala",
            "Fixo",
            "Pivô",
            "Goleiro",
            "Levantador",
            "Líbero",
            "Ponteiro",
            "Armador",
            "Outra",
          ].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </Field>
      </div>
      <div className="form-actions">
        <button
          className="btn secondary"
          type="button"
          disabled={isSubmitting}
          onClick={onDone}
        >
          Cancelar
        </button>
        <button className="btn primary" disabled={isSubmitting}>
          {isSubmitting ? "Salvando…" : "Salvar jogador"}
        </button>
      </div>
    </form>
  );
}
