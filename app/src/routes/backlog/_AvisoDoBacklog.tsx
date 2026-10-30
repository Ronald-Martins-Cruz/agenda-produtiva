import { useBacklog } from "@/entities/backlog";
import { AvisoDoCantoDaTela } from "@/features/desfazer-tarefa";

/**
 * O aviso do canto no Backlog (fase 49): "Item concluído · Desfazer" e "Item
 * excluído · Desfazer" (e o de uma ação na agenda que ainda está na tela). O
 * "Desfazer" recarrega o quadro. Dentro do `ProvedorBacklog`.
 */
export function AvisoDoBacklog() {
  const { recarregar } = useBacklog();
  return <AvisoDoCantoDaTela recarregar={recarregar} />;
}
