# Handoff 17: Virada do dia com a agenda aberta

Estado: **completa**. Na vaga 1: `pnpm -C api check:static` (0 achados) e `pnpm -C api test` (544) passam, e a
API não mudou. `pnpm -C app typecheck`, `typecheck:e2e` e `lint` também passam (0 erros; os 3 avisos de
antes, nos arquivos vendorizados do shadcn). `pnpm -C app test:e2e` passou com **167** testes, contando o
setup, seis deles do spec novo. Depois da revisão, o spec ganhou um sétimo cenário (os detalhes na virada do
ano) e `hoje()` saiu da lib. Nessa rodada, rodei `typecheck`, `typecheck:e2e`, `lint`, `api check:static` e o
spec novo sozinho (7 testes, verdes). As suítes completas ficaram para o subcoordenador.

## O que ficou pronto

Com a agenda aberta, o "hoje" muda sozinho na virada do dia, à meia-noite ou quando a máquina volta da
suspensão. Isso leva até um minuto, ou acontece na hora em que a página volta a ficar visível. Mudam o
destaque (colunas, minicalendário, Mês, seletor da calculadora), a produtividade (indicador, painel, % por
dia, calculadora) e o "Hoje". A URL e as ocorrências ficam como estão. A linha da hora e o "hoje" da rota
vêm agora do mesmo relógio e mudam no mesmo render.

## Contratos para a próxima fase

### O relógio da tela: `@/shared/hooks`

- **`useHoje(): DataCivil`**: o "hoje" do navegador, que muda sozinho. Quem usa só desenha de novo quando a
  **data** muda. É o que a v2 usa na Análise: passe o valor para a consulta, como a rota faz com a
  produtividade.
- **`useAgora(): Agora`** (`{ data, minutos }`): a mesma fonte, com o minuto. Quem usa desenha de novo a cada
  minuto (a linha da hora).
- **Onde mora:** `app/src/shared/hooks/useAgora.ts` (os dois hooks) e `_relogio.ts` (privado). É um store de
  módulo para o `useSyncExternalStore`: `assinarRelogio(ouvinte)` e `lerRelogio()`.
- **Cadência:** `CADENCIA_RELOGIO_MS = 60_000`, em `shared/config/constantes.ts` e no design §9. A tela
  inteira tem **um** `setInterval` e **um** ouvinte de `visibilitychange`. O primeiro que assina os liga (e
  relê o relógio), e o último que sai os desliga. Trocar de visão remonta a grade, mas a rota continua
  assinando, e por isso o timer não reinicia.
- **Aviso só quando o minuto muda** (a data ou o minuto). Todos os assinantes recebem o mesmo valor na mesma
  notificação: a linha e o destaque mudam juntos.
- **`visibilitychange`:** com `document.visibilityState === "visible"`, relê o relógio na hora, sem esperar a
  cadência. Ao ficar escondida, não faz nada.
- **Sem ninguém assinando,** `lerRelogio()` lê o relógio direto. Quem volta à agenda depois de um tempo na
  página de edição já começa no minuto certo, sem um render com o dia velho.
- **Com alguém assinando, vale o valor guardado.** Quem monta entre a virada e o próximo tique (um popover,
  uma troca de visão) recebe o dia guardado, com até um minuto de atraso. Isso fica dentro do "em até um
  minuto" e mantém todos os assinantes no mesmo valor.
- `agora()` (`DataCivil.ts`) continua sendo o único `new Date()` do app. O relógio chama só ele. Na tela, o
  hoje vem de `useHoje()`, e não de `agora().data` lido no render (é o que o comentário do topo do
  `DataCivil.ts` diz agora).

### Quem usa

- `RotaAgenda`: `useHoje()` no lugar de `hoje()`. O valor segue pelo mesmo caminho de antes: a casca (o
  "Hoje", o minicalendário, as colunas), a grade mensal (célula e popover do "+N mais"), o
  `ProvedorProdutividadeDaRota` e o `PopoverDetalhes`.
- O número do dia no popover do "+N mais" (`features/grade-mensal/ui/_PopoverDia.tsx`) recebe o hoje como a
  célula, mas marca hoje **só pela classe `bg-hoje`**, sem `aria-current`. Por isso não há E2E dele.
- `RotaRaiz` (`/`): `useHoje()`. A rota sem data (`/semana`) usa o hoje da `RotaAgenda`.
- `GradeHorarios`: `useAgora()` de `@/shared/hooks`. O `features/grade-horarios/ui/_useAgora.ts` saiu.
- Continuam lendo `agora()` na hora, porque é uma leitura de momento e não um "hoje" que precisa mudar: o
  `useRolagemInicial`, o `useCriacao` (a próxima hora cheia) e a página de edição (o início padrão).
- **`hoje()` saiu de `@/shared/lib/data-civil`** (de `DataCivil.ts` e do `index.ts`), por decisão do
  subcoordenador na revisão. Ela ficou sem chamador, e quem a chamasse na tela ficaria no dia de ontem depois
  da meia-noite. Ninguém em `app/src` nem em `app/spec` a usava.

### Como a produtividade reconsulta

Não precisou de mudança. O `ProvedorProdutividade` já tinha `hoje` nas dependências e na chave das duas cargas
(`${de}/${ate}/${hoje}`), e o `_useResultadoPersonalizado` da calculadora também. Com o hoje novo, as três
consultas (`/produtividade`, `/produtividade/dias` e a da calculadora, se houver período) saem de novo. Até a
resposta chegar, o indicador fica vazio e os % por dia somem, como numa navegação (a chave mudou). As
ocorrências não são buscadas de novo, porque o `ProvedorOcorrencias` depende só de `de` e `ate`, que vêm da
URL. O E2E confere que nenhum `/ocorrencias` sai depois da virada.

### Suporte dos specs (`app/spec/e2e/suporte/`)

- `GradeHorarios.linhaDaHoraEm(dia)`: a linha da hora dentro da coluna de um dia.
- `Produtividade.hojeNoSeletor()`: o dia com `aria-current="date"` no seletor de data aberto.
- `visibilidade.ts`: `mudarVisibilidade(page, "hidden" | "visible")` fixa `document.visibilityState` e
  `document.hidden` e dispara `visibilitychange`. O Playwright não tem um comando para isso.
- `relogio.ts`: só o comentário. Sem recarregar, `page.clock.runFor(60_000)` leva a virada do dia à tela.

### "A máquina dormiu" no Playwright

São dois testes, porque são dois mecanismos:

- **`page.clock.fastForward(10 h)`** pula o relógio de uma vez e dispara **uma vez só** os timers vencidos
  (é o "fechar a tampa" da documentação). O `setInterval` do relógio dispara uma vez, já com o `Date` no
  destino (quinta, 08:00), e a tela acompanha.
- **`page.clock.setSystemTime(quinta 08:00)`** muda o relógio **sem disparar timer nenhum**, como a aba
  escondida cujo timer o navegador segurou. Com o relógio parado, nenhum timer anda enquanto o `expect`
  espera. Por isso, só o `visibilitychange` (simulado por `mudarVisibilidade`) explica a tela mudar sem
  `runFor`.

## TDD (etapa vermelha por cenário, contra o código de antes)

Spec `app/spec/e2e/virada-do-dia.spec.ts`. Antes da implementação, os seis primeiros falharam numa asserção
sobre o dia anterior, nunca por timeout de infraestrutura. As asserções de antes da virada passaram, e com
isso o relógio, a massa e os números ficaram conferidos. O sétimo veio na revisão, já com a implementação
pronta, e por isso a etapa vermelha dele foi com a rota de volta ao código de antes (última linha).

| Cenário | Asserção que falhou | Por quê |
|---|---|---|
| meia-noite no meio da semana (qua 07/10 23:59:30) | `colunaDeHoje` com o nome da quinta: recebeu "quarta-feira, 7 de outubro de 2026" | a rota lia `hoje()` só ao desenhar. A linha da hora já tinha ido para a quinta, porque tinha relógio próprio |
| meia-noite que vira a semana (sáb 10/10 23:59:30) | `colunaDeHoje` com contagem 0: recebeu 1 (o sábado) | o mesmo |
| Mês e minicalendário | `celulaDeHoje` com o nome da quinta: recebeu a quarta | o mesmo |
| a máquina dormiu (`fastForward` de 10 h) | `colunaDeHoje` com o nome da quinta: recebeu a quarta | o mesmo |
| a máquina dormiu (volta a ficar visível) | `colunaDeHoje` com o nome da quinta: recebeu a quarta | o mesmo, e ninguém escutava `visibilitychange` |
| calculadora (04 a 10/10) | `resultado` "54%": recebeu "78%" | a calculadora consulta com o `hoje` do provedor, que não mudava |
| detalhes na virada do ano (31/12/2026 23:59:30, detalhes da "A" abertos) | `texto("domingo, 4 de outubro de 2026")` visível: não achou. O diálogo continuava aberto, sem o ano | com a rota de volta a `hoje()` lido no render, o `PopoverDetalhes` continuava com hoje em 2026 |

Também quebrei o código de propósito, depois de verde, para ver cada guarda falhar sozinha:

- **Sem o ouvinte de `visibilitychange`:** só o teste "volta a ficar visível" falhou (recebeu a quarta).
- **Sem o `setInterval`:** falharam os cinco cenários que dependem do minuto. O "volta a ficar visível"
  passou.
- **`ProvedorOcorrencias` com `key={dataDeHoje}` (recarrega na virada):** o "meio da semana" falhou em
  `expect(ocorrencias).toEqual([])`, com duas chamadas a `/ocorrencias?de=2026-10-04&ate=2026-10-10`.
- **`hoje` congelado no `ProvedorProdutividadeDaRota`:** o destaque passou, e falharam o indicador "54%"
  (recebeu "78%"), o "0%" da quinta no Mês e o resultado "54%" da calculadora.

## Decisões que o contrato não fechava

- **Um store de módulo (`useSyncExternalStore`) e não um estado por componente.** Com um `useAgora` em cada
  componente, a rota e a grade teriam um timer cada, montados em momentos diferentes (a grade remonta a cada
  troca de visão). Na virada, a linha e o destaque poderiam mudar com até um minuto de distância. Com o
  store, a fonte é uma só e a notificação também.
- **`useHoje` separado do `useAgora`.** A rota só precisa da data. Com `useAgora`, a `RotaAgenda` inteira
  (casca, grades, provedores) desenharia de novo a cada minuto. O `useHoje` devolve uma string, e o React só
  desenha de novo quando ela muda.
- **A cadência foi para `constantes.ts` e para o design §9**, e não ficou local, por causa da restrição 6 (é
  ela que faz o "em até um minuto"). O contrato permitia as duas.
- **`RotaRaiz` também usa `useHoje`**, para "um relógio só". Na prática, ela só é desenhada num carregamento
  ou num redirecionamento, e aí o store, sem assinantes, lê o relógio na hora.
- **O minuto do aviso é o do relógio, e não um timer alinhado ao minuto cheio.** O timer anda de 60 em 60 s a
  partir de quando a primeira tela assinou, como a linha da hora fazia (fase 09). A virada chega em até um
  minuto, que é o que o design pede.

## Desvios do contrato

- **"A máquina dormiu" virou dois testes**, pelos dois mecanismos acima. O contrato o descrevia como um
  cenário só.
- **Os detalhes ganharam um cenário próprio na revisão.** A primeira versão deste handoff dizia que a massa
  não servia, e estava errado. O `textoDaData` (`features/detalhes-tarefa/ui/_textos.ts`) põe o ano em
  qualquer tarefa de 2026 quando o hoje é de 2027. O cenário fixa o relógio em 31/12/2026 23:59:30, abre a
  `/semana/2026/10/7` e os detalhes da "A" ("domingo, 4 de outubro"). Depois de `runFor(60_000)`, os detalhes
  **continuam abertos e desenham de novo** com "domingo, 4 de outubro de 2026", sem precisar reabrir.
- **Sem E2E para a raiz `/` e a rota sem data.** O contrato não os põe na lista do E2E (tarefa 4). Os dois só
  se alcançam por carregamento, e um carregamento lê o relógio de qualquer jeito. Os dois usam o mesmo
  `useHoje()`.
- **O número do dia no popover do "+N mais" não tem E2E.** Ele recebe o hoje como a célula, mas o destaque
  em `_PopoverDia.tsx` é só a classe `bg-hoje`, sem `aria-current` nem outro sinal acessível.

## Arquivos fora do "Você possui"

- `app/src/shared/config/constantes.ts`: `+CADENCIA_RELOGIO_MS`.
- `docs/design.md` §9: uma linha nova para `CADENCIA_RELOGIO_MS` (o contrato pede isso, se a constante for
  para `constantes.ts`). O §4.3, que é desta fase, também mudou.
- `app/src/features/grade-horarios/ui/GradeHorarios.tsx`: só o import do `useAgora`, que passou a vir de
  `@/shared/hooks`.
- `app/src/features/grade-horarios/README.md`: a linha do segmento `ui/`, que citava o `useAgora` local.
- `app/src/shared/lib/data-civil/DataCivil.ts`: saiu `hoje()`, e o comentário do topo foi corrigido (o único
  `Date` dali é o de `agora()`; na tela, o hoje vem de `useHoje()`). O `index.ts` da mesma pasta deixou de
  reexportar `hoje`. Foi na revisão, por decisão do subcoordenador.

O `_ProvedorProdutividadeDaRota.tsx` e o `ProvedorProdutividade.tsx` **não mudaram**, porque já reconsultavam
com o `hoje` novo.

## Pendente

Nada da fase.

## Números

- Spec novo: 7 testes depois da revisão (eram 6, em cerca de 18 s sozinho).
- Suíte E2E completa, antes da revisão: 167 testes, contando o setup. Levou 9,7 min na primeira rodada e
  7,9 min na segunda, nesta vaga, com a outra vaga rodando. Com o cenário novo, devem ser 168.

## Surpresas

- **O `pnpm -C app test:e2e` completo passou de 10 min** e estourou o tempo máximo de um comando em primeiro
  plano. Rodei em segundo plano.
- **A primeira rodada completa teve uma falha intermitente** em `editar-data-serie.spec.ts:213`: página de
  login em branco, sem snapshot e com timeout no `fill` do e-mail. É o padrão já conhecido (troca de rede com
  a outra vaga rodando). Não investiguei. O spec sozinho passou, e a segunda rodada completa também.
- **O `check:static` saiu uma vez com código 2** pelo `PermissionError` do Semgrep em
  `~/.semgrep/settings.yml`. Rodei de novo e passou, com 0 achados.
- **O `fastForward` dispara o `setInterval` com o `Date` já no destino.** Por isso, o cenário do salto de
  10 h passa só com o timer, sem o `visibilitychange`, e foi preciso o `setSystemTime` para provar o
  `visibilitychange` sozinho.
