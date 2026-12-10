import { createContext, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
const ToastContext = createContext(null);
export function ToastProvider({ children }) {
  const [mensagem, setMensagem] = useState("");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  function notify(msg) {
    clearTimeout(timer.current);
    setMensagem(msg);
    timer.current = setTimeout(() => setMensagem(""), 5000);
  }
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" aria-live="polite">
        {mensagem && (
          <div className="toast">
            <CheckCircle2 size={20} />
            <span>{mensagem}</span>
            <button
              className="icon-btn"
              aria-label="Fechar mensagem"
              onClick={() => setMensagem("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
