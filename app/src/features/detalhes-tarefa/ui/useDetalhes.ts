import { useCallback, useRef, useState } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";

import type { AlvoDetalhes, ControleDetalhes } from "./ControleDetalhes";

type Aberto = { alvo: AlvoDetalhes; abertura: number };

/** O estado do popover de detalhes, para a rota guardar e as grades abrirem. */
export function useDetalhes(): ControleDetalhes {
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const aberturas = useRef(0);

  const abrir = useCallback((ocorrencia: Ocorrencia, ancora: DOMRect): void => {
    aberturas.current += 1;
    setAberto({ alvo: { ocorrencia, ancora }, abertura: aberturas.current });
  }, []);

  const fechar = useCallback((): void => {
    setAberto(null);
  }, []);

  const fecharAbertura = useCallback((abertura: number): void => {
    setAberto((atual) => (atual?.abertura === abertura ? null : atual));
  }, []);

  return {
    alvo: aberto?.alvo ?? null,
    abertura: aberto?.abertura ?? 0,
    abrir,
    fechar,
    fecharAbertura,
  };
}
