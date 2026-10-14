# Handoff 29 — Análise na API

Estado: **completa**. Verificação no fim deste arquivo. O app não mudou. Nenhuma migração.

## O que ficou pronto

`GET /analise` responde, para um período e o hoje do navegador, o planejado, o concluído, o que conta e o
cumprimento por categoria e por subcategoria (com a "geral"), em pontos e em minutos, mais o total e a
contagem das de dia inteiro; `GET /analise/fatias` responde o concluído fatiado pelo período, por categoria
ou pelas subcategorias de uma. A regra é pura, soma pelo mesmo percurso e pela mesma soma da produtividade
(sem uma terceira cópia do "o que conta"), e um teste de referência a compara com um cálculo ingênuo dia a
dia em 50 cenários gravados no banco, junto com a igualdade com o painel.

## Contratos para a próxima fase (30 e 31)

### `GET /analise?de&ate&hoje` (autenticador; sem sessão, 401 `SessaoInvalidaException`)

200, objeto sem envelope:

```json
{
  "categorias": [
    {
      "id": 6, "nome": "FAR", "cor": "rosa", "arquivada": false,
      "pontos":  { "planejado": 20, "concluido": 8, "contam": 10, "cumprimento": 80 },
      "minutos": { "planejado": 30, "concluido": 0, "contam": 30, "cumprimento": 0 },
      "diaInteiro": 2,
      "subcategorias": [
        { "id": 7, "nome": "Aparência", "geral": false, "arquivada": false,
          "pontos": { "planejado": 10, "concluido": 0, "contam": 0, "cumprimento": null },
          "minutos": { "planejado": 0, "concluido": 0, "contam": 0, "cumprimento": null },
          "diaInteiro": 1 },
        { "id": 8, "nome": "Habilidades sociais", "geral": false, "arquivada": false,
          "pontos": { "planejado": 10, "concluido": 8, "contam": 10, "cumprimento": 80 },
          "minutos": { "planejado": 30, "concluido": 0, "contam": 30, "cumprimento": 0 },
          "diaInteiro": 1 }
      ]
    },
    {
      "id": 1, "nome": "Saúde", "cor": "verde", "arquivada": false,
      "pontos": { "planejado": 13, "concluido": 10, "contam": 13, "cumprimento": 76 },
      "minutos": { "planejado": 0, "concluido": 0, "contam": 0, "cumprimento": null },
      "diaInteiro": 3,
      "subcategorias": [
        { "id": 1, "nome": "Saúde", "geral": true, "...": "5 de 5, 100" },
        { "id": 4, "nome": "Atividade física", "geral": false, "...": "0 de 3, 0" },
        { "id": 3, "nome": "Tratamento da dor", "geral": false, "...": "5 de 5, 100" }
      ]
    }
  ],
  "total": {
    "pontos":  { "planejado": 33, "concluido": 18, "contam": 23, "cumprimento": 78 },
    "minutos": { "planejado": 30, "concluido": 0, "contam": 30, "cumprimento": 0 },
    "diaInteiro": 5
  }
}
```

(É a massa: usuário 1, semana de 04 a 10/10/2026, hoje 06/10. As linhas com `"..."` estão resumidas aqui; a
resposta traz `arquivada`, `pontos`, `minutos` e `diaInteiro` em todas.)

- **Os quatro números**, em `pontos` (pesos) e em `minutos` (duração): `planejado` = todas as ocorrências do
  período, inclusive as futuras pendentes; `concluido` = as concluídas; `contam` = as que contam no design
  §4.1 (2) (até hoje e as futuras já concluídas); `cumprimento` = `floor(100 × concluido ÷ contam)`, ou
  **`null`** com `contam` zero (a tela mostra "—"). Num período que já passou, `planejado === contam`.
- **Minutos:** só as tarefas com hora; a duração vai do início ao término, inteira no dia do início (a que
  atravessa a meia-noite também). `diaInteiro` = quantas ocorrências do período (todas, como o planejado) não
  têm hora: entram nos pontos e ficam fora dos minutos. A tela escreve "12 h 30" (decisão da montagem).
- **`categorias`:** só as que têm alguma ocorrência no período (nela ou numa subcategoria), arquivadas
  inclusive, em ordem de pt-BR (`ordenarPorNome`, a mesma do `GET /categorias`). `cor` é a da categoria.
- **`subcategorias`:** a **"geral"** primeiro (`geral: true`, com o **id e o nome da própria categoria**:
  é o que está direto nela), se houver algo direto nela; depois as subcategorias com ocorrência, em ordem de
  pt-BR. A categoria soma exatamente as linhas dela. `arquivada` em cada uma.
- **`total`:** todas as ocorrências do período. Em pontos, é o painel: `total.pontos.concluido` =
  `pontosConcluidos`, `total.pontos.contam` = `pontosTotais`, `total.pontos.cumprimento` = `percentual` do
  `GET /produtividade` do mesmo período. As categorias somam o mesmo (testado nos 50 cenários).
- **Árvore atual:** mover uma subcategoria leva o histórico junto (a Análise de um período passado muda).
- **Até a fase 27:** uma tarefa sem categoria (`categoriaId` nulo) entra só no `total`; aí as categorias
  deixam de somar o painel. Depois da 27, não existe.

**Erros:** os do `GET /produtividade`, com as mesmas mensagens (422 `EntradaInvalidaException`, todas
juntas): `de: de deve ser uma data no formato AAAA-MM-DD` (idem `ate`, `hoje`), `... uma data valida no
formato AAAA-MM-DD`, `de deve ser anterior ou igual a ate`, `o periodo deve ter no maximo 3660 dias`.

### `GET /analise/fatias?de&ate[&categoria]` (autenticador; sem sessão, 401)

200, objeto sem envelope. Sem `hoje`: o concluído não depende dele (se vier, é ignorado).

```json
{
  "tipo": "semana",
  "fatias": [
    { "de": "2026-10-01", "ate": "2026-10-03",
      "concluido": [ { "id": 6, "pontos": 4, "minutos": 0 }, { "id": 1, "pontos": 3, "minutos": 30 } ] },
    { "de": "2026-10-04", "ate": "2026-10-10",
      "concluido": [ { "id": 6, "pontos": 8, "minutos": 0 }, { "id": 1, "pontos": 10, "minutos": 0 } ] },
    { "de": "2026-10-11", "ate": "2026-10-17", "concluido": [] },
    { "de": "2026-10-18", "ate": "2026-10-24", "concluido": [ { "id": 6, "pontos": 9, "minutos": 30 } ] },
    { "de": "2026-10-25", "ate": "2026-10-31", "concluido": [] }
  ]
}
```

- **A regra da fatia** (`tipo`), pelo tamanho do período **em dias contando as pontas** (`diasEntre + 1`):
  até `FATIA_DIARIA_MAXIMA_DIAS` (14), `"dia"`; até `FATIA_SEMANAL_MAXIMA_DIAS` (92), `"semana"` (domingo a
  sábado); acima, `"mes"`. A primeira e a última fatia são cortadas nas bordas. Exemplos:
  - Semana 04–10/10/2026: `dia`, 7 fatias;
  - Mês de outubro de 2026 (01/10 é quinta): `semana`, 01–03, 04–10, 11–17, 18–24, 25–31;
  - Ano: `mes`, 12 fatias (01–31/01, 01–28/02 ou 29/02, …);
  - Personalizado: 14 dias → `dia`; 06/10–20/10 (15 dias) → `semana`, 06–10, 11–17, 18–20;
    01/10–31/12 (92 dias) → `semana`, 14 fatias; 15/10/2026–15/01/2027 (93 dias) → `mes`, 15–31/10, 11, 12,
    01–15/01.
- **Todas as fatias vêm**, mesmo as sem nada concluído (`concluido: []`), em ordem de data.
- **`concluido`:** só as entradas com algo concluído na fatia (`pontos > 0`), na ordem do `GET /analise`.
  Sem `categoria`, uma entrada por categoria (ela e as subcategorias juntas), com o id da categoria. Com
  `categoria=<id>`, uma por subcategoria dela, mais a "geral" com o **id da própria** (primeiro). A tela
  junta os nomes e as cores pelo id, com o `GET /analise` do mesmo período.
- `minutos` é a duração das concluídas com hora; uma concluída de dia inteiro dá `pontos` e `minutos: 0`.
- As fatias somam o `concluido` do `GET /analise` do mesmo período (as duas batem com a referência).

**Erros:**

| Status | Mensagem | Quando |
|---|---|---|
| 422 | as do período (`de`, `ate`, `de deve ser anterior ou igual a ate`, `o periodo deve ter no maximo 3660 dias`) | como no `GET /ocorrencias` |
| 422 | `categoria: categoria deve ser um numero` / `... um numero inteiro` / `... maior que zero` / `... um numero valido` | formato (junto com as do período) |
| 404 `NaoEncontradoException` | `Categoria nao encontrada` | a categoria não existe ou é de outro usuário |
| 422 | `categoria: categoria deve ser uma categoria, e nao uma subcategoria` | o id é de uma subcategoria |

Ordem: o formato (todas as mensagens juntas), depois o 404, depois o 422 da subcategoria. Arquivada vale.

### Como o app monta `de`, `ate` e `hoje`

- **`hoje`**: a data **local** do navegador, `AAAA-MM-DD`, como na produtividade (o relógio do app, fase 17).
- **Semana**: `de` = o domingo da semana exibida, `ate = de + 6` → fatias por dia.
- **Mês**: `de` = dia 1, `ate` = último dia do mês → fatias por semana (os dias dos meses vizinhos não
  entram, como no design §4.2).
- **Ano**: `de` = 01/01, `ate` = 31/12 → fatias por mês.
- **Personalizado**: `de` e `ate` da calculadora; `diasEntre(de, ate) ≤ 3660`, senão 422. A fatia sai do
  tamanho (acima).
- As duas rotas com o mesmo `de` e `ate`; o `hoje` só no `GET /analise`. O detalhe de uma categoria pede
  `GET /analise/fatias?...&categoria=<id da categoria>` (a tabela já tem as subcategorias no `GET /analise`).
- Depois de criar, concluir, editar, mover, excluir ou desfazer, e na virada do dia, recarregue as duas,
  como a produtividade.

### Assinaturas públicas (API)

- `api/src/modulos/analise/Analise.ts` (puro): `analisar(ocorrencias, categorias, de, ate, hoje): Analise`;
  `SomaDaAnalise` (`new (de, ate, hoje)`, `somar(data, campos, concluida)`, `somarVarias(datas, campos,
  concluida)`, `resultado(categorias)`); `class Analise { categorias; total }`; `type Numeros`;
  `OcorrenciaDaAnalise`; `minutosDe(campos)`; `ramosDe(categorias)` (a árvore em ordem de pt-BR).
- `api/src/modulos/analise/Fatias.ts` (puro): `fatiar(de, ate): { tipo, fatias: { de, ate }[] }`;
  `fatiarConcluido(ocorrencias, categorias, de, ate, pedida)`; `SomaDasFatias` (`new (de, ate)`, `somar`,
  `somarVarias`, `resultado(categorias, pedida)`); `class FatiasDaAnalise { tipo; fatias }`.
- `GestorAnalise(repositorioTarefa, repositorioCategoria, validadorAnalise)`: `doPeriodo(usuarioId,
  consulta)` e `dasFatias(usuarioId, consulta)`, com `consulta = req.query`.
- `ValidadorAnalise`: `consulta(brutos) → { de, ate, hoje }` (o schema da produtividade) e
  `fatias(brutos) → { de, ate, categoria? }`.
- `Instanciador`: `getGestorAnalise()` e `getValidadorAnalise()`. Rotas em `registrarRotas.ts`.
- Constantes: `FATIA_DIARIA_MAXIMA_DIAS = 14` e `FATIA_SEMANAL_MAXIMA_DIAS = 92` (`constantes.ts`, design §9;
  só na API: o app não fatia).

### O que mudou no percurso da produtividade

- **`percorrerPesos` virou `percorrerContaveis`** (`MontagemOcorrencias.ts`): a visita recebe
  `(data, campos, concluida)`, com `campos: CamposContaveis = Pick<Tarefa, "peso" | "categoriaId" | "hora" |
  "horaFim">` (os da edição "Esta tarefa", se houver), e não mais só o peso. A produtividade lê `{ peso }`
  dele; a Análise, os quatro. As ocorrências sem linha de cada série continuam indo juntas em `varias` (com
  os campos da série). O `GestorProdutividade` só mudou na chamada.
- **Os campos da editada moram num lugar só** (`camposDe(tarefa, excecao)`, privado da montagem): o
  `ocorrenciaDaSerie` (a lista do `GET /ocorrencias`) e o `percorrerContaveis` (as somas) usam a mesma função.
  Era metade da pendência "Regra duplicada na soma" (o peso da editada em duas cópias); essa metade está
  resolvida. O resultado do `GET /ocorrencias` não mudou (os 324 testes de `tarefa` e `produtividade`
  ficaram verdes na refatoração).
- **O "o que conta" não ganhou cópia:** a Análise soma pelo `SomaDoPeriodo` da produtividade. O concluído e o
  `contam` saem dele com o hoje do navegador; o **planejado sai dele com o hoje no fim do período** (tudo o
  que está no período conta), e a contagem das de dia inteiro, com peso 1 do mesmo jeito. A outra metade da
  pendência (`somar` × `somarVarias` dentro do `SomaDoPeriodo`) continua como estava, sem mudança.
- `Produtividade.ts` exporta `percentual(concluidos, totais)`: o cumprimento usa a mesma conta.
- `ValidadorProdutividade.ts` exporta o schema da consulta (`consultaProdutividadeSchema`, antes
  `consultaSchema`, privado).

## TDD (etapa vermelha, por comportamento)

- **Regra pura** (`Analise.spec.ts`, 8, e `Fatias.spec.ts`, 10), escrita contra stubs que devolviam vazio:
  17 de 18 falharam por asserção (`expected [] to deeply equal [ { id: 9, nome: 'Carreira', …(6) } ]`,
  `expected { tipo: 'dia', fatias: [] } to deeply equal { tipo: 'semana', …(1) }`, `expected +0 to be 59`…).
  O 18º ("a noite de sábado não entra na semana seguinte") passava com o stub; o vermelho dele é a mutação M7.
- **Gestor** (`GestorAnalise.spec.ts`, 10), contra um gestor que não validava e devolvia vazio: 10 de 10
  falharam por asserção (`expected [] to deeply equal [ { id: 6, nome: 'FAR', …(6) }, …(1) ]`, `expected
  { planejado: +0, … } to deeply equal { planejado: 114, … }`, `promise resolved "FatiasDaAnalise{…}" instead
  of rejecting`, `expected undefined to be an instance of EntradaInvalidaException`).
- **HTTP** (`AnaliseControlador.spec.ts`, 10), sem as rotas registradas: 10 de 10 falharam (`expected 404 to
  be 401/200/422`; as duas referências com `semente 20261014: 50 de 50 cenarios divergem da referencia`; a
  igualdade com o painel com `TypeError` ao ler o corpo HTML do 404). Com as rotas, os 10 passaram de primeira.
- **Refatoração do percurso:** coberta pelos specs de `tarefa` e `produtividade` (324 testes), verdes antes e
  depois.

**Erros plantados** (script em `scratchpad`, fora da raiz; cada um desfeito; 38 testes da Análise):

| Mutação | Falharam |
|---|---|
| M1 a futura pendente fora do planejado | 9, a referência com **17 de 50** cenários |
| M2 a véspera que atravessa a meia-noite conta no primeiro dia (o gestor lendo `de − 1`) | 4: a referência (**8 de 50**), a das fatias, a igualdade com o painel (7 de 50) e o da massa 040 |
| M3 a noite conta só até a meia-noite | 7, as duas referências (25 e 15 de 50) |
| M4 a subcategoria nunca arquivada | 3, a referência (2 de 50) |
| M5 a semana da fatia começa na segunda | 7, a referência das fatias (16 de 50) |
| M6 o limite da fatia diária exclusivo (`<`) | 1 (o Personalizado de 14 dias) |
| M7 o planejado e a contagem pegam dias antes do período | 1 (a noite de sábado) |
| M8 a "geral" some quando há subcategorias | 12, a referência (16 de 50) e a igualdade com o painel (14 de 50) |
| M9 a fatia conta a pendente | 6, a referência das fatias (22 de 50) |

M6 e M7 só os testes de exemplo pegam: os cenários da referência têm 1, 7, 27 a 30, 31 a 400 e 401 a 3660
dias (nunca 14 ou 15 em ponto), e o gestor só visita o período exato.

## Decisões que o contrato não fechava

1. **Formato** (acima): objetos sem envelope; `pontos` e `minutos` com os mesmos quatro nomes; `diaInteiro`
   em toda linha e no total (a tela do detalhe também pode dizer "N de dia inteiro fora").
2. **A "geral" é uma linha das subcategorias**, com `geral: true` e o id e o nome da própria categoria,
   primeiro. Nas fatias do detalhe, o mesmo id. Assim a tela não precisa de um id inventado.
3. **"Tem ocorrência no período" = `pontos.planejado > 0`** (todo peso é pelo menos 1).
4. **A contagem de dia inteiro é de todas as do período** (o conjunto do planejado), não só das que contam.
5. **As fatias vêm esparsas** (só quem concluiu algo na fatia), e todas as fatias vêm. A tela preenche os
   zeros que o gráfico pedir.
6. **`categoria` das fatias:** 404 quando não é do usuário (como o `:id` das categorias) e 422 quando é uma
   subcategoria (o detalhe é de categoria). A arquivada vale.
7. **O planejado pela soma da produtividade com o hoje no fim do período**, e não por uma soma nova: é o que
   evita a terceira cópia do "o que conta" e do "está no período".
8. **Até a fase 27, a tarefa sem categoria entra só no total** (não há linha "sem categoria").
9. **O tamanho do período para a fatia conta as pontas** (a Semana tem 7 dias), ao contrário do
   `PERIODO_MAXIMO_DIAS`, que limita `diasEntre(de, ate)`.

## Desvios do contrato e arquivos fora da lista

- **`api/src/modulos/tarefa/Horario.ts`:** só `export` em `duracaoEmMinutos` (o handoff 21 pedia isso a
  quem fosse usar).
- **`api/spec/modulos/produtividade/massaGerada.ts`:** `TarefaGerada` e a edição ganharam `horaFim?` e
  `categoria?` (o nome), opcionais; sem eles, o comportamento de antes (término 30 min depois, "Trabalho").
  O teste de referência da Análise reusa o gerador e a gravação da fase 06 em vez de duplicá-los.
- **Helpers novos de spec** (dentro de `api/spec/modulos/analise/`): `arvoreDeExemplo.ts` (a árvore e as
  ocorrências dos testes puros) e `referenciaDaAnalise.ts` (o gerador decorado e a conta ingênua; reusa
  `gerarCenario`, `expandirIngenuo`, `indiceDe` e `textoDe` da fase 06).
- **"Leia" incompleta:** li também `Horario.ts`, `ExcecaoOcorrencia.ts`, `Tarefa.ts`, `Ocorrencia.ts`,
  `RepositorioTarefa.ts`, `Categoria.ts`, `CategoriaDto.ts`, `RepositorioCategoria.ts`, trechos de
  `ValidadorTarefa`, `ValidadorCategoria`, `GestorCategoria`, `DataCivil`, `entrada.ts`, `Instanciador`,
  `registrarRotas`, as configs do ESLint e do dependency-cruiser, os specs e helpers da produtividade, a
  massa `010` e `020`, e o `openapi.yaml`.
- **Desvio de processo:** um comando meu ficou preso (um `cat > /tmp/x` esperando a entrada) e deixou um
  arquivo vazio `/tmp/x`, fora da raiz; apaguei-o. Nada mais foi escrito fora da raiz, salvo o script de
  mutações e os logs no `scratchpad` da sessão.

## Pendências recebidas

1. **Regra duplicada na soma:** sem terceira cópia; o peso da editada (e agora a categoria e o horário) num
   lugar só (`camposDe`). `somar` × `somarVarias` continuam duplicados, intocados.
2. **Custo:** medido como na fase 06, mesmo alvo (300 ms), sem afrouxar (abaixo).
3. **Véspera:** a Análise lê o período exato (`listarDoPeriodo(de, ate)` + `percorrerContaveis`). Provado
   pela massa 040 (a Viagem de 27/06 não entra na semana de 28/06) e pela mutação M2.
4. **Massa do usuário 1:** nenhuma massa SQL nova. O `GestorAnalise.spec.ts` move Aparência para Saúde e
   arquiva FAR do usuário 1, e desfaz os dois no `finally`; os testes que leem 2026 usam a 040 como o handoff
   24 a descreve (a semana de 21 a 27/06: 55 pontos, 1645 min = 27 h 25).
5. **Semgrep:** os arquivos novos foram para o índice (`git add`, sem commit). 0 achados em 83 arquivos, sem
   erro intermitente.

## O que ficou pendente

- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores. O `openapi.yaml` passou a
  **0.9.0**; o YAML e os 169 `$ref` foram conferidos com o `js-yaml`.
- O `decisoes.md` (fase 21) e o handoff 06 citam `percorrerPesos`, que agora se chama `percorrerContaveis`.

## Números medidos

- **Custo** (`GET /analise` de 3660 dias, 01/01/2026 a 09/01/2036, usuário 1 com a massa e as 300 séries da
  fase 06; melhor de 5 depois de aquecer): **74,4 ms** sem linhas e **113,2 ms** com as 2910 linhas de
  `ocorrencia`. Na mesma rodada, o `GET /produtividade` deu 22,4 e 36,5 ms. A Análise custa cerca de 3× a
  produtividade (quatro ou cinco `SomaDoPeriodo` por categoria, uma delas indo até o fim do período), dentro
  do alvo de 300 ms, que não mudou.
- **Suíte da API:** 741 → **779** testes (+38: 8 e 10 puros, 10 do gestor, 10 HTTP), 31 arquivos, 73 s.
- **Referência:** semente 20261014, usuários 1001 a 1050, tarefas a partir de 20000; 50 cenários, cada um
  com 3 chamadas da Análise e 1 da produtividade.

## Verificação

Rodada depois da última mudança no código, na raiz da vaga 1, uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0; type-coverage 100 %, 11329 / 11329; dependency-cruiser sem
  violação em 96 módulos; `semgrep:test` 8 de 8; Semgrep com 0 achados em 83 arquivos);
- `pnpm -C api test`: passou, 31 arquivos e **779 testes**, em 73 s;
- `pnpm -C app typecheck`: passou (código 0);
- `pnpm -C app lint`: passou (código 0);
- `pnpm -C app test:e2e`: passou, **211 testes em 9,5 min** (com o de preparar o banco), numa rodada só, sem
  mudar o app.

## Surpresas

- O mesmo `SomaDoPeriodo` com o hoje no fim do período dá o planejado: não foi preciso mexer na soma da
  produtividade para ter o número novo.
- Os limites da fatia (14/15 e 92/93 dias) só são pegos pelos testes de exemplo: a referência nunca sorteia
  esses tamanhos. Vale lembrar se alguém mexer no gerador de períodos.
