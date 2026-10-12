# Handoff 04 — Repetidas: criar, listar, concluir, excluir

Estado: **completa**. Os cinco comandos de verificação passam na vaga 1: `pnpm -C api check:static`
(código 0, Semgrep com 0 achados e sem o aviso "config files produced errors"), `pnpm -C api test`
(16 arquivos, **405 testes**, eram 331), `pnpm -C app typecheck`, `pnpm -C app lint` e
`pnpm -C app test:e2e` (2). A 003 só foi aplicada no banco de testes da vaga; o banco de
desenvolvimento fica para o coordenador.

## O que ficou pronto

A migração 003 (tabela `ocorrencia`), séries no `POST /tarefas` com o início normalizado e a
`regra` em RRULE, `GET /tarefas/:id` com a repetição estruturada, `GET /ocorrencias` que expande as
séries e aplica as exceções (inclusive a movida para dentro e para fora do intervalo), a conclusão
por ocorrência e a exclusão com os três escopos, tudo numa transação por operação. Uma série que
fica sem nenhuma ocorrência visível depois de uma exclusão é apagada (ajuste pedido na revisão). A
massa ganhou três séries em outubro de 2026 sem tocar no exemplo do §4.1.

## Contratos para a próxima fase

### Rotas (mudanças desta fase; o resto segue o handoff 02)

| Rota | Avulsa | Repetida |
|---|---|---|
| `POST /tarefas` | como antes; `repeticao` ausente ou `null` | `repeticao` estruturada → **201** `{ tarefa, alteracaoId: null }`, com `data` já normalizada |
| `GET /tarefas/:id` | `repeticao: null` | `repeticao` estruturada; `concluida: false`, `concluidaEm: null` sempre |
| `PATCH /tarefas/:id` | como antes (`repeticao` no corpo → 422 `repetição ainda não suportada`) | **422** `edicao de tarefa repetida ainda nao suportada` (sem alterar nada) |
| `PUT /tarefas/:id/conclusao` | `{ concluida }`; `dataOriginal` → **422** | `{ concluida, dataOriginal }` → 200 `{ tarefa: <a série>, alteracaoId: null }` |
| `DELETE /tarefas/:id` | sem query → 204; `escopo` ou `dataOriginal` → **422** | `?escopo=esta\|seguintes\|todas&dataOriginal=AAAA-MM-DD` → **204**; a série que fica sem ocorrência visível é apagada |
| `GET /ocorrencias?de&ate` | | avulsas e ocorrências de série juntas, numa ordem só |

- A resposta da conclusão de uma ocorrência traz a **série** (com `concluida: false`); o estado da
  ocorrência só sai em `GET /ocorrencias`. **O app recarrega `/ocorrencias` depois de concluir ou
  excluir.**
- A `repeticao` da resposta vem de `deRrule(regra)`: `diasSemana` em ordem crescente, mesmo que o
  pedido viesse fora de ordem.
- `escopo` repetido na query (`?escopo=esta&escopo=todas`) chega como array e responde 422.

**Erros novos** (todos no envelope `{ codigo, errors }`):

| Status | Mensagem | Quando |
|---|---|---|
| 422 | `repeticao.<campo>: <texto do esquemaRepeticao>` | repetição inválida (o caminho vem do zod, ex. `repeticao.intervalo: intervalo deve ser um numero`) |
| 422 | `repeticao: a repeticao termina antes da primeira ocorrencia` | `em` antes do início normalizado; também quando a primeira ocorrência passaria de 9999-12-31 |
| 422 | `edicao de tarefa repetida ainda nao suportada` | `PATCH` numa repetida (sem prefixo de campo) |
| 422 | `dataOriginal: dataOriginal e obrigatoria na tarefa repetida` | conclusão ou exclusão de repetida sem ela |
| 422 | `escopo: escopo e obrigatorio na tarefa repetida` | exclusão de repetida sem escopo (sai junto com a de cima, se faltarem os dois) |
| 422 | `dataOriginal: dataOriginal nao se aplica a tarefa avulsa` / `escopo: escopo nao se aplica a tarefa avulsa` | na avulsa |
| 422 | `escopo: escopo deve ser esta, seguintes ou todas`; `dataOriginal: dataOriginal deve ser uma data valida no formato AAAA-MM-DD` | formato |
| 404 | `Ocorrencia nao encontrada` | `dataOriginal` que não é ocorrência da série (fora da regra, antes do início, depois do término) ou que foi excluída. Vale para os três escopos e para a conclusão |
| 404 | `Tarefa nao encontrada` | tarefa inexistente ou de outro usuário (vem antes das regras de `dataOriginal`/`escopo`) |

A ordem das checagens: formato do id, do corpo e da query (422) → tarefa existe e é do usuário
(404) → regras de avulsa/repetida para `escopo`/`dataOriginal` (422) → a ocorrência existe (404).

### Ocorrência (forma inalterada desde a 02)

`{ tarefaId, dataOriginal, data, hora, titulo, descricao, peso, concluida, repetida }`. Numa
ocorrência de série, `dataOriginal` é a data que a identifica (mesmo depois de movida), `data` é
onde ela está, e `repetida: true`. A editada traz os próprios `titulo`, `descricao`, `data`,
`hora` e `peso`.

**Ordem (um lugar só, em memória, `MontagemOcorrencias.ts`):** `data`, `hora` (nula primeiro),
`titulo` por `new Intl.Collator("pt-BR").compare`, `tarefaId`, `dataOriginal` (nula primeiro).
O SQL não ordena mais nada.

### A consulta do intervalo (`RepositorioTarefaEmBDR.listarDoPeriodo`)

Duas consultas, sem transação:

1. **Tarefas** do usuário que entram por um destes caminhos:
   - avulsa (`regra is null`) com `data between de and ate`;
   - série (`regra is not null`) com `data <= ate`. A expansão descarta a série que já terminou;
     o término está dentro da RRULE e não dá para filtrar em SQL sem expandir;
   - série com `exists` de uma linha de `ocorrencia` **editada** com a `data` nova entre `de` e
     `ate`. Esse é o caminho que **não perde a ocorrência movida**: a série pode começar depois de
     `ate` (a ocorrência foi movida para antes do início dela) e, mesmo assim, entra.
2. **Exceções** (`ocorrencia` com `join tarefa` filtrando o usuário e `regra is not null`):
   `data_original between de and ate` (a excluída, a concluída, a editada no lugar e a movida para
   fora) **ou** `editada and data between de and ate` (a movida para dentro). O índice parcial
   `ocorrencia_data_editada` (sobre `data`, `where editada`) atende a segunda condição e o `exists`.

Depois, em memória (`montarOcorrencias`, pura):

- cada série é expandida com `expandir(repeticao, data, de, ate)`. Para cada data original, a
  linha de `ocorrencia` (se houver) decide: a excluída some; a editada usa os próprios campos e
  **só fica se a `data` nova cair no intervalo** (é assim que a movida para fora some); senão, sai
  com os campos da série e `concluida = concluida_em is not null`;
- as linhas editadas que não foram visitadas pela expansão entram se não estiverem excluídas,
  tiverem a `data` nova no intervalo, a data original **fora** dele e
  `ocorrenciaExiste(repeticao, inicio, dataOriginal)`. Uma linha órfã (data original que não é da
  série) nunca aparece.

### A série sem ocorrência visível é apagada

*(Decidido pelo subcoordenador depois da revisão.)* Depois de `escopo=esta` e de
`escopo=seguintes`, se a série não tem mais nenhuma ocorrência **visível**, ela é apagada como em
`todas` (as linhas de `ocorrencia` vão em cascata), na mesma operação e na mesma transação. A
resposta continua 204.

- **Visível** quer dizer não excluída. A editada ou movida conta como visível.
- **Onde vive:** `GestorTarefa.apagarSeNadaVisivel` (privado), chamado no `excluir` logo depois de
  `excluirOcorrencia` ("esta") e de `apagarExcecoesAPartirDe` ("seguintes", com a regra já
  truncada). Ele lê as linhas da série com `repositorio.listarExcecoesDaSerie`, monta o conjunto
  das datas excluídas e pergunta à função pura
  **`temOcorrenciaVisivel(repeticao, inicio, excluidas): boolean`**
  (`api/src/modulos/tarefa/OcorrenciaVisivel.ts`).
- **A busca não expande até o término:**
  - a série sem término (`nunca`) devolve `true` sem expandir nada;
  - na finita, a função procura a primeira ocorrência fora das excluídas em janelas a partir do
    início que dobram de tamanho (64 dias, depois 128, …), até o `em` ou até 9999-12-31 (com
    `COUNT`, o motor para sozinho na N-ésima). Com E exclusões, a resposta está entre as E + 1
    primeiras ocorrências.
  - O contrato do motor da fase 03 não mudou: a função só usa `expandir`.
- Sem isso, a linha ficava para sempre, sem nada na tela. O `escopo=todas` também não a apagava,
  porque exige uma `dataOriginal` existente e não excluída. Os dois caminhos que levavam a esse
  estado: "esta" e depois "seguintes" sobre uma `COUNT`, e "esta" em todas as ocorrências de uma
  série finita.
- **Para a fase 05:** a divisão do "seguintes" na edição precisa aplicar a mesma regra à série
  original truncada. Chame `temOcorrenciaVisivel` com a regra truncada e as excluídas que sobraram.

### Assinaturas públicas (API)

- `GestorTarefa`:
  - `excluir(usuarioId, parametros, consulta = {})`: o 3º argumento é o `req.query`;
  - **`ocorrenciasDoPeriodo(usuarioId, de: DataCivil, ate: DataCivil): Promise<Ocorrencia[]>`**: o
    caminho único de `GET /ocorrencias`, sem validar o período. **É por aqui que a fase 06 reusa a
    expansão.** Ou ela chama `repositorio.listarDoPeriodo` e `montarOcorrencias(dados, de, ate)`
    direto, se quiser agregar sem montar a lista.
- `MontagemOcorrencias.ts`: `montarOcorrencias({ tarefas, excecoes }, de, ate): Ocorrencia[]`
  (pura, já ordenada).
- `OcorrenciaVisivel.ts`: `temOcorrenciaVisivel(repeticao, inicio, excluidas: ReadonlySet<DataCivil>):
  boolean` (pura; ver a seção acima).
- `RepositorioTarefa` (interface), métodos novos:
  - `emTransacao<T>(operacao: (repositorio) => Promise<T>): Promise<T>`: abre `begin`, entrega um
    repositório ligado ao mesmo `PoolClient`, faz `commit`, ou `rollback` e relança o erro.
    Chamado de dentro de uma transação, reaproveita a mesma;
  - `buscarParaAlterar(usuarioId, id)`, que é o `buscarPorId` com `for update`;
  - `buscarExcecao(usuarioId, tarefaId, dataOriginal)`;
  - `listarExcecoesDaSerie(usuarioId, tarefaId)`: todas as linhas de `ocorrencia` da série, em
    ordem de data original (a fase 05 também vai precisar dela para migrar as exceções);
  - `definirConclusaoDaOcorrencia(usuarioId, tarefaId, dataOriginal, concluidaEm | null)`.
    Concluir é idempotente (`coalesce`). Desmarcar apaga a linha que ficou igual à série (não
    excluída, não editada, sem conclusão);
  - `excluirOcorrencia(usuarioId, tarefaId, dataOriginal)`, um upsert com `excluida = true`;
  - `apagarExcecoesAPartirDe(usuarioId, tarefaId, data)`, que apaga onde `data_original >= data`;
  - `listarDoPeriodo(usuarioId, de, ate): { tarefas, excecoes }`.

  Todos filtram pelo dono via `join tarefa`. `listarOcorrencias` saiu da interface: a listagem é
  `listarDoPeriodo` + `montarOcorrencias`.
- **`DadosTarefa` ganhou `repeticao: Repeticao | null`**, e `criar` e `atualizar` sempre gravam
  `regra = paraRrule(repeticao, data)` (ou `null`). Por isso **toda escrita que muda a `data` ou a
  regra regrava a RRULE com o início dela, sem esforço de quem chama**. A fase 05 só precisa
  passar a `repeticao` e a `data` novas a `atualizar`/`criar`.
- `Tarefa` ganhou `repeticao: Repeticao | null`, lida com `deRrule`. `TarefaDto.repeticao` é
  `Repeticao | null`.
- `ExcecaoOcorrencia` (entidade nova): `{ tarefaId, dataOriginal, excluida, concluidaEm: Date |
  null, edicao: { titulo, descricao, data, hora, peso } | null }`.
- `ValidadorTarefa`: `exclusao(query)` devolve `{ escopo?, dataOriginal? }`, e `conclusao` aceita
  `dataOriginal?`. `STATUS_ENTRADA_INVALIDA` (422) passou a ser exportado (o gestor o usa).
  `criarTarefaSchema.repeticao = esquemaRepeticao.nullable().default(null)`. O
  `editarTarefaSchema` **continua** com `repeticaoNaoSuportada`: a fase 05 troca.

### Para a fase 05

- O `PATCH` numa repetida hoje responde 422 **depois** de achar a tarefa
  (`GestorTarefa.editar`, o `if (atual.repeticao !== null)`). É o ponto de entrada do escopo.
- Uma linha `editada` guarda **todos** os campos (o check `ocorrencia_editada_completa` exige
  `titulo`, `descricao`, `data` e `peso`; `hora` nula é dia inteiro). O check
  `ocorrencia_campos_so_editada` proíbe campo preenchido com `editada = false`. Desfazer uma
  edição precisa zerar os cinco campos junto com `editada = false`.
- "Seguintes" na exclusão já faz o que a 05 vai repetir na edição: `truncarAntes` sobre
  `(repeticao, data)`, `atualizar` com a regra truncada (a RRULE regravada sai do repositório) e
  `apagarExcecoesAPartirDe`. `null` do `truncarAntes` vira `excluir`, e a série truncada sem
  ocorrência visível também (`apagarSeNadaVisivel`).
- O 404 da ocorrência (`exigirOcorrencia`, privado no gestor) usa `ocorrenciaExiste` mais a
  exceção não excluída. Uma ocorrência **movida** continua sendo endereçada pela data original.

### Para a fase 07

Toda escrita do gestor já roda dentro de `repositorioTarefa.emTransacao(...)`, inclusive as da
avulsa. O diário entra ali: ou o `emTransacao` passa a entregar também o repositório de
`alteracao` ligado ao mesmo cliente, ou o `RepositorioTarefaEmBDR` ganha um irmão construído com o
mesmo `PoolClient` (o construtor é `(pool, cliente?)`). O `DELETE` continua 204.

### Instanciador e rotas

Sem mudança no `Instanciador` nem em `registrarRotas`. O controlador só passou `req.query` ao
`excluir`.

## A massa (`api/sql/teste/020-series.sql`, usuário 1; `001` agora trunca `ocorrencia` também)

| id | título | regra (canônica) | início | hora | peso | ocorrências |
|---|---|---|---|---|---|---|
| 20 | Caminhada (descrição "Volta no quarteirao") | `FREQ=DAILY;INTERVAL=1;COUNT=4;WKST=SU` | qua 30/09/2026 | 07:00 | 3 | 30/09, 01/10, 02/10, 03/10 |
| 21 | Água nas plantas | `FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE,FR;UNTIL=20261030;WKST=SU` | seg 12/10/2026 | 08:00 | 2 | 12, 14, 16, 19, 21, 23, 26, 28 e 30/10 |
| 22 | Revisar as financas | `FREQ=MONTHLY;INTERVAL=1;BYDAY=-1FR;COUNT=2;WKST=SU` | sex 30/10/2026 | — | 7 | 30/10 e 27/11 |

Linhas de `ocorrencia`, todas da série 20:

- 30/09: **editada e movida para 02/10**, às 07:00, com a descrição "Movida de 30/09";
- 01/10: **excluída**;
- 02/10: **concluída** em 02/10 10:30Z.

A de 03/10 fica pendente e sem linha.

Escolhas que os specs (e as fases 06 e 09) usam:

- **Nenhuma ocorrência de série cai de 04 a 10/10.** O exemplo do §4.1 continua 18/23/78. Também
  nada cai em 05/10 (o spec HTTP lista só a B), nem em dezembro de 2026 (o teste da lista vazia).
  Em 30/09 e 01/10, nada aparece: a movida e a excluída.
- Em **02/10**, as duas Caminhadas das 07:00 (a movida de 30/09 e a do dia) ficam lado a lado,
  desempatadas pela `dataOriginal`. É o caso "duas no mesmo horário" e "uma movida aparece no dia
  novo" da fase 09, na semana de 27/09 a 03/10.
- Em **12/10**, "Água nas plantas" fica entre as tarefas das 08:00 e testa o colador: vem antes de
  "Alfa", enquanto o `<` do JS a poria depois de "Beta".
- `GET /ocorrencias?de=2026-10-01&ate=2026-10-31` devolve 28 ocorrências. Os `tarefaId`, nesta
  ordem: **7, 20, 20, 8, 20, 1, 2, 3, 4, 5, 6, 9, 21, 11, 10, 12, 13, 21, 21, 21, 14, 21, 21, 21,
  21, 22, 21, 15**. Setembro inteiro devolve só a 16.
- Ids 20 a 22 estão no vão entre 17 e 100. A sequence continua em 100: a primeira tarefa criada
  pela API ainda é a 101.
- **Usuário 3** ("Usuario Sem Senha") não tem tarefa na massa. O spec o usa para criar uma série
  em outubro de 2026 (06/10 e 07/10) sem mexer nas listagens do usuário 1.

## TDD (etapa vermelha, por comportamento)

Escrevi os specs antes do código de produção e rodei contra o código da fase 02, sem stub nenhum
(o Vitest não checa tipos). **52 testes do `GestorTarefa.spec.ts` falharam por comportamento**,
nenhum por erro de compilação ou de infraestrutura:

- **Criar série / repetição inválida:** o validador velho recusava qualquer `repeticao` com
  `repetição ainda não suportada` (por exemplo, `expected 'repeticao: repetição ainda não suport…'
  to contain 'repeticao.intervalo:'`).
- **`GET /tarefas/:id` estruturado:** `expected null to deeply equal { frequencia: 'diaria', … }`.
- **`PATCH` numa repetida:** a série era alterada, e não recusada.
- **Conclusão por ocorrência e as regras de `dataOriginal`:** `expected undefined to be an instance
  of EntradaInvalidaException` / `NaoEncontradoException`, porque a `dataOriginal` era descartada
  em silêncio.
- **Exclusão com escopo:** o escopo era ignorado e a série inteira apagada, com
  `expected 'Tarefa nao encontrada' to be 'Ocorrencia nao encontrada'` e 422 esperados.
- **Listagem:** as séries saíam como avulsas, na data de início (`expected [ 16, 20, 7 ] to deeply
  equal [ 16, 7 ]`, `expected [ 'Zeta', 'Alfa', 'Beta', … ]` sem "Água", movida ausente).
- **Migração 003:** apliquei uma versão sem as regras (sem checks, sem PK, sem cascade) e 4 dos 5
  testes do `MigracaoOcorrencia.spec.ts` falharam (`expected undefined to deeply equal
  ObjectContaining {code: "23514"}`; o cascade falhou pela FK). O "aceita editada de dia inteiro"
  passou, como devia. Depois restaurei o arquivo e recriei o banco da vaga com
  `pnpm db:recriar:teste`, porque o hash da 003 já estava gravado.
- **Série sem ocorrência visível (ajuste da revisão):** escrevi os 5 testes antes do código. Os 2
  que pedem a exclusão falharam por comportamento: "seguintes que deixa só ocorrências excluídas
  apaga a série" e "esta na última ocorrência visível de uma COUNT=3 apaga a série", com
  `expected undefined to be an instance of NaoEncontradoException`, porque a série continuava lá.
  Os outros 3 são guardas de "não apagar" e de custo. Já passavam antes, porque nada era apagado;
  o vermelho deles veio por mutação (tabela abaixo).

**Mutações** depois do verde, cada uma desfeita (o `.orig` foi conferido e removido):

| Mutação | Testes que falharam |
|---|---|
| Sem o `exists` da editada movida (série fora do intervalo) | 1, "traz a editada... movida para antes do inicio da serie" |
| Sem checar a data original fora do intervalo **e** real (órfã), as duas condições de uma vez | 1, "ignora a editada excluida e a linha cuja data original nao e da serie" |
| Só sem o `ocorrenciaExiste` da movida para dentro (ajuste da revisão; antes, nenhum teste caía) | 1, o novo "ignora a linha orfa de data original fora do intervalo e data nova dentro dele" |
| Série sem término tratada como vazia | 1, "esta numa serie sem termino nunca apaga a serie" |
| Apagar sempre que houver uma excluída | 7, inclusive "esta: some so a ocorrencia pedida" e a etapa intermediária da `COUNT=3` |
| Editada contada como excluída | 1, "a ocorrencia editada conta como visivel" |
| Busca expandindo até o término, sem janelas | 1, a diária até 9999-12-31: estoura os 5 s do Vitest |
| `titulo` comparado por `<` no lugar do colador | 2, a ordem de outubro e a do 12/10 |
| Sem o desempate por `dataOriginal` | 2, a ordem de outubro e as exceções de 01 a 03/10 |
| `emTransacao` sem transação | 1, "seguintes e uma transacao so" |
| Desmarcar sem apagar a linha vazia | 1 |
| Sem esconder a movida para fora | 3, inclusive o critério 30/09 → 02/10 e os extremos 30/09 a 01/10 |
| "Seguintes" sem apagar as linhas a partir do corte | 3, inclusive o critério do `COUNT=10` |
| Conclusão da ocorrência sem `coalesce` | 1, a idempotência |
| Controlador sem passar `req.query` ao `excluir` | 2 no `TarefaControlador.spec.ts` (`expected 422 to be 204`) |
| Sem o `catch` do `RangeError` em 9999-12-31 | 1 (`RangeError: Data civil invalida: "10000-0…"`) |

**Exceções ao fluxo:**

- Os 4 testes novos do `TarefaControlador.spec.ts` foram escritos **depois** da mudança de uma
  linha no controlador. Compensei com a mutação acima.
- O teste de 9999-12-31 veio depois do `catch`. O vermelho dele é a mutação.
- Um teste meu nasceu errado: o filtro da "movida concluída" esquecia a ocorrência da própria data
  na mesma série. Corrigi a **expectativa** para incluir as duas, o que deixou o teste mais forte,
  sem afrouxar nada.

## Decisões que o contrato não fechava

- **`PATCH` numa repetida responde 422** (`edicao de tarefa repetida ainda nao suportada`). Sem
  isso, o caminho da avulsa mudaria a `data` da série sem normalizar, sem regravar a RRULE e sem
  mexer nas exceções (as órfãs que a fase 05 proíbe). O `repeticao` no `PATCH` segue recusado como
  na 02.
- **`dataOriginal` também é obrigatória no `DELETE ... escopo=todas`**, como o design §8.4 diz
  ("numa repetida exige `escopo` e `dataOriginal`"), e precisa ser uma ocorrência existente e não
  excluída (404 senão), como nos outros escopos. É coerente com o app, que sempre exclui a partir
  de uma ocorrência clicada.
- **Excluir "esta" de novo, ou concluir uma excluída, dá 404**: a excluída deixou de existir.
- **Desmarcar uma ocorrência apaga a linha que ficou igual à série**, para manter "só vira linha o
  que difere". Desmarcar a de uma editada mantém a linha.
- **A conclusão de uma ocorrência não mexe na série** (nem no `atualizado_em`), e responde com a
  série.
- **Toda escrita da avulsa também roda em transação** e passou a ler a tarefa com `for update`.
  Era só o que a 07 precisa, para não ter dois caminhos.
- **A RRULE é escrita pelo repositório** (`regraDe(dados)`), e não pelo gestor. Assim nenhuma
  escrita grava `data` sem regravar a `regra` (emenda do handoff 03). O gestor fala só a
  `Repeticao` estruturada.
- **Uma linha órfã de `ocorrencia`** (data original que não é da série) é ignorada na listagem.
  Defesa barata enquanto a 05 não garante a invariante.
- **`normalizarInicio` que passa de 9999-12-31 vira 422**, a mesma mensagem do "sem ocorrência",
  em vez de um 500.
- **O teste de custo mede a rota HTTP inteira** (`fetch` + JSON) no `TarefaControlador.spec.ts`,
  e não no spec do gestor, onde dezenas de séries "nunca" de 2027 criadas pelos testes anteriores
  inflariam a "massa". Ele roda depois dos outros testes do mesmo arquivo. O mês não é afetado
  (28, só a massa). Os 3660 dias incluem as 3 ocorrências visíveis da série criada pelo teste HTTP
  anterior (a avulsa do fluxo HTTP já foi apagada).
- **As janelas da busca por ocorrência visível** começam em 64 dias (`PRIMEIRA_JANELA_DIAS`, uma
  constante de módulo em `OcorrenciaVisivel.ts`) e dobram. É ajuste de custo, não de
  comportamento, e por isso não foi para as constantes do design §9.
- **Teste de schema:** `MigracaoOcorrencia.spec.ts` (`describe("003-ocorrencia")`) cobre os checks,
  a PK e o cascade com SQL direto. A skill pede spec por classe; uma migração não tem classe.

## Desvios do contrato e arquivos fora da lista

- **Testes da fase 02 que mudaram**, porque o comportamento ou a massa mudaram por contrato, e
  não para fazê-los passar:
  - `GestorTarefa.spec.ts › criar › "responde 422 com a mensagem especifica quando vem
    repeticao"` virou "responde 422 apontando o campo quando a repeticao vem incompleta". Mesma
    entrada (`{ frequencia: "diaria" }`), mas a mensagem esperada passou de "repetição ainda não
    suportada" para `repeticao.intervalo:`. O contrato manda substituir esse 422;
  - `idsDeOutubroEmOrdem` passou a ter as 28 ocorrências de outubro, avulsas e de série. O teste
    também afirma o desempate por `dataOriginal` em 02/10. O contrato manda a massa nova para
    outubro, e não havia como pô-la lá sem mudar essa lista.

  Os outros testes da 02 ficaram intactos, porque a massa foi desenhada para isso (04 a 10/10,
  05/10, 06/10, 30/09 a 01/10, dezembro e o usuário 2 em outubro).
- **`api/sql/teste/001-limpar-tabelas.sql`**: só acrescentei `ocorrencia` ao `truncate`. Está
  dentro de "`api/sql/teste/` (séries e exceções)".
- **`api/spec/modulos/tarefa/MigracaoOcorrencia.spec.ts`**: arquivo de spec novo, dentro de
  `spec/modulos/tarefa/**`.
- **`ValidadorTarefa.STATUS_ENTRADA_INVALIDA`** passou a ser exportado, sem mudar de valor.
- **Contrato incompleto na seção "Leia":** além do que ela lista, li `docs/plano/v1/decisoes.md` (o
  prompt apontou para ele) e o código que a fase altera ou usa: o módulo `tarefa`, o
  `ValidadorRepeticao`, o `Rrule`, o `MotorRepeticao`, `entrada.ts`, as exceções, o
  `GestorConexao`, o README da massa, o seed, os nomes das regras do dependency-cruiser e o
  `eslint.config.mjs`. Também li partes dos contratos **05, 06 e 09**, para pôr a massa onde ela
  não quebrasse o 78% da 06 e servisse ao E2E da 09, e para decidir o `PATCH` numa repetida.

## Pendências recebidas

1. **Parser de `date[]`**: não se aplica. Esta fase não lê `date[]`; as datas de `ocorrencia`
   voltam uma por linha (OID 1082).
2. **Spec do migrador**: não toquei em `api/scripts/migrar.cjs`.
3. **Semgrep**: nas duas rodadas completas de `check:static`, código 0, 0 achados e nenhum "config files
   produced errors".

## O que ficou pendente

- Aplicar a 003 no banco de desenvolvimento (`pnpm -C api db:migrar`, coordenador).
- `api/docs/openapi.html` não foi tocado, como na fase 02.
- A fase 05 substitui o 422 do `PATCH` numa repetida e o `repeticaoNaoSuportada` do schema de
  edição.

## Números medidos

Custo de `GET /ocorrencias` com a massa, pela rota HTTP inteira (servidor Express local, `fetch` e
JSON), medido no `TarefaControlador.spec.ts`. O seed roda uma vez, no `beforeAll` do arquivo, e o
teste de custo vem depois dos outros testes do arquivo: o banco tem a massa mais o que eles
deixaram. O teste imprime a linha `custo:` com `--reporter=verbose`. Vale a melhor de três
rodadas depois de uma de aquecimento:

| Período | Ocorrências | Tempo (3 execuções do spec) |
|---|---|---|
| Mês (01 a 31/10/2026) | 28 | 3,8 / 5,0 / 4,0 ms |
| 3660 dias (01/01/2026 a 09/01/2036) | 34 | 4,3 / 4,3 / 4,1 ms |

Os 34 são as 28 de outubro, mais a 16, a 17, a 22 em 27/11 e as 3 ocorrências visíveis da série
semanal criada pelo teste HTTP anterior (4 vezes, uma excluída). Sem ela, seriam 31. O teste
afirma menos de 300 ms nos dois casos, como guarda contra um caminho patológico, e não como meta. A
massa é pequena: o custo com 300 séries é com a fase 06.

**Exclusão "esta" numa diária até 9999-12-31** (com a checagem de ocorrência visível), três
exclusões seguidas das primeiras ocorrências: 9,1 / 3,1 / 2,8 ms por chamada. Com a busca ingênua
(expandir até o término, ~2,9 milhões de datas), o teste estoura os 5 s do Vitest. O teste afirma
menos de 250 ms por chamada.

## Surpresas

- O `openapi.yaml` está em CRLF, e os outros arquivos da API em LF. As edições por script
  precisaram respeitar isso.
- `pnpm test -- <arquivo>` roda a suíte inteira nesta configuração. Para um arquivo só, use
  `pnpm test <arquivo>`, sem o `--`.
- O Vitest só mostra o `console.log` de um teste que passou com `--reporter=verbose`.
- A massa tinha de cumprir, ao mesmo tempo, o contrato ("em outubro de 2026", a movida, a
  excluída e a concluída), o 78% do §4.1, o critério de 30/09 → 02/10 e meia dúzia de testes da 02
  ancorados em dias de outubro. A diária de 4 vezes de 30/09 a 03/10 foi o único encaixe que
  achei sem mexer em teste da 02, além da lista do mês.
