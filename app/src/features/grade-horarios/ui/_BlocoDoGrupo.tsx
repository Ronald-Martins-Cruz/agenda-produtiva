import { useRef, useState } from "react";

import { useCorDaTarefa } from "@/entities/categoria";
import { cn } from "@/shared/lib/tailwind";
import { PopoverOuFolha } from "@/shared/ui/PopoverOuFolha";

import type { BlocoAgrupado } from "../model";
import { ConteudoDoGrupo } from "./_ConteudoDoGrupo";
import { CLASSES_DO_CONTORNO, corNoEstilo } from "./_contorno";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { alturaDosMinutos, MINUTOS_PARA_DUAS_LINHAS } from "./_medidas";
import { nomeDoGrupo } from "./_textos";
import { TextoDoGrupo } from "./_TextoDoGrupo";

const CEM_POR_CENTO = 100;

type PropsBlocoDoGrupo = {
  bloco: BlocoAgrupado;
  aoAbrir?: AoAbrirTarefa | undefined;
  aoAlternar?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * O bloco agrupado (ajuste da v2.1): as tarefas da mesma categoria que só se
 * cruzariam pela altura mínima, num bloco só, com os títulos ligados por
 * " + " (`TextoDoGrupo`), na cor da categoria. A cor fica esmaecida quando
 * todas estão concluídas, e em contorno quando todas são "Não fiz"; no
 * resto, cheia, e cada título mostra a sua situação. A largura segue o lado
 * a lado, como a de uma tarefa. O bloco não tem ícone e não se arrasta: o
 * clique abre o popover dele (`ConteudoDoGrupo`), onde cada tarefa se
 * alterna, se abre e se arrasta. Os detalhes de uma tarefa do popover se
 * ancoram no bloco, como os de uma tarefa sozinha (o popover do grupo fecha
 * quando eles abrem). Andar e soltar sobre o bloco não faz nada
 * (o clique que viria é engolido, como na manhã da que atravessa a
 * meia-noite).
 */
export function BlocoDoGrupo({
  bloco,
  aoAbrir,
  aoAlternar,
  arraste,
}: PropsBlocoDoGrupo) {
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const { ocorrencias } = bloco;
  const todasConcluidas = ocorrencias.every((ocorrencia) => ocorrencia.concluida);
  const todasNaoFeitas = ocorrencias.every((ocorrencia) => ocorrencia.naoFeita);
  const cor = useCorDaTarefa({
    categoriaId: ocorrencias[0].categoriaId,
    concluida: todasConcluidas,
  });
  const largura = CEM_POR_CENTO / bloco.colunas;

  return (
    <PopoverOuFolha
      aberto={aberto}
      aoMudarAberto={setAberto}
      rotulo={nomeDoGrupo(bloco)}
      largura="w-56"
      gatilho={
        <button
          ref={botao}
          type="button"
          aria-label={nomeDoGrupo(bloco)}
          onPointerDown={(evento) => {
            arraste?.aoPressionarSemArrastar(evento);
          }}
          className={cn(
            "absolute flex min-w-0 cursor-pointer items-start overflow-hidden rounded border border-background px-1 py-0.5 text-left text-xs select-none",
            todasNaoFeitas && CLASSES_DO_CONTORNO,
          )}
          style={{
            top: alturaDosMinutos(bloco.inicio),
            height: alturaDosMinutos(bloco.fim - bloco.inicio),
            left: `${String(bloco.coluna * largura)}%`,
            width: `${String(largura)}%`,
            ...corNoEstilo(todasNaoFeitas, cor),
          }}
        >
          <TextoDoGrupo
            bloco={bloco}
            duasLinhas={bloco.fim - bloco.inicio >= MINUTOS_PARA_DUAS_LINHAS}
            arrastada={arraste?.arrastada ?? null}
          />
        </button>
      }
    >
      <ConteudoDoGrupo
        bloco={bloco}
        aoAbrir={
          aoAbrir &&
          ((ocorrencia, ancora) => {
            aoAbrir(ocorrencia, botao.current?.getBoundingClientRect() ?? ancora);
          })
        }
        aoAlternar={aoAlternar}
        arraste={arraste}
        fechar={() => {
          setAberto(false);
        }}
      />
    </PopoverOuFolha>
  );
}
