import type { ControleItemAberto } from "./ControleItemAberto";
import { DialogoAberto } from "./_DialogoAberto";

/**
 * Os detalhes de um item do backlog (design §5.13), num diálogo: o título, a
 * descrição, o peso e a categoria editáveis, a entrada, o histórico dos
 * agendamentos e as ações (Agendar, "Não fiz e agendar de novo", Concluir,
 * Descartar, Restaurar e Excluir). Precisa estar dentro do `ProvedorBacklog`
 * (as ações recarregam o quadro), do `ProvedorAlteracoes`, do
 * `ProvedorCategorias`, do `ProvedorPreferencias` e do roteador.
 */
export function DialogoItemBacklog({ controle }: { controle: ControleItemAberto }) {
  const { item, abertura, fechar } = controle;
  return item === null ? null : (
    <DialogoAberto key={abertura} item={item} aoFechar={fechar} />
  );
}
