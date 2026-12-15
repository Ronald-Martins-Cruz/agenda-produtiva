import type { DataCivil } from "@/shared/lib/data-civil";
import { NativeSelect, NativeSelectOption } from "@/shared/shadcn/native-select";

import { opcoesMensais, type OpcaoMensal as Opcao } from "../model";
import { textoDaOpcaoMensal } from "./_textosRepeticao";

type PropsOpcaoMensal = {
  opcao: Opcao;
  data: DataCivil;
  aoMudar: (opcao: Opcao) => void;
};

/** No mês: "Mensal no dia 6", "Mensal na primeira terça-feira" ou "na última", pela data. */
export function OpcaoMensal({ opcao, data, aoMudar }: PropsOpcaoMensal) {
  const opcoes = opcoesMensais(data);
  return (
    <NativeSelect
      aria-label="Dia do mês"
      value={opcao}
      onChange={(evento) => {
        const escolhida = opcoes.find((valor) => valor === evento.target.value);
        if (escolhida !== undefined) {
          aoMudar(escolhida);
        }
      }}
    >
      {opcoes.map((valor) => (
        <NativeSelectOption key={valor} value={valor}>
          {textoDaOpcaoMensal(valor, data)}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
