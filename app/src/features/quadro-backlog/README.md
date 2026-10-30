# quadro-backlog

O quadro da tela Backlog no largo (fase 48; design §5.13): uma lista por categoria ativa, lado a lado, na ordem
da árvore, com os cartões, a criação rápida pelo fim de cada lista e as seções recolhidas dos concluídos e dos
descartados. Mostra e pede: os dados e o recarregar vêm do `ProvedorBacklog` (`@/entities/backlog`), que a
rota monta acima.

## Interface pública (`@/features/quadro-backlog`)

- `<QuadroBacklog />`: o quadro, no painel principal (`section` "Quadro do backlog", `min-h-0 flex-1`). Quando as
  listas não cabem, rola na horizontal por dentro (`overflow-x-auto`), e a página não. Se a última carga falhou
  (`useBacklog().falhou`), o aviso "Não foi possível carregar o backlog." (`alert`) fica acima dele, com as
  listas do último estado carregado; a carga seguinte que dá certo o tira.

## Por dentro (privados, `ui/_*`)

- `_ColunaDoQuadro`: a lista (`section` com o nome da categoria, `w-68`, fundo `bg-muted`): a amostra da cor
  (`AmostraCor`), o nome (`h2`) e o resumo ("3 itens · 16 pts", `data-testid="resumo-da-lista"`); embaixo,
  rolando por dentro, a lista dos cartões (`list` "Itens de Saúde"), o `_AdicionarItem` e as duas
  `_SecaoRecolhida`.
- `_CartaoItem`: o cartão (`listitem`): o título (`h3`), a etiqueta da subcategoria
  (`data-testid="etiqueta-subcategoria"`), o peso ("5 pts", `peso-do-item`) e a espera ("há 12 dias",
  `espera-do-item`, pelo `esperaDesde` com o `useHoje()`). Com `fora` (concluído ou descartado), esmaecido
  (sem fundo, o texto em `text-muted-foreground`), com o título riscado e sem a espera. A fase 49 põe o clique
  que abre os detalhes, e a marca da agenda.
- `_AdicionarItem`: o botão "Adicionar um item", que vira o `_FormularioNovoItem` (o campo "Título do item" e o
  botão "Adicionar"). Enter ou "Adicionar" chama `backlogService.criar({ titulo, categoriaId: coluna.id, peso:
  PESO_PADRAO })` e o `recarregar()`; o campo fica aberto e vazio. Esc e o clique fora (`_useCliqueFora`, um
  `pointerdown` no documento fora do formulário) o recolhem sem criar. Se a API recusa, o aviso fica embaixo
  (`alert`).
- `_SecaoRecolhida`: "Concluídos (N)" / "Descartados (N)" (`aria-expanded`), começa recolhida, e a lista
  "Concluídos de Saúde" com os cartões `fora`. Com N = 0, o botão fica desabilitado e a seção, recolhida
  (também a aberta que esvaziou).

## Segmentos

- `model/`: `tituloDoItemValido` (algo além de espaços, até `TITULO_MAXIMO`).
- `ui/`: os componentes e os textos (`_textos.ts`).
