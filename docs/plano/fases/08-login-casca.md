# Fase 08 — Login e casca 🖼️

- **Depende de:** 01, 07 · **Prints:** `escuro-semana`, `claro-semana`,
  `escuro-barra-lateral`, `escuro-barra-recolhida`
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** você faz login e navega entre Dia, Semana e Mês, por qualquer
  data, numa casca com a cara do Google, nos dois temas

## Objetivo

A moldura que todas as telas seguintes preenchem: tokens de cor, fonte,
cabeçalho, barra lateral, rotas e sessão. É a fase que fixa o "parecer o
Google", com cores, alturas, raios e espaçamentos tirados dos prints. Errar
aqui contamina todas as outras. As grades ficam vazias: elas são das fases 09
e 10.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `tailwind-design-system/SKILL.md`
  e, quando for adicionar componente, `shadcn/SKILL.md`
- `docs/plano/handoffs/00-fundacao.md` e `01-riscos.md` (relógio e prints)
- `docs/design.md` seções **5.1**, **5.2**, **6**, **7** e **9**
- os prints listados no topo

## Você possui

`app/src/**` (app, rotas, autenticação, casca, `shared/lib/data-civil`,
`shared/config/constantes.ts`, `index.css`), `app/package.json`
(dependências), `app/spec/e2e/**`, `app/spec/prints/**`, page objects

## Tarefas

1. **Tokens e fonte.** Cores dos dois temas extraídas dos prints, como
   variáveis CSS no `index.css`, com `prefers-color-scheme`. A fonte é a
   Roboto (pacote `@fontsource`). Raios, sombras e alturas também vêm dos
   prints. Largura mínima de `LARGURA_MINIMA_PX`.
2. **`DataCivil` do app** em `shared/lib/`, com a mesma semântica da API
   (handoff 00): grade do mês (5 ou 6 semanas, começando no domingo), semana
   de uma data, somar dias e meses, e a data civil de hoje pelo relógio do
   navegador. Os textos (meses, dias da semana, títulos de período) saem do
   `Intl` em pt-BR, ajustados ao formato dos prints.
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
   - login certo e errado;
   - rota protegida sem sessão vai ao login e volta;
   - Hoje, ‹ › em cada visão, com o título esperado;
   - troca de visão mantém a data;
   - minicalendário;
   - voltar e avançar do navegador;
   - recolher a barra.
9. **Prints** (`spec/prints/`): casca nas três visões e barra recolhida, nos
   dois temas, e login. Compare com os de referência e corrija até ficar
   fiel. Registre no handoff o que ficou diferente e por quê.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha de cada cenário registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. A API não regrediu (`pnpm -C api test`).
- Comparados com os prints de referência, os do app têm a mesma estrutura,
  as mesmas cores de fundo, texto e destaque, a mesma fonte aparente e as
  mesmas alturas de cabeçalho e de barra, nos dois temas.
- Nenhuma marca do Google (logo, nome, Google Sans).

## Fora de escopo

Tarefas na grade (fases 09 e 10), produtividade (fase 11), criar (fase 12).

## Handoff — registre

Os tokens (nome → uso), o formato de cada título de período, a API do
`DataCivil` do app, as rotas, os page objects criados, como logar num spec, e
a lista do que ficou diferente dos prints.
