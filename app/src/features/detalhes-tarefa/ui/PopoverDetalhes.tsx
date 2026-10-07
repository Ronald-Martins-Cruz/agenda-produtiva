import type { DataCivil } from "@/shared/lib/data-civil";

import type { ControleDetalhes } from "./ControleDetalhes";
import { DetalhesAbertos } from "./_DetalhesAbertos";

type PropsPopoverDetalhes = {
  detalhes: ControleDetalhes;
  /** O hoje do navegador: a data leva o ano só quando não é o de hoje. */
  hoje: DataCivil;
};

/**
 * O popover de detalhes de uma tarefa (design §5.6), ancorado na tarefa
 * clicada: título, data e hora, repetição em texto, peso e descrição, com
 * concluir (ou desmarcar), editar, excluir e fechar. Esc e clique fora
 * fecham. Precisa estar dentro do `ProvedorOcorrencias`, do
 * `ProvedorAlteracoes` e do roteador (editar navega).
 */
export function PopoverDetalhes({ detalhes, hoje }: PropsPopoverDetalhes) {
  const { alvo, abertura, fecharAbertura } = detalhes;
  if (alvo === null) {
    return null;
  }
  // Tudo o que estes detalhes fecham são eles mesmos: concluir ou excluir
  // que termina depois de o usuário abrir outra tarefa não fecha a outra.
  return (
    <DetalhesAbertos
      key={abertura}
      alvo={alvo}
      hoje={hoje}
      fechar={() => {
        fecharAbertura(abertura);
      }}
    />
  );
}
