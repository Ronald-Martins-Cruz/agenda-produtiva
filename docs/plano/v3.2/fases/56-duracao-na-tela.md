# Fase 56 — App: a duração na tela

- **Depende de:** 53 (roda ao lado da 55)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** com "Dia inteiro" marcado, o popover rápido, a página de edição
  e o Agendar do backlog mostram o campo **Duração**. A faixa "dia inteiro"
  mostra a duração depois do título, os detalhes também, e os textos do que
  fica fora das horas passam a falar das tarefas sem duração. No largo e no
  compacto.

## Objetivo

Levar à tela a duração da de dia inteiro que a fase 53 pôs na API (escopo
§1). O campo de duração nasce aqui, em `shared/ui`, porque a fase 58 o
reaproveita para o tempo realizado.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3.2/escopo.md` §1, §5 e §9 (decisões 1, 2, 18 e 19);
  `docs/plano/v3.2/decisoes.md` (o campo de duração em `shared/ui`, a linha
  dos detalhes, a massa)
- `docs/plano/v3.2/handoffs/53-api-duracao-dia-inteiro.md` (o
  `duracaoMinutos`, ir e voltar da faixa, o `diaInteiro`)
- `docs/plano/v2/handoffs/25-termino-tela.md` (o par Início e Término, o
  "Dia inteiro"); `docs/plano/v2.1/handoffs/36-carga-tela.md` (os textos da
  carga); `docs/plano/v3/handoffs/42-janelas-compactas.md` (as folhas)
- `docs/design.md` §2, §4.3, §5.3, §5.5, §5.6, §5.7, §5.8, §5.11 e §5.13
- O código: `app/src/features/criar-tarefa/**`, `app/src/features/editar-tarefa/**`,
  `app/src/features/detalhes-item-backlog/**` (o Agendar),
  `app/src/features/detalhes-tarefa/**`, `app/src/features/grade-horarios/ui/_FaixaDiaInteiro.tsx`
  e `_CelulaDiaInteiro.tsx`, `app/src/entities/tarefa/**`,
  `app/src/entities/ocorrencia/**`, `app/src/entities/produtividade/ui/_textosDaCarga.ts`,
  `app/src/features/analise/ui/_textosDaAnalise.ts`, `app/src/shared/lib/duracao.ts`,
  e os page objects `PopoverCriacao.ts`, `PaginaEdicao.ts`, `PopoverDetalhes.ts`,
  `GradeHorarios.ts` e `Backlog.ts`

## Você possui

- `app/src/shared/ui/CampoDuracao.tsx` (novo; o nome final é seu)
- `app/src/entities/tarefa/**`, `app/src/entities/ocorrencia/**` (o
  `duracaoMinutos` nos tipos e no serviço)
- `app/src/features/criar-tarefa/**`, `app/src/features/editar-tarefa/**`,
  `app/src/features/detalhes-item-backlog/**` (só o Agendar),
  `app/src/features/detalhes-tarefa/**` (só a linha da data)
- `app/src/features/grade-horarios/**` (só a faixa e a altura do bloco que
  anda vindo dela) *(Emenda depois da fase 53.)*
- `app/src/shared/config/constantes.ts` (só o `DURACAO_MAXIMA_MINUTOS`)
  *(Emenda depois da fase 53.)*
- `app/src/entities/produtividade/ui/_textosDaCarga.ts` e
  `app/src/features/analise/ui/_textosDaAnalise.ts` (os textos do "fora")
- `app/spec/e2e/duracao-dia-inteiro.spec.ts` (novo) e os specs que os textos
  mudam; os page objects que precisar
- `docs/design.md` §2, §4.3, §5.3, §5.5, §5.6, §5.7, §5.11 e §5.13 (a parte da
  tela); §5.8 e §9 (o bloco que anda vindo da faixa e o `DURACAO_MAXIMA_MINUTOS`
  no app) *(Emenda depois da fase 53.)*
- `docs/plano/v3.2/handoffs/56-duracao-na-tela.md`

## A regra

1. **O campo de duração** (`shared/ui`): duas caixas numéricas, horas e
   minutos, que aceitam de 1 min a 23 h 59 (`decisoes.md`), com o rótulo que
   quem o usa der. Vazio é um valor válido quando quem o usa permite.
2. **Na criação e na edição:** com "Dia inteiro" marcado, no lugar do Início e
   do Término, o campo **Duração**, vazio na tarefa nova. Mandar
   `duracaoMinutos` no `POST` e no `PATCH`; na edição, só quando mudou, como a
   categoria (design §5.7). Mudar só a duração conta como mudança (pergunta se
   descarta; numa repetida, oferece os três escopos, como o término).
3. **Marcar e desmarcar "Dia inteiro" leva a duração** (escopo §1): marcar
   numa tarefa de 14:00 a 16:30 preenche a Duração com 2 h 30; desmarcar uma
   de dia inteiro com 2 h 30 põe o término no início mais 2 h 30 (sem duração,
   1 h, como hoje). O que vai para a API segue a fase 53.
4. **O Agendar do backlog** (§5.13) ganha a Duração com "Dia inteiro", como o
   popover rápido.
5. **A faixa "dia inteiro":** a de dia inteiro com duração mostra
   "Estudar · 2 h", no formato do `shared/lib/duracao.ts` ("2 h 30",
   "45 min"). No compacto, a Semana corta o texto pela largura, como hoje.
6. **Os detalhes** (§5.6): a linha da data da de dia inteiro com duração é
   "terça-feira, 6 de outubro · 2 h" (`decisoes.md`); sem duração, só a data,
   como hoje.
7. **O "fora" das horas:** nos textos da carga (§4.3) e da Análise em Horas
   (§5.11), "(2 de dia inteiro fora)" passa a dizer que são as sem duração
   (por exemplo, "(2 sem duração fora)"), e "Só tarefas com horário" passa a
   "Só tarefas com duração". O número vem do `diaInteiro` da API, que já conta
   só as sem duração. Atualize os specs que conferem esses textos.
8. **O arraste** não muda na tela: a API mantém a duração (fase 53). Confira
   num cenário que a tarefa levada à faixa mostra a duração.
   *(Emenda depois da fase 53.)* A exceção é o bloco que anda vindo da faixa:
   ele tem a altura da duração guardada (a de 2 h 30 anda com 2 h 30), e
   `DURACAO_PADRAO_MINUTOS` só na que não tem duração, para o solto não
   mudar de tamanho quando a API responde (design §5.8). O cenário "da faixa
   para a grade a tarefa volta com a duração que tinha", de
   `arrastar-tarefa.spec.ts`, ainda confere o bloco que anda com 1 h: passe-o
   a conferir 2 h 30, e o §5.8 e a linha do `DURACAO_PADRAO_MINUTOS` no §9
   passam a dizer isso.
9. **O que vai para a API na edição** *(Emenda depois da fase 53)*: o
   `edicao.ts` manda só os campos que mudaram. Numa série das 09:00 às 10:00
   com uma ocorrência levada à faixa em "Esta tarefa", mudar só a Duração
   dela e escolher "Todas" mandaria só `{ duracaoMinutos }`; a hora viria da
   série, e a API responde 422. Sempre que `hora`, `horaFim` ou
   `duracaoMinutos` mudar, mande os três juntos (`hora: null` e `horaFim:
   null` com a duração), como a fase 25 fez com `hora` e `horaFim`. Cubra
   isso num cenário.
10. **O limite do campo** *(Emenda depois da fase 53)*: o 23 h 59 é o
    `DURACAO_MAXIMA_MINUTOS` (1439), que a fase 53 pôs na API e no design §9;
    o app o repete no `constantes.ts`, e a 58 o reaproveita.

## Cenários mínimos de teste (Playwright E2E)

Crie os dados no próprio spec, pela tela ou pela API, com `restaurarMassa()`
antes de cada cenário e depois do arquivo, sem mexer na massa compartilhada
(`decisoes.md`).

1. Criar pelo popover rápido uma de dia inteiro com 2 h: a faixa mostra
   "· 2 h", e a carga do dia soma as 2 h.
2. Editar a duração na página de edição; numa repetida, o diálogo de escopo.
3. Na edição, marcar "Dia inteiro" numa de 14:00 a 16:30 (Duração 2 h 30) e
   desmarcar de novo (o término volta a 16:30).
4. Arrastar um bloco para a faixa: a faixa mostra a duração.
5. Os detalhes da de dia inteiro com duração.
6. O Agendar do backlog com "Dia inteiro" e duração.
7. No celular (`test.use(CELULAR)`): o campo na folha da criação, sem rolagem
   horizontal.

## Não faça

- Não calcule nada que a API dá: a carga e a Análise continuam vindo dela.
- Não mexa no tempo realizado (é da 58), além de deixar o campo pronto para
  ele.
- Não acrescente linhas à massa compartilhada (`api/sql/teste/`).
