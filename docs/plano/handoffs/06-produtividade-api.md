# Handoff 06 — Produtividade na API

Estado: **completa**. Os cinco comandos passam na vaga 2: `pnpm -C api check:static` (código 0,
Semgrep com 0 achados), `pnpm -C api test` (19 arquivos, **459 testes**; eram 405),
`pnpm -C app typecheck`, `pnpm -C app lint` (os 2 avisos de antes, 0 erros) e
`pnpm -C app test:e2e` (29). Não há migração nesta fase.

## O que ficou pronto

`GET /produtividade` e `GET /produtividade/dias` respondem a regra do design §4.1 para qualquer período,
lendo as ocorrências pelo mesmo caminho do `GET /ocorrencias` (`listarDoPeriodo` + as regras de exceção da
montagem, num lugar só) e somando com uma regra pura. Um teste de referência compara as duas rotas com um
cálculo ingênuo em 50 cenários aleatórios gravados no banco de testes. Com a massa e as 300 séries, o
período de 3660 dias responde em 64 a 149 ms.

## Contratos para a próxima fase

### Rotas (as duas com o autenticador; sem sessão: 401 `SessaoInvalidaException`)

| Rota | Sucesso | Erros |
|---|---|---|
| `GET /produtividade?de&ate&hoje` | 200 `{ pontosConcluidos, pontosTotais, percentual }` | 422 |
| `GET /produtividade/dias?de&ate&hoje` | 200 **array** de `{ data, pontosConcluidos, pontosTotais, percentual }` | 422 |

- `percentual`: inteiro de 0 a 100, `floor(100 × concluídos ÷ totais)`, ou **`null`** quando nada conta
  (a tela mostra "—"). `pontosTotais` é 0 exatamente quando `percentual` é `null`.
- `/dias`: um item por dia de `de` até `min(ate, hoje)`, em ordem de data, **só** os dias com algo que conta.
  Dia futuro nunca aparece, nem com tarefa concluída. Lista vazia quando nada conta (ou `hoje < de`).
- Na massa (usuário 1, hoje = 06/10/2026): semana 04 a 10/10 → `{ 18, 23, 78 }`; `/dias` da mesma semana →
  04/10 `{5,5,100}`, 05/10 `{0,3,0}`, 06/10 `{8,10,80}`. Outubro inteiro → `{ 34, 51, 66 }`; com hoje
  15/11 → `{ 34, 114, 29 }`. Dezembro → `{ 0, 0, null }`. Novembro (só pendentes futuras) → `{ 0, 0, null }`.

**Erros 422** (`EntradaInvalidaException`, envelope `{ codigo, errors }`, todas as mensagens juntas):

| Mensagem | Quando |
|---|---|
| `de: de deve ser uma data no formato AAAA-MM-DD` (idem `ate`, `hoje`) | ausente, repetido na query (vira array) ou não texto |
| `de: de deve ser uma data valida no formato AAAA-MM-DD` (idem `ate`, `hoje`) | data inexistente ou fora do formato |
| `de deve ser anterior ou igual a ate` (sem prefixo) | `de > ate` |
| `o periodo deve ter no maximo 3660 dias` (sem prefixo) | `diasEntre(de, ate) > PERIODO_MAXIMO_DIAS` |

O período é o mesmo schema do `GET /ocorrencias` (as mesmas mensagens). As regras do período só são checadas
quando `de` e `ate` são datas válidas; elas saem junto com o erro de `hoje` (ex.: `de > ate` sem `hoje` →
as duas mensagens, nessa ordem). `hoje` pode cair fora do período.

### Como o app monta `de`, `ate` e `hoje`

- **`hoje`**: a data **local** do navegador (não a UTC), `AAAA-MM-DD`. Toda chamada leva o `hoje`.
- **Dia**: `de = ate =` o dia exibido.
- **Semana**: `de` = o domingo da semana exibida (`PRIMEIRO_DIA_SEMANA = 0`), `ate = de + 6`.
- **Mês**: `de` = dia 1, `ate` = último dia do mês. Os dias dos meses vizinhos que aparecem na grade **não**
  entram no número do cabeçalho (design §4.2).
- **% por dia nas grades** (`/dias`): o mesmo `de`/`ate` da visão. No Mês, as células dos meses vizinhos
  também mostram o % do dia: peça `/dias` com o intervalo visível da grade (o número de cada dia não depende
  do período). *(Decidido pelo subcoordenador; contrato 11 emendado, `decisoes.md`, fase 06.)*
- **Personalizado**: `de` e `ate` do painel; `ate - de ≤ 3660` dias (até 3661 contando as pontas), senão 422.
- Depois de criar, concluir, editar, mover, excluir ou desfazer, o app recarrega as duas rotas (as escritas
  não devolvem a produtividade).

### Assinaturas públicas (API)

- `api/src/modulos/produtividade/Produtividade.ts` (puro):
  - `calcular(ocorrencias: readonly OcorrenciaContavel[], de, ate, hoje): Produtividade`;
  - `porDia(ocorrencias: readonly OcorrenciaContavel[], de, ate, hoje): ProdutividadeDoDia[]`;
  - `OcorrenciaContavel = Pick<Ocorrencia, "data" | "peso" | "concluida">`; `Produtividade`,
    `ProdutividadeDoDia = Produtividade & { data }`;
  - `SomaDoPeriodo` e `SomaPorDia` (`new (de, ate, hoje)`, `somar(data, peso, concluida)`,
    `somarVarias(datasEmOrdemCrescente, peso, concluida)`, `resultado()`): a mesma regra, uma ocorrência por
    vez, sem guardar a lista. `calcular` e `porDia` são as duas sobre elas.
- `GestorProdutividade(repositorioTarefa, validadorProdutividade)`: `doPeriodo(usuarioId, consulta)` e
  `dosDias(usuarioId, consulta)`, com `consulta = req.query`.
- `ValidadorProdutividade.consulta(brutos) → { de, ate, hoje }`.
- `MontagemOcorrencias.ts` (módulo `tarefa`), **nova** `percorrerPesos(dados, de, ate, { uma, varias })`:
  as mesmas ocorrências de `montarOcorrencias`, pelas mesmas regras, entregando só data efetiva, peso e
  conclusão; as ocorrências sem linha de `ocorrencia` de cada série vão juntas em `varias` (datas em ordem
  crescente). `montarOcorrencias` não mudou de assinatura nem de resultado.
- `ValidadorTarefa.ts`: `ocorrenciasSchema` passou a ser exportado (o schema do período).
- `Instanciador`: `getGestorProdutividade()` e `getValidadorProdutividade()`. A produtividade usa o
  `getRepositorioTarefa()`; o `GestorTarefa` não foi tocado.

## TDD (etapa vermelha, por comportamento)

- **`calcular` e `porDia`** (14 testes deixados pelo construtor anterior): rodei contra os stubs e os 14
  falharam com `nao implementado`. O teste "29 de 100 dá 29", que acrescentei, teve o vermelho por mutação:
  com `c / t * 100`, falhou (`28`).
- **`GestorProdutividade`** (24 testes, escritos antes do código): os 24 falharam com os stubs
  (`nao implementado`), inclusive os de 422.
- **Rotas** (`ProdutividadeControlador.spec.ts`, 10 testes, escritos antes do controlador e das rotas): os 10
  falharam com `expected 404 to be 401/200/422`, e as duas referências com `50 de 50 cenarios divergem`.
- **Excluída e movida no gestor**: passaram no primeiro verde. Mutações: "excluída conta" derrubou 4 testes
  ("a ocorrencia excluida nao conta", os dois de outubro e o `dosDias` de 27/09 a 03/10); "movida no dia
  original", outros 4.
- **`somarVarias`** (5 testes): escritos **depois** do código, na otimização de custo (exceção ao fluxo). O
  vermelho veio por mutação: "pendentes contam depois de hoje" derrubou 6 testes; `SomaPorDia.somarVarias`
  sem somar, 5; a série com linha perdendo as ocorrências sem linha, 6.
- **Refatoração da montagem**: coberta pelos testes de `GET /ocorrencias` da 04, que seguiram verdes (146
  nos specs de `tarefa`).

**Teste de referência contra erros plantados** (cada um desfeito; contagem de cenários divergentes em
`/produtividade` e em `/dias`):

| Erro plantado | `/produtividade` | `/dias` |
|---|---|---|
| Futura concluída fora da conta | 13 de 50 | — (dia futuro não entra) |
| Arredondamento normal (`Math.round`) | 6 | 7 |
| Peso da editada ignorado | 14 | 11 |
| Órfã movida para dentro aceita | 6 | 5 |
| Excluída conta | 11 | 9 |
| Movida conta no dia original | 3 | 11 |

## Decisões que o contrato não fechava

- **Formato**: objeto em `/produtividade`, array puro em `/dias` (como `/ocorrencias`).
- **Validação**: `z.intersection(ocorrenciasSchema, { hoje })`, para reaproveitar o schema e as mensagens do
  período e ainda devolver o erro de `hoje` junto. Para isso, `ocorrenciasSchema` foi exportado.
- **Reuso sem duplicar as regras** (o ponto delicado):
  - o reuso direto (`montarOcorrencias` + soma) levou de **0,4 a 1,1 s** nos 3660 dias com as 300 séries
    (abaixo). Por isso, pela decisão já tomada, extraí da montagem uma função privada `percorrer`, que é o
    único lugar das regras (excluída, editada, movida para dentro e para fora, órfã);
  - `montarOcorrencias` e `percorrerPesos` passam por ela. A lista e a ordem continuam só em
    `montarOcorrencias`;
  - de quebra, saiu o `Set` de datas expandidas da montagem: ele era redundante, porque a movida para dentro
    já exige a data original fora do intervalo, e a expansão só visita datas de dentro.
- **Soma em bloco**: as ocorrências sem linha de `ocorrencia` de cada série vão à soma de uma vez
  (`varias`), e as outras, uma a uma (`uma`). Sem isso, a rota ficava em 150 a 290 ms (ver Surpresas).
- **O gestor usa as somas (`SomaDoPeriodo`/`SomaPorDia`), e não `calcular`/`porDia`**, para não montar uma
  lista de 256 mil objetos. As duas funções puras do contrato existem, são testadas e são escritas sobre as
  mesmas somas.
- **Não usei o laço sobre inteiros do motor**: o motor não foi tocado.
- **Referência ingênua**: o calendário, `casaIngenuo` e `expandirIngenuo` da fase 03 vivem no
  `MotorRepeticao.spec.ts`, sem export. Copiei-os, sem mudar a lógica, para
  `spec/modulos/produtividade/referenciaIngenua.ts`, com um aviso no topo. A soma ingênua segue o §4.1 passo
  a passo, e o percentual é achado por busca inteira (o maior `p` com `p × totais ≤ 100 × concluídos`), sem
  divisão.
- **Cenários**: semente 20261006, usuários 1001 a 1050, tarefas a partir do id 20000. Cada cenário tem de 0 a
  12 avulsas e de 0 a 5 séries (diária, semanal, mensal nos dois tipos, anual; término nunca, em ou após N),
  com até 8 linhas por série:
  - concluída 30 %, excluída 20 % (às vezes também concluída), editada no lugar com outro peso 10 %, movida
    até 45 dias para qualquer lado 40 % (às vezes excluída);
  - e uma linha órfã em 20 % das séries.

  O período é de um dia, uma semana, um mês, até 400 dias ou até 3660, e o `hoje` cai dentro, antes ou
  depois dele. Na falha, a mensagem traz a semente, a contagem e o primeiro cenário inteiro em JSON. As linhas
  `editada` são gravadas por SQL (`massaGerada.ts`), respeitando os checks da 003.
- **"Atrasada concluída depois"** é testada com o usuário 3: cria pela API uma avulsa em 01/10, vê 0 %,
  conclui em 06/10 e vê 100 % no dia 01/10.
- **O custo é medido pela rota HTTP inteira** (o handler, mais o HTTP de uma resposta de poucos bytes). A
  primeira rodada aquece e vale a melhor de 5. As 300 séries vão para o usuário 1, que já tem a massa, e são
  apagadas no `finally`.

## Arquivos fora da lista do contrato

- `api/src/modulos/tarefa/MontagemOcorrencias.ts`: a extração de `percorrer`, mais `percorrerPesos`. A
  assinatura e o resultado de `montarOcorrencias` não mudaram. **Atenção, fase 05:** se ela mexeu na
  montagem, o conflito está aqui. As regras de exceção agora moram em `percorrer`, e quem acrescentar uma
  regra nova deve pô-la lá, para valer nas duas saídas.
- `api/src/modulos/tarefa/ValidadorTarefa.ts`: só `export` em `ocorrenciasSchema`.
- Helpers de spec novos (não são specs): `massaGerada.ts`, `referenciaIngenua.ts` e `cenariosAleatorios.ts`.
- **"Leia" incompleta**: para reusar a consulta, li `MontagemOcorrencias`, `MotorRepeticao` e o spec dele
  (a referência e a mistura das 300 séries), `DataCivil`, `Rrule`, `ValidadorTarefa`, partes de
  `GestorTarefa`/`RepositorioTarefa(EmBDR)`/`TarefaControlador`, `registrarRotas`, `Instanciador`, as
  migrações 002 e 003, a massa `010`/`020` e partes do handoff 03.

## Pendente

- ~~Decidir no app se as células dos meses vizinhos na grade do Mês mostram o % do dia.~~ Decidido: mostram
  (contrato 11 emendado).
- `api/docs/openapi.html` não foi tocado, como nas fases 02 e 04.
- A referência ingênua ficou duplicada entre os specs do motor e da produtividade. Unificá-la exige mexer
  no spec da fase 03.

## Números medidos

GET `/produtividade` de 3660 dias (01/01/2026 a 09/01/2036), usuário 1 com a massa mais as 300 séries da
tarefa 11 da fase 03 (mesma semente; 256 237 ocorrências). "Com linhas" acrescenta 2910 linhas de
`ocorrencia`: 10 por série, concluídas, excluídas e movidas.

| Caminho | Sem linhas | Com 2910 linhas |
|---|---|---|
| Reuso direto (`listarDoPeriodo` + `montarOcorrencias` + soma), medido em spec | 403 a 1045 ms | 978 a 1072 ms |
| Lista sem ordenar (1ª variante) | 68 a 111 ms (até 475 sob carga) | 85 a 111 ms (até 476) |
| Uma visita por ocorrência, sem lista (2ª) | 143 a 233 ms na rota | 175 a 292 ms na rota |
| **Final (soma em bloco das sem linha)**, rota, melhor de 5 | **64 a 77 ms** | **121 a 149 ms** |

- Só o banco (`listarDoPeriodo`) levou de 5 a 40 ms sem linhas e de 13 a 100 ms com elas.
- A expansão sozinha das 300 séries, no mesmo processo da rota, levou de 44 a 67 ms; no spec do motor, 13 a
  28 ms.
- O alvo de 300 ms não foi afrouxado. Mês e semana: poucos ms.

## Surpresas

- **O mesmo código puro roda ~3× mais devagar num processo que montou o `Instanciador` e as rotas.**
  Medi intercalando, com a mesma soma das 300 séries:
  - spec isolado: expansão de 15 a 20 ms e soma inteira de 31 a 50 ms;
  - spec das rotas: de 47 a 60 ms e de 99 a 116 ms.

  Bissecção: importar `express` ou o `Instanciador`, abrir o pool ou escutar um `http` cru não causa isso.
  Construir o `Instanciador` com `registrarRotas`, ou só `getGestorTarefa` com `getGestorProdutividade`,
  causa. Às vezes o efeito começa no meio das rodadas, o que sugere desotimização do V8, e não carga. Não
  achei a causa. O processo de produção tem as rotas montadas, então o número da rota é o representativo.
  Foi por isso que fiz a soma em bloco.
- **A máquina é dividida com as outras vagas.** Durante a fase, havia E2E (chrome-headless) e suítes
  rodando, e os tempos variaram de 3 a 5× de um minuto para outro. O teste de custo usa o melhor de 5.
- `Iterable<T>` reprova o `type-coverage --strict` (o `TReturn` padrão é `any`). As funções puras recebem
  `readonly OcorrenciaContavel[]`.
- `import-x/no-unused-modules` também vale para os helpers de spec: tipo exportado sem importador reprova o
  lint.
- Pendência 1 (parser de `date[]`): não se aplica, esta fase não lê `date[]`. Pendência 2 (Semgrep): a
  mensagem "config files produced errors" apareceu numa rodada, com código 0 e 0 achados.
