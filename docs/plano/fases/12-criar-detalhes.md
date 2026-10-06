# Fase 12 — Criar, ver, concluir e excluir 🖼️

- **Depende de:** 11 · **Prints:** `escuro-criar-rapido`, `escuro-detalhes`,
  `escuro-detalhes-concluida`, `escuro-escopo`
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** você cria uma tarefa clicando na grade ou em "Criar", abre os
  detalhes dela, conclui, desmarca e exclui, e a grade e a produtividade
  acompanham na hora

## Objetivo

Os dois popovers que mais se usam no Google, e o diálogo de escopo que as
fases 13 e 14 reaproveitam. O popover rápido tem o **peso**, que o Google não
tem. Ele precisa caber no layout sem parecer remendo.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `shadcn/SKILL.md` (popover e dialog)
- `docs/plano/handoffs/02-tarefas-avulsas.md`, `04-repetidas-basico.md` e
  `07-desfazer-api.md` (rotas e respostas)
- `docs/plano/handoffs/09-visoes-dia-semana.md`, `10-visao-mes.md` e
  `11-produtividade-tela.md` (ponto único de recarregar)
- `docs/design.md` seções **2**, **3.1**, **5.5** e **5.6**
- os prints listados no topo

## Você possui

As features de criar tarefa, detalhes, concluir e excluir, o diálogo de
escopo, `descreverRepeticao` (texto de uma repetição) em
`entities/tarefa`, os encaixes nas grades e no botão Criar,
`app/spec/e2e/**`, `app/spec/prints/**`

## Tarefas

1. **Popover rápido de criação:**
   - abre ao clicar num horário vazio (Dia e Semana; a hora é a do trecho
     clicado, com a granularidade do Google), num dia (Mês, sem hora) ou em
     "Criar" (o próximo horário cheio de hoje, como o Google);
   - campos: título (foco ao abrir), data, hora ou "dia inteiro", peso (1 a
     10, padrão `PESO_PADRAO`) e descrição;
   - "Salvar" com título vazio fica desabilitado; Esc e clique fora
     descartam;
   - o bloco fantasma aparece na grade enquanto o popover está aberto, como
     no Google.
2. **Popover de detalhes:**
   - título, data e hora no formato do Google, repetição em texto
     (`descreverRepeticao`, com os textos do design §3), peso e descrição;
   - ações: "Marcar como concluída" e "Marcar como não concluída", editar (vai
     à rota da página de edição, que a fase 13 implementa; até lá, a rota
     mostra um aviso simples), excluir e fechar.
3. **Excluir:** a avulsa sai direto. A repetida abre o **diálogo de escopo**
   ("Esta tarefa" / "Esta e as seguintes" / "Todas as tarefas", fiel ao
   `escuro-escopo`), um componente reaproveitável que devolve o escopo ou
   "cancelado".
4. **Depois de cada alteração,** chame o ponto único de recarregar: a grade e
   a produtividade se atualizam. Guarde o `alteracaoId` devolvido num ponto
   único também (a fase 15 o usa).
5. **E2E** com relógio fixo e a massa:
   - criar por cada entrada, conferindo dia, hora e peso no detalhe;
   - "dia inteiro" cai na faixa;
   - título vazio não salva;
   - concluir risca e a produtividade sobe; desmarcar desfaz;
   - excluir uma avulsa;
   - excluir uma ocorrência com cada escopo, com o resultado certo na grade;
   - cancelar o escopo não exclui.
6. **Prints** dos dois popovers (com e sem conclusão) e do diálogo de escopo,
   nos dois temas. Compare e corrija.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.
- Nenhuma regra de escopo no app: ele só pergunta e manda o escopo à API.

## Fora de escopo

A página de edição e a repetição (fase 13), o arraste (fase 14) e o aviso de
desfazer (fase 15).

## Handoff — registre

A API do diálogo de escopo e do `descreverRepeticao`, o ponto do
`alteracaoId`, os page objects dos popovers, a granularidade de clique
escolhida e as diferenças aceitas.
