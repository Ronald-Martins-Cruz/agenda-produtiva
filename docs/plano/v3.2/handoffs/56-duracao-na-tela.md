# Handoff 56 — App: a duração na tela

Estado: **completa**. A verificação está no fim deste arquivo. A API não mudou, e a massa
compartilhada também não.

## O que ficou pronto

Com "Dia inteiro", o popover rápido, a página de edição e o Agendar do backlog mostram o campo
**Duração** (horas e minutos, de 1 min a 23 h 59, vazio na tarefa nova), que vai no `POST`, no
`PATCH` e no agendar. A faixa mostra "Estudar · 2 h", e os detalhes "terça-feira, 6 de outubro ·
2 h". O "fora" da carga e da Análise passou a "Só tarefas com duração (2 sem duração fora)". O
bloco que anda vindo da faixa tem a duração guardada, e a tarefa levada à faixa já aparece com
ela. Tudo isso vale no largo e no compacto.

## Contratos para as próximas fases

### O campo de duração (`@/shared/ui/CampoDuracao`), para a fase 58

```tsx
<CampoDuracao
  rotulo="Duração"          // o nome do group (o que o E2E procura) e o texto antes das caixas
  valor={duracaoDigitada}   // { horas: string; minutos: string }, controlado por quem usa
  aoMudar={(valor) => ...}  // a cada tecla, com o texto das duas caixas
  vazioValido               // o vazio é um valor (a de dia inteiro sem duração)
/>
```

- **O que aparece:** um `group` com o nome `rotulo` e, dentro dele, o texto `rotulo` à vista e
  duas caixas `type="number"` (`spinbutton`): "Horas" (0 a 23) e "Minutos" (0 a 59), com "h" e
  "min" depois de cada uma. As duas têm `w-18`, e a linha quebra (`flex-wrap`). O aviso fica
  embaixo, **dentro do mesmo `group`** (ajuste da revisão): a "Duração" e o "Feito em" na mesma
  página não se confundem.
- **O que é inválido:** as duas caixas ganham `aria-invalid` (a borda vermelha do shadcn), e
  aparece embaixo o aviso **"Entre 1 min e 23 h 59."**, montado com `DURACAO_MAXIMA_MINUTOS`. O
  vazio só fica marcado com `vazioValido={false}`, e sem aviso, como o término incompleto.
- **O campo não guarda estado nem decide se pode salvar.** Quem usa chama
  `duracaoValida(valor, vazioValido)` para habilitar o Salvar.
- **As peças puras** (`@/shared/lib/duracao`, junto do `textoDaDuracao`):
  - `DuracaoDigitada` e `DURACAO_VAZIA`;
  - `duracaoDigitada(minutos | null)`: 150 dá `{ "2", "30" }`, 45 dá `{ "0", "45" }`, `null` dá
    vazia;
  - `minutosDaDuracao(d)`: os minutos, ou `null` vazia ou inválida. Uma caixa vazia vale zero
    quando a outra tem número ("2" e "" é 120). Os minutos vão até 59, e o total de 1 a
    `DURACAO_MAXIMA_MINUTOS`;
  - `duracaoVazia(d)`, `duracaoValida(d, vazioValido)` e `mesmaDuracao(a, b)` (compara os
    minutos, e o texto quando nenhum dos dois é duração).
- **A constante:** `DURACAO_MAXIMA_MINUTOS = 1439` em `app/src/shared/config/constantes.ts`.
- **Para o "Feito em" (fase 58):** passe `rotulo="Feito em"` e `vazioValido={false}`, se o vazio
  não vale, e abra o campo com `duracaoDigitada(minutos)`. Se a linha precisar do campo sem o
  texto do rótulo à vista, falta uma prop para isso: hoje o rótulo sempre aparece.

### A tarefa e a ocorrência

- `Tarefa.duracaoMinutos` e `Ocorrencia.duracaoMinutos`: `number | null`, no construtor logo
  depois de `horaFim`, lidos pelo `deObjeto`. São nulos na tarefa com hora.
- **`Ocorrencia.duracao` mudou de sentido.** Na de dia inteiro, é a `duracaoMinutos`, e só é
  `null` na que não tem duração. Na com hora, continua `horaFim − hora`. É por isso que o arraste
  (`mover-tarefa`, `duracaoNaGrade`) dá ao bloco que anda vindo da faixa a altura da duração
  guardada, e ao solto o término na hora mais ela, sem nenhuma regra nova no arraste. A grade
  (`porDia`) só lê `duracao` nas que têm hora.
- **A atualização otimista do arraste (`comMovimento`)** dá à ocorrência levada à faixa a
  duração que ela leva (`atual.duracao`), e `null` à que vai para a grade. A faixa mostra
  "· 2 h 30" antes de a API responder.

### Os formulários (`@/entities/tarefa`, `model/horario.ts`, puro)

- `QuandoDigitado` = `HorarioDigitado & { diaInteiro; duracao: DuracaoDigitada }`. Os três
  formulários (`FormularioCriacao`, `FormularioEdicao` e `FormularioAgendar`) ganharam
  `duracao`, e o `CamposDigitados` da edição também.
- `comDiaInteiro(quando, marcado, levarDuracao)`: é o que a caixa "Dia inteiro" chama nos três.
  - Marcar com `levarDuracao` põe na Duração a do horário (14:00 – 16:30 dá 2 h 30). Sem ele, a
    Duração fica como está.
  - Desmarcar com uma duração válida põe o término no início mais ela. Sem duração, o horário
    fica como estava.
  - `levarDuracao` é `true` só na página de edição de uma tarefa que existe
    (`EdicaoTarefa`: `alvo !== null`). Veja a decisão 1.
- `quandoValido(quando)` (com "Dia inteiro", a duração vazia ou válida; sem ele, `horarioValido`)
  e `duracaoDoQuando(quando)` (a duração que vai para a API, ou `null`).

### O que vai para a API

| Caso | Corpo |
|---|---|
| `POST /tarefas` (popover e página nova) | sempre `duracaoMinutos`: o número com "Dia inteiro" e duração; `null` sem ela e com hora |
| `POST .../agendar` e `.../reagendar-atrasada` | o mesmo (`DadosAgendamento.duracaoMinutos`, em `entities/backlog`) |
| `PATCH` quando a hora, o término ou a duração mudou | **os três juntos**: `{ hora: null, horaFim: null, duracaoMinutos: 150 }` no dia inteiro e `{ hora, horaFim, duracaoMinutos: null }` com hora |
| `PATCH` sem mudança nesses três | nenhum dos três |
| arraste | não mudou: só `data` e `hora` (a API guarda e devolve a duração) |

Mudar só a duração conta como mudança (`formularioMudou`, que compara a duração só com "Dia
inteiro"). Numa repetida, oferece os três escopos, como o término.

### Os textos

- **Faixa:** `textoNaFaixa(ocorrencia)` (`grade-horarios/ui/_textos.ts`) dá "Estudar · 2 h". O
  **nome acessível da tarefa da faixa não mudou** (o título, `nomeDaTarefa`), então os page
  objects continuam achando a tarefa pelo título. A duração se confere com `toHaveText`.
- **Detalhes:** `textoDaData` dá "terça-feira, 6 de outubro · 2 h". Sem duração, continua só a
  data.
- **Carga:** "Planejado: 12 pontos e 5 h. Horas: só tarefas com duração (2 sem duração fora).".
  Sem o parêntese quando `diaInteiro` é 0, e só "Planejado: 3 pontos." sem minutos.
- **Análise em Horas:** "… Só tarefas com duração (2 sem duração fora)."

### Page objects (`app/spec/e2e/suporte/`)

- **`CampoDuracao(onde, rotulo)`** (novo): `grupo`, `horas`, `minutos`, `aviso` (o texto
  `AVISO_DA_DURACAO`, procurado dentro do `grupo`), `preencher(horas, minutos)` e
  `conferir(horas, minutos)`. A fase 58 pode
  usar `new CampoDuracao(detalhes.dialogo, "Feito em")`.
- `PopoverCriacao.duracao`, `PaginaEdicao.duracao` e `DialogoItemBacklog.duracao`: o
  `CampoDuracao` "Duração" de cada janela.

## TDD

- **`duracao-dia-inteiro.spec.ts`** (novo, 9 cenários): vermelho em 9 de 9 contra o código de
  antes. Em 8 deles, o vermelho foi o comportamento: o grupo "Duração" não existia, a faixa
  mostrava "Escrever o relatorio" sem a duração, a linha "terça-feira, 6 de outubro · 2 h" não
  existia, e o `POST` ia sem `duracaoMinutos`. O do celular caiu por um defeito do cenário: o
  toque na faixa da quinta pegou a tarefa F, e abriu os detalhes. Passei o cenário para a sexta,
  e a prova dele veio de uma quebra (abaixo).
- **`arrastar-tarefa.spec.ts`** ("duração: faixa"): o vermelho foi `Expected: 150, Received:
  60`, no bloco que anda.
- **`termino.spec.ts`**: vermelho nos cinco corpos de `PATCH`, todos pela falta de
  `duracaoMinutos`.
- **`carga-do-dia.spec.ts`**: vermelho nos três hovers da rodada, com o texto antigo.
- **`analise`, `analise-celular`, `grade-celular` e `jornada-v2`**: só o texto mudou, e eles não
  rodaram antes do código. A quebra M2 confere os dois da Análise. O de `grade-celular` é o mesmo
  texto da carga que o `carga-do-dia` viu vermelho.

As quebras propositais, uma de cada vez, desfeitas pela cópia (md5 conferido antes e depois):

| Quebra | O que falhou |
|---|---|
| M1: o grupo do `CampoDuracao` com `min-w-[480px]` | o cenário do celular: `Expected: <= 412`, `Received: 536` |
| M2: os textos antigos em `_textosDaAnalise.ts` | `analise.spec.ts:198` e `analise-celular.spec.ts:159`: `Received: "… Só tarefas com horário (2 de dia inteiro fora)."` |
| M3: o `PATCH` levando a duração sem a hora e o término (o que mudou, só) | "numa repetida…": `- "hora": null, - "horaFim": null` no corpo de "Todas" |

## Decisões que o contrato não fechava

1. **Na criação, marcar "Dia inteiro" não leva a duração do horário.** Isso vale no popover, na
   página nova e no Agendar. O escopo §1 diz que, "na criação (…) com 'Dia inteiro' marcado,
   aparece o campo Duração, vazio", e só a edição leva a duração ("Marcar 'Dia inteiro' na
   edição (…) guarda a duração"). Sem isso, clicar às 15:30 e marcar "Dia inteiro" daria uma
   tarefa com 1 h, que entra nas horas sem o usuário pedir. Desmarcar com uma duração digitada
   põe o término no início mais ela nos três formulários. Isso é a segunda metade da regra 3, e
   não muda nada para quem não digitou duração.
2. **"Os três juntos" ao pé da letra (regra 9).** A duração vai também com hora, como `null`. Era
   possível mandá-la só no dia inteiro, mas a regra diz os três, e assim o corpo é um só, como o
   par da fase 25. Por isso os cinco corpos de `PATCH` do `termino.spec.ts` ganharam
   `duracaoMinutos`. Um deles é `30`: levar ao dia inteiro a D, de 14:00 a 14:30, leva a
   duração dela, que é o que a API já fazia sem o campo.
3. **O `POST` leva sempre a `duracaoMinutos`** (`null` com hora): é o "mandar no `POST`" da
   regra 2, sem caso especial.
4. **Uma caixa só preenchida vale.** "2" nas horas, com os minutos vazios, é 2 h, como o cenário
   1 digita. Zero, 24 h e 60 min mostram o aviso e desabilitam o Salvar.
5. **O nome acessível da tarefa da faixa continua o título.** A duração fica só no texto à vista,
   para não mudar o que os page objects e os specs de antes procuram.
6. **A altura do bloco que anda saiu do `Ocorrencia.duracao`**, que agora inclui a duração da de
   dia inteiro, e não de uma regra nova no arraste. Um lugar só diz "quanto a tarefa dura".
7. **O texto do aviso, "Entre 1 min e 23 h 59.",** é neutro de propósito, para servir também ao
   "Feito em".

## Arquivos fora do "Você possui" (mudança mínima)

- **`app/src/features/mover-tarefa/model/movimento.ts`**: a altura do bloco que anda e o solto
  moram aqui, e não em `grade-horarios`, como o contrato supunha. Mudaram a chamada do construtor
  da `Ocorrencia` (a duração na faixa) e o comentário do `duracaoNaGrade`. A regra não mudou: ela
  vem do `Ocorrencia.duracao`. Também mudou o comentário do `alturaSob`, em `ui/_pressao.ts`.
- **`app/src/routes/tarefa/_estadoDaNavegacao.ts`**: o `digitadoDoEstado` passou a ler a
  `duracao` do "Mais opções", com vazia quando ela falta. É o mesmo que a fase 25 fez com o
  término.
- **`app/src/entities/backlog/model/tipos.ts`**: o `DadosAgendamento` ganhou `duracaoMinutos`.
- **`app/src/shared/config/constantes.ts`**: além do `DURACAO_MAXIMA_MINUTOS`, mudou o
  comentário do `DURACAO_PADRAO_MINUTOS` ("a que não tem duração").
- **`app/src/features/editar-tarefa/ui/_CampoDescricao.tsx`** (novo, dentro da fase) e o
  `aoMudarRepeticao` que saiu de `_FormularioEdicao`/`_EdicaoTarefa` (agora é `alterar({ escolha
  })`): a prop nova estourava o `max-lines-per-function` das duas funções. O desenho não mudou.
- **`app/spec/e2e/termino.spec.ts`**: os corpos de `PATCH` (decisão 2). Nenhuma afirmação foi
  afrouxada.
- READMEs de `entities/tarefa`, `criar-tarefa`, `editar-tarefa`, `detalhes-tarefa`,
  `detalhes-item-backlog`, `grade-horarios` e, na revisão, `mover-tarefa` (o bloco que anda vindo
  da faixa e o solto com a duração guardada): uma frase ou um parágrafo em cada.
- No `docs/design.md`, só o que o contrato dava: o §2 (a linha da duração), o §4.3 (o hover), o
  §5.3 (a faixa), o §5.5 (o campo), o §5.6 (os detalhes), o §5.7 (marcar e desmarcar, os três
  juntos e a pergunta ao sair), o §5.8 (o bloco que anda), o §5.11 (o detalhe em Horas e o "0
  min"), o §5.13 (o Agendar) e a linha do `DURACAO_PADRAO_MINUTOS` no §9. A linha do
  `DURACAO_MAXIMA_MINUTOS` já dizia que a 56 a repete no app, e não mudou.
- **"Leia" incompleta:** li também o `mover-tarefa` (`movimento.ts` e `_pressao.ts`), o
  `routes/tarefa/_estadoDaNavegacao.ts`, o `entities/backlog` (o tipo e o serviço do agendar),
  `AlternadorDaSituacao.tsx`, o `eslint.config.js` e os specs com corpos de pedido.

## O que ficou pendente

- **Os textos vazios dos gráficos da Análise em Horas,** "Nenhuma tarefa com horário neste
  período." e "Nenhuma tarefa com horário concluída neste período." (`_textosDosGraficos.ts` e
  design §5.11), não mudaram. Eles continuam verdadeiros, porque só aparecem quando nada tem
  duração, mas agora seria mais exato dizer "com duração". O arquivo não era desta fase.
- O fantasma da criação na faixa não mostra a duração digitada. O contrato não pedia.
- O `api/docs/openapi.yaml` não foi tocado, porque a API não mudou.

## Números medidos

O contrato não pediu medição. O `duracao-dia-inteiro.spec.ts` sozinho roda os 9 cenários e o
setup em cerca de 45 s.

## Verificação

Rodei na raiz da vaga 2, um comando por vez, sem as duas suítes juntas. Depois da última mudança
no código, só mudaram o design, os READMEs e este handoff. O typecheck e o lint rodaram de novo
depois da última mudança no spec.

- `pnpm -C api check:static`: passou, código 0 (type-coverage 100 %, 16846 / 16846; Semgrep com
  0 achados em 101 arquivos). A API não mudou.
- `pnpm -C api test`: passou, 47 arquivos e **1106 testes**, em 75 s.
- `pnpm -C app typecheck`: passou, código 0 (com o `typecheck:e2e`).
- `pnpm -C app lint`: passou, código 0, sem erro nem aviso.
- `pnpm -C app test:e2e` com os specs da mudança: código 0, **335 testes (334 passaram e 1
  flaky) em 19,4 min**, em 31 specs e o setup. Os números saíram do relatório HTML da vaga.
  - **flaky:** `arrastar-celular.spec.ts:334`, "com o aviso de desfazer sobre a borda de baixo, o
    dedo parado ali ainda faz a grade rolar". Falhou na primeira tentativa (13,1 s) e passou na
    repetição. É a rolagem automática do arraste no toque, e a fase não mexeu nela (só na chamada
    do construtor da `Ocorrencia`, em `comMovimento`).
  - **Os specs:**
    - os que esta fase criou ou mudou: `duracao-dia-inteiro`, `arrastar-tarefa`, `termino`,
      `carga-do-dia`, `grade-celular`, `analise`, `analise-celular` e `jornada-v2`;
    - os que importam `PopoverCriacao`, `PaginaEdicao` ou `Backlog`: `backlog-arraste-desktop`,
      `backlog-celular`, `backlog-ciclo-vida`, `backlog-quadro`, `categoria-tarefa`,
      `criar-tarefa`, `desfazer`, `editar-data-serie`, `editar-tarefa`, `grade-horarios`,
      `jornada-backlog`, `jornada-celular`, `jornada`, `pizza-da-gaveta`, `preferencias`,
      `repeticao-gravada`, `repeticao` e `tarefa-celular`;
    - os que passam pelos detalhes, pela faixa e pelo arraste: `detalhes-tarefa`,
      `arrastar-celular`, `nao-fiz`, `bloco-agrupado` e `cores-agenda`.

A suíte completa não roda nesta fase: nem a massa compartilhada nem o setup do E2E mudaram.

### Depois da revisão

O revisor pediu dois ajustes, e nada mais mudou:

1. O README de `mover-tarefa` passou a dizer a regra nova: o bloco que anda vindo da faixa tem a
   duração guardada, e `DURACAO_PADRAO_MINUTOS` fica só para a que não tem duração. A faixa já
   mostra a duração antes de a API responder.
2. O `role="group"` do `CampoDuracao` subiu para o elemento de fora, que envolve também o aviso,
   e o page object procura o `aviso` dentro do `grupo`.

Rodei de novo, na raiz da vaga 2, depois dessas mudanças. A API não mudou, então o
`check:static` e o `api test` não rodaram de novo.

- `pnpm -C app typecheck`: passou, código 0.
- `pnpm -C app lint`: passou, código 0.
- `pnpm -C app test:e2e`: código 0, **101 passaram em 5,6 min**, sem `flaky`, em 13 specs e o
  setup. São os specs que abrem o campo (marcam ou desmarcam "Dia inteiro", clicam na faixa ou
  agendam): `duracao-dia-inteiro`, `criar-tarefa`, `editar-tarefa`, `backlog-ciclo-vida`,
  `backlog-celular`, `tarefa-celular`, `termino`, `categoria-tarefa`, `pizza-da-gaveta`,
  `jornada`, `jornada-v2`, `jornada-celular` e `jornada-backlog`.

## Surpresas

- **A altura do bloco que anda não mora em `grade-horarios`,** como o contrato supunha. Ela fica
  em `mover-tarefa`, e com a duração no `Ocorrencia.duracao` ela já sai certa.
- **O `termino.spec.ts` conferia os corpos de `PATCH` com `toEqual`,** e a regra 9 muda esses
  corpos. O contrato não listava esse spec.
- **O scratchpad é o mesmo para as fases que rodam juntas.** Mandei a saída do E2E para
  `scratchpad/e2e.log`, e a fase da vaga 1 gravou no mesmo arquivo, ao mesmo tempo. Os números
  acima saíram do relatório HTML da vaga 2 (`app/playwright-report`), que é só desta rodada, e do
  código de saída da tarefa. Para os construtores que rodam juntos, vale pôr o número da fase no
  nome do arquivo.
- **No Dia, a célula da faixa com uma tarefa só tem a altura da tarefa,** e o `tocarNaFaixa`
  (que toca 4 px acima da borda de baixo) cai nela. O cenário do celular passou a usar um dia sem
  tarefa de dia inteiro.
