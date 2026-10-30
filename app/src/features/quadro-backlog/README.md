# quadro-backlog

O quadro da tela Backlog no largo (fase 48; design §5.13): uma lista por categoria ativa, lado a lado, na ordem
da árvore, com os cartões, a criação rápida pelo fim de cada lista e as seções recolhidas dos concluídos e dos
descartados. Mostra e pede: os dados e o recarregar vêm do `ProvedorBacklog` (`@/entities/backlog`), que a
rota monta acima.

## Interface pública (`@/features/quadro-backlog`)

- `<ProvedorAbrirItem aoAbrirItem>` (fase 49): em volta do `QuadroBacklog`, diz o que o clique num cartão faz
  (a rota abre os detalhes do item). Sem ele, o cartão não abre nada.
- `<QuadroBacklog />`: o quadro, no painel principal (`section` "Quadro do backlog", `min-h-0 flex-1`). Quando as
  listas não cabem, rola na horizontal por dentro (`overflow-x-auto`), e a página não. Se a última carga falhou
  (`useBacklog().falhou`), o aviso "Não foi possível carregar o backlog." (`alert`) fica acima dele, com as
  listas do último estado carregado; a carga seguinte que dá certo o tira.
- Os cartões do quadro se arrastam com o mouse (fase 50; design §5.13). Ver "O arraste".

## Por dentro (privados, `ui/_*`)

- `_ColunaDoQuadro`: a lista (`section` com o nome da categoria, `w-68`, fundo `bg-muted`): a amostra da cor
  (`AmostraCor`), o nome (`h2`) e o resumo ("3 itens · 16 pts", `data-testid="resumo-da-lista"`); embaixo,
  rolando por dentro, a lista dos cartões (`list` "Itens de Saúde"), o `_AdicionarItem` e as duas
  `_SecaoRecolhida`.
- `_CartaoItem`: o cartão (`listitem`): o título (`h3`), a etiqueta da subcategoria
  (`data-testid="etiqueta-subcategoria"`), o peso ("5 pts", `peso-do-item`) e a espera ("há 12 dias",
  `espera-do-item`, pelo `esperaDesde` com o `useHoje()`). Com `fora` (concluído ou descartado), esmaecido
  (sem fundo, o texto em `text-muted-foreground`), com o título riscado e sem a espera. Com `aoPressionar` (só
  os do quadro), leva `data-cartao-backlog` e `select-none`; `arrastado` o esmaece (`opacity-40`) e `queda`
  põe a linha do ponto de inserção antes ou depois dele. O clique (fase 49, no `onClick`, ver "O arraste")
  chama o `aoAbrirItem` do `ProvedorAbrirItem` (lido por contexto, `_contextoAbrirItem`, pelo `_useAbrirItem`),
  e o do quadro tem, embaixo, a marca da agenda (`_MarcaDaAgenda`, `data-testid="marca-da-agenda"`, pelo
  `marcaDaAgenda` de `@/entities/backlog`).
- `_AdicionarItem`: o botão "Adicionar um item", que vira o `_FormularioNovoItem` (o campo "Título do item" e o
  botão "Adicionar"). Enter ou "Adicionar" chama `backlogService.criar({ titulo, categoriaId: coluna.id, peso:
  PESO_PADRAO })` e o `recarregar()`; o campo fica aberto e vazio. Esc e o clique fora (`_useCliqueFora`, um
  `pointerdown` no documento fora do formulário) o recolhem sem criar. Se a API recusa, o aviso fica embaixo
  (`alert`).
- `_SecaoRecolhida`: "Concluídos (N)" / "Descartados (N)" (`aria-expanded`), começa recolhida, e a lista
  "Concluídos de Saúde" com os cartões `fora`. Com N = 0, o botão fica desabilitado e a seção, recolhida
  (também a aberta que esvaziou).

## O arraste (fase 50)

Pointer Events próprios, sem biblioteca, no molde de `mover-tarefa`, que não se importa (uma feature não
importa outra): o motor, a loja do fantasma e o clique engolido são cópias enxutas.

1. Só o **botão principal do mouse** (`pointerType` "mouse") num cartão do quadro começa a pressão
   (`_useArrasteCartao` → `acompanharPressao`, em `_pressaoDoCartao`). O toque fica para a fase 51; quem
   separa o computador do celular é o ponteiro, e não a largura. O `pointerdown` não é cancelado.
2. O arraste começa quando o ponteiro anda `LIMIAR_ARRASTE_PX` (5 px). Antes, soltar é um clique, e o
   `click` chega ao cartão.
3. Começado: o original esmaece no lugar; o `_CartaoFantasma` (uma cópia do cartão, `role="img"` "Movendo:
   título", num portal, `pointer-events: none`, preso ao ponteiro pelo ponto da pega) segue o ponteiro, por
   uma loja própria (`_LojaDoFantasma`), sem redesenhar as listas; o cursor é `grabbing` na página inteira
   (classes no `body`).
4. O lugar sob o ponteiro (`_alvoNoQuadro`): dentro da parte à vista do quadro, a lista (`section` com
   `data-lista-backlog`, o `id` da raiz) cuja faixa na horizontal tem o ponteiro, também abaixo dela; e a
   lacuna entre os cartões, pelo meio de cada um (`lacunaSob`), contando o próprio cartão arrastado. A
   linha (`_PontoDeQueda`, `data-testid="ponto-de-queda"`) fica no vão, por cima, sem mover os cartões;
   na lista vazia, no lugar deles. Uma rolagem refaz o lugar.
5. Ao soltar (`_useReordenar`): no mesmo lugar, ou fora de uma lista, nada. Senão `rearranjoDaSolta`
   (`model/`) põe o cartão no lugar novo na hora: noutra lista, com a categoria dela e sem subcategoria, e
   os números do topo das duas mudam pelo peso dele. O `POST /backlog/reordenar` leva `{ id, categoriaId:
   coluna.id, ordem }` de todos os cartões das listas que mudaram; com sucesso, `recarregar()` alinha com a
   API e só então as listas rearranjadas saem. Na falha, o quadro volta ao da API, recarrega e mostra
   "Não foi possível mover o item." (`alert`, acima das listas) até o próximo reordenar. Enquanto um
   reordenar espera, outro arraste não começa. Sem desfazer: arrasta-se de volta.
6. Esc, `pointercancel`, a janela perder o foco e o ponteiro andar sem o botão principal cancelam, sem
   rede. O `click` que o navegador manda ao soltar (ou cancelar) um arraste é engolido na captura da janela
   (`_useEngolirClique`); o próximo `pointerdown` desarma. A abertura dos detalhes (fase 49) está no
   `onClick` do cartão (o `click` do React, `_useAbrirItem`), e não no `pointerdown` nem no `pointerup`, e
   nada chama `preventDefault` no `pointerdown`: o clique sem arraste abre, e o do fim de um arraste não.

## Segmentos

- `model/`: `tituloDoItemValido` (algo além de espaços, até `TITULO_MAXIMO`); o arraste, puro:
  `lacunaSob`, `ladoDaQueda` e `rearranjoDaSolta` (`LugarNoQuadro`, `Rearranjo`).
- `ui/`: os componentes, os textos (`_textos.ts`) e o motor do arraste (`_useArrasteCartao`,
  `_pressaoDoCartao`, `_alvoNoQuadro`, `_useReordenar`, `_useEngolirClique`, `_LojaDoFantasma`,
  `_CartaoFantasma`, `_PontoDeQueda`).
