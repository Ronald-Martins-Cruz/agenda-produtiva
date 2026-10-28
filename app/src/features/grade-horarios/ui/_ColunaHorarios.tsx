import type { Rascunho } from "@/entities/tarefa";
import { cliqueNoEspacoLivre } from "@/shared/lib/clique";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";

import type { Bloco, Intervalo } from "../model";
import { BlocoDoGrupo } from "./_BlocoDoGrupo";
import { BlocoFantasma } from "./_BlocoFantasma";
import { BlocoTarefa } from "./_BlocoTarefa";
import { cliqueNaColuna } from "./_cliqueNaColuna";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  AoClicarHorario,
  EncaixeArraste,
} from "./_interacoes";
import { LinhaHoraAtual } from "./_LinhaHoraAtual";

type PropsColunaHorarios = {
  dia: DataCivil;
  blocos: readonly Bloco[];
  /** O minuto de agora, só na coluna de hoje (`null` nas outras). */
  minutosAgora: number | null;
  /**
   * A tarefa com hora sendo criada (o bloco fantasma) e o trecho dela nesta
   * coluna, ou `null` se ela não cai aqui.
   */
  fantasma: { rascunho: Rascunho & { hora: string }; trecho: Intervalo } | null;
  /** Os blocos sem o ícone da situação (a Semana compacta, fase 41). */
  semIcone: boolean;
  aoAbrirTarefa?: AoAbrirTarefa | undefined;
  aoAlternarSituacao?: AoAlternarSituacao | undefined;
  aoClicarHorario?: AoClicarHorario | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * A coluna de um dia na grade, da meia-noite à meia-noite. É também o alvo de
 * soltar da fase 14: nome acessível "Horários de <data por extenso>",
 * `data-alvo-arraste="grade"` e a data em `data-data`; a hora sai da posição
 * vertical (a altura da coluna é 24 × `--altura-hora`). À direita fica uma
 * margem livre, como no Google. O clique num horário vazio cria uma tarefa
 * no começo do trecho clicado.
 */
export function ColunaHorarios({
  dia,
  blocos,
  minutosAgora,
  fantasma,
  semIcone,
  aoAbrirTarefa,
  aoAlternarSituacao,
  aoClicarHorario,
  arraste,
}: PropsColunaHorarios) {
  return (
    <div
      role="group"
      aria-label={`Horários de ${dataPorExtenso(dia)}`}
      data-alvo-arraste="grade"
      data-data={dia}
      onClick={(evento) => {
        if (aoClicarHorario !== undefined && cliqueNoEspacoLivre(evento)) {
          const { inicio, ancora } = cliqueNaColuna(evento, dia);
          aoClicarHorario(inicio, ancora);
        }
      }}
      className="relative min-w-0 flex-1 border-l border-linha"
    >
      <div className="absolute inset-y-0 right-3 left-0">
        {blocos.map((bloco) =>
          bloco.tipo === "tarefa" ? (
            <BlocoTarefa
              key={bloco.ocorrencia.chave}
              bloco={bloco}
              semIcone={semIcone}
              aoAbrir={aoAbrirTarefa}
              aoAlternar={aoAlternarSituacao}
              arraste={arraste}
            />
          ) : (
            <BlocoDoGrupo
              key={bloco.ocorrencias.map((ocorrencia) => ocorrencia.chave).join("+")}
              bloco={bloco}
              aoAbrir={aoAbrirTarefa}
              aoAlternar={aoAlternarSituacao}
              arraste={arraste}
            />
          ),
        )}
        {fantasma === null ? null : (
          <BlocoFantasma rascunho={fantasma.rascunho} trecho={fantasma.trecho} />
        )}
      </div>
      {minutosAgora === null ? null : <LinhaHoraAtual minutos={minutosAgora} />}
    </div>
  );
}
