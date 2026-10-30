import { useRef } from "react";

import { useBacklog } from "@/entities/backlog";

import { CartaoFantasma } from "./_CartaoFantasma";
import { ColunaDoQuadro } from "./_ColunaDoQuadro";
import { TEXTOS } from "./_textos";
import { useArrasteCartao } from "./_useArrasteCartao";
import { useReordenar } from "./_useReordenar";

/**
 * O quadro do Backlog (escopo v3.1 §2): uma lista por categoria ativa, lado a
 * lado, na ordem da árvore, como a API as devolve. Ocupa o painel inteiro e,
 * quando as listas não cabem, rola na horizontal por dentro, e a página não.
 * Precisa do `ProvedorBacklog` acima, que carrega o quadro.
 *
 * Se a última carga falhou (a primeira, ou um recarregar depois de criar), o
 * aviso fica acima das listas, que continuam com o último estado carregado;
 * a carga seguinte que dá certo o tira.
 *
 * Os cartões se arrastam com o mouse (fase 50) e com o dedo, pelo toque
 * longo (fase 51): na mesma lista, mudam de lugar; noutra, mudam de
 * categoria; perto das bordas, o quadro e a lista rolam sozinhos. O cartão solto vai na hora para o lugar
 * novo (`useReordenar`), e o fantasma que segue o ponteiro fica num portal.
 * Se a API recusa, o quadro volta e o aviso de falha fica acima das listas.
 */
export function QuadroBacklog() {
  const { falhou } = useBacklog();
  const quadro = useRef<HTMLElement>(null);
  const reordenar = useReordenar();
  const { encaixe, loja } = useArrasteCartao(
    quadro,
    reordenar.soltar,
    reordenar.esperando,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {falhou ? (
        <p role="alert" className="px-4 pt-4 text-sm text-destructive">
          {TEXTOS.falhaCarga}
        </p>
      ) : null}
      {reordenar.falhou ? (
        <p role="alert" className="px-4 pt-4 text-sm text-destructive">
          {TEXTOS.falhaAoMover}
        </p>
      ) : null}
      {/* No compacto, a rolagem para no começo de cada lista, a 16 px da borda. */}
      <section
        ref={quadro}
        aria-label={TEXTOS.quadro}
        className="flex min-h-0 flex-1 items-start gap-3 overflow-x-auto p-4 max-largo:snap-x max-largo:snap-mandatory max-largo:scroll-pl-4"
      >
        {reordenar.colunas.map((coluna) => (
          <ColunaDoQuadro key={coluna.id} coluna={coluna} arraste={encaixe} />
        ))}
      </section>
      <CartaoFantasma loja={loja} />
    </div>
  );
}
