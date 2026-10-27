import { Navigate, useParams } from "react-router-dom";

import { caminhoDaVisao, dataDosSegmentos } from "@/entities/visao";

/**
 * `/mes/:ano?/:mes?/:dia?`, o endereço da visão Mês, que saiu da agenda na
 * v3 (escopo v3 §8): leva à semana da mesma data, para os favoritos antigos
 * continuarem valendo. Sem data, ou com uma que não vale (que não existe, ou
 * cuja tela sairia do intervalo), leva à raiz. Troca o endereço, sem deixar o
 * `/mes` no histórico.
 */
export function RotaMes() {
  const data = dataDosSegmentos(useParams());
  return (
    <Navigate
      to={data === null ? "/" : caminhoDaVisao("semana", data)}
      replace
    />
  );
}
