import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { ArrowRight, ShieldCheck, Trophy, Users } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  Field,
  FormError,
  applyServerErrors,
  required,
} from "../components/ui";

export default function Auth({ cadastro = false }) {
  const { usuario, entrar } = useAuth();
  const navigate = useNavigate(),
    location = useLocation(),
    toast = useToast();
  const [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onBlur" });
  if (usuario)
    return (
      <Navigate
        to={
          location.state?.from ||
          (usuario.perfil === "organizador" ? "/dashboard" : "/times")
        }
        replace
      />
    );
  async function enviar(dados) {
    setErro("");
    try {
      if (cadastro) {
        await api.cadastrar(dados);
        toast("Conta de capitão criada com sucesso.");
      }
      const u = await entrar(dados.email, dados.senha);
      const destino = location.state?.from;
      navigate(
        destino || (u.perfil === "organizador" ? "/dashboard" : "/times"),
        { replace: true },
      );
    } catch (e) {
      setErro(e.message);
      applyServerErrors(e, setError);
    }
  }
  function demo(perfil) {
    setValue("email", `${perfil}@arenauni.demo`, { shouldValidate: false });
    setValue("senha", "Arena@123", { shouldValidate: false });
    setErro("");
  }
  return (
    <div className="auth-layout">
      <section className="auth-story">
        <span className="eyebrow">BEM-VINDO À ARENA</span>
        <h1>
          O seu curso.
          <br />O seu time.
          <br />
          <span>A sua história.</span>
        </h1>
        <p>As melhores disputas começam com pessoas que jogam juntas.</p>
        <div className="auth-symbol" aria-hidden="true">
          <Trophy size={115} strokeWidth={1} />
        </div>
        <div className="auth-features">
          <span>
            <Trophy size={17} />
            Campeonatos organizados
          </span>
          <span>
            <Users size={17} />
            Times conectados
          </span>
          <span>
            <ShieldCheck size={17} />
            Cada perfil, seu espaço
          </span>
        </div>
      </section>
      <section className="panel auth-form">
        <span className="eyebrow">
          {cadastro ? "VENHA PARA O JOGO" : "BOM TER VOCÊ AQUI"}
        </span>
        <h2>{cadastro ? "Crie sua conta" : "Entre na sua conta"}</h2>
        <p className="muted">
          {cadastro
            ? "Cadastre-se como capitão e leve seu time à arena."
            : "Seu próximo capítulo começa dentro de quadra."}
        </p>
        <form noValidate onSubmit={handleSubmit(enviar)}>
          <FormError message={erro} />
          {cadastro && (
            <Field
              label="Nome completo"
              name="nome"
              register={register}
              rules={{
                required,
                validate: (v) =>
                  v.trim().length >= 3 || "Use no mínimo 3 caracteres.",
              }}
              errors={errors}
              autoComplete="name"
            />
          )}
          <Field
            label="E-mail"
            name="email"
            type="email"
            register={register}
            rules={{
              required,
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Informe um e-mail válido (ex.: nome@dominio.com).",
              },
            }}
            errors={errors}
            placeholder="seu@email.com"
            autoComplete="email"
          />
          <Field
            label="Senha"
            name="senha"
            type="password"
            register={register}
            rules={{
              required,
              ...(cadastro
                ? {
                    validate: (v) =>
                      (v.length >= 8 && /[a-z]/i.test(v) && /\d/.test(v)) ||
                      "A senha deve ter no mínimo 8 caracteres, com letras e números.",
                  }
                : {}),
            }}
            errors={errors}
            hint={
              cadastro
                ? "No mínimo 8 caracteres, com letras e números."
                : undefined
            }
            autoComplete={cadastro ? "new-password" : "current-password"}
          />
          <button className="btn primary full" disabled={isSubmitting}>
            {isSubmitting ? "Aguarde…" : cadastro ? "Criar conta" : "Entrar"}
            <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {cadastro ? "Já tem uma conta?" : "Ainda não tem conta?"}{" "}
          <Link className="text-link" to={cadastro ? "/login" : "/cadastro"}>
            {cadastro ? "Entrar" : "Cadastre-se"}
          </Link>
        </p>
        {!cadastro && (
          <div className="demo-accounts">
            <b>Experimente os dois perfis</b>
            <p>
              Contas fictícias para a apresentação. Senha:{" "}
              <code>Arena@123</code>
            </p>
            <div>
              <button
                className="btn secondary small"
                onClick={() => demo("organizador")}
              >
                Preencher organizador
              </button>
              <button
                className="btn secondary small"
                onClick={() => demo("capitao")}
              >
                Preencher capitão
              </button>
            </div>
          </div>
        )}
        <p className="hint">
          Projeto acadêmico: os dados ficam no MongoDB da API. Utilize apenas
          dados e senhas fictícios.
        </p>
      </section>
    </div>
  );
}
