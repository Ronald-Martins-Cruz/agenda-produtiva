# Fase 48 — A casca e o quadro do Backlog no desktop

- **Depende de:** 46 (roda ao lado da 47 em vaga paralela)
- **Orçamento:** ~170k · **Modelo:** opus
- **Entrega:** rota `/backlog` integrada à casca, com link na gaveta entre Agenda e Análise e cabeçalho exibindo apenas "Backlog". O quadro apresenta uma coluna por categoria ativa na ordem da árvore, com cabeçalho indicando nome, cor, total de itens e soma de pesos. Criação rápida de itens pelo final da coluna com peso padrão 5. Cartão com visual completo (título, etiqueta de subcategoria, peso, tempo de espera e distintivo de agenda). Seções recolhíveis de concluídos e descartados no rodapé de cada lista. Rolagem horizontal do quadro no desktop (>= 1024 px).

## Objetivo

Construir a casca e o quadro principal da tela de Backlog no desktop, permitindo navegar até a nova tela, visualizar os itens organizados por categoria, criar novos itens rapidamente e consultar os itens concluídos e descartados. Esta fase foca na renderização estática e criação simples no desktop; o diálogo de detalhes/agendamento virá na 49, e o arraste com mouse na 50.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.1/escopo.md` §1, §2, §3, §10 (decisões 1, 10, 13, 14, 16, 17);
  `docs/plano/v3.1/decisoes.md` (rota, gaveta, cabeçalho e estrutura)
- `docs/plano/v3.1/handoffs/46-api-backlog.md` (os contratos de `GET /backlog` e `POST /backlog/itens`)
- `docs/plano/v2/handoffs/23-gaveta.md` (links e destinos da gaveta);
  `docs/plano/v3/handoffs/39-casca-compacta.md` (a moldura e cabeçalho da casca)
- `docs/design.md` §5 (abertura), §5.2 e §5.10
- O código: `app/src/app/router.tsx`, `app/src/routes/casca/**`,
  `app/src/features/casca/**`, `app/src/entities/categoria/**`,
  `app/spec/e2e/suporte/Casca.ts`, `Gaveta.ts`, `Cabecalho.ts`

## Você possui

- `app/src/app/router.tsx` (registro da rota `backlog`)
- `app/src/routes/casca/_destinosDaGaveta.ts` e componentes da gaveta
- `app/src/routes/backlog/**` (nova rota `RotaBacklog.tsx`)
- `app/src/entities/backlog/**` (novo: tipos, `ItemBacklog.ts`, `BacklogService.ts`, hooks)
- `app/src/features/quadro-backlog/**` (novo: quadro, colunas de categoria, cartão, formulário de adição rápida, seções recolhíveis)
- `app/spec/e2e/suporte/Backlog.ts` (novo page object)
- `app/spec/e2e/backlog-quadro.spec.ts` (novo spec E2E)

## A regra

1. **Navegação e Rota:**
   - Adicionar `{ path: "backlog", Component: RotaBacklog }` como rota filha de `RotaCasca` em `router.tsx`.
   - Em `_destinosDaGaveta.ts`: adicionar `"backlog"` ao tipo `Tela`. Inserir o link "Backlog" logo abaixo de "Agenda" e antes de "Análise", com ícone representativo (e.g., `Kanban` ou `LayoutList` do Lucide).
   - Cabeçalho: quando a tela ativa for `"backlog"`, o cabeçalho desenha apenas o título "Backlog" no `h1`, sem seletor de data/visão e sem o badge de produtividade (comportamento análogo ao da tela de Categorias).

2. **O Quadro e Colunas de Categoria:**
   - O quadro consome `GET /backlog` e renderiza lado a lado as colunas de categorias ativas na ordem da árvore.
   - Cada coluna possui cabeçalho com:
     - Indicador visual da cor da categoria (barra superior ou bolinha colorida correspondente à paleta da categoria).
     - Nome da categoria.
     - Subtítulo com contagem e pontos: "N itens · P pts" (calculados pela API).
   - Quando as colunas ultrapassam a largura visível da tela, o quadro possui rolagem horizontal independente (`overflow-x-auto`), mantendo a casca fixa sem rolagem na página inteira.

3. **Criação Rápida de Item:**
   - No final da lista de cada coluna, há o botão "+ Adicionar um item".
   - Ao clicar, abre um campo de texto inline para digitação do título do item.
   - Pressionar Enter ou clicar em "Adicionar" envia `POST /backlog/itens` com o título digitado, peso padrão 5 e o `categoriaId` da coluna. O item novo aparece imediatamente no fim da lista daquela coluna.
   - Pressionar Esc ou clicar fora cancela e recolhe o campo sem criar.

4. **O Cartão do Item:**
   - Exibe o título do item.
   - Se pertencer a uma subcategoria, exibe uma tag discreta com o nome da subcategoria.
   - Distintivo do peso (ex.: "5 pts").
   - Tempo de espera relativo: calculado a partir de `criadoEm` (ex.: "há 3 dias", "hoje", "há 1 mês").
   - Distintivo de status de agenda:
     - Se agendado: data da tarefa ligada (ex.: "qui, 31/10" ou "qui, 31/10 · 14:00").
     - Se atrasado: "Atrasado desde seg, 26/10" com destaque visual.
     - Se sem agenda: vazio, ou se houve tentativa anterior marcada como Não fiz, "Não fiz em...".

5. **Seções Recolhíveis de Concluídos e Descartados:**
   - No rodapé de cada coluna, abaixo do botão de adicionar, constam botões recolhidos:
     - "Concluídos (N)" (onde N é o total de itens concluídos daquela categoria).
     - "Descartados (M)" (onde M é o total de itens descartados).
   - Clicar em uma dessas seções expande a listagem dos respectivos cartões (apresentados com estilo esmaecido/riscado). Clicar novamente recolhe.

## Cenários mínimos de teste (Playwright E2E)

1. Abrir a gaveta, clicar em "Backlog" e verificar a navegação para `/backlog` com título correto no cabeçalho.
2. Conferir que as colunas de categorias ativas são exibidas na ordem esperada, com as cores correspondentes e contadores corretos.
3. Adicionar um novo item pelo botão "+ Adicionar um item", confirmar persistência e atualização imediata do contador da coluna.
4. Conferir a exibição correta dos elementos do cartão: título, peso, etiqueta de subcategoria e tempo de espera.
5. Expandir a seção "Concluídos" e verificar que os itens concluídos são exibidos devidamente formatados.
6. Garantir que a página principal não sofre rolagem horizontal indesejada (`semRolagemHorizontal`).

## Não faça

- Não implemente o diálogo completo de edição/agendamento nesta fase (o clique no cartão será tratado na fase 49).
- Não implemente o arraste de cartões nesta fase (fica para as fases 50 e 51).
- Não quebre a visualização do layout largo (>= 1024 px).

