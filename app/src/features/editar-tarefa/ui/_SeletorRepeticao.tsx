import { Repeat } from "lucide-react";

import type { DataCivil } from "@/shared/lib/data-civil";
import { NativeSelect, NativeSelectOption } from "@/shared/shadcn/native-select";

import type { EscolhaRepeticao } from "../model";
import { opcoesDeRepeticao } from "./_opcoesDeRepeticao";

type PropsSeletorRepeticao = {
  escolha: EscolhaRepeticao;
  /** A escolha com que a página abriu (fica na lista para o usuário voltar a ela). */
  inicial: EscolhaRepeticao;
  /** A data em que os atalhos são calculados (a do formulário). */
  data: DataCivil;
  aoMudar: (escolha: EscolhaRepeticao) => void;
  aoPersonalizar: () => void;
};

/**
 * O seletor de repetição, no molde do Google: "Não se repete", os atalhos
 * da data, a regra que não é atalho e "Personalizar…", que abre o diálogo
 * sem mudar o que está selecionado. O valor de cada item é o próprio texto.
 */
export function SeletorRepeticao({
  escolha,
  inicial,
  data,
  aoMudar,
  aoPersonalizar,
}: PropsSeletorRepeticao) {
  const { opcoes, selecionada } = opcoesDeRepeticao(escolha, inicial, data);
  return (
    <div className="flex items-center gap-4">
      <Repeat aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <NativeSelect
        aria-label="Repetição"
        value={selecionada}
        onChange={(evento) => {
          const escolhida = opcoes.find(
            (opcao) => opcao.texto === evento.target.value,
          );
          if (escolhida?.escolha === "personalizar") {
            aoPersonalizar();
          } else if (escolhida !== undefined) {
            aoMudar(escolhida.escolha);
          }
        }}
      >
        {opcoes.map((opcao) => (
          <NativeSelectOption key={opcao.texto} value={opcao.texto}>
            {opcao.texto}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
