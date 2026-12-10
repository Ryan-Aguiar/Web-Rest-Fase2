import { useEffect, useReducer, useRef, useState } from "react";

// A limpeza impede que uma resposta antiga substitua a busca mais recente.
export function useResource(loader, dependencias = []) {
  const fn = useRef(loader);
  fn.current = loader;
  const [revision, reload] = useReducer((v) => v + 1, 0);
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });
  useEffect(() => {
    let ativo = true;
    setState((anterior) => ({ ...anterior, loading: true, error: null }));
    Promise.resolve()
      .then(() => fn.current())
      .then((data) => {
        if (ativo) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (ativo) setState({ data: null, loading: false, error });
      });
    return () => {
      ativo = false;
    };
  }, [...dependencias, revision]);
  return { ...state, reload };
}

export function useDebounce(valor, tempo = 350) {
  const [resultado, setResultado] = useState(valor);
  useEffect(() => {
    const timer = setTimeout(() => setResultado(valor), tempo);
    return () => clearTimeout(timer);
  }, [valor, tempo]);
  return resultado;
}

export function filtrosReducer(estado, acao) {
  switch (acao.type) {
    case "FILTRO":
      return { ...estado, [acao.campo]: acao.valor, page: 1 };
    case "PAGINA":
      return { ...estado, page: acao.valor };
    case "LIMPAR":
      return acao.inicial;
    default:
      return estado;
  }
}
export function useFiltros(inicial) {
  const [filtros, dispatch] = useReducer(filtrosReducer, inicial);
  return {
    filtros,
    filtrar: (campo, valor) => dispatch({ type: "FILTRO", campo, valor }),
    paginar: (valor) => dispatch({ type: "PAGINA", valor }),
    limpar: () => dispatch({ type: "LIMPAR", inicial }),
  };
}
