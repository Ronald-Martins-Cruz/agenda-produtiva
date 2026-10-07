import { useMemo } from "react";
import {
  Navigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { PaginaEditarTarefa } from "@/features/editar-tarefa";
import { ehDataCivil } from "@/shared/lib/data-civil";

import { ocorrenciaDoEstado, voltarDoEstado } from "./_estadoDaNavegacao";

const ID_VALIDO = /^[1-9]\d{0,9}$/;

/**
 * `/tarefas/:id/editar`, com `?data=<data original>` numa ocorrência de
 * série: a página de edição (fase 13). Os detalhes abrem a página com o
 * estado `{ voltar, ocorrencia }` (ver `_estadoDaNavegacao`); aberta pelo
 * endereço, ela carrega tudo da API. Um id inválido volta à raiz.
 */
export function RotaEditarTarefa() {
  const { id = "" } = useParams();
  const [consulta] = useSearchParams();
  const localizacao = useLocation();
  const estado: unknown = localizacao.state;
  const ocorrencia = useMemo(() => ocorrenciaDoEstado(estado), [estado]);

  if (!ID_VALIDO.test(id)) {
    return <Navigate to="/" replace />;
  }
  const data = consulta.get("data");
  const dataOriginal = data !== null && ehDataCivil(data) ? data : null;
  return (
    <PaginaEditarTarefa
      key={`${id}|${dataOriginal ?? ""}`}
      tarefaId={Number(id)}
      dataOriginal={dataOriginal}
      ocorrencia={ocorrencia}
      voltar={voltarDoEstado(estado)}
    />
  );
}
