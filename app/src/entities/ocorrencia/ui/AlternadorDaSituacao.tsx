import { Circle, CircleCheck } from "lucide-react";

import { cn } from "@/shared/lib/tailwind";

import { proximaSituacao, type Ocorrencia, type Situacao } from "../model";
import { MarcaNaoFiz } from "./MarcaNaoFiz";

type PropsAlternadorDaSituacao = {
  ocorrencia: Ocorrencia;
  /** O clique no ícone (a rota liga à feature de alternar). Sem ele, só o ícone. */
  aoAlternar?: ((ocorrencia: Ocorrencia) => void) | undefined;
  className?: string;
};

/**
 * A área de toque do dedo (fase 41): com o ponteiro grosso (`pointer:
 * coarse`, o toque), um quadrado de `--area-toque` (40 px) centrado no
 * ícone, desenhado por um `::before` vazio, que recebe o toque sem mudar o
 * desenho nem o lugar do ícone. Segue o ponteiro, não a largura: com o mouse,
 * numa janela estreita ou larga, não há área. Quem usa o ícone corta a área
 * na própria caixa (`pointer-coarse:overflow-hidden`), para ela não cobrir a
 * tarefa ao lado.
 */
const AREA_DE_TOQUE =
  "pointer-coarse:relative pointer-coarse:before:absolute pointer-coarse:before:top-1/2 pointer-coarse:before:left-1/2 pointer-coarse:before:size-toque pointer-coarse:before:-translate-x-1/2 pointer-coarse:before:-translate-y-1/2";

/** O nome do botão: o que o clique faz, pela situação para onde ele leva. */
const NOME_DO_PASSO: Record<Situacao, string> = {
  concluida: "Concluir",
  naoFeita: "Marcar como não feita",
  pendente: "Marcar como pendente",
};

function IconeDaSituacao({ situacao }: { situacao: Situacao }) {
  switch (situacao) {
    case "pendente":
      return (
        <Circle aria-hidden data-testid="icone-pendente" className="size-3.5 shrink-0" />
      );
    case "concluida":
      return (
        <CircleCheck
          aria-hidden
          data-testid="icone-concluida"
          className="size-3.5 shrink-0"
        />
      );
    case "naoFeita":
      return <MarcaNaoFiz />;
  }
}

/**
 * O ícone antes do título da tarefa nas grades (ajuste da v2.1): o círculo
 * vazio na pendente, o círculo com o ✓ na concluída e o ✕ na "Não fiz", na
 * cor do texto em volta. Com `aoAlternar`, é um botão dentro do da tarefa:
 * o clique alterna a situação (`proximaSituacao`) sem abrir os detalhes nem
 * a criação (não sobe), e o nome diz o que ele faz ("Concluir", "Marcar como
 * não feita", "Marcar como pendente"). O `pointerdown` sobe: pressionar e
 * arrastar pelo ícone move a tarefa, como no resto dela. Com o dedo, o
 * botão tem a área de toque maior que o desenho (`AREA_DE_TOQUE`).
 */
export function AlternadorDaSituacao({
  ocorrencia,
  aoAlternar,
  className,
}: PropsAlternadorDaSituacao) {
  const { situacao } = ocorrencia;
  if (aoAlternar === undefined) {
    return (
      <span className={cn("flex shrink-0", className)}>
        <IconeDaSituacao situacao={situacao} />
      </span>
    );
  }
  const nome = NOME_DO_PASSO[proximaSituacao(situacao)];
  return (
    <span
      role="button"
      aria-label={nome}
      title={nome}
      onClick={(evento) => {
        evento.stopPropagation();
        aoAlternar(ocorrencia);
      }}
      className={cn(
        "flex shrink-0 cursor-pointer rounded-full transition-transform hover:scale-125",
        AREA_DE_TOQUE,
        className,
      )}
    >
      <IconeDaSituacao situacao={situacao} />
    </span>
  );
}
