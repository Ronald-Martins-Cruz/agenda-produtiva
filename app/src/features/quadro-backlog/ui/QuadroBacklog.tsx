import { useBacklog } from "@/entities/backlog";

import { ColunaDoQuadro } from "./_ColunaDoQuadro";
import { TEXTOS } from "./_textos";

/**
 * O quadro do Backlog (escopo v3.1 §2): uma lista por categoria ativa, lado a
 * lado, na ordem da árvore, como a API as devolve. Ocupa o painel inteiro e,
 * quando as listas não cabem, rola na horizontal por dentro, e a página não.
 * Precisa do `ProvedorBacklog` acima, que carrega o quadro.
 *
 * Se a última carga falhou (a primeira, ou um recarregar depois de criar), o
 * aviso fica acima das listas, que continuam com o último estado carregado;
 * a carga seguinte que dá certo o tira.
 */
export function QuadroBacklog() {
  const { colunas, falhou } = useBacklog();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {falhou ? (
        <p role="alert" className="px-4 pt-4 text-sm text-destructive">
          {TEXTOS.falhaCarga}
        </p>
      ) : null}
      <section
        aria-label={TEXTOS.quadro}
        className="flex min-h-0 flex-1 items-start gap-3 overflow-x-auto p-4"
      >
        {colunas.map((coluna) => (
          <ColunaDoQuadro key={coluna.id} coluna={coluna} />
        ))}
      </section>
    </div>
  );
}
