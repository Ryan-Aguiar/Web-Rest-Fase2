import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  Link,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import {
  Campeonatos,
  CampeonatoDetalhe,
  CampeonatoFormulario,
} from "./pages/Campeonatos";
import { Times, TimeDetalhe, TimeNovo } from "./pages/Times";
import {
  Partidas,
  PartidaDetalhe,
  PartidaFormulario,
  Resultado,
} from "./pages/Partidas";
import { Dashboard, Demonstracao } from "./pages/Dashboard";

export function PrivateRoute({ perfis }) {
  const { usuario } = useAuth(),
    location = useLocation();
  if (!usuario)
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  if (perfis && !perfis.includes(usuario.perfil))
    return (
      <div className="status-page">
        <span className="eyebrow">403 · ACESSO NEGADO</span>
        <h1>Essa área é do organizador.</h1>
        <p>Você não tem permissão para acessar esta página.</p>
        <Link className="btn primary" to="/">
          Voltar aos campeonatos
        </Link>
      </div>
    );
  return <Outlet />;
}
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Campeonatos />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/cadastro" element={<Auth key="cadastro" cadastro />} />
        <Route path="/campeonatos/:id" element={<CampeonatoDetalhe />} />
        <Route path="/partidas" element={<Partidas />} />
        <Route path="/partidas/:id" element={<PartidaDetalhe />} />
        <Route path="/demonstracao" element={<Demonstracao />} />
        <Route element={<PrivateRoute />}>
          <Route path="/times" element={<Times />} />
          <Route path="/times/novo" element={<TimeNovo />} />
          <Route path="/times/:id" element={<TimeDetalhe />} />
          <Route path="/times/:id/editar" element={<TimeDetalhe editar />} />
        </Route>
        <Route element={<PrivateRoute perfis={["organizador"]} />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/campeonatos/novo" element={<CampeonatoFormulario />} />
          <Route
            path="/campeonatos/:id/editar"
            element={<CampeonatoFormulario />}
          />
          <Route path="/partidas/nova" element={<PartidaFormulario />} />
          <Route path="/partidas/:id/editar" element={<PartidaFormulario />} />
          <Route path="/partidas/:id/resultado" element={<Resultado />} />
        </Route>
        <Route
          path="*"
          element={
            <div className="status-page">
              <span className="eyebrow">404 · FORA DE QUADRA</span>
              <h1>Essa página saiu de jogo.</h1>
              <p>
                O endereço não existe. Volte para acompanhar os campeonatos.
              </p>
              <Link to="/" className="btn primary">
                Voltar ao início
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
