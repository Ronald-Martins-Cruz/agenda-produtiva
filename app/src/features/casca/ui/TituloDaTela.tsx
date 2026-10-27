import type { ReactNode } from "react";

/**
 * O título de uma tela no cabeçalho (o `h1`), no mesmo tamanho do título do
 * período da Agenda. Vai dentro do `NoCabecalho`. No compacto, fica na
 * primeira linha, menor, e é quem cede quando ela não cabe: a largura do
 * texto não conta para a quebra da linha (`basis-0`), o título cresce até
 * ela no espaço que sobra (`grow`, `max-w-max`) e, se não couber, corta com
 * reticências. Assim o ≡, o indicador e o avatar nunca descem; o texto
 * continua inteiro no DOM.
 */
export function TituloDaTela({ children }: { children: ReactNode }) {
  return (
    <h1 className="ml-3 text-[22px] leading-7 font-normal whitespace-nowrap max-largo:order-1 max-largo:ml-1 max-largo:max-w-max max-largo:min-w-0 max-largo:grow max-largo:basis-0 max-largo:truncate max-largo:text-lg">
      {children}
    </h1>
  );
}
