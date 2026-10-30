import { ProvedorBacklog } from "@/entities/backlog";
import { NoCabecalho, TituloDaTela } from "@/features/casca";
import { QuadroBacklog } from "@/features/quadro-backlog";

/**
 * `/backlog`: o quadro do backlog, com o título no cabeçalho. Sem período,
 * a tela não tem indicador de produtividade (o item nunca conta), como
 * Categorias. O `ProvedorBacklog` carrega o quadro ao abrir a tela e é o
 * ponto único de recarregar dela.
 */
export function RotaBacklog() {
  return (
    <ProvedorBacklog>
      <NoCabecalho>
        <TituloDaTela>Backlog</TituloDaTela>
      </NoCabecalho>
      <QuadroBacklog />
    </ProvedorBacklog>
  );
}
