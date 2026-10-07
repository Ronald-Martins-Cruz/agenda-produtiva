import { useCallback, useMemo, useRef, useState } from "react";

import type { InicioTarefa } from "@/entities/tarefa";
import { agora } from "@/shared/lib/data-civil";

import {
  formularioInicial,
  proximaHoraCheia,
  rascunhoDo,
  type FormularioCriacao,
} from "../model";
import type { ControleCriacao } from "./ControleCriacao";

type Aberta = {
  formulario: FormularioCriacao;
  ancora: DOMRect;
  abertura: number;
};

/**
 * O estado do popover rápido de criação, para a rota guardar: quem abre (as
 * grades e o "Criar"), o que está digitado e o rascunho que as grades
 * desenham como fantasma. "Hoje" e "agora" vêm do navegador, na hora do
 * clique.
 */
export function useCriacao(): ControleCriacao {
  const [aberta, setAberta] = useState<Aberta | null>(null);
  const aberturas = useRef(0);

  const abrir = useCallback((inicio: InicioTarefa, ancora: DOMRect): void => {
    const sugerida = proximaHoraCheia(agora()).hora ?? "";
    aberturas.current += 1;
    setAberta({
      formulario: formularioInicial(inicio, sugerida),
      ancora,
      abertura: aberturas.current,
    });
  }, []);

  const abrirAgora = useCallback(
    (ancora: DOMRect): void => {
      abrir(proximaHoraCheia(agora()), ancora);
    },
    [abrir],
  );

  const alterar = useCallback((campos: Partial<FormularioCriacao>): void => {
    setAberta((atual) =>
      atual === null
        ? null
        : { ...atual, formulario: { ...atual.formulario, ...campos } },
    );
  }, []);

  const fechar = useCallback((): void => {
    setAberta(null);
  }, []);

  const fecharAbertura = useCallback((abertura: number): void => {
    setAberta((atual) => (atual?.abertura === abertura ? null : atual));
  }, []);

  const formulario = aberta?.formulario ?? null;
  const rascunho = useMemo(
    () => (formulario === null ? null : rascunhoDo(formulario)),
    [formulario],
  );

  return {
    formulario,
    ancora: aberta?.ancora ?? null,
    abertura: aberta?.abertura ?? 0,
    rascunho,
    abrir,
    abrirAgora,
    alterar,
    fechar,
    fecharAbertura,
  };
}
