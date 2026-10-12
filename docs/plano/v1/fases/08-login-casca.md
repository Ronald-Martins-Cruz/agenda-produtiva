# Fase 08 — Login e casca

- **Depende de:** 01 (o relógio; a sessão já vem do template, então
  independe das fases 02 a 07 e roda ao lado delas)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** você faz login e navega entre Dia, Semana e Mês, por qualquer
  data, numa casca com a cara do Google, nos dois temas

## Objetivo

A moldura que todas as telas seguintes preenchem: tokens de cor, fonte,
cabeçalho, barra lateral, rotas e sessão. É a fase que fixa o "parecer o
Google": cores, alturas, raios e espaçamentos próximos dos do Google Agenda,
sem fidelidade de pixel (não há prints de referência). Os tokens daqui valem
para todas as telas seguintes. As grades ficam vazias: elas são das fases 09
e 10.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `tailwind-design-system/SKILL.md`
  e, quando for adicionar componente, `shadcn/SKILL.md`
- `docs/plano/v1/handoffs/00-fundacao.md` e `01-riscos.md` (relógio)
- `docs/design.md` seções **5.1**, **5.2**, **6**, **7** e **9**

## Você possui

`app/src/**` (app, rotas, autenticação, casca, `shared/lib/data-civil`,
`shared/config/constantes.ts`, `index.css`), `app/package.json`
(dependências), `app/spec/e2e/**`, page objects, o `use` do projeto
`chromium` no `app/playwright.config.ts` (viewport, tarefa 8)

## Tarefas

1. **Tokens e fonte.** Cores dos dois temas próximas das do Google Agenda,
   como variáveis CSS no `index.css`, com `prefers-color-scheme`. A fonte é
   a Roboto (pacote `@fontsource`). Raios, sombras e alturas no mesmo
   espírito. Largura mínima de `LARGURA_MINIMA_PX`.
2. **`DataCivil` do app** em `shared/lib/`, com a mesma semântica da API
   (handoff 00): grade do mês (5 ou 6 semanas, começando no domingo), semana
   de uma data, somar dias e meses, e a data civil de hoje pelo relógio do
   navegador. Os textos (meses, dias da semana, títulos de período) saem do
   `Intl` em pt-BR, ajustados ao formato do Google.
3. **Sessão:**
   - tela `/login` (e-mail e senha, erro em texto, sem imitar o Google);
   - `GET /sessao` na entrada;
   - "Sair" no menu do avatar;
   - qualquer 401 durante o uso volta ao login, guardando a rota, e depois
     de entrar volta a ela.
4. **Rotas:** `/dia|semana|mes/:ano/:mes/:dia`. A raiz `/` leva à semana de
   hoje. Data inválida na URL leva a hoje na mesma visão.
5. **Cabeçalho:** ≡, ícone do lucide com "Agenda", "Hoje", ‹ ›, título do
   período ("outubro de 2026", "set. – out. de 2026", "6 de outubro de
   2026"), espaço reservado para a produtividade (fase 11), seletor Dia /
   Semana / Mês e avatar com a inicial do nome.
6. **Barra lateral:**
   - botão "Criar", visível e sem ação (a fase 12 liga);
   - minicalendário: navega de mês pelas setas próprias; clicar num dia vai a
     ele na visão atual; destaca hoje e o período exibido;
   - espaço do painel Produtividade (fase 11);
   - o ≡ recolhe e mostra a barra.
7. **Área principal:** um contêiner por visão, com o cabeçalho das colunas
   (dia da semana e número; hoje destacado) e o corpo vazio.
8. **E2E** com page objects e relógio fixo:
   - **suporte de relógio** *(emenda depois da fase 01)*: crie o
     `fixarRelogio(page, quando = AGORA)` e o `AGORA` (terça, 06/10/2026,
     10:00 −03:00) do handoff 01, seção B, ao lado dos page objects. Ele faz
     `clock.install` + `clock.pauseAt` e todo spec o chama **antes** do
     `goto`. Documente nele a consequência: com o relógio pausado,
     `setTimeout`, `setInterval` e `requestAnimationFrame` só andam com
     `page.clock.runFor`, inclusive nas bibliotecas. O clique fora de um
     popover ou diálogo do Radix só fecha depois de um `runFor(1)`, porque o
     Radix registra esse listener com `setTimeout(0)` (o Esc fecha sem
     isso);
   - **viewport 1440 × 900** no projeto `chromium` *(emenda depois da fase
     01)*: os specs de arraste da fase 01 e o "+N mais" da fase 10 contam
     com essa janela, e o `Desktop Chrome` dá 1280 × 720;
   - login certo e errado;
   - rota protegida sem sessão vai ao login e volta;
   - Hoje, ‹ › em cada visão, com o título esperado;
   - troca de visão mantém a data;
   - minicalendário;
   - voltar e avançar do navegador;
   - recolher a barra;
   - o tema segue o sistema: com `colorScheme` `dark` e `light`, a cor
     computada do fundo da casca é a do token de cada tema.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha de cada cenário registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. A API não regrediu (`pnpm -C api test`).
- Nenhuma marca do Google (logo, nome, Google Sans).

## Fora de escopo

Tarefas na grade (fases 09 e 10), produtividade (fase 11), criar (fase 12).

## Handoff — registre

Os tokens (nome → uso), o formato de cada título de período, a API do
`DataCivil` do app, as rotas, os page objects criados, como logar num spec e
como fixar e andar o relógio.
