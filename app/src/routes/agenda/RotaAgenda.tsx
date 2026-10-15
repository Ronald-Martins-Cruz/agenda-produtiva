import { Navigate, useLocation, useParams } from "react-router-dom";

import { ProvedorOcorrencias } from "@/entities/ocorrencia";
import {
  caminhoDaVisao,
  dataDosSegmentos,
  periodoDaVisao,
  type Visao,
} from "@/entities/visao";
import { PlanejadoNaGaveta } from "@/features/analise";
import {
  AreaDaAgenda,
  ControlesDaAgenda,
  NaGaveta,
  NoCabecalho,
} from "@/features/casca";
import { PopoverCriacao, useCriacao } from "@/features/criar-tarefa";
import { AvisoDoCanto } from "@/features/desfazer-tarefa";
import { PopoverDetalhes, useDetalhes } from "@/features/detalhes-tarefa";
import { GradeHorarios } from "@/features/grade-horarios";
import { GradeMensal, periodoDaGrade } from "@/features/grade-mensal";
import { ArrastarTarefas } from "@/features/mover-tarefa";
import {
  IndicadorProdutividade,
  PainelProdutividade,
} from "@/features/produtividade";
import { useHoje } from "@/shared/hooks";
import { semanaDe } from "@/shared/lib/data-civil";

import { ProvedorAnaliseDaRota } from "./_ProvedorAnaliseDaRota";
import { ProvedorProdutividadeDaRota } from "./_ProvedorProdutividadeDaRota";

/**
 * `/semana/:ano/:mes/:dia` (uma rota por visão, que o roteador passa em
 * `visao`). Data ausente ou inválida leva a hoje na mesma visão. A URL fica
 * sempre na forma canônica (`/semana/2026/10/6`, sem zeros à esquerda).
 *
 * A casca é da rota de layout (`RotaCasca`), comum às três telas. A agenda
 * põe nela o que é seu: no cabeçalho, Hoje, ‹ ›, o título, o indicador e o
 * seletor de visão (`NoCabecalho`); na gaveta, o painel Produtividade e,
 * abaixo dele, a pizza do planejado do período da visão (`NaGaveta`); no
 * painel principal, o cabeçalho das colunas e a grade.
 *
 * As ocorrências do período visível vêm do `ProvedorOcorrencias`, que envolve
 * tudo o que a agenda põe na casca: quem altera uma tarefa chama o
 * `recarregar` dele (`useOcorrencias`). No Dia e na Semana, o corpo é a grade de horários e o
 * período carregado é o da visão; no Mês, o corpo é a grade mensal, e o
 * período carregado é a grade inteira (5 ou 6 semanas, com os dias dos meses
 * vizinhos que aparecem nela).
 *
 * A produtividade pendura as cargas no `recarregar` das ocorrências
 * (`ProvedorProdutividadeDaRota`). O número do cabeçalho e do painel é o do
 * período da visão (no Mês, dia 1 ao último, sem os vizinhos); o % por dia
 * vem do intervalo que a grade carrega (no Mês, com os vizinhos). No Dia e
 * na Semana, a carga planejada de cada dia vem do período da visão, e o
 * cabeçalho das colunas a mostra de hoje em diante; o Mês não a pede. A pizza da
 * gaveta pendura a Análise do período da visão no mesmo ponto
 * (`ProvedorAnaliseDaRota`).
 *
 * A rota guarda o popover de criação e o de detalhes (fase 12) e os liga às
 * grades: um abrir fecha o outro. Os dois popovers ficam dentro dos
 * provedores, porque salvar, concluir e excluir chamam o `recarregar`.
 *
 * O arraste (fase 14) envolve a grade da visão e lhe passa o encaixe
 * (`ArrastarTarefas`), também dentro dos provedores: mover chama o
 * `recarregar` e guarda o `alteracaoId`. O aviso do canto (fase 15) fica ao
 * lado dos popovers, dentro dos provedores: "Desfazer" recarrega.
 *
 * O "hoje" vem do relógio da tela (`useHoje`, fase 17), o mesmo da linha da
 * hora: com a agenda aberta, ele muda sozinho na virada do dia, e o destaque,
 * a produtividade (consultada de novo com o hoje novo), o "Hoje" e os
 * detalhes acompanham. A visão exibida fica onde está: a URL não muda, e as
 * ocorrências não são buscadas de novo.
 */
export function RotaAgenda({ visao }: { visao: Visao }) {
  const segmentos = useParams();
  const { pathname } = useLocation();
  const criacao = useCriacao();
  const detalhes = useDetalhes();
  const dataDeHoje = useHoje();

  const data = dataDosSegmentos(segmentos) ?? dataDeHoje;
  const canonico = caminhoDaVisao(visao, data);
  if (canonico !== pathname) {
    return <Navigate to={canonico} replace />;
  }
  const periodo =
    visao === "mes" ? periodoDaGrade(data) : periodoDaVisao(visao, data);
  const periodoExibido = periodoDaVisao(visao, data);
  const encaixes = {
    rascunho: criacao.rascunho,
    aoAbrirTarefa: (...argumentos: Parameters<typeof detalhes.abrir>) => {
      criacao.fechar();
      detalhes.abrir(...argumentos);
    },
  };
  const criarEm: typeof criacao.abrir = (inicio, ancora) => {
    detalhes.fechar();
    criacao.abrir(inicio, ancora);
  };

  return (
    <ProvedorOcorrencias de={periodo.inicio} ate={periodo.fim}>
      <ProvedorProdutividadeDaRota
        periodo={periodoExibido}
        periodoDosDias={periodo}
        periodoDaCarga={visao === "mes" ? null : periodo}
        hoje={dataDeHoje}
      >
        <NoCabecalho>
          <ControlesDaAgenda
            visao={visao}
            data={data}
            hoje={dataDeHoje}
            produtividade={<IndicadorProdutividade />}
          />
        </NoCabecalho>
        <NaGaveta>
          <PainelProdutividade />
          <ProvedorAnaliseDaRota periodo={periodoExibido} hoje={dataDeHoje}>
            <PlanejadoNaGaveta visao={visao} data={data} />
          </ProvedorAnaliseDaRota>
        </NaGaveta>
        <AreaDaAgenda visao={visao} data={data} hoje={dataDeHoje}>
          <ArrastarTarefas>
            {(arraste) =>
              visao === "mes" ? (
                <GradeMensal
                  data={data}
                  hoje={dataDeHoje}
                  {...encaixes}
                  aoClicarDia={criarEm}
                  arraste={arraste}
                />
              ) : (
                <GradeHorarios
                  dias={visao === "dia" ? [data] : semanaDe(data)}
                  {...encaixes}
                  aoClicarHorario={criarEm}
                  arraste={arraste}
                />
              )
            }
          </ArrastarTarefas>
        </AreaDaAgenda>
        <PopoverCriacao criacao={criacao} />
        <PopoverDetalhes detalhes={detalhes} hoje={dataDeHoje} />
        <AvisoDoCanto />
      </ProvedorProdutividadeDaRota>
    </ProvedorOcorrencias>
  );
}
