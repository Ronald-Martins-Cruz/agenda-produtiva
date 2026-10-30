import { useCallback, useRef, useState } from "react";

import type { ItemBacklog } from "@/entities/backlog";

import type { ControleItemAberto } from "./ControleItemAberto";

type Aberto = { item: ItemBacklog; abertura: number };

/** O estado dos detalhes do item, para a rota guardar e o quadro abrir. */
export function useItemAberto(): ControleItemAberto {
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const aberturas = useRef(0);

  const abrir = useCallback((item: ItemBacklog): void => {
    aberturas.current += 1;
    setAberto({ item, abertura: aberturas.current });
  }, []);

  const fechar = useCallback((): void => {
    setAberto(null);
  }, []);

  return {
    item: aberto?.item ?? null,
    abertura: aberto?.abertura ?? 0,
    abrir,
    fechar,
  };
}
