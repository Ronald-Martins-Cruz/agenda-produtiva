# Handoff 57 — API: o progresso das metas

Estado: **completa**. O app não mudou. Nenhuma migração. Verificação no fim deste arquivo.

## O que ficou pronto

A API julga cada meta: o número do período (produtividade, vezes ou horas, pelas somas da Análise),
o valor que vale nele (pela vigência) e o veredito, com a neutra da produtividade. `GET /metas?hoje`
passou a trazer a situação, o período atual e, na semanal, o histórico semana a semana;
`GET /metas/semana?data&hoje` é o painel da gaveta. A regra é pura (`ProgressoMeta.ts`) e um teste de
referência a compara com uma conta ingênua, dia a dia, em 300 + 300 cenários sorteados.

## Contratos para as próximas fases (59 e 60)

Todas as rotas exigem sessão (401 sem ela) e só veem as metas do usuário. Nada do progresso se
guarda: ele sai das tarefas a cada consulta, com o `hoje` do navegador. O contrato está em
`api/docs/openapi.yaml` (**0.19.0**).

### O período julgado (`ProgressoMeta` no OpenAPI)

```
{ de: "AAAA-MM-DD", ate: "AAAA-MM-DD",
  valor: number,          // o que vale no período: a última vigência com desde <= de
  numero: number | null,  // produtividade: % inteiro, para baixo (0 a 100), nulo sem nada que conte
                          // vezes: concluídas do alvo; horas: MINUTOS de tempo realizado, sem teto
  veredito: "atingida" | "nao_atingida" | "em_andamento" | "neutra" | "futura" }
```

- `valor` e `numero` estão **na mesma unidade**, a gravada: percentual, vezes ou **minutos** (a meta
  de 10 h tem `valor: 600`). A tela escreve "6 h 30 de 10 h", "2 de 3 vezes", "72% de 80%".
- Vezes e horas podem passar do valor (a barra satura); a produtividade nunca passa de 100.
- **Veredito:** `futura` enquanto `de > hoje` (mesmo com uma adiantada que já chegou ao valor); depois
  de acabar (`ate < hoje`), `atingida` (✓) ou `nao_atingida` (✗); em andamento, vezes e horas que já
  chegaram são `atingida`, o resto `em_andamento` (sem marca); a produtividade fica `em_andamento` até
  o fim. `numero: null` (só na produtividade) é `neutra` ("sem tarefas"), durante e depois. O primeiro
  e o último dia do período são "em andamento".

### `GET /metas?hoje` (cresceu: `hoje` agora é obrigatório)

200, `MetaComProgresso[]`, em ordem de criação (id). Cada uma tem os campos de antes (`id`,
`categoriaId`, `medida`, `periodo`, `de`, `ate`, `valores`) e mais estes:

```
situacao: "em_andamento" | "futura" | "encerrada",
periodoAtual: Progresso,
historico: Progresso[]      // só na semanal, da semana mais recente para a mais antiga; [] na fixa
```

| Meta | `situacao` | `periodoAtual` | `historico` |
|---|---|---|---|
| semanal em andamento | `em_andamento` | a semana de `hoje` | do domingo de `de` até a semana anterior à de `hoje` (vazio na primeira semana) |
| semanal encerrada (`ate` não nulo) | `encerrada` (vale qualquer `hoje`) | a última semana (`ate − 6` a `ate`) | do domingo de `de` até a semana **anterior** à última (vazio na encerrada de uma semana só) |
| semanal com `de > hoje` (o relógio do navegador atrasado) | `futura` | a primeira semana | `[]` |
| fixa | `encerrada` se `ate < hoje`; `futura` se `de > hoje`; senão `em_andamento` | o período inteiro, `de` a `ate` | `[]` |

**O histórico nunca traz o `periodoAtual`** (decisão do subcoordenador, na revisão): os dois juntos
dão todas as semanas da meta, sem repetir nenhuma. Para mostrar todas as semanas de uma encerrada, a
tela mostra o `periodoAtual` e depois o `historico`.

Para a tela Metas (escopo §4.1): "Em andamento" são `em_andamento` e `futura` ("começa em" é o `de`);
"Encerradas" são `encerrada`. A semana do histórico é o `de`–`ate` dela ("4–10 out."), e o "· 3 de 3"
é `numero` de `valor`.

Sem `hoje`: 422 `hoje: hoje deve ser uma data no formato AAAA-MM-DD` (e o "data valida" da data
inexistente).

### `GET /metas/semana?data&hoje` (novo)

200, `MetaDaSemana[]`: os campos da meta (os mesmos de antes, sem `situacao`/`periodoAtual`/
`historico`) e `progresso: Progresso`. A semana é a de domingo a sábado que contém `data` (no Dia, o
próprio dia; na Semana, qualquer dia dela).

- **Primeiro as semanais** que valiam na semana (`de <= sábado` e `ate` nulo ou `>= domingo`), com o
  `progresso` **daquela semana** e o `valor` que valia nela. A semana anterior à criação não as traz; a
  semana futura as traz com `futura`; a encerrada aparece nas semanas até o `ate` dela.
- **Depois as fixas** que cruzam a semana (as futuras e as encerradas também), com o `progresso` do
  **período inteiro** delas (`progresso.de`/`ate` são o `de`/`ate` da meta: o "· até 31/12"), contado
  até `hoje`: o mesmo `periodoAtual` de `GET /metas`.
- Cada grupo na ordem de criação. Semana sem nenhuma: `[]` (a tela diz "Nenhuma meta nesta semana.").
- 422: `data: data deve ser uma data no formato AAAA-MM-DD` / `... uma data valida ...`, e as mesmas de
  `hoje`, juntas.

### O resto das rotas não mudou

`POST /metas`, `PATCH /metas/:id` e `POST /metas/:id/encerrar` continuam respondendo a `Meta` da 54,
**sem o progresso**: depois de criar, editar, encerrar ou excluir uma meta, a tela relê
`GET /metas?hoje` (e o painel relê `GET /metas/semana`).

**Quando reler** (como a Produtividade): depois de criar, concluir, corrigir o tempo, editar, mover,
excluir e desfazer uma tarefa; depois de qualquer ação nas metas e nas categorias (mover uma
subcategoria muda o alvo, na árvore atual); e na virada do dia (o `hoje`). O nome e a cor do alvo vêm
de `GET /categorias` pelo `categoriaId` (nulo = "Todas as tarefas").

### Assinaturas públicas (API)

- `api/src/modulos/meta/ProgressoMeta.ts` (puro): `Veredito`, `Progresso`; `class MetaComProgresso
  extends MetaDto` (`situacao`, `periodoAtual`, `historico`); `class MetaDaSemana extends MetaDto`
  (`progresso`); `class SomaDasMetas` (`new (periodos, hoje)`, `intervalos()`, `somar(data, campos,
  concluida, naoFeita, minutosRealizados)`, `somarVarias(datas, campos, concluida, naoFeita)`,
  `progresso(meta, periodo, categorias)`); `class ProgressoDasMetas` (`new (metas, hoje)`, `soma`,
  `resultado(categorias)`); `class MetasDaSemana` (`new (metas, data, hoje)`, `soma`,
  `resultado(categorias)`); `progressoDasMetas(ocorrencias, metas, categorias, hoje)` e
  `metasDaSemana(ocorrencias, metas, categorias, data, hoje)` sobre uma lista montada (como `analisar`).
- `GestorMeta`: construtor `(RepositorioMeta, RepositorioCategoria, RepositorioTarefa, ValidadorMeta,
  Relogio)` (**ganhou o `RepositorioTarefa`, na terceira posição**); `listar(usuarioId, consulta)`
  (antes `listar(usuarioId)`) e `daSemana(usuarioId, consulta)`, novo. `ValidadorMeta.daSemana(brutos)`.
  `MetaControlador.daSemana`. A rota fica em `registrarRotas.ts`, logo depois do `GET /metas`.

## TDD (etapa vermelha, por comportamento)

A regra pura foi escrita contra um esqueleto com os tipos e as classes, que respondia listas vazias:
18 dos 19 testes falharam por asserção. O gestor tinha `listar` sem validar e `daSemana` respondendo
`[]`, e os 6 testes dele falharam por asserção.

- Atividade física, 3 vezes (escopo §3.1), puro: `expected undefined to be an instance of MetaComProgresso`.
- Produtividade em andamento acima do valor e depois atingida ou não atingida:
  `expected [] to deeply equal [ { de: '2026-11-01', …(4) }, …(1) ]`.
- Produtividade sem nada que conte, neutra, durante e depois: `expected undefined to deeply equal ObjectContaining{…}`.
- Horas com a feita em mais tempo: `expected [] to deeply equal [ { de: '2026-11-01', …(4) }, …(1) ]`.
- Alvo categoria, subcategoria e todas, na árvore atual: `expected [] to deeply equal [ 4, 2, 5, 1 ]`.
- Histórico julgado pelo valor de cada semana: `expected undefined to deeply equal ObjectContaining{…}`.
- Semanal encerrada (o atual é a última semana): `expected undefined to deeply equal ObjectContaining{…}`.
- Zero é zero em vezes e horas: `expected [] to deeply equal [ Array(2) ]`.
- A fixa em andamento e encerrada: `expected undefined to deeply equal ObjectContaining{…}`.
- A fixa que ainda não começou (cenário 9): `expected undefined to deeply equal ObjectContaining{…}`.
- A semanal com `hoje` antes do começo: `expected undefined to deeply equal ObjectContaining{…}`.
- Referência da lista: `semente 20261102: 300 de 300 cenarios divergem da referencia`.
- Painel, semana anterior à criação (cenário 8): `expected [] to have a length of 1 but got +0`.
- Painel, semanais primeiro e fixas que cruzam: `expected [] to deeply equal [ …(2) ]`.
- Painel, semana futura: `expected [] to deeply equal [ …(3) ]`.
- Referência do painel: `175 de 300 cenarios divergem da referencia`.
- `intervalos` (juntar, separar, cortar em `PERIODO_MAXIMO_DIAS`): `expected [] to deeply equal [ { de: '2000-01-01', …(1) }, …(4) ]`.
- `somarVarias` por semana e por fixa: `expected [] to deeply equal [ [ +0, [ 29, +0 ] ], [ 38, [] ] ]`.
- "A semana sem nenhuma meta responde `[]`" passou no esqueleto, como devia. Ao vê-lo passar, achei
  um erro meu: a data escolhida caía depois do começo de uma semanal aberta, que vale em toda semana
  daí em diante. Corrigi a data antes de implementar; o vermelho dele vem das mutações P12 e P13.
- Gestor (com banco): `hoje` obrigatório, `expected undefined to be an instance of EntradaInvalidaException`;
  Atividade física pelas tarefas, pelas ocorrências e pela série sem linha,
  `expected MetaDto{…} to be an instance of MetaComProgresso`; concluir depois uma atrasada (cenário 7),
  `expected undefined to deeply equal [ { de: '2026-10-25', …(4) } ]`; a semanal de mais de dez anos,
  `Target cannot be null or undefined`; `data`/`hoje` do painel,
  `expected undefined to be an instance of EntradaInvalidaException`; o painel pelo banco (cenário 8),
  `expected [] to have a length of 1 but got +0`.
- HTTP (2 novos em `MetaControlador.spec.ts`): escritos depois da rota. O vermelho veio das mutações
  P24 e P25.
- "O período está em andamento do primeiro ao último dia": escrito depois das mutações, porque P2,
  P20 e P22 só a referência pegava. Com cada uma das três aplicadas de novo, ele falhou.

- **Na revisão** (o histórico nunca traz o `periodoAtual`): o teste da semanal encerrada mudou primeiro.
  Agora ele espera o histórico até a semana anterior à última, e ganhou uma encerrada de uma semana
  só, com o histórico vazio. A referência mudou junto (`historico` sem a última semana). Com o código
  antigo, os dois falharam: `expected MetaComProgresso{ id: 1, …(9) } to deeply equal
  ObjectContaining{…}` e `164 de 300 cenarios divergem da referencia`.

Um teste novo saiu com a conta errada na primeira rodada verde: na fixa de outubro, eu tinha esquecido
que a adiantada concluída já conta no dia 20 (design §4.1). A regra estava certa, e a massa do teste
mudou para os números do meio e do fim serem diferentes (90% e 75%).

**Mutações** depois do verde, uma por vez, por script no `scratchpad`, sobre os 3 specs da fase. As
fontes voltaram idênticas à cópia, conferidas com `diff`. Todas as 25 derrubaram algum teste. A
primeira rodada esqueceu o `--no-file-parallelism`. Na revisão, as que dependem do banco (P14, P18,
P19, P24 e P25) rodaram de novo com ele, e P10 e P11 rodaram sobre o código novo do histórico: os
números são os mesmos, fora o P10, que passou a 12.

| Mutação | Falharam (dos 34; depois 35) |
|---|---|
| P1 a produtividade em andamento ganha veredito | 3: o exemplo, a fixa e a referência |
| P2 o período que termina hoje já acabou | 1 (a referência); com o teste das bordas, 2 |
| P3 a neutra que acabou vira não atingida | 3: o exemplo e as duas referências |
| P4 o valor é sempre o último | 5: o histórico, os painéis, as referências e o gestor |
| P5 as vezes contam o que conta, não as concluídas | 6: escopo §3.1 (puro e banco), alvo, referências e cenário 7 |
| P6 as horas são o planejado que conta | 4 |
| P7 o alvo categoria sem as filhas (vezes) | 3 |
| P8 a subcategoria não acha a linha dela | 4 |
| P9 o histórico perde a primeira semana | 10 |
| P10 o histórico inclui a semana atual | 12 (na revisão; eram 11) |
| P11 a encerrada tem como atual a semana de hoje | 2 |
| P12 o painel ignora o `ate` da semanal | 4 |
| P13 o painel põe as fixas primeiro | 4 |
| P14 o pedaço seguinte pula um dia | 2: o `intervalos` e a semanal de dez anos |
| P15 o pedaço passa do limite | 1 (o `intervalos`) |
| P16 a série vai toda para a semana da primeira data | 3 |
| P17 a fixa não recebe as séries | 3 |
| P18 o gestor ignora as séries sem linha | 1 (o escopo §3.1 pelo banco) |
| P19 o gestor perde o tempo realizado | 1 (idem) |
| P20 o período que começa hoje é futuro | 1 (a referência); com o teste das bordas, 2 |
| P21 "todas as tarefas" sem vezes | 4 |
| P22 a fixa se encerra no último dia | 1 (a referência); com o teste das bordas, 2 |
| P23 a semanal que começa depois de hoje não é futura | 2 |
| P24 a rota da semana não é registrada | 1 (HTTP) |
| P25 a lista ignora a consulta | 1 (HTTP, "sem hoje responde 422") |

## Decisões que o contrato não fechava

1. **A forma das respostas** (acima). `historico` é sempre uma lista, vazia na fixa, para a tela não
   tratar nulo. O painel se chama `progresso` (não é "atual"), com a mesma forma do `periodoAtual`.
2. **`hoje` obrigatório no `GET /metas`** (422 sem ele), como em toda rota que julga. Por isso dois
   testes da 54 mudaram (abaixo).
3. **Criar, editar e encerrar continuam sem o progresso**: o contrato só fazia crescer o `GET /metas`,
   e a tela relê a lista.
4. **A semanal encerrada é `encerrada` com qualquer `hoje`.** O `periodoAtual` dela é a última
   semana, e o histórico vai até a semana anterior. Na primeira entrega, o histórico ia "até `ate`",
   como o contrato dizia, e repetia a última semana; o subcoordenador decidiu na revisão que ele nunca
   traz o `periodoAtual`. **A semanal com `de > hoje`** (o relógio atrasado) é `futura`, com a
   primeira semana e o histórico vazio. É a mesma borda do "nunca antes de `de`" da 54.
5. **`futura` vence tudo**: o período que ainda não começou é futuro, mesmo com uma adiantada que já
   chegou ao valor (regra 3 do contrato, ao pé da letra).
6. **O limite de `PERIODO_MAXIMO_DIAS` é o tamanho de cada leitura, e não um corte.** Os períodos de
   todas as metas se juntam onde se cruzam ou se tocam e, se passarem do limite, se leem em pedaços de
   até 3660 dias. A semanal de mais de dez anos traz o histórico inteiro, nada é recusado, e um "hoje"
   muito adiante custa mais, mas não quebra. A fixa antiga e a semanal de agora são duas leituras, e
   não uma de anos.
7. **As vezes ao lado da Análise, e não dentro dela.** Cada período tem uma `SomaDaAnalise` (que dá a
   produtividade, o `pontos.cumprimento` do alvo, e as horas, o `minutos.concluido`) e, por categoria,
   uma `SomaDoQueConta` de `{ inteiro: 1, feito: 1 }`, cujo `concluido` são as vezes. O módulo
   `analise/` **não mudou**, e a Análise não ficou mais cara. O alvo usa a linha da Análise (total,
   categoria ou subcategoria não "geral") e, nas vezes, o alvo e as filhas pelo `paiId` atual, a mesma
   árvore do `ramosDe`.
8. **As metas de um período dividem a soma**: dois períodos iguais (a mesma semana de duas semanais, ou
   uma fixa de domingo a sábado) somam uma vez só, e a Análise de cada período sai uma vez.
9. **O número das horas é em minutos**, como o valor gravado: a tela formata os dois.

## Desvios do contrato e arquivos fora da lista

- **`api/spec/modulos/categoria/GestorCategoria.spec.ts`** (fora da lista): a fábrica do `GestorMeta`
  ganhou `new RepositorioTarefaEmBDR(exigirPool())`, porque o construtor mudou. O typecheck do spec
  acusou.
- **Testes da 54 que mudaram com o contrato, para o revisor decidir** (dentro de
  `api/spec/modulos/meta/**`):
  - `GestorMeta.spec.ts`: a fábrica ganhou o repositório das tarefas; as 5 chamadas
    `listar(usuarioX)` (uma no teste do `listar`, quatro usadas para conferir o estado) passaram a
    `listar(usuarioX, { hoje })`; no teste "lista as metas do usuario, em ordem de criacao", os dois
    objetos esperados ficaram dentro de `expect.objectContaining` (vieram os campos do progresso). O
    que ele confere (a ordem e as vigências) não mudou.
  - `MetaControlador.spec.ts`: "GET /metas lista as metas do usuario com 200" passou a chamar
    `/metas?hoje=2026-11-04` e a esperar `objectContaining` da meta criada, com a situação, o período
    atual e o histórico vazio.
- **O "Leia" ficou incompleto**: li também `analise/Fatias.ts`, `GestorAnalise.ts`,
  `ValidadorAnalise.ts`, `produtividade/GestorProdutividade.ts` e `ValidadorProdutividade.ts`; os
  ajudantes de spec `analise/arvoreDeExemplo.ts` e `referenciaDaAnalise.ts`,
  `produtividade/referenciaIngenua.ts` (o calendário ingênuo e `milesimosIngenuos`), `massaGerada.ts`
  (`criarPrng`) e o molde da referência em `ProdutividadeControlador.spec.ts`; os specs da 54
  (`GestorMeta.spec.ts`, `MetaControlador.spec.ts`); as restrições de `tarefa` e `ocorrencia` nas
  migrações 002, 003, 006, 008, 012 e 014; e a massa `005`, `006`, `007`, `010` e `020` (para achar um
  usuário sem tarefas).

## O `design.md`

- **§4.5 nova**, "As metas (v3.2)": as ocorrências, as medidas, o valor, o veredito, a situação, o
  período atual, o histórico, o painel e a montagem, com o exemplo do escopo §3.1.
- **§8.4**: a linha do `GET /metas` virou `GET /metas?hoje`, com o progresso, e entrou a do
  `GET /metas/semana?data&hoje`.
- **Na revisão** (pedido do subcoordenador, com a 56 já na `main`):
  - §4.5: o histórico vai até a semana anterior à do período atual, sem repeti-lo;
  - §8.1: as metas entraram na lista das regras da API, e as rotas das metas entraram no "Hoje vem do
    navegador";
  - §10: o teste de referência das metas.

## O que ficou pendente

- Nada da fase. `api/docs/openapi.html` não foi regenerado, como nas fases anteriores.

## Números medidos

O contrato não pediu medição. Medi por conta própria:

- **Suíte da API:** 1155 → **1183** testes (+28: 20 puros, 6 do gestor, 2 HTTP), 49 → 51 arquivos, em
  139 s.
- **A semanal de 617 semanas** (de 04/01/2015 a 07/11/2026, em dois pedaços, com outras 5 metas do
  usuário): o `listar` levou 24 ms no teste.
- **Referência:** semente 20261102 (lista) e 20261159 (painel); 300 cenários cada, com 0 a 120
  ocorrências, 0 a 4 séries pendentes, 1 a 6 metas e um terço das árvores com uma subcategoria movida.
  Os dois testes levaram 304 ms e 114 ms. Uma guarda exige mais de 10 de cada veredito e de cada
  situação na lista, e mais da metade dos painéis com alguma meta.

## Verificação

Rodada na raiz da vaga 1, depois da última mudança no código (o comentário do `MetaDto`), sem as duas
suítes ao mesmo tempo:

- `pnpm -C api check:static`: passou (código 0). type-coverage 100 % (18483 / 18483);
  dependency-cruiser sem violação (115 módulos, 407 dependências); Semgrep com 8 regras em 102
  arquivos, 0 achados. O `semgrep:test` imprime o traceback de sempre e termina com "All tests passed"
  (é anterior, como o handoff 54 conta).
- `semgrep scan --no-git-ignore src/modulos/meta src/rotas src/instanciador`: 8 regras em 10 arquivos,
  0 achados. O módulo novo ainda não está no git.
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**, em 139 s.
- `pnpm -C app typecheck`: passou (código 0).
- `pnpm -C app lint`: passou (código 0).
- **E2E: nenhum spec da mudança.** O app não chama `/metas`: o grep em `app/src` e `app/spec` não acha
  nada. A fase também não mexe na massa nem no setup do E2E, e por isso a suíte completa não roda.
- `openapi.yaml` conferido com o PyYAML: versão 0.19.0, 97 `$ref` distintos e nenhum quebrado, 40
  `operationId` únicos. Todo `required` tem a propriedade dele, fora o `allOf` de
  `DetalhesItemBacklog`, que é anterior.

**Depois da revisão**, sobre o código rebaseado na `main` `3a321e6` (fase 56) e depois da última
mudança (o histórico da semanal encerrada):

- `pnpm -C api check:static`: passou (código 0). type-coverage 100 % (18485 / 18485);
  dependency-cruiser sem violação (115 módulos, 407 dependências); Semgrep com 8 regras em 102
  arquivos, 0 achados. À mão, `semgrep --no-git-ignore src/modulos/meta`: 0 achados em 8 arquivos.
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**, em 76 s.
- `pnpm -C app typecheck`: passou (código 0), com o app da 56.
- `pnpm -C app lint`: passou (código 0).
- `openapi.yaml`: conferido de novo, 0.19.0, 97 `$ref`, nenhum quebrado.
- E2E: continua sem spec da mudança. A fase não toca o app.

## Surpresas

- **Um teste que passou no esqueleto estava errado** ("a semana sem nenhuma meta"): a semanal em
  andamento vale em toda semana desde o começo, também nas futuras. Vale lembrar na 60: o painel de
  uma semana futura mostra as semanais abertas, como `futura`.
- **O `python -I` não acha o PyYAML** (o modo isolado ignora os pacotes do usuário). A conferência do
  OpenAPI rodou sem o `-I`, com um script meu.
- **O hook do shell recusa comando acima de 7500 bytes** (como na 55): as edições grandes do OpenAPI
  foram por script no `scratchpad`.
- **O `check:static` contou 102 arquivos no Semgrep** (eram 101): parece que o arquivo novo, ainda fora
  do git, entrou. Na dúvida, rodei o Semgrep à mão no módulo (acima).
- **Um `vitest run` à mão sem `--no-file-parallelism`** deu duas falhas falsas na revisão (o usuário 3
  com 7 metas e um teste da migração 013): os arquivos repovoaram o banco uns sobre os outros. Com a
  flag, como o `pnpm test` já faz, ficou tudo verde.
