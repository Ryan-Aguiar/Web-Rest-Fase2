import { createContext, useContext, useEffect, useState } from "react";
const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
  const [tema, setTema] = useState(() =>
    localStorage.getItem("arenauni:theme") === "escuro" ? "escuro" : "claro",
  );
  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    localStorage.setItem("arenauni:theme", tema);
  }, [tema]);
  return (
    <ThemeContext.Provider
      value={{
        tema,
        alternar: () => setTema((t) => (t === "claro" ? "escuro" : "claro")),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
export const useTema = () => useContext(ThemeContext);
