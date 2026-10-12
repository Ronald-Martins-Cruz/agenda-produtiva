# Fase 13 — Página de edição e repetição

- **Depende de:** 05, 12
- **Orçamento:** ~170k · **Modelo:** opus
- **Entrega:** você cria e edita qualquer tarefa pela página completa,
  inclusive a repetição com atalhos e Personalizar, e salvar uma repetida
  pergunta o escopo

## Objetivo

A página "Mais opções" do Google, com o peso, e o mundo da repetição na tela.
Os atalhos dependem da data (dia da semana, ordinal no mês, se é a última) e
mudam quando a data muda: isso é apresentação e fica no app. O que a regra
significa é da API.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `shadcn/SKILL.md` (select, dialog, forms)
- `docs/plano/v1/handoffs/03-motor-repeticao.md` (formato da repetição) e
  `05-repetidas-escopos.md` (corpo do `PATCH` em cada caso)
- `docs/plano/v1/handoffs/12-criar-detalhes.md`
- `docs/design.md` seções **3** e **5.7**

## Você possui

As rotas `/tarefas/nova` e `/tarefas/:id/editar` (com `?data=` para a
ocorrência), a feature de edição, o seletor de repetição, o diálogo
Personalizar, o "Mais opções" do popover rápido, `app/spec/e2e/**`

## Tarefas

1. **Página de edição,** no molde da do Google:
   - título, data, hora ou "dia inteiro", repetição, peso e descrição;
   - "Salvar" e o "×" de fechar;
   - sair com mudança não salva pergunta, como o Google.
2. **Seletor de repetição:** os atalhos do design §3, calculados da data do
   formulário e refeitos quando ela muda ("na última" só quando cabe). O
   atalho que corresponde à repetição atual aparece selecionado. Uma
   repetição que não é atalho aparece como o texto dela.
3. **Diálogo "Repetição personalizada",** no molde do Google:
   - a cada *N* dias, semanas, meses ou anos;
   - os dias da semana;
   - no mês, "no dia 6" ou "na primeira terça" (ou "na última");
   - termina nunca, em uma data ou após *N* ocorrências;
   - os limites vêm das constantes.
4. **Salvar:**
   - avulsa: direto;
   - repetida: diálogo de escopo da fase 12, sem "Esta tarefa" quando a
     repetição ou a data de início mudou;
   - cancelar o escopo volta ao formulário sem salvar;
   - *(Emenda depois da fase 05.)* o `PATCH` leva só os campos que o
     usuário mudou. Em especial, `data` só quando ele mudou a data: a API
     mede o deslocamento da série a partir da `dataOriginal`, então mandar
     a data mostrada de uma ocorrência já movida com "esta" anda a série
     inteira. Uma `repeticao` igual à da série conta como não enviada, mas
     não a mande sem mudança. Sem mudança nenhuma, não salve: um `PATCH`
     vazio com "todas" ainda descarta as edições individuais (handoff 05);
   - depois de salvar, volta à visão de onde veio, na data da tarefa;
   - recarrega a grade e a produtividade.
5. **"Mais opções"** no popover rápido leva à página com o que já foi
   digitado.
6. **E2E:**
   - criar uma repetida por cada atalho e conferir as ocorrências nas grades
     (por exemplo, a mensal "última sexta" em outubro e novembro);
   - *(Emenda depois da fase 12.)* nessas repetidas, conferir também o
     texto da repetição no popover de detalhes (`descreverRepeticao`, da
     12), cobrindo o que a 12 deixou sem E2E: a anual, "A cada *N* …",
     "Todos os dias úteis (segunda a sexta-feira)", o ordinal no masculino
     ("Mensal no primeiro sábado"), "Mensal no dia *N*" e ", 1 vez";
   - Personalizar "a cada 2 semanas, seg e qua, termina após 5";
   - editar o título de uma ocorrência com cada escopo;
   - mudar a repetição só oferece dois escopos;
   - converter uma avulsa em diária e uma diária em avulsa;
   - mudar a data troca os textos dos atalhos;
   - sair sem salvar pergunta.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.
- Nenhuma expansão de repetição no app: as ocorrências dos testes vêm da
  grade, que vem da API.

## Fora de escopo

O arraste (fase 14) e o aviso de desfazer (fase 15). Editar não mostra
desfazer (design §5.9).

## Handoff — registre

A função de atalhos (entrada → saída, com os textos), o page object da
página e do Personalizar e o comportamento de "sair sem salvar".
