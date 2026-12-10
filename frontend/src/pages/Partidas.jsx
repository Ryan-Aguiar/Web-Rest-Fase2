import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useFieldArray, useForm } from "react-hook-form";
import { CalendarDays, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { validarResultado } from "../utils/domain";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useFiltros, useResource } from "../hooks/useResource";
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
  dataHora,
  required,
} from "../components/ui";

export function Partidas() {
  const { ehOrganizador } = useAuth();
  const { filtros, filtrar, paginar, limpar } = useFiltros({
    campeonato: "",
    time: "",
    status: "",
    data: "",
    page: 1,
    limit: 4,
  });
  const r = useResource(async () => {
    const [resultado, catalogo] = await Promise.all([
      api.listarPartidas(filtros),
      api.catalogo(),
    ]);
    return { resultado, catalogo };
  }, [JSON.stringify(filtros)]);
  return (
    <>
      <PageHead
        eyebrow="CADA CONFRONTO, UMA HISTÓRIA"
        title="A agenda da arena."
        description="Dos primeiros apitos aos placares finais. Acompanhe tudo por aqui."
      >
        {ehOrganizador && (
          <Link className="btn primary" to="/partidas/nova">
            <Plus size={17} />
            Agendar partida
          </Link>
        )}
      </PageHead>
      <section
        className="filters filters-wrap"
        aria-label="Filtros de partidas"
      >
        <select
          aria-label="Filtrar partidas por campeonato"
          value={filtros.campeonato}
          onChange={(e) => {
            filtrar("campeonato", e.target.value);
            filtrar("time", "");
          }}
        >
          <option value="">Todos os campeonatos</option>
          {r.data?.catalogo.campeonatos.map((c) => (
            <option key={c._id} value={c._id}>
              {c.nome}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar partidas por time"
          value={filtros.time}
          onChange={(e) => filtrar("time", e.target.value)}
        >
          <option value="">Todos os times</option>
          {r.data?.catalogo.times
            .filter(
              (t) => !filtros.campeonato || t.campeonato === filtros.campeonato,
            )
            .map((t) => (
              <option key={t._id} value={t._id}>
                {t.nome}
              </option>
            ))}
        </select>
        <select
          aria-label="Filtrar partidas por status"
          value={filtros.status}
          onChange={(e) => filtrar("status", e.target.value)}
        >
          <option value="">Todos os status</option>
          <option value="agendada">Agendada</option>
          <option value="finalizada">Finalizada</option>
          <option value="cancelada">Cancelada</option>
        </select>
        <input
          type="date"
          aria-label="Filtrar pela data da partida"
          value={filtros.data}
          onChange={(e) => filtrar("data", e.target.value)}
        />
        {Object.entries(filtros).some(
          ([k, v]) => !["page", "limit"].includes(k) && v,
        ) && (
          <button className="text-button" onClick={limpar}>
            Limpar
          </button>
        )}
      </section>
      <Resource resource={r}>
        {({ resultado, catalogo }) => (
          <>
            {resultado.total ? (
              <div className="match-grid">
                {resultado.data.map((p) => (
                  <MatchCard
                    key={p._id}
                    partida={p}
                    times={catalogo.times}
                    action={
                      ehOrganizador &&
                      p.status === "agendada" && (
                        <Link
                          className="btn secondary small full"
                          to={`/partidas/${p._id}/resultado`}
                        >
                          Lançar resultado
                        </Link>
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <Empty title="Nenhuma partida encontrada" onClear={limpar} />
            )}
            <Pagination data={resultado} onChange={paginar} />
          </>
        )}
      </Resource>
    </>
  );
}

export function PartidaDetalhe() {
  const { id } = useParams(),
    r = useResource(() => api.detalhePartida(id), [id]);
  return (
    <Resource resource={r}>
      {(data) => <PartidaView data={data} reload={r.reload} />}
    </Resource>
  );
}
function PartidaView({ data, reload }) {
  const { partida: p, campeonato: c, jogadores, times } = data,
    { ehOrganizador } = useAuth(),
    navigate = useNavigate();
  const a = times.find((t) => t._id === p.timeCasa),
    b = times.find((t) => t._id === p.timeFora);
  return (
    <>
      <Back to="/partidas">Partidas</Back>
      <PageHead
        eyebrow={c.nome}
        title={`${a?.nome} × ${b?.nome}`}
        description={`Rodada ${p.rodada}`}
      >
        <Badge status={p.status} />
        {ehOrganizador && p.status === "agendada" && (
          <>
            <Link className="btn secondary" to={`/partidas/${p._id}/editar`}>
              <Pencil size={16} />
              Editar
            </Link>
            <Link className="btn primary" to={`/partidas/${p._id}/resultado`}>
              Lançar resultado
            </Link>
          </>
        )}
      </PageHead>
      <div className="scoreboard">
        <div>
          <TeamMark time={a} />
          <h2>{a?.nome}</h2>
        </div>
        <strong>
          {p.placarCasa !== null ? `${p.placarCasa} : ${p.placarFora}` : "VS"}
        </strong>
        <div>
          <TeamMark time={b} />
          <h2>{b?.nome}</h2>
        </div>
      </div>
      <div className="match-facts">
        <span>
          <CalendarDays size={18} />
          {dataHora(p.dataHora)}
        </span>
        <span>
          <MapPin size={18} />
          {p.local}
        </span>
        <Link to={`/campeonatos/${c._id}`}>Ver campeonato →</Link>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Os nomes do placar</h2>
        </div>
        {p.gols.length ? (
          <div className="goals-list">
            {p.gols.map((g, i) => (
              <div key={i}>
                <span className="goal-minute">{g.minuto}′</span>
                <b>
                  {jogadores.find((j) => j._id === g.jogador)?.nome ||
                    "Jogador"}
                </b>
                <span>{times.find((t) => t._id === g.time)?.nome}</span>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title={
              p.status === "finalizada"
                ? "Jogo sem gols"
                : p.status === "cancelada"
                  ? "Partida cancelada"
                  : "A bola ainda vai rolar"
            }
            text={
              p.status === "finalizada"
                ? "O placar terminou em 0 a 0."
                : p.status === "cancelada"
                  ? "Esta partida não conta na classificação nem na artilharia."
                  : "Os autores dos gols aparecem após o lançamento do resultado."
            }
          />
        )}
      </section>
      {ehOrganizador && p.status !== "cancelada" && (
        <div className="danger-zone">
          <div>
            <b>Gerenciar partida</b>
            <p>Cancelar retira o resultado da classificação e da artilharia.</p>
          </div>
          <div className="inline-actions">
            <ConfirmAction
              title="Cancelar partida?"
              message="A partida continuará no histórico, mas deixará de contar na classificação e na artilharia."
              onConfirm={() => api.cancelarPartida(p._id)}
              onDone={reload}
              success="Partida cancelada."
              confirmLabel="Cancelar partida"
            >
              Cancelar partida
            </ConfirmAction>
            {p.status === "agendada" && (
              <ConfirmAction
                title="Excluir partida?"
                message="A partida será removida da agenda."
                onConfirm={() => api.excluirPartida(p._id)}
                onDone={() => navigate("/partidas")}
                success="Partida excluída."
                confirmLabel="Excluir partida"
              >
                Excluir
              </ConfirmAction>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function PartidaFormulario() {
  const { id } = useParams();
  const r = useResource(async () => {
    const [catalogo, detalhe] = await Promise.all([
      api.catalogo(),
      id ? api.detalhePartida(id) : Promise.resolve(null),
    ]);
    return { ...catalogo, partida: detalhe?.partida };
  }, [id]);
  return (
    <Resource resource={r}>
      {(data) => <AgendarForm key={id || "nova"} {...data} />}
    </Resource>
  );
}
function AgendarForm({ campeonatos, times, partida: p }) {
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    toast = useToast(),
    [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: p || {
      campeonato: params.get("campeonato") || "",
      timeCasa: "",
      timeFora: "",
      rodada: 1,
      dataHora: "",
      local: "",
    },
    mode: "onBlur",
  });
  const campeonatoId = watch("campeonato"),
    disponiveis = times.filter((t) => t.campeonato === campeonatoId);
  if (p && p.status !== "agendada")
    return (
      <Empty
        title="Esta partida não pode ser editada"
        text="Somente partidas agendadas podem ser alteradas."
      >
        <Link className="btn primary" to={`/partidas/${p._id}`}>
          Ver partida
        </Link>
      </Empty>
    );
  async function salvar(dados) {
    setErro("");
    try {
      const novo = await api.salvarPartida(dados, p?._id);
      toast(p ? "Partida atualizada." : "Partida agendada.");
      navigate(`/partidas/${novo._id}`);
    } catch (e) {
      setErro(e.message);
      applyServerErrors(e, setError);
    }
  }
  return (
    <div className="form-container">
      <Back to="/partidas">Partidas</Back>
      <PageHead
        eyebrow="ORGANIZAÇÃO"
        title={p ? "Editar partida" : "Marque o próximo encontro."}
        description="Selecione os times e defina quando a bola vai rolar."
      />
      <form
        className="panel form-panel"
        noValidate
        onSubmit={handleSubmit(salvar)}
      >
        <FormError message={erro} />
        <Field
          label="Campeonato"
          name="campeonato"
          register={register}
          rules={{
            required,
            onChange: () => {
              setValue("timeCasa", "");
              setValue("timeFora", "");
            },
          }}
          errors={errors}
        >
          <option value="">Selecione o campeonato</option>
          {campeonatos
            .filter((c) => c.status === "em_andamento")
            .map((c) => (
              <option key={c._id} value={c._id}>
                {c.nome}
              </option>
            ))}
        </Field>
        <div className="form-grid">
          <Field
            label="Time da casa"
            name="timeCasa"
            register={register}
            rules={{ required }}
            errors={errors}
          >
            <option value="">Selecione um time</option>
            {disponiveis.map((t) => (
              <option value={t._id} key={t._id}>
                {t.nome}
              </option>
            ))}
          </Field>
          <Field
            label="Time visitante"
            name="timeFora"
            register={register}
            rules={{
              required,
              validate: (v, dados) =>
                v !== dados.timeCasa ||
                "Os times da partida devem ser diferentes.",
            }}
            errors={errors}
          >
            <option value="">Selecione um time</option>
            {disponiveis.map((t) => (
              <option value={t._id} key={t._id}>
                {t.nome}
              </option>
            ))}
          </Field>
          <Field
            label="Rodada"
            name="rodada"
            type="number"
            min="1"
            step="1"
            register={register}
            rules={{
              required,
              validate: (v) =>
                (Number.isInteger(Number(v)) && Number(v) >= 1) ||
                "Informe uma rodada inteira a partir de 1.",
            }}
            errors={errors}
          />
          <Field
            label="Data e hora"
            name="dataHora"
            type="datetime-local"
            register={register}
            rules={{ required }}
            errors={errors}
          />
        </div>
        <Field
          label="Local"
          name="local"
          register={register}
          rules={{
            required,
            validate: (v) =>
              v.trim().length >= 3 || "Use no mínimo 3 caracteres.",
          }}
          errors={errors}
          placeholder="Ex.: Ginásio Central"
        />
        <div className="form-actions">
          <Link className="btn secondary" to="/partidas">
            Cancelar
          </Link>
          <button className="btn primary" disabled={isSubmitting}>
            {isSubmitting
              ? "Salvando…"
              : p
                ? "Salvar alterações"
                : "Agendar partida"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function Resultado() {
  const { id } = useParams(),
    r = useResource(() => api.detalhePartida(id), [id]);
  return (
    <Resource resource={r}>
      {(data) => <ResultadoForm key={id} data={data} />}
    </Resource>
  );
}
function ResultadoForm({ data }) {
  const { partida: p, times, jogadores } = data,
    navigate = useNavigate(),
    toast = useToast();
  const [erro, setErro] = useState(""),
    [confirmacao, setConfirmacao] = useState(null),
    [salvando, setSalvando] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    control,
    clearErrors,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: { placarCasa: 0, placarFora: 0, gols: [] },
    mode: "onBlur",
  });
  const { fields, append, remove } = useFieldArray({ control, name: "gols" });
  const casa = times.find((t) => t._id === p.timeCasa),
    fora = times.find((t) => t._id === p.timeFora);
  const placarA = Number(watch("placarCasa")),
    placarB = Number(watch("placarFora"));
  if (p.status !== "agendada")
    return (
      <Empty
        title="Resultado indisponível"
        text="Somente partidas agendadas podem receber um resultado."
      >
        <Link to={`/partidas/${p._id}`} className="btn primary">
          Ver partida
        </Link>
      </Empty>
    );
  function preparar(dados) {
    const payload = {
      ...dados,
      gols: dados.gols.map((g) => ({
        ...g,
        time: jogadores.find((j) => j._id === g.jogador)?.time,
      })),
    };
    const erro = validarResultado(p, payload, jogadores);
    if (erro) {
      setErro(erro);
      return;
    }
    setErro("");
    setConfirmacao(payload);
  }
  async function finalizar() {
    setSalvando(true);
    clearErrors();
    setErro("");
    try {
      await api.resultado(p._id, confirmacao);
      toast("Resultado salvo. Classificação e artilharia atualizadas.");
      navigate(`/campeonatos/${p.campeonato}`);
    } catch (e) {
      setErro(e.message);
      applyServerErrors(e, setError);
      setConfirmacao(null);
    } finally {
      setSalvando(false);
    }
  }
  const regraPlacar = {
    required,
    valueAsNumber: true,
    validate: (v) =>
      (Number.isInteger(v) && v >= 0) ||
      "Informe um número inteiro maior ou igual a zero.",
  };
  return (
    <div className="form-container wide-form">
      <Back to={`/partidas/${p._id}`}>Partida</Back>
      <PageHead
        eyebrow={`RODADA ${p.rodada} · ${dataHora(p.dataHora)}`}
        title="Conte como foi o jogo."
        description="Registre o placar e os autores dos gols. A tabela faz o resto."
      />
      <form
        className="panel form-panel"
        noValidate
        onSubmit={handleSubmit(preparar)}
      >
        <FormError message={erro} />
        <div className="result-score">
          <div>
            <TeamMark time={casa} />
            <Field
              label={`Gols ${casa.nome}`}
              name="placarCasa"
              type="number"
              min="0"
              step="1"
              register={register}
              rules={regraPlacar}
              errors={errors}
            />
          </div>
          <span>×</span>
          <div>
            <TeamMark time={fora} />
            <Field
              label={`Gols ${fora.nome}`}
              name="placarFora"
              type="number"
              min="0"
              step="1"
              register={register}
              rules={regraPlacar}
              errors={errors}
            />
          </div>
        </div>
        <div className="panel-heading no-padding">
          <div>
            <h2>Autores dos gols</h2>
            <p className="muted">
              {fields.length} de{" "}
              {Number.isFinite(placarA + placarB) ? placarA + placarB : 0} gols
              registrados
            </p>
          </div>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => append({ jogador: "", minuto: "" })}
          >
            <Plus size={16} />
            Adicionar gol
          </button>
        </div>
        {fields.map((field, index) => (
          <div className="goal-form-row" key={field.id}>
            <Field
              label={`Autor do gol ${index + 1}`}
              name={`gols.${index}.jogador`}
              register={register}
              rules={{ required }}
              errors={errors}
            >
              <option value="">Selecione o jogador</option>
              {[casa, fora].map((t) => (
                <optgroup key={t._id} label={t.nome}>
                  {jogadores
                    .filter((j) => j.time === t._id)
                    .map((j) => (
                      <option key={j._id} value={j._id}>
                        #{j.numeroCamisa} · {j.nome}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Field>
            <Field
              label={`Minuto do gol ${index + 1}`}
              name={`gols.${index}.minuto`}
              type="number"
              min="0"
              max="120"
              step="1"
              register={register}
              rules={{
                required,
                valueAsNumber: true,
                validate: (v) =>
                  (Number.isInteger(v) && v >= 0 && v <= 120) ||
                  "Use um inteiro entre 0 e 120.",
              }}
              errors={errors}
            />
            <button
              type="button"
              className="icon-btn danger-text"
              aria-label={`Remover gol ${index + 1}`}
              onClick={() => remove(index)}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {!fields.length && (
          <p className="info-note">
            Para um placar 0 × 0, salve sem adicionar gols. Nos demais placares,
            informe um autor por gol.
          </p>
        )}
        <div className="form-actions">
          <Link className="btn secondary" to={`/partidas/${p._id}`}>
            Cancelar
          </Link>
          <button className="btn primary" disabled={salvando}>
            Salvar resultado
          </button>
        </div>
      </form>
      {confirmacao && (
        <Modal
          title="Finalizar a partida?"
          onClose={() => {
            if (!salvando) setConfirmacao(null);
          }}
        >
          <p className="confirm-score">
            {casa.nome}{" "}
            <b>
              {confirmacao.placarCasa} × {confirmacao.placarFora}
            </b>{" "}
            {fora.nome}
          </p>
          <p className="muted">
            O resultado será finalizado e entrará automaticamente na
            classificação e na artilharia.
          </p>
          <div className="form-actions">
            <button
              className="btn secondary"
              disabled={salvando}
              onClick={() => setConfirmacao(null)}
            >
              Revisar
            </button>
            <button
              className="btn primary"
              disabled={salvando}
              onClick={finalizar}
            >
              {salvando ? "Salvando…" : "Finalizar partida"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
