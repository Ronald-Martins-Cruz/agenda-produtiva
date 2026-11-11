# metas-da-semana

O painel "Metas da semana" da gaveta da Agenda (escopo v3.2 §4.2, fase 60), abaixo do painel Produtividade:
uma seção recolhível própria (`SecaoRecolhivel`, de `@/shared/ui`, o mesmo cabeçalho e a mesma seta da
Produtividade), que começa aberta e recolhe sozinha. Os números e os vereditos são da API
(`GET /metas/semana`, por `@/entities/meta`); aqui só se escrevem.

## Interface pública (`@/features/metas-da-semana`)

- `<PainelMetasDaSemana data hoje />`: as metas da semana que contém `data` (a da visão; no Dia, a semana do
  dia), julgadas com o `hoje` do navegador e contadas com o que já terminou na hora do relógio da tela
  (`useAgora`). Precisa do `ProvedorOcorrencias` acima (lê a `versao` dele e
  pede de novo a cada `recarregar`: criar, concluir, corrigir o tempo, editar, mover, excluir, desfazer) e das
  categorias da sessão (`useCategorias`: o nome e a cor do alvo, pelo `categoriaId`).

## A linha de uma meta

- O alvo: o caminho da categoria ("FAR › Habilidades sociais"), com o quadradinho da cor dela, ou "Todas as
  tarefas", sem cor. Cortado com reticências se não couber, com o nome inteiro no hover.
- O veredito, à direita do alvo: "✓" (atingida), "✗" (não atingida), "Sem tarefas" (neutra); nada em
  andamento nem na futura.
- A barrinha (`progressbar`, `aria-valuenow` de 0 a 100): o número sobre o valor, saturada no valor, na cor do
  alvo (a de destaque em "Todas as tarefas").
- O número, na unidade da medida: "72% de 80%" ("— de 80%" sem nada que conte), "2 de 3 vezes" ("1 de 1
  vez"), "6 h 30 de 10 h" (as horas no formato da Análise, `textoDaDuracao`). Na fixa, com o fim do período
  inteiro: "76% de 80% · até 31/12" (com o ano, "até 15/01/2027", quando não é o de hoje: a mesma semana
  diz o mesmo em qualquer dia dela).

Os textos e essas contas de desenho moram em `ui/_formatacaoDaMeta.ts` (privado). A tela Metas (fase 59)
escreve o mesmo progresso; a fase 61 pode juntar as duas formatações.

## A carga (`ui/_useMetasDaSemana.ts`, privado)

A chave é o domingo da semana e o `hoje`: trocar de semana (ou virar o dia) descarta as metas anteriores na
hora, e nada de outra semana aparece, nem na falha; andar de um dia para outro na mesma semana não pede de
novo. A `versao` das ocorrências e o minuto do relógio pedem de novo pela mesma chave, e as metas de antes
ficam até as novas chegarem. Enquanto nada chegou, a seção fica vazia; sem metas, "Nenhuma meta nesta semana."; na falha, "Não
foi possível carregar as metas.".
