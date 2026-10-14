import { Navigate, useLocation, useParams } from "react-router-dom";

import { NoCabecalho, TituloDaTela } from "@/features/casca";
import { useHoje } from "@/shared/hooks";

import {
  caminhoDaAnalise,
  periodoDosSegmentos,
  semanaDaAnalise,
} from "./periodoDaAnalise";

/**
 * `/analise/*`: a tela de Análise, por enquanto vazia, só com o título no
 * cabeçalho (o conteúdo é da fase 30). Ela já reconhece o período da URL
 * (`periodoDosSegmentos`): sem período, ou com um que não vale, vai para a
 * semana de hoje. A URL fica sempre na forma canônica (`caminhoDaAnalise`),
 * sem zeros à esquerda, como a da agenda.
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

  return (
    <NoCabecalho>
      <TituloDaTela>Análise</TituloDaTela>
    </NoCabecalho>
  );
}
