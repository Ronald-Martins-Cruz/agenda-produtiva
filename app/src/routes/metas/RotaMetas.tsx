import { NoCabecalho, TituloDaTela } from "@/features/casca";
import { TelaMetas } from "@/features/metas";

/**
 * `/metas` (escopo v3.2 §4.1): as metas, com o título no cabeçalho. Sem
 * período, a tela não tem indicador de produtividade, como o Backlog e
 * Categorias; a gaveta, aqui, só tem os links. A lista é carregada ao abrir a
 * tela.
 */
export function RotaMetas() {
  return (
    <>
      <NoCabecalho>
        <TituloDaTela>Metas</TituloDaTela>
      </NoCabecalho>
      <TelaMetas />
    </>
  );
}
