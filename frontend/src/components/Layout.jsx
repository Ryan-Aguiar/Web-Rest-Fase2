import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  Trophy,
  Users,
  Volleyball,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTema } from "../context/ThemeContext";

export default function Layout() {
  const { usuario, ehOrganizador, sair } = useAuth(),
    { tema, alternar } = useTema();
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
    const h = document.querySelector("main h1");
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }, [location.pathname]);
  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <aside className={`sidebar ${menu ? "is-open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-mark">A</span>
          <span>
            Arena<span className="brand-uni">Uni</span>
            <small>O JOGO CONECTA.</small>
          </span>
        </Link>
        <div className="sidebar-label">SUA ARENA</div>
        <nav aria-label="Navegação principal">
          <NavLink to="/" end>
            <Trophy size={19} />
            Campeonatos
          </NavLink>
          <NavLink to="/partidas">
            <Volleyball size={19} />
            Partidas
          </NavLink>
          <NavLink to="/times">
            <Users size={19} />
            Times
          </NavLink>
          {ehOrganizador && (
            <NavLink to="/dashboard">
              <LayoutDashboard size={19} />
              Dashboard
            </NavLink>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="mini-ball">✳</span>
            <b>
              Juntos dentro.
              <br />
              Conectados fora.
            </b>
            <p>O esporte move o campus.</p>
          </div>
          <Link className="demo-link" to="/demonstracao">
            <FlaskConical size={16} />
            Modo de demonstração
            <ArrowUpRight size={14} />
          </Link>
          <p className="sidebar-copyright">ArenaUni © 2026</p>
        </div>
      </aside>
      {menu && (
        <button
          className="menu-overlay"
          aria-label="Fechar menu"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="app-body">
        <header className="topbar">
          <div className="top-left">
            <button
              className="icon-btn mobile-menu"
              aria-label={menu ? "Fechar menu" : "Abrir menu"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
            <span className="top-caption">ESPORTE UNIVERSITÁRIO</span>
            <span className="top-divider" />
            <Link className="top-demo" to="/demonstracao">
              <span />
              Demonstração
            </Link>
          </div>
          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={alternar}
              aria-label={`Ativar tema ${tema === "claro" ? "escuro" : "claro"}`}
            >
              {tema === "claro" ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            {usuario ? (
              <>
                <div className="user-avatar" aria-hidden="true">
                  {usuario.nome[0]}
                </div>
                <div className="user-label">
                  <b>{usuario.nome.split(" ").slice(0, 2).join(" ")}</b>
                  <small>{ehOrganizador ? "Organizador" : "Capitão"}</small>
                </div>
                <button
                  className="icon-btn"
                  onClick={sair}
                  aria-label="Sair da conta"
                  title="Sair da conta"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link to="/login" className="btn small dark">
                Entrar
                <ArrowUpRight size={15} />
              </Link>
            )}
          </div>
        </header>
        <main id="conteudo">
          <Outlet />
        </main>
        <footer className="footer">
          <span>Feito para quem vive o jogo.</span>
          <span>Projeto ArenaUni · Entrega 2</span>
        </footer>
      </div>
    </>
  );
}
