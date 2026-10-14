import { NoCabecalho, TituloDaTela } from "@/features/casca";

/**
 * `/categorias`: a tela de Categorias, por enquanto vazia, só com o título no
 * cabeçalho (o conteúdo é da fase 26). Sem período, ela não tem indicador de
 * produtividade (decisões da montagem da v2).
 */
export function RotaCategorias() {
  return (
    <NoCabecalho>
      <TituloDaTela>Categorias</TituloDaTela>
    </NoCabecalho>
  );
}
