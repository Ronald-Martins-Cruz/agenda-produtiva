import { useOcorrencias } from "@/entities/ocorrencia";

import { AvisoDoCantoDaTela } from "./AvisoDoCantoDaTela";

/**
 * O aviso do canto inferior esquerdo (design §5.9): "Tarefa excluída ·
 * Desfazer" depois de excluir, mover, concluir ou desmarcar, marcar ou
 * desmarcar o "Não fiz", ou o texto de
 * uma falha (mover, desfazer). Um só por vez; some em
 * `DURACAO_AVISO_DESFAZER_MS`, no "×" ou quando um aviso novo o substitui.
 * "Desfazer" chama a API e recarrega a grade e a produtividade. Precisa
 * estar dentro do `ProvedorOcorrencias` e do `ProvedorAlteracoes`.
 */
export function AvisoDoCanto() {
  const { recarregar } = useOcorrencias();
  return <AvisoDoCantoDaTela recarregar={recarregar} />;
}
