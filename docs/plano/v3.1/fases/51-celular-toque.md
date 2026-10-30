# Fase 51 — O Backlog no celular: compacto e toque longo

- **Depende de:** 49, 50
- **Orçamento:** ~170k · **Modelo:** opus
- **Entrega:** a tela do Backlog no layout compacto (< 1024 px): colunas dispostas lado a lado ocupando quase a totalidade da largura da tela, com rolagem horizontal que ancora no início de cada lista (`scroll-snap-type`), sem transbordo na página. Abertura dos detalhes, do formulário de agendamento e de confirmações como folhas pela base da tela (`Sheet`). Arraste de cartões via toque longo (`TOQUE_LONGO_MS` = 500 ms) com rolagem automática horizontal do quadro nas bordas da tela e vertical dentro da lista.

## Objetivo

Tornar a tela de Backlog completamente utilizável em celulares e dispositivos compactos pelo toque, estendendo a experiência e as convenções que a v3 consolidou para a Agenda (layout compacto, folhas pela base, toque longo para arraste e rolagem automática por proximidade).

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md`, `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.1/escopo.md` §6 e §10 (decisões 11, 13);
  `docs/plano/v3.1/decisoes.md` (toque longo, rolagem automática e folhas)
- `docs/plano/v3/handoffs/39-casca-compacta.md` (`useLayoutCompacto` e `Sheet`);
  `41-grade-compacta.md` (rolagem horizontal e medidas compactas);
  `42-janelas-compactas.md` (as folhas pela base e popovers);
  `44-arrastar-toque.md` (a mecânica do toque longo e rolagem automática nas bordas)
- `docs/plano/v3.1/handoffs/50-arrastar-desktop.md` ("Para a 51 (toque)": onde o toque entra no motor do arraste do mouse) *(Emenda depois da fase 50.)*
- `docs/design.md` §5 (abertura), §5.5, §5.8 e §9
- O código: `app/src/features/quadro-backlog/**`, `app/src/features/detalhes-item-backlog/**`,
  `app/src/features/mover-tarefa/ui/_pressao.ts`, `app/spec/e2e/suporte/celular.ts`,
  `app/spec/e2e/suporte/painel.ts`

## Você possui

- `app/src/features/quadro-backlog/ui/**` (adaptação responsiva com variantes `largo:` e `max-largo:`)
- `app/src/features/detalhes-item-backlog/ui/**` (uso de `Sheet` no layout compacto através de `useLayoutCompacto`)
- `app/src/features/quadro-backlog/ui/_useArrasteToqueCartao.ts` (integração com toque longo e rolagem automática)
- `app/spec/e2e/suporte/Backlog.ts`
- `app/spec/e2e/backlog-celular.spec.ts` (novo spec E2E executado com `test.use(CELULAR)`)

## A regra

1. **Layout Compacto do Quadro (< 1024 px):**
   - As colunas de categoria ficam dispostas lado a lado em um contêiner com rolagem horizontal livre.
   - Cada coluna possui largura quase igual à largura da viewport (ex.: `calc(100vw - 48px)` ou `w-[88vw]`, mínimo de 300 px), garantindo visualização confortável de uma lista por vez com vislumbre da próxima.
   - O contêiner utiliza `scroll-snap-type: x mandatory`, com `scroll-snap-align: start` em cada coluna, fazendo a rolagem parar perfeitamente alinhada na coluna em foco.
   - A página principal não sofre rolagem horizontal: somente o contêiner do quadro rola (`semRolagemHorizontalNoPainel`).

2. **Folhas pela Base (`Sheet`):**
   - O clique/toque simples em um cartão no compacto abre os detalhes como uma folha que sobe pela base da tela (`Sheet` lateral `"bottom"` com altura de até 90vh e rolagem interna).
   - O formulário de Agendar e diálogos de confirmação de exclusão abrem como folhas sobrepostas ou transições internas dentro da folha de detalhes.

3. **Toque Longo para Arraste:**
   - Em eventos de toque (`pointerType === "touch"`):
     - Um toque curto (solto antes de 500 ms) ou um dedo que deslize antes de 500 ms não inicia o arraste; é interpretado como rolagem convencional da lista vertical.
     - Segurar o dedo parado no cartão por 500 ms (`TOQUE_LONGO_MS`) dispara a vibração/feedback visual de arraste, armando o fantasma do cartão.
     - Uma vez armado o arraste, o gesto previne a rolagem padrão da página (`touch-action: none` / `preventDefault`).

4. **Rolagem Automática nas Bordas:**
   - Ao mover o cartão arrastado para a proximidade das bordas laterais da tela (faixa de ~40 px das margens esquerda ou direita), o contêiner do quadro rola suavemente na horizontal, trazendo a coluna vizinha para o campo de visão.
   - Ao mover para próximo do topo ou base da tela, a coluna rola verticalmente.
   - Soltar o dedo na nova posição ou nova coluna conclui o arraste com a reordenação / troca de categoria (idêntico ao desktop).
   - **A rolagem horizontal das bordas vale também para o arraste do mouse da fase 50**, no largo, perto das bordas laterais do quadro (o `section` "Quadro do backlog", e não da tela, porque a gaveta ocupa a esquerda). Sem ela, a 1440 px com a gaveta aberta, a lista fora da vista fica quase inalcançável no arraste: a roda vertical comum não rola o quadro, só Shift+roda. O arraste do mouse fica como a 50 o deixou; só a rolagem das bordas passa a acompanhá-lo. *(Emenda depois da fase 50.)*

## Cenários mínimos de teste (Playwright E2E emulado no Pixel 7)

1. Abrir `/backlog` no Pixel 7 e conferir que a primeira categoria aparece em destaque, com rolagem horizontal possível e sem transbordo do documento (`semRolagemHorizontalNoPainel`).
2. Rolar horizontalmente até a segunda coluna e verificar o alinhamento com `scroll-snap`.
3. Toque simples em um cartão abre os detalhes como folha pela base (`Sheet`), permitindo salvar alterações e fechar deslizando ou tocando fora.
4. Tocar e segurar por 500 ms arma o arraste; deslizar para baixo e soltar reordena o cartão na coluna.
5. Tocar e segurar, mover para a borda lateral direita até a coluna vizinha aparecer, e soltar nela, conferindo a troca de categoria no dispositivo móvel.
6. No largo (1440 px, gaveta aberta), arrastar com o mouse um cartão de Carreira até a borda direita do quadro, esperar a lista Saúde entrar na vista e soltar nela, conferindo a troca de categoria. *(Emenda depois da fase 50.)*

## Não faça

- Não adicione gestos adicionais complexos além do toque longo (mantendo a decisão 9 da v3 e 18 da v2).
- Não modifique as regras do mouse ou desktop que foram implementadas na fase 50, além de ligar a elas a rolagem das bordas (regra 4).

