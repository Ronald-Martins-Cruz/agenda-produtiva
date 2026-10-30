import { useAlteracoes } from "@/entities/alteracao";

import { AvisoAberto } from "./_AvisoAberto";

type PropsAvisoDoCantoDaTela = {
  /**
   * O que a tela recarrega depois do "Desfazer": na agenda, a grade e a
   * produtividade; no Backlog (fase 49), o quadro.
   */
  recarregar: () => Promise<void>;
};

/**
 * O aviso do canto inferior esquerdo (design §5.9) numa tela que não é a da
 * agenda: o mesmo aviso, do mesmo `ProvedorAlteracoes`, com o "Desfazer"
 * recarregando o que a tela mostra. O Backlog o usa depois de concluir e de
 * excluir um item.
 */
export function AvisoDoCantoDaTela({ recarregar }: PropsAvisoDoCantoDaTela) {
  const { aviso } = useAlteracoes();
  return aviso === null ? null : (
    <AvisoAberto key={aviso.chave} aviso={aviso} recarregar={recarregar} />
  );
}
