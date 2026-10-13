import { Navigate, useLocation, useParams } from "react-router-dom";

import { ProvedorOcorrencias } from "@/entities/ocorrencia";
import {
  caminhoDaVisao,
  dataDosSegmentos,
  ehVisao,
  periodoDaVisao,
} from "@/entities/visao";
import { Casca } from "@/features/casca";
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
import { MenuUsuario } from "@/features/sessao";
import { useHoje } from "@/shared/hooks";
import { semanaDe } from "@/shared/lib/data-civil";

import { ProvedorProdutividadeDaRota } from "./_ProvedorProdutividadeDaRota";

/**
 * `/:visao/:ano/:mes/:dia`. Data ausente ou inválida leva a hoje na mesma
 * visão; visão desconhecida leva à raiz. A URL fica sempre na forma canônica
 * (`/semana/2026/10/6`, sem zeros à esquerda).
 *
 * As ocorrências do período visível vêm do `ProvedorOcorrencias`, que envolve
 * a casca inteira: quem altera uma tarefa chama o `recarregar` dele
 * (`useOcorrencias`). No Dia e na Semana, o corpo é a grade de horários e o
 * período carregado é o da visão; no Mês, o corpo é a grade mensal, e o
 * período carregado é a grade inteira (5 ou 6 semanas, com os dias dos meses
 * vizinhos que aparecem nela).
 *
 * A produtividade pendura as cargas no `recarregar` das ocorrências
 * (`ProvedorProdutividadeDaRota`). O número do cabeçalho e do painel é o do
 * período da visão (no Mês, dia 1 ao último, sem os vizinhos); o % por dia
 * vem do intervalo que a grade carrega (no Mês, com os vizinhos).
 *
 * A rota guarda o popover de criação e o de detalhes (fase 12) e os liga às
 * grades e ao "Criar": um abrir fecha o outro. Os dois popovers ficam dentro
 * dos provedores, porque salvar, concluir e excluir chamam o `recarregar`.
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
export function RotaAgenda() {
  const { visao, ...segmentos } = useParams();
  const { pathname } = useLocation();
  const criacao = useCriacao();
  const detalhes = useDetalhes();
  const dataDeHoje = useHoje();

  if (!ehVisao(visao)) {
    return <Navigate to="/" replace />;
  }
  const data = dataDosSegmentos(segmentos) ?? dataDeHoje;
  const canonico = caminhoDaVisao(visao, data);
  if (canonico !== pathname) {
    return <Navigate to={canonico} replace />;
  }
  const periodo =
    visao === "mes" ? periodoDaGrade(data) : periodoDaVisao(visao, data);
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
        periodo={periodoDaVisao(visao, data)}
        periodoDosDias={periodo}
        hoje={dataDeHoje}
      >
        <Casca
          visao={visao}
          data={data}
          hoje={dataDeHoje}
          menuUsuario={<MenuUsuario />}
          produtividade={<IndicadorProdutividade />}
          painelProdutividade={<PainelProdutividade />}
          aoCriar={(ancora) => {
            detalhes.fechar();
            criacao.abrirAgora(ancora);
          }}
        >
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
        </Casca>
        <PopoverCriacao criacao={criacao} />
        <PopoverDetalhes detalhes={detalhes} hoje={dataDeHoje} />
        <AvisoDoCanto />
      </ProvedorProdutividadeDaRota>
    </ProvedorOcorrencias>
  );
}
