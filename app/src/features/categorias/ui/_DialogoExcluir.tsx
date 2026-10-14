import { categoriaService, type Categoria } from "@/entities/categoria";

import { DialogoAcao } from "./_DialogoAcao";
import { TEXTOS, TITULO, textoDasQueSaemJunto } from "./_textos";
import { useExecutar } from "./_useExecutar";

type PropsDialogoExcluir = {
  categoria: Categoria;
  fechar: () => void;
};

/**
 * A confirmação de excluir (decisão 22: sem desfazer). Na categoria, diz
 * quantas subcategorias saem junto, ativas e arquivadas. A recusa da API
 * ("Sono" tem tarefas) aparece aqui, como veio, e nada sai.
 */
export function DialogoExcluir({ categoria, fechar }: PropsDialogoExcluir) {
  const { executando, erro, executar } = useExecutar();
  const queSaemJunto =
    categoria.paiId === null
      ? textoDasQueSaemJunto(categoria.subcategorias.length)
      : null;

  return (
    <DialogoAcao
      titulo={TITULO.excluir(categoria.nome)}
      confirmar={TEXTOS.excluir}
      podeConfirmar
      executando={executando}
      aoCancelar={fechar}
      aoConfirmar={() => {
        void executar(() => categoriaService.excluir(categoria.id)).then(
          (excluiu) => {
            if (excluiu) {
              fechar();
            }
          },
        );
      }}
    >
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        {queSaemJunto === null ? null : <p>{queSaemJunto}</p>}
        <p>{TEXTOS.semDesfazer}</p>
        {erro === null ? null : (
          <p role="alert" className="text-destructive">
            {erro}
          </p>
        )}
      </div>
    </DialogoAcao>
  );
}
