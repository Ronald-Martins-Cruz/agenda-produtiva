import type { Ref } from "react";

import { TELAS, type DestinosDaGaveta, type Tela } from "../model";
import { LinkDaGaveta } from "./_LinkDaGaveta";
import { ID_GAVETA, NOME_DA_GAVETA } from "./_textosDaGaveta";

type PropsGaveta = {
  aberta: boolean;
  telaAtual: Tela;
  destinos: DestinosDaGaveta;
  /** O elemento abaixo dos links, onde a tela desenha o que é dela (`NaGaveta`). */
  refEspaco: Ref<HTMLDivElement>;
  /** Tocar num link (no compacto, fecha a folha). */
  aoNavegar?: () => void;
};

/**
 * A gaveta de navegação, no lugar da barra lateral: os links das telas no
 * topo e, abaixo, o que a tela aberta põe nela. Recolhida, fica `hidden`. No
 * compacto, vai dentro da folha (`GavetaCompacta`), ocupando a altura que
 * sobra, com a rolagem dela.
 */
export function Gaveta({
  aberta,
  telaAtual,
  destinos,
  refEspaco,
  aoNavegar,
}: PropsGaveta) {
  return (
    <nav
      id={ID_GAVETA}
      aria-label={NOME_DA_GAVETA}
      hidden={!aberta}
      className="flex w-barra shrink-0 flex-col gap-4 overflow-y-auto pt-2 pb-4 pl-2 max-largo:min-h-0 max-largo:flex-1"
    >
      <ul className="flex flex-col pr-2">
        {TELAS.map((tela) => (
          <li key={tela}>
            <LinkDaGaveta
              tela={tela}
              destino={destinos[tela]}
              atual={tela === telaAtual}
              aoNavegar={aoNavegar}
            />
          </li>
        ))}
      </ul>
      <div ref={refEspaco} />
    </nav>
  );
}
