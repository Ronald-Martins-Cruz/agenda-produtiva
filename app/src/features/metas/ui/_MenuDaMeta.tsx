import { EllipsisVerticalIcon, FlagIcon, PencilIcon, Trash2Icon, type LucideIcon } from "lucide-react";

import { Button } from "@/shared/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/shadcn/dropdown-menu";

import type { AcaoDaMeta, AcaoOferecida } from "../model";
import { ROTULO_DA_ACAO, TEXTOS } from "./_textos";

const ICONE_DA_ACAO: Readonly<Record<AcaoDaMeta, LucideIcon>> = {
  editar: PencilIcon,
  encerrar: FlagIcon,
  excluir: Trash2Icon,
};

type PropsMenuDaMeta = {
  acoes: readonly AcaoOferecida[];
  aoEscolher: (acao: AcaoDaMeta) => void;
};

/**
 * O ⋮ do cartão, com as ações que valem para a meta, como em Categorias. O
 * "Encerrar" da semanal que começou nesta semana fica desabilitado, e o menu
 * diz por quê. No compacto, o botão cresce para 40 px, para o dedo.
 */
export function MenuDaMeta({ acoes, aoEscolher }: PropsMenuDaMeta) {
  const encerrarDesabilitado = acoes.some(
    (oferecida) => oferecida.acao === "encerrar" && !oferecida.habilitada,
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-sobreposicao max-largo:size-10"
          aria-label={TEXTOS.acoes}
          title={TEXTOS.acoes}
        >
          <EllipsisVerticalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-xl p-2">
        <DropdownMenuGroup>
          {acoes.map(({ acao, habilitada }) => {
            const Icone = ICONE_DA_ACAO[acao];
            return (
              <DropdownMenuItem
                key={acao}
                disabled={!habilitada}
                className="px-2 py-2"
                onSelect={() => {
                  aoEscolher(acao);
                }}
              >
                <Icone />
                {ROTULO_DA_ACAO[acao]}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
        {encerrarDesabilitado ? (
          <p className="px-2 pt-1 pb-1 text-xs text-muted-foreground">
            {TEXTOS.encerrarDesabilitado}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
