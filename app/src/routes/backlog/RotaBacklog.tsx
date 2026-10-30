import { ProvedorBacklog } from "@/entities/backlog";
import { NoCabecalho, TituloDaTela } from "@/features/casca";
import { DialogoItemBacklog, useItemAberto } from "@/features/detalhes-item-backlog";
import { ProvedorAbrirItem, QuadroBacklog } from "@/features/quadro-backlog";

import { AvisoDoBacklog } from "./_AvisoDoBacklog";

/**
 * `/backlog`: o quadro do backlog, com o título no cabeçalho. Sem período,
 * a tela não tem indicador de produtividade (o item nunca conta), como
 * Categorias. O `ProvedorBacklog` carrega o quadro ao abrir a tela e é o
 * ponto único de recarregar dela. O clique num cartão abre os detalhes do
 * item (fase 49), e o aviso do canto desfaz o "Concluir" e o "Excluir".
 */
export function RotaBacklog() {
  const detalhes = useItemAberto();
  return (
    <ProvedorBacklog>
      <NoCabecalho>
        <TituloDaTela>Backlog</TituloDaTela>
      </NoCabecalho>
      <ProvedorAbrirItem aoAbrirItem={detalhes.abrir}>
        <QuadroBacklog />
      </ProvedorAbrirItem>
      <DialogoItemBacklog controle={detalhes} />
      <AvisoDoBacklog />
    </ProvedorBacklog>
  );
}
