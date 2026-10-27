import type { ReactNode, Ref } from "react";

import { BotaoMenu } from "./_BotaoMenu";
import { MarcaDaAgenda } from "./_MarcaDaAgenda";

type PropsCabecalho = {
  gavetaAberta: boolean;
  aoAlternarGaveta: () => void;
  menuUsuario: ReactNode;
  /** O elemento onde a tela aberta desenha os controles dela (`NoCabecalho`). */
  refEspaco: Ref<HTMLDivElement>;
};

/**
 * O que é de todas as telas: ≡, ícone e "Agenda" (na largura da gaveta) e o
 * avatar. Entre eles, o espaço dos controles da tela aberta.
 *
 * No compacto (abaixo de `largo`), o cabeçalho quebra em duas linhas: o
 * ícone e o nome saem, o espaço dos controles some (`display: contents`) e
 * cada controle da tela vira um item do próprio cabeçalho, que diz em que
 * linha fica pelo `order`: `max-largo:order-1` na primeira (com o ≡ e o
 * avatar), `max-largo:order-3` na segunda. Entre as duas, um item de largura
 * inteira (`order-2`, `basis-full`) força a quebra. Sem `order`, o controle
 * fica na primeira linha, logo depois do ≡.
 *
 * A primeira linha nunca quebra: a quebra do `flex-wrap` usa a largura
 * natural de cada item, então quem cabe ou não é decidido antes de alguém
 * encolher. Por isso o título (`TituloDaTela`) entra com `basis-0` e cresce
 * só até o texto; quando não cabe, é ele quem corta, e não o indicador ou o
 * avatar que descem.
 */
export function Cabecalho({
  gavetaAberta,
  aoAlternarGaveta,
  menuUsuario,
  refEspaco,
}: PropsCabecalho) {
  return (
    <header className="flex h-cabecalho shrink-0 items-center gap-2 pr-4 pl-2 max-largo:h-auto max-largo:flex-wrap max-largo:gap-x-1 max-largo:gap-y-0 max-largo:pt-1 max-largo:pr-2 max-largo:pb-2 max-largo:pl-1">
      <div className="flex w-barra shrink-0 items-center gap-1 max-largo:w-auto">
        <BotaoMenu gavetaAberta={gavetaAberta} onClick={aoAlternarGaveta} />
        <MarcaDaAgenda className="max-largo:hidden" />
      </div>
      <div
        ref={refEspaco}
        className="flex min-w-0 flex-1 items-center gap-2 max-largo:contents"
      />
      <div className="contents max-largo:order-1 max-largo:ml-auto max-largo:flex">
        {menuUsuario}
      </div>
      <div className="hidden max-largo:order-2 max-largo:block max-largo:basis-full" />
    </header>
  );
}
