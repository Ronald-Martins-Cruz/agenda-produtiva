import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { useId, useState } from "react";

import type { MedidaMeta, ProgressoDaMeta } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import { corDoVeredito } from "./_corDoVeredito";
import { marcaDaSemana, rotuloDoHistorico, textoDaSemana, TEXTOS } from "./_textos";

type PropsHistoricoDaMeta = {
  medida: MedidaMeta;
  /** As semanas antes do período atual, da mais recente, como a API dá. */
  semanas: readonly ProgressoDaMeta[];
  hoje: DataCivil;
  /** A meta encerrada: as marcas no cinza do cartão. */
  apagada: boolean;
};

/**
 * O histórico da semanal, só nesta tela (escopo v3.2 §4.1): recolhido, o
 * botão "Histórico (N semanas)" mostra e esconde uma linha por semana, com a
 * marca do veredito (✓, ✗ ou "Sem tarefas", nas cores do cartão) e o número
 * dela contra o valor que valia nela ("✓ 20–26 set. · 2 de 2", "Sem tarefas
 * 4–10 out. · — de 80%"). Sem semana passada, não aparece.
 */
export function HistoricoDaMeta({ medida, semanas, hoje, apagada }: PropsHistoricoDaMeta) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  if (semanas.length === 0) {
    return null;
  }
  const Seta = aberto ? ChevronDownIcon : ChevronRightIcon;

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ml-2 self-start rounded-full"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => {
          setAberto((anterior) => !anterior);
        }}
      >
        <Seta data-icon="inline-start" />
        {rotuloDoHistorico(semanas.length)}
      </Button>
      <ul
        id={id}
        aria-label={TEXTOS.historico}
        hidden={!aberto}
        className="flex flex-col gap-1 pl-6 text-sm"
      >
        {semanas.map((semana) => {
          const marca = marcaDaSemana(semana);
          return (
            <li key={semana.de} className="tabular-nums">
              {marca === null ? null : (
                <>
                  <span className={corDoVeredito(semana.veredito, apagada)}>{marca}</span>{" "}
                </>
              )}
              {textoDaSemana(medida, semana, hoje)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
