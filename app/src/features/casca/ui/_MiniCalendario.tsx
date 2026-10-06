import { useId, useState } from "react";

import {
  contem,
  ehDataExibivel,
  periodoDaVisao,
  type Visao,
} from "@/entities/visao";
import { SEMANAS_MINICALENDARIO } from "@/shared/config/constantes";
import {
  diaDaSemanaPorExtenso,
  gradeDoMes,
  inicialDoDiaDaSemana,
  mesEAno,
  mesmoMes,
  primeiroDoMes,
  somarMeses,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { CabecalhoMiniCalendario } from "./_CabecalhoMiniCalendario";
import { DiaMiniCalendario } from "./_DiaMiniCalendario";
import { useIrPara } from "./_useIrPara";

type PropsMiniCalendario = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
};

/**
 * O minicalendário: as setas dele só trocam o mês mostrado; clicar num dia
 * vai a ele na visão atual. Destaca hoje e o período exibido. Quem o usa
 * passa `key={data}`, para ele voltar ao mês da data a cada navegação. As
 * setas param nos meses cuja grade ainda cabe no intervalo do `DataCivil`.
 */
export function MiniCalendario({ visao, data, hoje }: PropsMiniCalendario) {
  const [mesExibido, setMesExibido] = useState(() => primeiroDoMes(data));
  const irPara = useIrPara();
  const idTitulo = useId();
  const periodo = periodoDaVisao(visao, data);
  const semanas = gradeDoMes(mesExibido, SEMANAS_MINICALENDARIO);
  const primeiraSemana = semanas[0] ?? [];

  return (
    <section aria-label="Minicalendário" className="px-2">
      <CabecalhoMiniCalendario
        idTitulo={idTitulo}
        titulo={mesEAno(mesExibido)}
        podeVoltar={ehDataExibivel(somarMeses(mesExibido, -1))}
        podeAvancar={ehDataExibivel(somarMeses(mesExibido, 1))}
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
              {semana.map((dia, indice) => (
                <DiaMiniCalendario
                  key={dia}
                  dia={dia}
                  ehHoje={dia === hoje}
                  doMesExibido={mesmoMes(dia, mesExibido)}
                  noPeriodo={contem(periodo, dia)}
                  abreFaixa={indice === 0 || dia === periodo.inicio}
                  fechaFaixa={indice === semana.length - 1 || dia === periodo.fim}
                  aoEscolher={(escolhido) => {
                    irPara(visao, escolhido);
                  }}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
