import { NoCabecalho, TituloDaTela } from "@/features/casca";
import { TelaCategorias } from "@/features/categorias";

/**
 * `/categorias`: a tela de Categorias, com o título no cabeçalho. Sem
 * período, ela não tem indicador de produtividade (decisões da montagem da
 * v2). A árvore vem do `ProvedorCategorias`, montado acima das rotas.
 */
export function RotaCategorias() {
  return (
    <>
      <NoCabecalho>
        <TituloDaTela>Categorias</TituloDaTela>
      </NoCabecalho>
      <TelaCategorias />
    </>
  );
}
