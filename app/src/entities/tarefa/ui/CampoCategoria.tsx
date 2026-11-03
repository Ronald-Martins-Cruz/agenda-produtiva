import { ChevronDown, Tag } from "lucide-react";
import { useId, useState } from "react";

import { AmostraCor, useCategorias } from "@/entities/categoria";
import { Button } from "@/shared/shadcn/button";
import { Label } from "@/shared/shadcn/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/shadcn/popover";

import { ListaCategorias, type OpcaoSemCategoria } from "./_ListaCategorias";
import { ESCOLHA_A_CATEGORIA, textoDaCategoria } from "./textos";

type PropsCampoCategoria = {
  /** A categoria escolhida, ou `null` (o campo mostra "Escolha a categoria"). */
  categoriaId: number | null;
  aoMudar: (categoriaId: number) => void;
  /**
   * Uma opção sem categoria no topo da lista (fase 59: o "Todas as tarefas"
   * do alvo da meta). Escolhida, o campo a mostra, sem cor.
   */
  semCategoria?: OpcaoSemCategoria;
};

/**
 * A categoria da tarefa (fase 27), no popover rápido e na página de edição:
 * uma caixa de combinação que mostra o caminho e a cor da escolhida e, no
 * clique, abre a lista das ativas com o filtro. Não tem padrão: começa vazia
 * na criação, e quem usa desabilita o Salvar sem ela. A categoria da tarefa
 * que foi arquivada depois aparece como "Saúde › Sono (arquivada)", mas não
 * está na lista. Precisa estar sob o `ProvedorCategorias`.
 */
export function CampoCategoria({ categoriaId, aoMudar, semCategoria }: PropsCampoCategoria) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const { ativas, buscar } = useCategorias();
  const atual = categoriaId === null ? null : buscar(categoriaId);
  return (
    <div className="flex items-center gap-4">
      <Tag aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <Label htmlFor={id} className="font-normal">
        Categoria
      </Label>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={aberto}
            className="min-w-0 flex-1 justify-start font-normal"
          >
            {semCategoria?.escolhida === true ? (
              <span className="truncate">{semCategoria.texto}</span>
            ) : atual === null ? (
              <span className="text-muted-foreground">{ESCOLHA_A_CATEGORIA}</span>
            ) : (
              <>
                <AmostraCor cor={atual.cor} />
                <span className="truncate">{textoDaCategoria(atual)}</span>
              </>
            )}
            <ChevronDown data-icon="inline-end" className="ml-auto" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-0">
          <ListaCategorias
            categorias={ativas}
            escolhida={categoriaId}
            aoEscolher={(escolhida) => {
              aoMudar(escolhida);
              setAberto(false);
            }}
            semCategoria={
              semCategoria === undefined
                ? undefined
                : {
                    ...semCategoria,
                    aoEscolher: () => {
                      semCategoria.aoEscolher();
                      setAberto(false);
                    },
                  }
            }
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
