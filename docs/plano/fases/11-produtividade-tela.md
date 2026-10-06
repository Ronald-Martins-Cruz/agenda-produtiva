# Fase 11 — Produtividade na tela 🖼️

- **Depende de:** 06, 10 · **Prints:** `escuro-semana`, `claro-semana`,
  `escuro-barra-lateral` (para o estilo; o Google não tem este painel)
- **Orçamento:** ~130k · **Modelo:** sonnet
- **Entrega:** o percentual do período aparece no cabeçalho, o detalhe e a
  calculadora de período ficam no painel lateral, e cada dia até hoje mostra
  o seu %

## Objetivo

Pôr na tela o número que é a razão do projeto. Como o Google não tem nada
parecido, aqui não há print para copiar. O painel tem de **parecer que é do
Google**: mesma tipografia, mesmos cinzas, mesmo estilo de seção de
"Os meus calendários". O app não calcula nada: pede à API, mandando `hoje` do
navegador.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md`
- `docs/plano/handoffs/06-produtividade-api.md`
- `docs/plano/handoffs/08-login-casca.md`, `09-visoes-dia-semana.md` e
  `10-visao-mes.md`
- `docs/design.md` seção **4** (inteira)

## Você possui

A feature de produtividade (serviço, indicador do cabeçalho, painel lateral,
calculadora, % por dia), os encaixes nas grades das fases 09 e 10,
`app/spec/e2e/**`, `app/spec/prints/**`

## Tarefas

1. **Serviço:** `GET /produtividade` e `GET /produtividade/dias`, com `de` e
   `ate` do período (design §4.2: no mês, de 1 até o último dia) e `hoje` do
   navegador. Recarrega junto com o ponto único de recarregar da fase 09.
2. **Cabeçalho:** "78%" compacto ao lado do título; "—" sem nada que conte.
   O `title` (dica) diz "18 de 23 pontos".
3. **Painel "Produtividade"** na barra lateral:
   - título da seção no estilo de "Os meus calendários", recolhível como ele;
   - percentual, barra e "18 de 23 pontos" do período exibido;
   - **calculadora:** campos "De" e "Até" (seletor de data no estilo do
     minicalendário) e o resultado com a mesma regra;
   - `de > até` e período acima de `PERIODO_MAXIMO_DIAS` mostram um erro em
     texto, sem chamar a API.
4. **Por dia:** um % discreto no cabeçalho de cada coluna (Dia e Semana) e no
   canto de cada célula (Mês), vindo de `/produtividade/dias`. Dias futuros e
   dias sem nada que conte não mostram nada.
5. **E2E** com relógio fixo em terça, 06/10/2026, e a massa:
   - semana de 04 a 10/10 → 78% no cabeçalho e "18 de 23 pontos" no painel;
   - dia 06/10 → o % do dia;
   - outubro → o % do mês sem os dias vizinhos;
   - uma semana futura → "—";
   - calculadora de 01/09 a 06/10 → o valor esperado da massa;
   - `de > até` → erro;
   - na semana, só domingo a terça mostram %;
   - avançar o relógio para quarta e recarregar → quarta passa a contar.
6. **Prints** do cabeçalho com o indicador, do painel e das grades com o %
   por dia, nos dois temas. Compare com o estilo dos prints de referência.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.
- Nenhuma conta de produtividade no app: os números da tela são os da API.

## Fora de escopo

Atualizar depois de alterar pela tela (as fases 12 a 15 chamam o ponto
único).

## Handoff — registre

O ponto único de recarregar e quem o chama, como cada visão monta `de`, `ate`
e `hoje`, o page object do painel e as decisões de estilo tomadas sem print.
