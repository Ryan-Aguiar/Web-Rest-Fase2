import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  SearchX,
  Shield,
  Trophy,
  X,
} from "lucide-react";
import { useToast } from "../context/ToastContext";

export const statusLabel = {
  inscricoes: "Inscrições abertas",
  em_andamento: "Em andamento",
  encerrado: "Encerrado",
  agendada: "Agendada",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};
export const modalidadeLabel = {
  futsal: "Futsal",
  volei: "Vôlei",
  basquete: "Basquete",
};
export function Badge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      <span />
      {statusLabel[status] || status}
    </span>
  );
}
export const dataCurta = (d) =>
  d
    ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" })
        .format(new Date(d.includes("T") ? d : `${d}T12:00:00`))
        .replace(".", "")
    : "—";
export const dataHora = (d) =>
  d
    ? new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(d))
    : "—";
export function TeamMark({ time, small = false }) {
  return (
    <span
      className={`team-mark ${small ? "small" : ""}`}
      style={{ background: time?.cor || "#dce8c4" }}
      aria-hidden="true"
    >
      <Shield size={small ? 16 : 24} />
      <b>{time?.nome?.slice(0, 1) || "A"}</b>
    </span>
  );
}
export function PageHead({ eyebrow, title, description, children }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      <div className="head-actions">{children}</div>
    </div>
  );
}
export function Back({ to = "/", children = "Voltar" }) {
  return (
    <Link className="back-link" to={to}>
      <ArrowLeft size={16} />
      {children}
    </Link>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status" aria-label="Carregando dados">
      <div className="skeleton wide" />
      <div className="skeleton" />
      <div className="skeleton" />
      <span>Carregando dados…</span>
    </div>
  );
}
export function Empty({
  title = "Nenhum resultado encontrado",
  text = "Tente ajustar os filtros para encontrar o que procura.",
  onClear,
  children,
}) {
  return (
    <div className="empty">
      <SearchX size={34} />
      <h3>{title}</h3>
      <p>{text}</p>
      {onClear && (
        <button className="btn secondary" onClick={onClear}>
          Limpar filtros
        </button>
      )}
      {children}
    </div>
  );
}
export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty error-state" role="alert">
      <AlertCircle size={32} />
      <h3>
        {error?.status === 404
          ? "Registro não encontrado"
          : "Não foi possível carregar os dados"}
      </h3>
      <p>{error?.message}</p>
      {error?.status === 404 ? (
        <Link to="/" className="btn secondary">
          Voltar ao início
        </Link>
      ) : (
        <button className="btn secondary" onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}
export function Resource({ resource, children }) {
  if (resource.loading) return <Loading />;
  if (resource.error)
    return <ErrorState error={resource.error} onRetry={resource.reload} />;
  return children(resource.data);
}
export function Pagination({ data, onChange }) {
  return (
    <div className="pagination">
      <p>
        {data.total
          ? `${(data.page - 1) * data.limit + 1}–${Math.min(data.page * data.limit, data.total)} de ${data.total} resultados`
          : "0 resultados"}
      </p>
      <div>
        <button
          className="icon-btn"
          aria-label="Página anterior"
          disabled={data.page <= 1}
          onClick={() => onChange(data.page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        {Array.from({ length: data.totalPages }, (_, i) => i + 1)
          .filter(
            (n) =>
              n === 1 || n === data.totalPages || Math.abs(n - data.page) <= 1,
          )
          .map((n, i, nums) => (
            <span key={n}>
              {i > 0 && n - nums[i - 1] > 1 && (
                <span className="page-gap">…</span>
              )}
              <button
                className={`page-btn ${n === data.page ? "current" : ""}`}
                aria-label={`Página ${n}`}
                aria-current={n === data.page ? "page" : undefined}
                onClick={() => onChange(n)}
              >
                {n}
              </button>
            </span>
          ))}
        <button
          className="icon-btn"
          aria-label="Próxima página"
          disabled={data.page >= data.totalPages}
          onClick={() => onChange(data.page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
export function Field({
  label,
  name,
  register,
  rules,
  errors = {},
  type = "text",
  children,
  hint,
  ...props
}) {
  const uid = useId(),
    inputId = `${name}-${uid}`,
    error = name.split(".").reduce((obj, key) => obj?.[key], errors);
  const inputProps = {
    id: inputId,
    ...register(name, rules),
    "aria-invalid": !!error,
    "aria-describedby": error
      ? `${inputId}-error`
      : hint
        ? `${inputId}-hint`
        : undefined,
    ...props,
  };
  return (
    <div className="field">
      <label htmlFor={inputId}>
        {label}
        {rules?.required && <span className="required"> *</span>}
      </label>
      {children ? (
        <select {...inputProps}>{children}</select>
      ) : (
        <input type={type} {...inputProps} />
      )}{" "}
      {error ? (
        <p className="field-error" id={`${inputId}-error`}>
          {error.message}
        </p>
      ) : (
        hint && (
          <p className="hint" id={`${inputId}-hint`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
export function FormError({ message }) {
  return message ? (
    <div className="form-error" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  ) : null;
}
export const required = "Este campo é obrigatório.";
export function applyServerErrors(error, setError) {
  for (const d of error.detalhes || [])
    setError(d.campo, { type: "server", message: d.mensagem });
}
export function Modal({ title, children, onClose }) {
  const ref = useRef(null),
    titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-head">
        <h2 id={titleId}>{title}</h2>
        <button
          className="icon-btn"
          aria-label="Fechar diálogo"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ConfirmAction({
  children,
  title,
  message,
  onConfirm,
  onDone,
  success = "Alteração realizada.",
  className = "btn danger",
  confirmLabel = "Confirmar",
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const toast = useToast();
  async function confirmar() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      setOpen(false);
      toast(success);
      onDone?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={className}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        {children}
      </button>
      {open && (
        <Modal
          title={title}
          onClose={() => {
            if (!busy) setOpen(false);
          }}
        >
          <p className="muted">{message}</p>
          <FormError message={error} />
          <div className="form-actions">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Voltar
            </button>
            <button className="btn danger" disabled={busy} onClick={confirmar}>
              {busy ? "Salvando…" : confirmLabel}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function MatchCard({ partida: p, times, action }) {
  const casa = times.find((t) => t._id === p.timeCasa),
    fora = times.find((t) => t._id === p.timeFora);
  return (
    <div className="match-card">
      <div className="match-meta">
        <span>Rodada {p.rodada}</span>
        <Badge status={p.status} />
      </div>
      <Link to={`/partidas/${p._id}`} className="match-versus">
        <span>
          <TeamMark time={casa} />
          <b>{casa?.nome}</b>
        </span>
        <strong>
          {p.status === "finalizada" ? (
            `${p.placarCasa} : ${p.placarFora}`
          ) : (
            <span className="versus">VS</span>
          )}
        </strong>
        <span>
          <TeamMark time={fora} />
          <b>{fora?.nome}</b>
        </span>
      </Link>
      <div className="match-bottom">
        <span>
          <CalendarDays size={14} />
          {dataHora(p.dataHora)}
        </span>
        <span>
          <MapPin size={14} />
          {p.local}
        </span>
      </div>
      {action}
    </div>
  );
}
export function CupIcon({ modalidade, large = false }) {
  return (
    <span className={`cup-icon ${modalidade} ${large ? "large" : ""}`}>
      <Trophy size={large ? 36 : 23} />
    </span>
  );
}
export function NextLink({ to, children }) {
  return (
    <Link className="text-link" to={to}>
      {children}
      <ArrowRight size={16} />
    </Link>
  );
}
