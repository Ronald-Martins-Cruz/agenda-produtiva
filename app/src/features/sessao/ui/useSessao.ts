import { useContext } from "react";

import { contextoSessao, type ValorSessao } from "./_contextoSessao";

/** O estado da sessão e as ações `entrar` e `sair`. Só dentro do `ProvedorSessao`. */
export function useSessao(): ValorSessao {
  const valor = useContext(contextoSessao);
  if (valor === null) {
    throw new Error("useSessao precisa estar dentro do ProvedorSessao.");
  }
  return valor;
}
