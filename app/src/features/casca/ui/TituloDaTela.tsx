import type { ReactNode } from "react";

/**
 * O título de uma tela no cabeçalho (o `h1`), no mesmo tamanho do título do
 * período da Agenda. Vai dentro do `NoCabecalho`.
 */
export function TituloDaTela({ children }: { children: ReactNode }) {
  return (
    <h1 className="ml-3 text-[22px] leading-7 font-normal whitespace-nowrap">
      {children}
    </h1>
  );
}
