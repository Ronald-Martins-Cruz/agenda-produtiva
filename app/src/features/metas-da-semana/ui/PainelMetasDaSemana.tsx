import type { DataCivil } from "@/shared/lib/data-civil";
import { SecaoRecolhivel } from "@/shared/ui/SecaoRecolhivel";

import {
  FALHA_NA_CARGA,
  SEM_METAS,
  TITULO_DO_PAINEL,
} from "./_formatacaoDaMeta";
import { LinhaDaMeta } from "./_LinhaDaMeta";
import { useMetasDaSemana } from "./_useMetasDaSemana";

type PropsPainelMetasDaSemana = {
  /** A data da visão exibida: o painel mostra a semana dela (no Dia, a do dia). */
  data: DataCivil;
  /** O "hoje" do navegador, com que a API julga as metas (e o ano do "até"). */
  hoje: DataCivil;
};

const AVISO = "text-sm text-muted-foreground";

/**
 * O painel "Metas da semana" da gaveta da Agenda (escopo v3.2 §4.2), abaixo
 * da Produtividade: uma seção recolhível própria, com o mesmo cabeçalho, e
 * as metas da semana exibida, uma por linha, na ordem da API (as semanais,
 * com o número e o valor daquela semana; depois as fixas que cruzam a
 * semana, com o número do período inteiro e o fim). Enquanto carrega, nada;
 * sem metas, "Nenhuma meta nesta semana."; na falha, o aviso, sem as metas
 * de outra semana. Precisa do `ProvedorOcorrencias` acima (recarrega com
 * ele) e das categorias da sessão (o nome e a cor do alvo).
 */
export function PainelMetasDaSemana({ data, hoje }: PropsPainelMetasDaSemana) {
  const { metas, falhou } = useMetasDaSemana(data, hoje);

  return (
    <SecaoRecolhivel titulo={TITULO_DO_PAINEL}>
      {falhou ? <p className={AVISO}>{FALHA_NA_CARGA}</p> : null}
      {metas?.length === 0 ? <p className={AVISO}>{SEM_METAS}</p> : null}
      {metas === null || metas.length === 0 ? null : (
        <ul className="flex flex-col gap-3">
          {metas.map((meta) => (
            <LinhaDaMeta key={meta.id} meta={meta} hoje={hoje} />
          ))}
        </ul>
      )}
    </SecaoRecolhivel>
  );
}
