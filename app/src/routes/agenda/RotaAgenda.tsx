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
import { PainelMetasDaSemana } from "@/features/metas-da-semana";
import {
  IndicadorProdutividade,
  PainelProdutividade,
} from "@/features/produtividade";
import { useHoje } from "@/shared/hooks";

import { GradeDaVisao } from "./_GradeDaVisao";
import { ProvedorAnaliseDaRota } from "./_ProvedorAnaliseDaRota";
import { ProvedorProdutividadeDaRota } from "./_ProvedorProdutividadeDaRota";

/**
 * `/semana/:ano/:mes/:dia` (uma rota por visão, que o roteador passa em
 * `visao`). Data ausente ou inválida leva a hoje na mesma visão. A URL fica
 * sempre na forma canônica (`/semana/2026/10/6`, sem zeros à esquerda).
 *
 * A casca é da rota de layout (`RotaCasca`), comum às quatro telas. A agenda
 * põe nela o que é seu: no cabeçalho, Hoje, ‹ ›, o título, o indicador e o
 * seletor de visão (`NoCabecalho`); na gaveta, o painel Produtividade, com a
 * pizza do planejado do período da visão dentro dele (recolher o painel a
 * recolhe junto, escopo v3.2 §4.3), e, abaixo, as metas da semana exibida
 * (`NaGaveta`); no painel principal, o cabeçalho das colunas e a grade.
 *
 * As ocorrências do período visível vêm do `ProvedorOcorrencias`, que envolve
 * tudo o que a agenda põe na casca: quem altera uma tarefa chama o
 * `recarregar` dele (`useOcorrencias`). O corpo é a grade de horários, e o
 * período carregado é sempre o da visão (o Dia ou a Semana; o Mês saiu na
 * v3).
 *
 * A produtividade pendura as cargas no `recarregar` das ocorrências
 * (`ProvedorProdutividadeDaRota`), todas do período da visão: o número do
 * cabeçalho e do painel, o % por dia e a carga planejada de cada dia, que o
 * cabeçalho das colunas mostra de hoje em diante. A pizza da gaveta pendura
 * a Análise do período da visão no mesmo ponto (`ProvedorAnaliseDaRota`), e
 * as metas da semana leem a mesma `versao` (`PainelMetasDaSemana`).
 *
 * A rota guarda o popover de criação e o de detalhes (fase 12) e os liga às
 * grades: um abrir fecha o outro. Os dois popovers ficam dentro dos
 * provedores, porque salvar, concluir e excluir chamam o `recarregar`.
 *
 * A grade da visão (`GradeDaVisao`) vem com o arraste (fase 14) e o clique
 * no ícone das tarefas (ajuste da v2.1), também dentro dos provedores:
 * mover e alternar a situação chamam o `recarregar` e guardam o
 * `alteracaoId`. O aviso do canto (fase 15) fica ao lado dos popovers,
 * dentro dos provedores: "Desfazer" recarrega.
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
  const periodo = periodoDaVisao(visao, data);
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
      <ProvedorProdutividadeDaRota periodo={periodo} hoje={dataDeHoje}>
        <NoCabecalho>
          <ControlesDaAgenda
            visao={visao}
            data={data}
            hoje={dataDeHoje}
            produtividade={<IndicadorProdutividade />}
          />
        </NoCabecalho>
        <NaGaveta>
          <PainelProdutividade>
            <ProvedorAnaliseDaRota periodo={periodo} hoje={dataDeHoje}>
              <PlanejadoNaGaveta visao={visao} data={data} />
            </ProvedorAnaliseDaRota>
          </PainelProdutividade>
          <PainelMetasDaSemana data={data} hoje={dataDeHoje} />
        </NaGaveta>
        <AreaDaAgenda visao={visao} data={data} hoje={dataDeHoje}>
          <GradeDaVisao
            visao={visao}
            data={data}
            encaixes={encaixes}
            aoCriar={criarEm}
          />
        </AreaDaAgenda>
        <PopoverCriacao criacao={criacao} />
        <PopoverDetalhes detalhes={detalhes} hoje={dataDeHoje} />
        <AvisoDoCanto />
      </ProvedorProdutividadeDaRota>
    </ProvedorOcorrencias>
  );
}
