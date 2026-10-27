import type { Intervalo } from "./horario";

/**
 * Um bloco do dia visto pelo agrupamento: o trecho desenhado (`inicio` e
 * `fim`), o término de verdade (`fimDoHorario`, antes da altura mínima), a
 * categoria de topo e se ele pode se juntar a outro (`juntavel`).
 */
export type Juntavel = Intervalo & {
  fimDoHorario: number;
  categoria: number;
  juntavel: boolean;
};

/**
 * Dois blocos se juntam (ajuste da v2.1) quando os dois podem se juntar, são
 * da mesma categoria e os trechos desenhados se cruzam, mas os horários não:
 * um termina antes de o outro começar, ou quando ele começa. O cruzamento
 * vem só da altura mínima do bloco (`intervaloDesenhado`).
 */
function seJuntam(a: Juntavel, b: Juntavel): boolean {
  return (
    a.juntavel &&
    b.juntavel &&
    a.categoria === b.categoria &&
    a.inicio < b.fim &&
    b.inicio < a.fim &&
    (a.fimDoHorario <= b.inicio || b.fimDoHorario <= a.inicio)
  );
}

/**
 * Os grupos de blocos de um dia que viram um bloco só: os que se juntam
 * (`seJuntam`), em cadeia (A se junta a B e B a C: A, B e C). Devolve os
 * índices dos itens, um grupo por lista, na ordem do primeiro índice de cada
 * grupo; dentro do grupo, por início (no empate, na ordem recebida). O bloco
 * que não se junta a nenhum fica num grupo só dele.
 */
export function gruposQueSeJuntam(itens: readonly Juntavel[]): number[][] {
  const lider = itens.map((_, indice) => indice);
  const liderDe = (indice: number): number => {
    let atual = indice;
    while (lider[atual] !== atual) {
      atual = lider[atual] ?? atual;
    }
    return atual;
  };

  // O líder de um grupo é o menor índice dele.
  itens.forEach((a, i) => {
    itens.forEach((b, j) => {
      if (j > i && seJuntam(a, b)) {
        const [deA, deB] = [liderDe(i), liderDe(j)];
        lider[Math.max(deA, deB)] = Math.min(deA, deB);
      }
    });
  });

  const grupos = new Map<number, number[]>();
  itens.forEach((_, indice) => {
    const chave = liderDe(indice);
    grupos.set(chave, [...(grupos.get(chave) ?? []), indice]);
  });
  return [...grupos.values()].map((grupo) =>
    grupo.sort(
      (a, b) => (itens[a]?.inicio ?? 0) - (itens[b]?.inicio ?? 0) || a - b,
    ),
  );
}
