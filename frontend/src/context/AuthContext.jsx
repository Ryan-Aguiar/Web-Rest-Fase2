import { createContext, useContext, useEffect, useState } from "react";
import { api, AUTH_KEY, readSession } from "../services/api";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  async function entrar(email, senha) {
    const nova = await api.login(email, senha);
    localStorage.setItem(AUTH_KEY, JSON.stringify(nova));
    setSession(nova);
    return nova.usuario;
  }
  function sair() {
    localStorage.removeItem(AUTH_KEY);
    setSession(null);
  }
  useEffect(() => {
    const expired = () => setSession(null);
    const storage = (event) => {
      if (event.key === AUTH_KEY || event.key === null)
        setSession(readSession());
    };
    window.addEventListener("arenauni:expired", expired);
    window.addEventListener("storage", storage);
    const timer = session
      ? setTimeout(sair, Math.max(0, session.expiraEm - Date.now()))
      : null;
    return () => {
      clearTimeout(timer);
      window.removeEventListener("arenauni:expired", expired);
      window.removeEventListener("storage", storage);
    };
  }, [session]);
  return (
    <AuthContext.Provider
      value={{
        usuario: session?.usuario || null,
        ehOrganizador: session?.usuario.perfil === "organizador",
        entrar,
        sair,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth precisa de AuthProvider.");
  return value;
}
