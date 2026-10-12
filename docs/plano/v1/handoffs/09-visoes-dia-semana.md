# Handoff 09: Visões Dia e Semana

Estado: **completa**. Os cinco comandos passam na vaga 3: api `check:static` (Semgrep com 0 achados) e
`test` (16 arquivos, 405 testes; a API não mudou, só a massa ganhou um arquivo), app `typecheck`,
`typecheck:e2e`, `lint` (0 erros; os 2 avisos de antes, nos vendorizados do shadcn) e `test:e2e` (39: os
28 de antes, 10 novos e o setup). O spec novo e o `area-principal.spec.ts` rodaram três vezes seguidas
(`--repeat-each=3`): 40 de 40. Esta versão inclui os três ajustes da revisão (ver "Ajustes da revisão");
depois deles, `typecheck`, `lint` e `test:e2e` (39) rodaram de novo e passaram.

## O que ficou pronto

As tarefas aparecem no Dia e na Semana como no Google: as sem hora na faixa "dia inteiro" (que cresce até
3 linhas e depois mostra "+N mais", que expande), as com hora em blocos de altura fixa, lado a lado quando
se sobrepõem, as concluídas riscadas e esmaecidas, o texto longo cortado com reticências, a linha vermelha
da hora atual na coluna de hoje, a rolagem inicial perto da hora atual e o número do dia levando ao Dia. A
entidade `Ocorrencia` e o provedor que carrega `GET /ocorrencias` do período visível (com o ponto único de
recarregar) ficam em `@/entities/ocorrencia`.

## Contratos para as próximas fases

### `@/entities/ocorrencia`

- **`Ocorrencia`** (classe, `deObjeto`): `tarefaId: number`, `dataOriginal: DataCivil | null`,
  `data: DataCivil`, `hora: string | null` ("HH:mm"), `titulo`, `descricao`, `peso: number`,
  `concluida: boolean`, `repetida: boolean`. Getters: `chave` (`"<tarefaId>|<dataOriginal ou vazio>"`,
  a identidade na lista, usada como `key`) e `minutos` (minuto do dia, 0 a 1439, ou `null`).
- **`ocorrenciaService.listar(de, ate, signal?)`**: `Promise<Ocorrencia[]>` na ordem da API; resposta
  não-ok lança `Error`. O 401 de sessão já é tratado antes, no `requisicaoService`.
- **`ProvedorOcorrencias({ de, ate, children })`**: carrega o período e recarrega quando `de`/`ate` mudam.
  Uma carga nova aborta a anterior (`AbortController`). Depois de navegar, nada do período anterior aparece
  (lista vazia até a resposta); num `recarregar` do mesmo período, a lista antiga fica até a nova chegar.
- **`useOcorrencias()`** devolve `ValorOcorrencias` (tipo público em `ui/ValorOcorrencias.ts`):
  `{ ocorrencias, carregando, falhou, recarregar }`:
  - `carregando`: ainda não chegou nada do período atual;
  - `falhou`: a última carga do período atual falhou (nenhuma tela mostra isso ainda; ver Pendente);
  - **`recarregar(): Promise<void>` é o ponto único de "recarregar"**. As fases 11 a 15 o chamam depois de
    toda alteração (criar, editar, concluir, mover, excluir, desfazer). Ele **lê o período visível no
    momento da chamada**, não o de quando foi capturado, e **a função é estável** (a mesma enquanto o
    provedor existir): pode ser guardada (o aviso de desfazer, que vive 8 s) e chamada depois de navegar
    ou de um `await` longo. Uma resposta de período que já não é o visível nunca entra no estado. Resolve
    quando a carga termina ou quando outra mais nova a substitui; **nunca rejeita**. Lembrete da fase 04: a conclusão de uma
    ocorrência de série responde com a série (`concluida: false`), e o estado da ocorrência só aparece
    depois do `recarregar`.
  - **Para a fase 11:** se o % também precisar se atualizar depois das alterações, ele deve pendurar a
    própria carga neste mesmo `recarregar` (por exemplo, um contador `versao` no contexto, que a carga
    do % use como dependência), para as fases 12 a 15 continuarem chamando uma função só.

### Rota (`routes/agenda/RotaAgenda.tsx`)

```tsx
<ProvedorOcorrencias de={periodo.inicio} ate={periodo.fim}>   {/* periodoDaVisao(visao, data) */}
  <Casca …>
    {visao === "mes" ? null : <GradeHorarios dias={visao === "dia" ? [data] : semanaDe(data)} />}
  </Casca>
</ProvedorOcorrencias>
```

O provedor envolve a casca inteira, então qualquer coisa dentro dela (popovers, indicador, aviso de
desfazer) alcança o `useOcorrencias`. No Mês ele já carrega o mês (dia 1 ao último). A fase 10 decide se
troca o período pelas 5 ou 6 semanas da grade (os dias vizinhos) e põe o corpo do Mês no lugar do `null`.

### `@/features/grade-horarios`

`GradeHorarios({ dias })`. Estrutura e nomes acessíveis (o que a fase 14 usa como alvo):

| Elemento | Papel e nome | Atributos |
|---|---|---|
| Faixa | `group` "Dia inteiro" | fora da rolagem |
| Célula da faixa | `group` "Dia inteiro, terça-feira, 6 de outubro de 2026" | `data-data="2026-10-06"` |
| Calha das horas | `group` "Horas", rótulos "01:00" a "23:00" (sem 00:00, como no Google) | |
| Coluna do dia | `group` "Horários de terça-feira, 6 de outubro de 2026" | `data-data`, altura = 24 × `--altura-hora` |
| Tarefa (faixa ou bloco) | `button` "título[, hora][, concluída]" (ex.: "D, 14:00", "A, concluída") | sem `onClick`: **a fase 12 liga o clique** |
| "+N mais" | `button` com o texto "+2 mais" | expande a faixa |
| Recolher/expandir | `button` "Expandir a faixa de dia inteiro" / "Recolher a faixa de dia inteiro", `aria-expanded` | na calha da faixa, só quando algum dia transborda |
| Linha da hora atual | `img` "Hora atual, 10:00" | dentro da coluna de hoje |

- **Rolagem:** o contêiner que rola é o pai da calha e das colunas (`overflow-y-auto`, dentro do
  `GradeHorarios`), não o `div` da `AreaPrincipal`. A faixa fica acima dele, fixa.
- **Px por hora, para a fase 14:** `coluna.getBoundingClientRect().height / 24`. O topo de um bloco é a
  hora da tarefa; os blocos ficam num `div` interno `absolute inset-y-0 left-0 right-3` (a margem livre de
  12 px à direita, como no Google).
- **Número do dia** (casca, `_CabecalhoColunas.tsx`): no Dia e na Semana, `button` "Abrir o dia <data por
  extenso>" dentro do `columnheader`, que navega para `/dia/…` (empilha). Page object:
  `AreaPrincipal.numeroDoDia(nome)`.

### Algoritmo do lado a lado (`model/colunas.ts`, `disporLadoALado`)

Cada tarefa com hora ocupa `[hora, hora + MINUTOS_BLOCO_TAREFA)`, cortado à meia-noite. Visitadas por
início (no empate, na ordem da API):

1. um **grupo** é uma sequência de blocos ligados por sobreposição; um bloco que começa quando todos os do
   grupo já terminaram abre outro grupo (encostar não sobrepõe: 08:00 e 08:30 ficam cada um com a largura
   toda);
2. no grupo, cada bloco vai para a primeira coluna livre (o último bloco dela terminou até o início dele);
   sem coluna livre, abre outra;
3. todos os blocos do grupo dividem a largura pelo número de colunas do grupo.

A massa mostra os três casos: 02/10 (duas Caminhadas às 07:00, metade cada; a reunião das 10:00 com a
largura toda) e 12/10 (Água, Alfa e Beta às 08:00 em três colunas, os dois Repetido às 08:30 em duas).

### Medidas

| O quê | Valor | Onde |
|---|---|---|
| Altura da hora | 3rem = 48 px | token `--altura-hora` (`index.css`), utilitário `h-hora`; todo o vertical passa por `alturaDosMinutos` (`ui/_medidas.ts`) |
| Bloco da tarefa | 30 min = 24 px | `MINUTOS_BLOCO_TAREFA = 30` |
| Faixa | item de 22 px (`h-5.5`) com 2 px entre itens e 4 px de respiro em cima e embaixo: 1 linha = 30 px, 3 linhas = 78 px; vazia, 28 px (`min-h-7`) | `LINHAS_FAIXA_RECOLHIDA = 3` |
| "+N mais" | dia com mais de 3 tarefas sem hora: 2 tarefas e "+N mais" (N = total − 2) | `model/faixa.ts` |
| Rolagem inicial | a hora atual 60 min abaixo do topo (às 10:00, o topo fica em 09:00) | `MINUTOS_ACIMA_NA_ROLAGEM = 60` |
| Linha da hora atual | 2 px, bolinha de 12 px na borda esquerda, anda a cada 60 s | `setInterval` em `ui/_useAgora.ts` |

Tokens novos (claro / escuro): `--tarefa` `#039be5` / `#5ab0e8`, `--tarefa-foreground` branco /
`#0a1f2e`, `--tarefa-concluida` `#b3e1f7` / `#23465b`, `--tarefa-concluida-foreground` `#3c4043` /
`#a9bccb`, `--agora` `#ea4335` (os dois temas). Utilitários: `bg-tarefa`, `text-tarefa-foreground`,
`bg-tarefa-concluida`, `text-tarefa-concluida-foreground`, `bg-agora`, `h-hora`.

**No design §9** (acrescentadas pelo subcoordenador, com o §5.3): `MINUTOS_BLOCO_TAREFA = 30`,
`LINHAS_FAIXA_RECOLHIDA = 3` e `MINUTOS_ACIMA_NA_ROLAGEM = 60`, só no app, fase 09.

### `DataCivil` do app

`agora(): { data: DataCivil; minutos: number }` (tipo `Agora`), em `@/shared/lib/data-civil`. Continua
sendo o único `new Date()` do app; `hoje()` passou a ser `agora().data`.

### Page object e massa

- `spec/e2e/suporte/GradeHorarios.ts`: `faixa`, `horas`, `colunas`, `linhaDaHoraAtual`, `expandirFaixa`,
  `recolherFaixa`, `diaInteiro(dia)`, `coluna(dia)`, `rotuloDaHora("10:00")`, `tarefa(onde, titulo)` (nome
  que começa pelo título), `tarefasEm(onde)` (só as tarefas, em qualquer estado da faixa: sem o "+N mais"
  e sem o botão de expandir ou recolher), `mais(onde)`, `caixa(locator)`,
  `traco(locator)` (`text-decoration-line` computado) e `textoCortado(locator)`. Os dias vão por extenso.
- `api/sql/teste/030-grade-horarios.sql` (usuário 1, semana de 09 a 15/08/2026): ids 30 a 33 sem hora em
  ter 11/08 ("Comprar pao", "Ligar para o banco", "Renovar a carteira de motorista" e "Separar as roupas
  para doacao no fim de semana com a familia toda"), id 34 em qua 12/08 às 09:00 ("Revisar o contrato de
  aluguel com a imobiliaria antes da renovacao"). Agosto de 2026 não aparece em nenhum spec da API além do
  "período máximo", que afirma `>=`. A sequence não muda (a primeira tarefa criada ainda é a 101).

## TDD (etapa vermelha por comportamento)

Antes do código, os 10 cenários falharam esperando a grade (`waiting for getByRole('group', { name:
/^Horários de / })`, a célula da faixa ou o botão do número do dia). Depois, implementei por incrementos:

- Tarefas sem hora na faixa e com hora no dia e na hora: verde no 1º incremento. Mutação (topo + 60 min):
  `Expected: 672, Received: 720`.
- Concluídas riscadas: verde no 1º incremento. Mutação (sem `line-through` na faixa): `Received string:
  "none"`.
- Lado a lado (02/10 e 12/10): vermelhos no 1º incremento, com todos os blocos na largura toda
  (`Expected: <= 1101.64, Received: 1242.58`); verdes com o `disporLadoALado`.
- Movida no dia novo e excluída ausente: vêm da API; o cenário afirma as duas e falhou só pela grade
  ausente.
- Recarrega ao navegar: mutação (efeito sem depender do período): `Zeta` não apareceu na semana seguinte.
- Rolagem inicial: vermelho com `01:00` ainda no viewport (`Expected: not in viewport`).
- Linha da hora atual: vermelho sem a linha (`Expected: 1, Received: 0`). Mutações: sem o `setValor` no
  intervalo, `Received: "Hora atual, 10:00"` depois do `runFor(60_000)`; linha em todas as colunas,
  `Expected: 1, Received: 7`.
- Número do dia: vermelho esperando o botão "Abrir o dia quinta-feira, 8 de outubro de 2026".
- Faixa que cresce e "+N mais": vermelho sem o "+2 mais"; verde com `divisaoDaFaixa` e o botão da calha.
- Texto cortado: o bloco passou no 1º incremento (o `truncate` já estava lá). Mutação (sem `truncate`):
  `Expected: true, Received: false`.
- Sessão perdida em uso: antes da grade, falhava cedo (sem tarefas). Mutação (sem o aviso do
  `RequisicaoService`): ficou em `/semana/2026/10/13`, sem ir ao login.
- **Ajuste 1 da revisão (`recarregar` com o período da captura): sem teste.** Nenhuma tela chama o
  `recarregar` ainda, então não há caminho E2E para a etapa vermelha, e não pus gancho de teste no app. O
  contrato 15 ganha o cenário de regressão (emenda do subcoordenador). A suíte inteira continuou verde
  depois da correção (a navegação e a sessão perdida passam pela carga nova).
- **Ajuste 3 da revisão (`tarefasEm` contando o botão da faixa):** o cenário do "+N mais" passou a contar
  as tarefas da faixa inteira, recolhida e expandida. Com o page object antigo, falhou com `Expected: 2,
  Received: 3` (o botão "Expandir a faixa de dia inteiro" contado como tarefa); com o filtro novo, verde.

## Decisões que tomei

- **O bloco vale 30 min** para a altura e para a sobreposição. As tarefas não têm duração, e o Google as
  mostra num bloco curto. Com isso, 08:00 e 08:15 ficam lado a lado, e 08:00 e 08:30 não.
- **"+N mais" expande a faixa inteira** (e um chevron na calha recolhe), como a Semana do Google, sem
  popover. O texto é "+N mais", igual ao do Mês no design §5.4 (o contrato escreve "+N").
- **A tarefa já é `<button>`**, sem ação, para a fase 12 só ligar o clique, sem reestruturar a grade.
- **A linha usa o próprio `agora`**, relido a cada minuto, e não o `hoje` da rota: à meia-noite ela passa
  para a coluna seguinte sem esperar outro render da rota.
- **A rolagem inicial roda uma vez, ao montar.** Navegar entre semanas não remonta a grade e preserva a
  rolagem do usuário, como no Google. Trocar de visão remonta (a `section` da casca tem `key={visao}`).
- **Calha da barra de rolagem:** a grade, a faixa e o cabeçalho das colunas reservam a mesma
  (`scrollbar-gutter: stable`), para as colunas alinharem com barra de rolagem clássica (o Chromium dos
  specs a esconde, então não há teste disso).
- **Erro de carga sem 401** fica só em `falhou`, sem mensagem na tela (ver Pendente).
- O `recarregar` usa `.then` em vez de `async/await`, e a rolagem usa `scrollTo` em vez de atribuir
  `scrollTop`, por causa das regras novas do `eslint-plugin-react-hooks` 7 (ver Surpresas).
- O provedor fica em `entities/ocorrencia/ui/`, como o `ProvedorSessao` em `features/sessao/ui/`. Ele
  recebe `de` e `ate`, e não um `Periodo`, para a entidade não importar outra entidade.

## Ajustes da revisão

1. **`recarregar` usava o período de quando foi capturado** (`useCallback` com `[de, ate]`): chamado
   depois de navegar, buscava o período antigo e deixava a grade vazia, com `carregando: true`. Agora o
   período visível fica num ref atualizado num `useLayoutEffect` (escrever no ref durante o render é
   reprovado pelo `react-hooks` 7), o `recarregar` é estável (deps `[]`) e lê o período desse ref na hora
   da chamada, e o efeito continua disparando a carga quando `de`/`ate` mudam (o `useLayoutEffect` roda
   antes, então a carga da navegação já lê o período novo). A resposta só entra no estado se ainda for a
   carga mais nova e se o período dela ainda for o visível.
2. **`ValorOcorrencias` saía de um arquivo com `_` no `index.ts`.** O tipo foi para
   `entities/ocorrencia/ui/ValorOcorrencias.ts` (público); `_contextoOcorrencias.ts` só cria o contexto e
   não aparece em nenhum `index.ts`.
3. **`tarefasEm(faixa)` contava o botão de expandir ou recolher.** Agora filtra pelo nome acessível,
   excluindo o "+N mais" e os dois nomes do botão da faixa.

## Arquivos fora do "Você possui"

- `app/src/features/casca/ui/_CabecalhoColunas.tsx`: o número do dia virou botão (tarefa 5 do contrato).
- `app/src/features/casca/ui/_AreaPrincipal.tsx`: só a reserva da calha da barra de rolagem no cabeçalho
  das colunas, no Dia e na Semana.
- `app/src/shared/lib/data-civil/DataCivil.ts` e `index.ts`: `agora()`.
- `app/src/shared/config/constantes.ts`: as três constantes acima.
- `app/src/index.css`: os tokens acima.
- Nomes e papéis da casca **não mudaram**: `area-principal.spec.ts` passa sem alteração. O page object
  `AreaPrincipal` ganhou `numeroDoDia`.

## Pendente

- **Falha de carga (500, rede fora)**: a grade fica vazia, sem aviso. O estado existe (`falhou`); falta a
  tela (um aviso no estilo do desfazer, por exemplo). Não estava no contrato.
- **Altura da faixa expandida sem limite** (apontado na revisão): com muitas tarefas sem hora num dia, a
  faixa expandida cresce sem teto e aperta a grade.
- **Virada da meia-noite** (apontado na revisão): a linha da hora atual relê a data a cada minuto, mas o
  destaque de hoje no cabeçalho e o resto da rota só mudam no próximo render da rota.
- A pendência do "Sair" com a rede fora (fase 08) não foi tocada.

## Números

- E2E completo: 39 em 1,6 min. O spec novo: 10 cenários em ~37 s. Com `--repeat-each=3` (grade + área
  principal): 40 de 40 em 1,7 min.
- API: 405 testes, sem mudança.

## Surpresas

- **`eslint-plugin-react-hooks` 7** reprovou duas coisas que a versão antiga aceitava:
  `react-hooks/set-state-in-effect` acusou o efeito que chamava uma função `async` com `setState` depois
  do `await` (resolvido com `.then`, onde o `setState` fica num callback), e `react-hooks/immutability`
  acusou `elemento.scrollTop = …` sobre um ref recebido como argumento do hook (resolvido com `scrollTo`).
- O gancho do ambiente recusa comandos de shell acima de 7500 bytes (usei Write para os arquivos).
- **O contrato estava incompleto na seção "Leia".** Além dela, li: `docs/plano/v1/decisoes.md` (fases 01, 04
  e 08, pelo aviso do coordenador); o código da casca (`RotaAgenda`, `Casca`, `_AreaPrincipal`,
  `_CabecalhoColunas`, `_useIrPara`), `RequisicaoService`, `entities/visao`, `data-civil`, `constantes.ts`,
  `index.css`, `eslint.config.js`, `playwright.config.ts`, o setup do banco, os page objects e o
  `area-principal.spec.ts`; a massa (`010-tarefas.sql`, o README) e os intervalos que os specs da API
  consultam, para pôr a massa nova onde não quebrasse nada.
