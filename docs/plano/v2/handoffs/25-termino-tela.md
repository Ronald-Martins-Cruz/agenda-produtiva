# Handoff 25 — Término no popover, na página e nos detalhes

Estado: **completa**. Verificação no fim deste arquivo.

É uma **retomada**: um construtor anterior caiu no meio da fase, sem handoff, e deixou no disco quase
todo o código e o `termino.spec.ts`. Conferi item a item contra o contrato, observei a etapa vermelha
que faltava (com a implementação guardada num `git stash`), acrescentei o cenário da página aberta pelo
endereço (a pendência da véspera), o design §5.5 a §5.7, os READMEs, e rodei mutações. Respondo pelo
resultado inteiro.

## O que ficou pronto

A criação e a edição têm "Início" e "Término" lado a lado, num par só (`CamposHorario`), com o término
1 h depois do início ao abrir, andando junto com o início, "(dia seguinte)" quando atravessa a
meia-noite e o Salvar desabilitado (com aviso) quando é igual ao início. O `POST` leva o término, o
`PATCH` leva hora e término juntos, o fantasma acompanha o término digitado e os detalhes mostram o
intervalo ("23:00 – 07:00 (dia seguinte)").

## Contratos para a próxima fase

### O par Início e Término (`@/entities/tarefa`)

- **`CamposHorario({ horario, aoMudar })`** (`entities/tarefa/ui/CamposHorario.tsx`): os dois
  `input type="time"`, com os nomes acessíveis **"Início"** e **"Término"**, separados por um "–". É o
  **único** lugar do par: o `_CamposQuando` do popover (`criar-tarefa`) e o da página (`editar-tarefa`)
  o usam no lugar do antigo campo "Hora", e cada um o esconde com "Dia inteiro" (o resto do
  `_CamposQuando`, data e "Dia inteiro", continua duplicado, como o contrato manda).
  - `horario: HorarioDigitado` = `{ hora: string; horaFim: string }`, o texto dos campos (pode estar
    vazio ou incompleto).
  - `aoMudar(horario)`: mudar o início manda `comInicio(horario, novo)` (o término andado junto,
    mantendo a duração); mudar o término manda `{ hora, horaFim: novo }`. Quem usa grava os dois
    campos no formulário dele (`alterar` aceita o objeto direto, porque `hora` e `horaFim` têm os
    mesmos nomes nos dois formulários).
  - Ao lado do término: **"(dia seguinte)"** (`TEXTO_DIA_SEGUINTE`, em `ui/textos.ts`) quando
    `atravessaMeiaNoite`. Embaixo: **"O término precisa ser diferente do início."** quando
    `terminoIgualAoInicio`. Quem usa desabilita o Salvar por `horarioValido` (nos `dadosDaTarefa` e
    `dadosDoFormulario`, que devolvem `null`).
- **Model puro** (`entities/tarefa/model/horario.ts`), exportado pelo índice do `model`:
  `terminoPadrao(hora)` (`DURACAO_PADRAO_MINUTOS` depois, dando a volta: 23:30 → 00:30),
  `duracaoDoHorario(hora, horaFim)` (0 a 1439 min, ou `null` com um campo incompleto), `comInicio`,
  `atravessaMeiaNoite(hora, horaFim)` (menor que o início **e diferente de 00:00**, como a API e a
  grade), `terminoIgualAoInicio`, `horarioValido`. A fachada da entidade expõe `CamposHorario`,
  `textoDoHorario`, `duracaoDoHorario`, `horarioValido`, `terminoPadrao` e o tipo `HorarioDigitado`.
- **`Tarefa.horaFim: string | null`**, no construtor logo depois de `hora` (lido pelo `deObjeto`).
- **`Rascunho`** = `InicioTarefa & { horaFim: string | null; titulo }`: o término digitado, ou `null`
  sem hora ou enquanto ele está incompleto.
- **`DadosNovaTarefa.horaFim: string | null`** e **`MudancasTarefa.horaFim?: string | null`**.

### Os formulários

- `criar-tarefa`: `FormularioCriacao.horaFim` (texto). `formularioInicial` põe `terminoPadrao(hora)`,
  também para a hora sugerida de quem abre com "Dia inteiro" (faixa e Mês), então desmarcar dá o
  próximo horário cheio e 1 h depois. `rascunhoDo` leva o `horaFim` (ou `null` incompleto).
- `editar-tarefa`: `FormularioEdicao.horaFim`, `CamposDigitados.horaFim`, `DadosFormulario.horaFim`
  (`null` com "Dia inteiro"). `formularioDaTarefa` abre com o término **da ocorrência** (ou da série,
  na avulsa e sem ocorrência), e `terminoPadrao` da hora sugerida numa de dia inteiro;
  `formularioNovo` idem. `formularioMudou` conta o término (com "Dia inteiro", nem a hora nem o
  término contam).
- "Mais opções" leva o formulário inteiro no estado (`digitado`); `routes/tarefa/_estadoDaNavegacao.ts`
  passou a exigir `horaFim: string` em `digitado` (sem ele, a página começa vazia, como antes com
  qualquer campo faltando).

### O que vai para a API

| Caso | Corpo |
|---|---|
| `POST` do popover e da página nova, com hora | `hora` e `horaFim` (sempre) |
| `POST` com "Dia inteiro" | `hora: null`, `horaFim: null` |
| `PATCH` (avulsa ou qualquer escopo), hora e/ou término mudaram | `hora` e `horaFim` **juntos** (`mudancasEntre`) |
| `PATCH` levando ao "Dia inteiro" | `{ hora: null, horaFim: null }` |
| `PATCH` sem mudança no horário | nem `hora` nem `horaFim` |
| Arraste (`mover-tarefa`) | não mudou: só `data` e `hora` (a API mantém a duração) |

Mudar só o término numa repetida oferece os três escopos (a regra dos escopos olha só a repetição).
Com "Esta tarefa", a hora e o término vão (só a `repeticao` sai, como antes).

### O fantasma

`trechoDoFantasma` (`grade-horarios/model/fantasma.ts`) usa `duracaoDoHorario(rascunho.hora,
rascunho.horaFim)`, e `DURACAO_PADRAO_MINUTOS` com o término incompleto. O `_BlocoFantasma` mostra o
texto do bloco de verdade: título e intervalo em duas linhas a partir de `MINUTOS_PARA_DUAS_LINHAS`
(`["(Sem título)", "16:00 – 17:45"]`), "título, hora" numa linha abaixo disso. O `textoDoIntervalo` da
grade passou a aceitar `{ hora, horaFim }` (a ocorrência ou o rascunho). O nome acessível do fantasma
não mudou ("Nova tarefa: título, 15:30").

### Os detalhes

`textoDaData` (`detalhes-tarefa/ui/_textos.ts`) monta "dia · horário", e o horário vem de
**`textoDoHorario(hora, horaFim)`** (`entities/tarefa/ui/textos.ts`): "14:00 – 16:30"; "23:00 – 07:00
(dia seguinte)"; só a hora sem término. A data é a da ocorrência (o início), também aberta pela parte
da manhã. Ex.: "quarta-feira, 24 de junho · 23:00 – 07:00 (dia seguinte)".

### Page objects (`app/spec/e2e/suporte/`)

- `PopoverCriacao` e `PaginaEdicao`: `hora` virou **`inicio`** (rótulo "Início"); novos **`termino`**
  ("Término"), **`diaSeguinte`** (o texto "(dia seguinte)") e **`avisoDoTermino`** (o aviso do término
  igual). As constantes `TEXTO_DIA_SEGUINTE` e `AVISO_DO_TERMINO` moram no `PopoverCriacao.ts`.
- `rede.ts`: **`proximoPost(page)`**, o próximo `POST /tarefas` (`postDataJSON()`), no molde do
  `proximoPatch`.

### A página aberta pelo endereço e a véspera (pendência da fase 21)

`_useCarregarEdicao` procura a ocorrência pela chave inteira (`tarefaId` **e** `dataOriginal`) no
`GET /ocorrencias` do dia, e por isso já carregava a certa: a véspera que atravessa vem com outra
`dataOriginal`. Não mudei o código; um cenário novo prova (abaixo), e a mutação "procura só pelo
`tarefaId`" o derruba (a página abriu em 07/10 em vez de 08/10).

## E2E

`termino.spec.ts` (novo, 12 cenários): o padrão de 1 h pela grade e pelo "Dia inteiro" (popover);
mudar o término, mudar o início, o fantasma (altura, topo e texto) e o corpo do `POST`; o "(dia
seguinte)" (e o 00:00 sem ele), criar de 23:00 a 07:00 e as duas partes na grade (procuradas **dentro
da coluna**), o texto dos detalhes pela manhã; o término igual (Salvar desabilitado, aviso, Enter não
salva); "Mais opções" leva o término e o `POST` da página; numa série, a página abre com o término da
ocorrência, só o término oferece três escopos, "Esta tarefa" (corpo com hora e término; só ela muda;
reaberta pelos detalhes e pelo endereço) e "Todas" (as três da semana com 75 min); **a página aberta
pelo endereço carrega a ocorrência do dia pedido, e não a véspera** (série diária de 23:00 a 07:00
criada no próprio teste, a de quarta com "Esta tarefa" até 06:00, a de quinta pelo endereço com 07:00);
na avulsa, sair só com o término mudado pergunta e o `PATCH` leva os dois; tirar o "Dia inteiro" na
página (11:00 – 12:00, o término andando com o início, "(dia seguinte)", o igual desabilitando, o
`PATCH` `{ hora: "22:00", horaFim: "01:30" }` e as duas partes na grade); levar ao "Dia inteiro" manda
os dois nulos; os detalhes da massa 040 (Escrever o relatorio, Plantao pela noite e pela manhã, a
Viagem pela véspera no Dia 28/06).

Specs de antes, sem mudar o que afirmam: o rótulo "Hora" virou "Início" (`criar-tarefa`,
`editar-tarefa`, `jornada`, `arrastar-tarefa`) e o texto dos detalhes ganhou o término da massa
(`detalhes-tarefa`: 14:00 – 14:30, 07:00 – 07:30, 08:30 – 09:00; `criar-tarefa`: 15:30 – 16:30,
16:00 – 17:00, 08:15 – 09:15). Nenhuma massa mudou: o cenário da véspera cria a série pela tela, no
usuário 1, sem categoria (fase 22: opcional).

## TDD (etapa vermelha, por comportamento)

O código já estava no disco, sem vermelho registrado. Guardei **toda a implementação** (`git stash push
-u -- app/src`: os 17 modificados e os 2 novos de `app/src`), rodei o `termino.spec.ts` e o
`detalhes-tarefa.spec.ts` contra o código da `main` e devolvi (`git stash pop`; o `git status` voltou
igual). **13 falharam, todas pelo comportamento**, 10 passaram (o resto do `detalhes-tarefa`):

- Padrão de 1 h, tirar o "Dia inteiro" (popover e página), a página com o término da ocorrência, a
  avulsa que sai perguntando: o campo "Início" não existia (`getByLabel('Início')`: element(s) not found).
- Mudar o término, o término igual, "Mais opções", "Todas": o campo "Término" não existia
  (`locator.fill` esperando `getByLabel('Término')`).
- O 23:00 – 07:00: o "Início" não existia (`Expected: "23:00"`, not found).
- Levar ao "Dia inteiro": `toEqual` com `- Expected - 1` (o `horaFim: null` faltava no corpo).
- Os detalhes (o cenário novo e os dois do `detalhes-tarefa`): o texto com o intervalo não existia
  ("segunda-feira, 22 de junho · 14:00 – 16:30", "terça-feira, 6 de outubro · 14:00 – 14:30",
  "sábado, 3 de outubro · 07:00 – 07:30": not found).
- `criar-tarefa`, `editar-tarefa`, `jornada` e `arrastar-tarefa` não rodaram nessa etapa: só trocaram
  o rótulo e o texto pelos mesmos motivos acima.
- **A página pelo endereço e a véspera** (cenário que escrevi): passou de primeira, porque a busca já
  usava a chave inteira; é de caracterização. O vermelho veio da mutação (abaixo).

**Mutações** depois do verde (uma por vez, cada uma desfeita pela cópia; `git diff` de `app/src` e os
novos conferidos por `md5sum` antes e depois, iguais):

| Mutação | Cenários que falharam |
|---|---|
| A busca da página pelo endereço só pelo `tarefaId` | a véspera (`Expected "2026-10-08"`, `Received "2026-10-07"`) |
| O `PATCH` sem a `hora` quando só o término mudou | "Esta tarefa", "Todas" e a avulsa (corpo sem `hora`) |
| `comInicio` sempre com 1 h | mudar o início (`Expected "17:45"`, `Received "17:00"`) |
| O fantasma sempre com 1 h | mudar o término (`Expected 105`, `Received 60`) e a manhã do 23:00 – 07:00 |
| O 00:00 atravessa | o "(dia seguinte)" com 00:00 (`Expected 0`, `Received 1`) |
| Sair sem salvar sem olhar o término | a avulsa que sai perguntando (o diálogo não abriu) |
| `textoDoHorario` sem "(dia seguinte)" | os dois cenários dos detalhes que atravessam |
| O popover salvando o término igual | o término igual (`Expected disabled`, `Received enabled`) |
| O `POST` sem o `horaFim` | mudar o término e o 23:00 – 07:00 (`toMatchObject`) |

## Decisões que o contrato não determinava

- **O término às 00:00 em ponto não mostra "(dia seguinte)"**, como a API (`atravessaMeiaNoite`) e a
  grade tratam 23:00 – 00:00 (inteira no dia do início). O clique às 23:10 abre 23:00 – 00:00 sem o
  aviso. (Do construtor anterior; mantive, e o design §5.5 diz.)
- **Com um campo incompleto, o término não anda e o fantasma usa 1 h.** Digitar um início com o
  término vazio põe o término 1 h depois (`comInicio` sem duração usa o padrão). Término vazio ou
  incompleto desabilita o Salvar sem aviso (como a hora inválida já fazia); o aviso é só do igual.
- **O fantasma ganhou o texto em duas linhas** (título e intervalo) a partir do mesmo limiar do bloco,
  como o handoff 24 sugeria; o nome acessível não mudou.
- **O par não guarda estado**: é controlado pelo formulário de cada feature, e a regra do Google
  (`comInicio`) é do model da entidade, puro.
- **Os textos "(dia seguinte)" e o aviso ficam em `entities/tarefa/ui`** (`TEXTO_DIA_SEGUINTE` em
  `textos.ts`, o aviso no `CamposHorario.tsx`): são de tela.

## Arquivos fora do "Você possui" (mudança mínima)

- `app/src/routes/tarefa/_estadoDaNavegacao.ts`: o `digitadoDoEstado` lê o `horaFim` (sem isso, o
  "Mais opções" perdia o término). Seis linhas.
- `docs/design.md` §9, a linha do `DURACAO_PADRAO_MINUTOS`: dizia que o app o usa "só para desenhar o
  fantasma"; agora é também o término que o formulário põe com o início. Só essa célula.
- READMEs de `entities/tarefa`, `criar-tarefa`, `editar-tarefa`, `detalhes-tarefa` e `grade-horarios`
  (dentro do que a fase possui).

## Pendências recebidas

- **§5.5 sem o fantasma de 1 h**: o §5.5 diz que o clique cria do começo do trecho até
  `DURACAO_PADRAO_MINUTOS` depois, e que o fantasma vai do início ao término digitados.
- **As duas partes da meia-noite com o mesmo nome**: os cenários procuram o bloco dentro da coluna.
- **A página pelo endereço acha a véspera**: ver o contrato acima; cenário e mutação.
- **A duplicação da fase 13**: o par nasceu num lugar só; o resto do `_CamposQuando` continua duplicado.

## O que ficou pendente

Nada da fase.

## Números medidos

O contrato não pediu medição. O `termino.spec.ts` sozinho: 13 testes (12 e o setup) em 48,7 s.

## Verificação

Os cinco comandos rodaram na vaga 2, um de cada vez, **depois da última mudança no código** (depois
deles, só este handoff mudou). Os três arquivos novos estavam no índice (`git add`, sem commit).

- `pnpm -C api check:static`: código 0; type-coverage 100 % (10099/10099); dependency-cruiser sem
  violação; Semgrep com 0 achados (8 regras, 78 arquivos).
- `pnpm -C api test`: código 0; 27 arquivos, **741 testes**, todos verdes (59 s). A API não mudou.
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e` também).
- `pnpm -C app lint`: código 0, 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: código 0; **223 passaram** (222 cenários e o setup) em 12,2 min, numa
  rodada só, sem falha intermitente.

## Surpresas

- **Os arquivos da vaga têm CRLF** (`core.autocrlf=true`). Um script de edição em Python, lendo e
  gravando com `\n`, deixou cinco READMEs em LF; voltei-os para CRLF com `sed` e conferi com `file`.
  O script de mutação passou a ler com `\n` e restaurar o arquivo pela cópia byte a byte.
- O construtor anterior já tinha feito quase tudo, menos o design e a etapa vermelha; nada do que ele
  deixou estava errado pelo contrato.
