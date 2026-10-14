import { useState } from "react";

import {
  categoriaService,
  type Categoria,
  type CorCategoria,
} from "@/entities/categoria";

import { DialogoAcao } from "./_DialogoAcao";
import { SeletorCor } from "./_SeletorCor";
import { TEXTOS, TITULO } from "./_textos";
import { useExecutar } from "./_useExecutar";

type PropsDialogoCor = {
  categoria: Categoria;
  /** A cor marcada ao abrir: a da categoria. */
  corAtual: CorCategoria;
  fechar: () => void;
};

/** Trocar a cor de uma categoria (a subcategoria usa a da categoria dela). */
export function DialogoCor({ categoria, corAtual, fechar }: PropsDialogoCor) {
  const [cor, setCor] = useState(corAtual);
  const { executando, erro, executar } = useExecutar();

  return (
    <DialogoAcao
      titulo={TITULO.cor(categoria.nome)}
      confirmar={TEXTOS.salvar}
      podeConfirmar
      executando={executando}
      aoCancelar={fechar}
      aoConfirmar={() => {
        void executar(() => categoriaService.editar(categoria.id, { cor })).then(
          (salvou) => {
            if (salvou) {
              fechar();
            }
          },
        );
      }}
    >
      <SeletorCor cor={cor} aoMudar={setCor} />
      {erro === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </DialogoAcao>
  );
}
