import { Navigate, useLocation, useParams } from "react-router-dom";

import { ProvedorAnalise } from "@/entities/analise";
import { ProvedorProdutividade } from "@/entities/produtividade";
import {
  caminhoDaAnalise,
  intervaloDaAnalise,
  periodoDosSegmentos,
  semanaDaAnalise,
} from "@/entities/visao";
import { ControlesDaAnalise, TelaAnalise } from "@/features/analise";
import { NoCabecalho } from "@/features/casca";
import { IndicadorProdutividade } from "@/features/produtividade";
import { useHoje } from "@/shared/hooks";

/**
 * A Análise não altera tarefas: a produtividade e a Análise carregam de novo
 * só quando o período ou o hoje mudam.
 */
const SEM_ALTERACOES = 0;

/**
 * `/analise/*`: a tela de Análise (design §5.11). O período vem da URL
 * (`periodoDosSegmentos`): sem período, ou com um que não vale, vai para a
 * semana de hoje. A URL fica sempre na forma canônica (`caminhoDaAnalise`),
 * sem zeros à esquerda, como a da agenda.
 *
 * O período vira o `de` e o `ate` das consultas (`intervaloDaAnalise`), e o
 * "hoje" vem do relógio da tela (`useHoje`): na virada do dia, a
 * produtividade e a Análise são consultadas de novo, como na Agenda.
 *
 * Os provedores envolvem tudo o que a tela põe na casca: o indicador do
 * cabeçalho lê a produtividade do período (`GET /produtividade`), e a
 * tabela, a Análise (`GET /analise`). A Análise não mostra o % por dia nem a
 * carga planejada, e por isso o provedor da produtividade vai sem os dias e
 * sem a carga: nem `GET /produtividade/dias` nem `GET /analise/dias`.
 */
export function RotaAnalise() {
  const { "*": resto = "" } = useParams();
  const { pathname } = useLocation();
  const hoje = useHoje();

  const periodo = periodoDosSegmentos(resto) ?? semanaDaAnalise(hoje);
  const canonico = caminhoDaAnalise(periodo);
  if (canonico !== pathname) {
    return <Navigate to={canonico} replace />;
  }
  const { inicio, fim } = intervaloDaAnalise(periodo);

  return (
    <ProvedorProdutividade
      de={inicio}
      ate={fim}
      hoje={hoje}
      versao={SEM_ALTERACOES}
    >
      <ProvedorAnalise de={inicio} ate={fim} hoje={hoje}>
        <NoCabecalho>
          <ControlesDaAnalise
            periodo={periodo}
            hoje={hoje}
            produtividade={<IndicadorProdutividade />}
          />
        </NoCabecalho>
        <TelaAnalise periodo={periodo} hoje={hoje} />
      </ProvedorAnalise>
    </ProvedorProdutividade>
  );
}
