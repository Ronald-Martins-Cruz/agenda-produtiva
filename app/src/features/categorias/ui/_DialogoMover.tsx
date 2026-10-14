import { useId, useState } from "react";

import { categoriaService, type Categoria } from "@/entities/categoria";
import { Field, FieldError, FieldLabel } from "@/shared/shadcn/field";
import { NativeSelect, NativeSelectOption } from "@/shared/shadcn/native-select";

import { DialogoAcao } from "./_DialogoAcao";
import { TEXTOS, TITULO } from "./_textos";
import { useExecutar } from "./_useExecutar";

type PropsDialogoMover = {
  subcategoria: Categoria;
  /** As categorias ativas, menos a dela, na ordem da API. */
  destinos: readonly Categoria[];
  fechar: () => void;
};

/**
 * Mover uma subcategoria para outra categoria ativa ("Para", já na primeira
 * da lista). A recusa da API (nome repetido no destino) aparece embaixo.
 */
export function DialogoMover({ subcategoria, destinos, fechar }: PropsDialogoMover) {
  const id = useId();
  const [paiId, setPaiId] = useState<number | null>(destinos[0]?.id ?? null);
  const { executando, erro, executar, limparErro } = useExecutar();

  return (
    <DialogoAcao
      titulo={TITULO.mover(subcategoria.nome)}
      confirmar={TEXTOS.salvar}
      podeConfirmar={paiId !== null}
      executando={executando}
      aoCancelar={fechar}
      aoConfirmar={() => {
        if (paiId === null) {
          return;
        }
        void executar(() =>
          categoriaService.editar(subcategoria.id, { paiId }),
        ).then((salvou) => {
          if (salvou) {
            fechar();
          }
        });
      }}
    >
      {paiId === null ? (
        <p className="text-sm text-muted-foreground">{TEXTOS.semDestino}</p>
      ) : (
        <Field data-invalid={erro !== null}>
          <FieldLabel htmlFor={id}>{TEXTOS.para}</FieldLabel>
          <NativeSelect
            id={id}
            className="w-full"
            value={String(paiId)}
            aria-invalid={erro !== null}
            onChange={(evento) => {
              setPaiId(Number(evento.target.value));
              limparErro();
            }}
          >
            {destinos.map((destino) => (
              <NativeSelectOption key={destino.id} value={String(destino.id)}>
                {destino.nome}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {erro === null ? null : <FieldError>{erro}</FieldError>}
        </Field>
      )}
    </DialogoAcao>
  );
}
