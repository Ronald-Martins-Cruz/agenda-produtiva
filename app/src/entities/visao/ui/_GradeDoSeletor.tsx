import { useId, useState } from "react";

import { SEMANAS_SELETOR_DATA } from "@/shared/config/constantes";
import {
  dataPorExtenso,
  diaDaSemanaPorExtenso,
  gradeDoMes,
  inicialDoDiaDaSemana,
  mesmoMes,
  numeroDoDia,
  primeiroDoMes,
  somarMeses,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { CabecalhoDoSeletor } from "./_CabecalhoDoSeletor";

type PropsGradeDoSeletor = {
  selecionada: DataCivil | null;
  hoje: DataCivil;
  aoEscolher: (data: DataCivil) => void;
};

/**
 * O mês do seletor: título, setas que só trocam o mês e sempre 6 semanas
 * (`SEMANAS_SELETOR_DATA`), como o do Google. Abre no mês da data escolhida
 * (ou no de hoje). Fica dentro do popover, que o desmonta ao fechar: o mês
 * volta a cada abertura.
 */
export function GradeDoSeletor({
  selecionada,
  hoje,
  aoEscolher,
}: PropsGradeDoSeletor) {
  const [mesExibido, setMesExibido] = useState(() =>
    primeiroDoMes(selecionada ?? hoje),
  );
  const idTitulo = useId();
  const semanas = gradeDoMes(mesExibido, SEMANAS_SELETOR_DATA);
  const primeiraSemana = semanas[0] ?? [];

  return (
    <div>
      <CabecalhoDoSeletor
        idTitulo={idTitulo}
        mesExibido={mesExibido}
        aoMudarMes={(passos) => {
          setMesExibido((mes) => somarMeses(mes, passos));
        }}
      />
      <table
        role="grid"
        aria-labelledby={idTitulo}
        className="w-full table-fixed border-collapse text-center"
      >
        <thead>
          <tr>
            {primeiraSemana.map((dia) => (
              <th
                key={dia}
                scope="col"
                abbr={diaDaSemanaPorExtenso(dia)}
                className="h-7 text-[11px] font-medium text-muted-foreground"
              >
                {inicialDoDiaDaSemana(dia)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana) => (
            <tr key={semana[0]}>
              {semana.map((dia) => (
                <td key={dia} className="p-0 py-px">
                  <button
                    type="button"
                    aria-label={dataPorExtenso(dia)}
                    aria-current={dia === hoje ? "date" : undefined}
                    aria-pressed={dia === selecionada}
                    onClick={() => {
                      aoEscolher(dia);
                    }}
                    className={cn(
                      "mx-auto flex size-7 items-center justify-center rounded-full text-[11px] font-medium outline-none hover:bg-sobreposicao focus-visible:ring-2 focus-visible:ring-ring",
                      !mesmoMes(dia, mesExibido) && "text-muted-foreground",
                      dia === selecionada && "bg-selecao text-selecao-foreground",
                      dia === hoje &&
                        "bg-hoje text-hoje-foreground hover:bg-hoje/90",
                    )}
                  >
                    {numeroDoDia(dia)}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
