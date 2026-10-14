import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  EllipsisVerticalIcon,
  FolderInputIcon,
  PaletteIcon,
  PencilIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react";

import type { Categoria } from "@/entities/categoria";
import { Button } from "@/shared/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/shadcn/dropdown-menu";

import { acoesDaLinha, type AcaoDaLinha } from "../model";
import { ROTULO_DA_ACAO, rotuloDasAcoes } from "./_textos";

const ICONE_DA_ACAO: Readonly<Record<AcaoDaLinha, LucideIcon>> = {
  renomear: PencilIcon,
  cor: PaletteIcon,
  mover: FolderInputIcon,
  arquivar: ArchiveIcon,
  desarquivar: ArchiveRestoreIcon,
  excluir: Trash2Icon,
};

type PropsMenuAcoes = {
  categoria: Categoria;
  /** O nome que a linha mostra (dá o nome do botão: "Ações de Saúde"). */
  nome: string;
  aoEscolher: (acao: AcaoDaLinha, categoria: Categoria) => void;
};

/** O ⋮ no fim da linha, com as ações que valem para ela. */
export function MenuAcoes({ categoria, nome, aoEscolher }: PropsMenuAcoes) {
  const rotulo = rotuloDasAcoes(nome);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-full text-muted-foreground hover:bg-sobreposicao"
          aria-label={rotulo}
          title={rotulo}
        >
          <EllipsisVerticalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-xl p-2">
        <DropdownMenuGroup>
          {acoesDaLinha(categoria).map((acao) => {
            const Icone = ICONE_DA_ACAO[acao];
            return (
              <DropdownMenuItem
                key={acao}
                className="px-2 py-2"
                onSelect={() => {
                  aoEscolher(acao, categoria);
                }}
              >
                <Icone />
                {ROTULO_DA_ACAO[acao]}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
