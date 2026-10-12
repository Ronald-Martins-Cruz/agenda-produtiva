# Handoff 05 — Repetidas: editar e mover com escopo

Estado: **completa**. Os cinco comandos de verificação passam na vaga 1:
- `pnpm -C api check:static`: código 0, Semgrep com 0 achados e sem "config files produced errors";
- `pnpm -C api test`: 17 arquivos e **443 testes** (eram 405);
- `pnpm -C app typecheck`;
- `pnpm -C app lint`: 0 erros e 2 avisos que já existiam nos arquivos do shadcn, que esta fase não toca;
- `pnpm -C app test:e2e`: 29 testes.

Não houve migração: o schema da 003 bastou.

## O que ficou pronto

O `PATCH /tarefas/:id` edita e move uma ocorrência com "esta", "esta e as seguintes" ou "todas",
e converte avulsa em série e série em avulsa. As conclusões e as exclusões migram com o
deslocamento, só para onde a data existe na regra nova. Cada operação roda numa transação só.
Um teste de invariantes roda 20 sequências de 20 operações aleatórias (semente fixa) e confere
o estado inteiro depois de cada uma. Ele pega os erros plantados, inclusive o "seguintes" que
não migra as conclusões.

## Contratos para a próxima fase

### O corpo do `PATCH /tarefas/:id`

Campos, todos opcionais no schema: `titulo`, `descricao`, `data`, `hora` (aceita `null`), `peso`,
`repeticao` (`Repeticao | null`), `escopo` (`esta|seguintes|todas`) e `dataOriginal`. Mover é o
mesmo `PATCH`, só com `data` e/ou `hora`.

| Tarefa | Corpo | Faz | Responde 200 com `{ tarefa, alteracaoId: null }`, onde `tarefa` é |
|---|---|---|---|
| avulsa | campos, sem `repeticao` ou com `repeticao: null` | edita, como na 02 | a avulsa |
| avulsa | campos + `repeticao` | vira série: `data` normalizada para a primeira ocorrência, `concluida_em` da tarefa zerada, e a conclusão (com o instante original) vira a linha `ocorrencia` da primeira ocorrência | a série (`concluida: false`) |
| repetida | `escopo: "esta"`, `dataOriginal` e os campos | linha `ocorrencia` com `editada = true` e os 5 campos: os da edição anterior (ou os da série, se não havia edição) com as mudanças. `data` é a nova data da ocorrência. A conclusão e a exclusão da linha ficam | a série, sem mudança (o `atualizado_em` também não muda) |
| repetida | `escopo: "seguintes"`, `dataOriginal` e campos/`repeticao` | a original passa por `truncarAntes` e perde as linhas com `data_original ≥ dataOriginal`; se ficar sem nada visível, é apagada. Nasce uma série nova (id novo) com os campos da série e as mudanças, e as exceções migram (regras abaixo) | a série nova |
| repetida | `escopo: "seguintes"`, `repeticao: null` | a original trunca como acima, e nasce uma **avulsa** na `data` pedida (ou na `dataOriginal`), concluída com o instante da conclusão da ocorrência, se ela estava concluída | a avulsa (id novo) |
| repetida | `escopo: "todas"`, `dataOriginal` e campos/`repeticao` | atualiza a série (mesmo id) e regrava as linhas `ocorrencia` dela com a migração | a série |
| repetida | `escopo: "todas"`, `repeticao: null` | a série vira avulsa (mesmo id) no início + *d*, sem nenhuma linha de `ocorrencia`, concluída se a primeira ocorrência (a do início) tinha conclusão e não estava excluída | a avulsa |

- **Deslocamento *d* = `data` − `dataOriginal`** (0 sem `data`). A `data` do corpo é a nova data
  pedida **para a ocorrência `dataOriginal`**. Em "seguintes" e "todas", a série anda *d*, mas a
  ocorrência nem sempre fica nessa `data`.
  - **Fica na `data` pedida** em três casos:
    - em "seguintes" sem repetição nova, porque a série nova começa nela (o `deslocar` do restante a
      partir da `dataOriginal` põe o início em `dataOriginal + d`);
    - em "todas" sobre a primeira ocorrência, porque o início anda para a `data`;
    - em "todas" sobre outra ocorrência, quando o `deslocar` é exato: na diária, na semanal de
      intervalo 1 e na semanal de intervalo maior que não cruza o sábado.
  - **Pode não ficar** em dois casos:
    - em "todas" sobre uma ocorrência que não é a primeira, quando o `deslocar` não é exato, porque a
      regra anda a partir do **início**. É o caso da semanal de intervalo > 1 que cruza o sábado, da
      mensal que cruza o fim do mês, da mensal ordinal e da anual de 29/02 (handoff 03). Exemplo,
      reproduzido pelo revisor com o motor: semanal (seg, sáb) a cada 2 semanas desde 05/10/2026, com
      `{ escopo: "todas", dataOriginal: "2026-10-10", data: "2026-10-11" }`. A regra vira (dom, ter) a
      partir de 06/10 (06/10, 18/10, 20/10, 01/11…), e nada cai em 11/10. A conclusão de 10/10, se
      houvesse, some, porque 11/10 não existe na regra nova. Outro exemplo: na mensal no dia 15,
      arrastar 15/11 para 05/12 (+20) faz a série cair em 04/12, e 05/12 não existe;
    - com uma **repetição nova**, porque o início é normalizado pela regra nova e pode passar da `data`.
  - **Para o app:** depois de um `PATCH` com "seguintes" ou "todas", recarregue `/ocorrencias` e não
    suponha onde a ocorrência ficou.
- **Para o app (fases 09 e 12): mande `data` só quando o usuário muda a data.** Numa ocorrência que
  já foi movida com "esta" (ex.: original 20, mostrada em 22), mandar `data: 22` com "todas" ou
  "seguintes" anda a série +2, porque as edições individuais são descartadas e a ocorrência
  precisa ir para 22. Com o mesmo raciocínio, mande `repeticao` só quando ela muda: se vier igual à
  da série, conta como não enviada.
- **Regra da série nova:**
  - "seguintes" sem mudar a repetição: `deslocar(restanteApos(R, início, dataOriginal),
    dataOriginal, d)`. Com COUNT, ficam só as que faltavam: `COUNT=10` a partir da 4ª dá 3 + 7.
  - "todas" sem mudar a repetição: `deslocar(R, início, d)`.
  - **Repetição nova:** vale como veio, sem `deslocar`. O início é `normalizarInicio(nova, ·)`,
    calculado sobre a `data` pedida em "seguintes" e sobre início + *d* em "todas". A RRULE é
    sempre regravada pelo repositório, a partir do início novo.
- **"Seguintes" na primeira ocorrência = "todas"** (`truncarAntes` devolve `null`), com o mesmo id.
  Se todas as anteriores estão excluídas, não é a primeira: a original é apagada e a série nova
  nasce com id novo.

### Migração das conclusões e exclusões (`MigracaoExcecoes.ts`, pura)

`migrarExcecoes(excecoes, dias, repeticao, inicio): EstadoOcorrencia[]`

- Entram só as linhas com `excluida` ou `concluida_em`. A linha que só tinha edição some, e a
  edição de todas é descartada.
- Cada linha anda `dias` e só fica se a data nova for uma ocorrência da regra nova (expandida
  **uma vez**, entre a menor e a maior data deslocada). Uma data que sai de 0001..9999 cai fora.
- O `excluida` e o `concluida_em` (o **mesmo instante**) passam como estão.
- "Seguintes" migra só as linhas com `data_original ≥ dataOriginal`; "todas" migra todas.
- Nada supõe que o `deslocar` é exato. Exemplo: mensal no dia 15, +20 → dia 4. A conclusão de 15/10
  vai a 04/11, que existe; a de 15/11 iria a 05/12 e some.

### Erros

A ordem das checagens:
1. formato do id e do corpo (422);
2. a tarefa existe e é do usuário (404);
3. as regras de avulsa ou repetida (422);
4. a ocorrência existe (404);
5. a regra nova (422), antes de qualquer escrita.

| Status | Mensagem | Quando |
|---|---|---|
| 422 | `escopo: escopo e obrigatorio na tarefa repetida` e/ou `dataOriginal: dataOriginal e obrigatoria na tarefa repetida` | repetida sem eles (saem juntas) |
| 422 | `escopo: escopo nao se aplica a tarefa avulsa` / `dataOriginal: dataOriginal nao se aplica a tarefa avulsa` | na avulsa |
| 422 | `escopo: escopo deve ser esta, seguintes ou todas`; `dataOriginal: dataOriginal deve ser uma data valida no formato AAAA-MM-DD` | formato |
| 422 | `repeticao.<campo>: …` | repetição inválida (vem do `esquemaRepeticao`, como no POST) |
| 422 | `repeticao: a repeticao nao muda com o escopo esta` | "esta" com `repeticao` nula ou diferente da série |
| 422 | `repeticao: a repeticao termina antes da primeira ocorrencia` | repetição nova (ou avulsa que vira série) sem ocorrência depois de normalizar |
| 422 | `repeticao: a serie ficaria sem nenhuma ocorrencia visivel` | a série que fica (a de "todas" ou a nova de "seguintes") teria só ocorrências excluídas |
| 422 | `data: a serie sairia das datas suportadas` | o deslocamento leva o início ou o `em` para fora de 0001..9999 |
| 404 | `Tarefa nao encontrada` / `Ocorrencia nao encontrada` | como no `DELETE` da 04: `dataOriginal` fora da regra ou excluída |

O schema do `PATCH` não usa mais o `repeticaoNaoSuportada`, e o 422 `edicao de tarefa repetida
ainda nao suportada` deixou de existir.

### Assinaturas públicas (API)

- `RepositorioTarefa`, dois métodos novos (ambos filtram pelo dono via `join tarefa`):
  - `gravarEdicaoDaOcorrencia(usuarioId, tarefaId, dataOriginal, edicao: EdicaoOcorrencia)`: um
    upsert com `editada = true` e os 5 campos, que preserva `excluida` e `concluida_em`;
  - `substituirExcecoes(usuarioId, tarefaId, estados: readonly EstadoOcorrencia[])`: apaga todas as
    linhas da série e insere os `estados` (nenhuma editada). Os arrays vão como parâmetros num
    `unnest($3::date[], $4::boolean[], $5::timestamptz[])`, e nada volta como `date[]`.
- `type EstadoOcorrencia = { dataOriginal; excluida; concluidaEm: Date | null }` (em
  `RepositorioTarefa.ts`). `EdicaoOcorrencia` passou a ser exportado de `ExcecaoOcorrencia.ts`.
- `ValidadorTarefa`: `export type DadosEditarTarefa` (com `repeticao?`, `escopo?` e
  `dataOriginal?`). O enum do `escopo` é compartilhado entre o `PATCH` e o `DELETE`.
- `GestorTarefa.editar(usuarioId, parametros, corpo)`: mesma assinatura. As partes privadas são
  `editarAvulsa`, `editarEsta`, `editarSeguintes`, `editarTodas`, `serieNova` (regra, início,
  estados e a checagem de visível) e `herdarConclusao`. `exigirOcorrencia` agora devolve a linha.
- Controlador, rotas e `Instanciador`: sem mudança.

### Para a fase 07 (desfazer): o que cada edição toca, sempre dentro de um `emTransacao`

- **"esta":** uma linha de `ocorrencia` (upsert).
- **"seguintes":**
  - na original: `update tarefa` (regra truncada) e `delete` das linhas com `data_original ≥ dataOriginal`;
  - às vezes, `delete` da original inteira, com as linhas em cascata;
  - na tarefa nova: `insert`, e depois `substituirExcecoes`, ou `definirConclusao` quando ela é avulsa.
- **"todas":** `substituirExcecoes` e `update tarefa`. Quando ela vira avulsa, mais
  `definirConclusao`.
- **Avulsa → série:** `definirConclusao(null)`, `update tarefa` e `substituirExcecoes`.

O id que nasce no "seguintes" é o da `tarefa` da resposta.

### Para a fase 06

`ocorrenciasDoPeriodo` e `montarOcorrencias` não mudaram.

## TDD (etapa vermelha, por comportamento)

Escrevi os 37 testes novos (ou trocados) do `GestorTarefa.spec.ts` antes do código e os rodei
contra o código da fase 04. A rodada teve 37 falhas. **36 delas são testes meus, todas por
comportamento:**
- 12 com `edicao de tarefa repetida ainda nao suportada`;
- 6 com `repeticao: repetição ainda não suportada`;
- 2 com `expected EntradaInvalidaException ... to be an instance of NaoEncontradoException`;
- o da transação com `expected [Function] to throw 'falha plantada' but got 'edicao de tarefa…'`;
- os de formato e de regra, com a mensagem velha no lugar da nova.

A 37ª falha foi um teste antigo de listagem, "devolve a forma definitiva da ocorrência de uma
avulsa", que caiu porque o código velho ignorava o `escopo` e gravava o peso na tarefa D. Dos meus,
o único que já passava era o "404 para a série de outro usuário", uma guarda que já valia na fase
04. Nenhum falhou por compilação ou infraestrutura. Linha a linha:

- **Escopo e `dataOriginal` (obrigatórios, proibidos, formato, 404):** 422 velho no lugar do
  esperado, e `expected … to be an instance of NaoEncontradoException`.
- **"esta" (edita, move para dia inteiro, reedição, 422 com repetição):** `edicao de tarefa
  repetida ainda nao suportada`.
- **"seguintes" (o critério 20/09, +1 dia, COUNT 3 + 7, edições, primeira = todas, anteriores
  excluídas, regra nova, transação):** o mesmo 422 velho.
- **"todas" (seg/qua → ter/qui, diária → dias úteis, título e hora, deslocamento não exato, 422
  sem visível, 422 de 9999):** o mesmo 422 velho.
- **Converter:** `repeticao: repetição ainda não suportada`.
- **Invariantes:** o teste nasceu depois do código. O vermelho dele são os erros plantados abaixo.
- **"seguintes" com a mesma repetição no corpo:** escrito depois, porque a mutação M9 só derrubava 1
  teste. Falha com M9 (`expected … apos 10 … to equal … apos 7`).
- **Teste HTTP (`TarefaControlador.spec.ts`):** escrito depois do gestor. O vermelho dele é M5, M7 e
  M10 (abaixo).

**Erros plantados** (um de cada vez, desfeitos a partir de uma cópia guardada, conferida com
`diff` e apagada):

| Mutação | Invariantes | Testes de exemplo que falharam |
|---|---|---|
| M1 "seguintes" que não migra as conclusões (o do contrato) | **pega** (`seguintes migrou errado: esperadas [...], obtidas []`, com a semente e a sequência) | 3 |
| M2 migração sem filtrar pela existência na regra nova | pega | 2 |
| M3 "seguintes" sem apagar as linhas ≥ data da original | pega | 3 |
| M4 "seguintes" sem apagar a original sem nada visível | **escapou na 1ª versão**; pega depois do ajuste do gerador (ver Surpresas) | 1 |
| M5 "esta" gravando a edição na primeira ocorrência | pega | 6 (inclusive o HTTP) |
| M6 migração sem o deslocamento | pega | 3 |
| M7 "seguintes" truncando um dia antes | pega | 7 (inclusive o HTTP) |
| M8 "todas" sem regravar as exceções | pega | 4 |
| M9 repetição igual tratada como mudança | — | 2 |
| M10 `hora: null` ignorada | pega | 4 (inclusive o HTTP) |
| M11 a série guardando a conclusão da avulsa | — | 1 |
| M12 avulsa que não herda a conclusão | — | 2 |
| M13 sem recusar a série sem visível | — | 1 |
| M15 "esta" ignorando a edição anterior | pega | 1 |
| M18 schema do `PATCH` sem `escopo`/`dataOriginal` | pega | 9 ou mais |

## Testes de invariantes (`api/spec/modulos/tarefa/GestorTarefa.invariantes.spec.ts`)

**Como funciona.** A semente é `20261006 + n`, e são 20 sequências de 20 operações. Cada sequência
apaga as tarefas do usuário 3 (só no banco de testes), e o arquivo repopula a massa no
`beforeAll`.

**As operações:**
- criar uma série (3 % das vezes, ou quando não há ocorrência para escolher);
- concluir ou desmarcar (15 %);
- excluir "esta" (15 %);
- editar com "esta" (20 %), "seguintes" (25 %) ou "todas" (25 %).

Cada edição mexe numa combinação aleatória de título, peso, hora (inclusive `null`) e data (±4
dias). Em "seguintes" e "todas", traz às vezes uma repetição nova ou `null`. Em 4 % das edições
vem uma repetição que termina antes de começar, que tem de ser recusada. Muitas vezes, a ocorrência
escolhida é uma das 3 primeiras visíveis da série. A exclusão prefere as 2 primeiras.

**O estado conferido:** as ocorrências de 2030-09-01 a 2032-06-30, as linhas de `ocorrencia` e as
tarefas.

**Depois de cada operação:**
- nenhuma data original aparece duas vezes na mesma série;
- nenhuma linha de `ocorrencia` fica sem série, nem aponta para uma data fora da regra;
- nenhuma série finita fica sem ocorrência visível (expandida até o término);
- a operação recusada (422) não muda nada.

**Depois de cada edição:**
- **esta:** as outras ocorrências e linhas ficam idênticas, nenhuma tarefa muda, e a ocorrência fica
  como antes mais as mudanças;
- **seguintes e todas:** nada muda nas outras tarefas;
- **seguintes que divide a série:**
  - não muda nada antes da data (nem ocorrência, nem linha);
  - a original não tem mais nenhuma ocorrência na data ou depois dela;
  - o total de conclusões antes da data não cai;
- **migração:** as linhas da série resultante são **exatamente** as de antes deslocadas *d*, nos
  lugares onde a data existe na regra gravada, e nenhuma fica editada;
- **conversão em avulsa:** ela herda a conclusão certa.

**Guardas de cobertura:** o teste falha se o gerador não exercitar mais de 40 vezes cada escopo,
pelo menos uma recusa, pelo menos uma original apagada pelo "seguintes" e mais de 50 linhas
migradas conferidas.

**Na falha,** a mensagem traz, por sequência que falhou, a semente, o número da operação, as
violações (até 5 de cada tipo) e a sequência inteira em JSON.

## Decisões que o contrato e o design não fechavam

1. ***d* é medido a partir da `dataOriginal`**, e não da data atual de uma ocorrência já movida.
   - Assim, *d* depende só do pedido, e não de uma edição que vai ser descartada. Nos casos em que a
     série anda *d* sem perder datas, a ocorrência fica na `data` pedida: "seguintes" sem repetição
     nova, "todas" sobre a primeira ocorrência, ou `deslocar` exato.
   - Medir a partir da data atual faria a ocorrência movida (original 20, mostrada em 22, arrastada
     para 23 com "todas") cair em 21, já que a edição é descartada.
   - Nem assim a ocorrência sempre fica na `data`: com `deslocar` não exato numa ocorrência que não é
     a primeira, ou com repetição nova, ela pode ficar em outro lugar ou sumir (ver "Deslocamento
     *d*" acima, com os exemplos).
2. **"esta" sobre uma ocorrência já editada parte da edição**, e não da série. O contrato diz "os
   campos da série mais as mudanças", o que só vale para a ocorrência ainda sem edição.
3. **"esta" sempre grava `editada = true`**, mesmo quando os campos ficam iguais aos da série
   (contrato literal). Não normalizei de volta.
4. **Uma `repeticao` igual à da série conta como não enviada**, comparada pela RRULE canônica a
   partir do início:
   - "esta" não dá 422;
   - "seguintes" usa o `restanteApos`, e não recomeça o COUNT;
   - "todas" usa o `deslocar`.

   Assim, um formulário que reenvia a repetição sem mudar nada não quebra.
5. **Uma repetição nova vale como veio, sem `deslocar`.** O início é o normalizado a partir da data
   pedida, e a migração usa o mesmo *d* da ocorrência.
6. **A série que fica (a de "todas", ou a nova de "seguintes") sem nenhuma ocorrência visível
   responde 422**, sem alterar nada, em vez de ser apagada. Uma edição não faz a série sumir da
   resposta. Só acontece com uma regra nova finita cujas datas são todas exclusões migradas. A
   **original** truncada pelo "seguintes" segue a emenda da 04 e é apagada.
7. **Um deslocamento que sai de 0001..9999 responde 422** (`data: a serie sairia das datas
   suportadas`), em vez de 500. Uma linha cuja data migrada cairia fora some.
8. **"Todas" com `repeticao: null`:**
   - a avulsa fica no início + *d*;
   - ela herda a conclusão da ocorrência do início, se essa ocorrência não estava excluída;
   - se a primeira ocorrência estava excluída, a avulsa existe mesmo assim, porque o design diz que
     a série "vira uma avulsa na data de início";
   - as outras linhas somem.
9. **"Seguintes" com `repeticao: null`:** a avulsa fica em `dataOriginal + d` e herda o instante da
   conclusão da ocorrência. As outras linhas ≥ data somem, porque a avulsa tem uma data só.
10. **A conclusão migra com o instante original**, e não com o "agora" da edição. Vale para a migração e
    para as conversões.
11. **A resposta é a tarefa onde a ocorrência ficou:**
    - "esta": a série, sem mudança;
    - "seguintes": a nova, com id novo;
    - "todas": a própria, com o mesmo id.
12. **"Todas" sem nenhum campo mudado ainda descarta as edições individuais** (design literal:
    "muda a série. As edições individuais são descartadas").
13. **A ordem dos 422 e dos 404** segue a do `DELETE` da 04. O "esta com repetição" é regra de
    repetida (422) e vem antes do 404 da ocorrência.
14. **O teste de invariantes ficou num arquivo próprio**, `GestorTarefa.invariantes.spec.ts`. A skill
    pede um spec por classe, mas ele precisa de seed próprio e do usuário 3 limpo, para a sequência
    ser reproduzível pela semente. O arquivo segue a convenção `describe("GestorTarefa") >
    describe("editar")`.

## Desvios do contrato e arquivos fora da lista

- **Dois testes da fase 04 mudaram**, porque o contrato manda trocar o comportamento (não para
  fazê-los passar):
  - "responde 422 com a mensagem especifica quando vem repeticao" (`{ repeticao: null }` numa
    avulsa) deixou de fazer sentido: agora é uma edição válida. Virou dois testes, ambos sem
    afrouxar nada:
    - "aceita repeticao nula numa avulsa", com uma tarefa criada no teste;
    - "responde 422 apontando o campo quando a repeticao vem incompleta, sem alterar", com a
      mesma tarefa D e um corpo `{ repeticao: { frequencia: "diaria" } }`.
  - "responde 422 ao editar uma tarefa repetida (… fase 05), sem alterar" virou "responde 422 ao
    editar uma repetida sem escopo e dataOriginal, sem alterar". A entrada é a mesma
    (`{ data, peso }`), continua 422 e sem alterar nada, mas agora com as duas mensagens novas no
    lugar de `edicao de tarefa repetida ainda nao suportada`.
- Nenhum arquivo fora de `api/src/modulos/tarefa/**`, `api/spec/modulos/tarefa/**` e
  `api/docs/openapi.yaml` foi alterado. Não mexi na massa, no `Instanciador` nem nas rotas.
- **Contrato incompleto na seção "Leia":**
  - li as seções 03 e 04 de `docs/plano/v1/decisoes.md`, que o prompt apontou;
  - li o design §8.3 e §8.4 (o `PATCH` "exige `escopo` e `dataOriginal`");
  - li o código e os specs do módulo `tarefa`, as funções públicas do `MotorRepeticao`, e o
    `somarDias` e o `dataCivil` do `DataCivil`;
  - li o `eslint.config.mjs`, só para procurar regras de tamanho, que não existem.

## Pendências recebidas

1. **Parser de `date[]`:** não se aplica. O `substituirExcecoes` só **envia** arrays como parâmetros
   (`unnest($3::date[], …)`), e nada volta do banco como `date[]`.
2. **`api/scripts/migrar.cjs`:** não toquei.
3. **Semgrep:** nas duas rodadas completas, código 0, 0 achados e nenhum "config files produced
   errors".
4. **Migração:** não precisei da 004.

## O que ficou pendente

- Nada da fase.
- `api/docs/openapi.html` não foi regenerado, como nas fases 02 e 04.
- O `openapi.yaml` não tem validador no projeto. A edição preservou o CRLF, e as descrições novas
  são blocos dobrados (`>`).

## Números medidos

- **Invariantes** (contagem impressa com `--reporter=verbose`):

  ```
  {"aplicadas":389,"recusadas":11,"seguintes":94,"todas":95,"esta":57,"originalApagada":4,"migradas":107}
  ```

  As 400 operações levam de 2 a 5,3 s. O teste tem timeout de 120 s.
- `GestorTarefa.spec.ts`: 162 testes em ~2,5 s. Suíte inteira da API: ~42 s.

## Surpresas

- **A primeira versão do teste de invariantes deixou escapar o M4** ("seguintes" que não apaga a
  original sem nada visível). Com escolhas uniformes, a cadeia "excluir as primeiras e depois
  dividir logo depois delas" quase nunca acontecia. A escolha passou a favorecer as primeiras
  ocorrências, a exclusão sobe para 15 % e vieram as guardas de cobertura. As guardas também
  pegaram que nenhum 422 era exercitado (0 recusas), daí os 4 % de pedidos que têm de ser
  recusados.
- **Desvio de processo:** uma rodada de `check:static` redirecionou a saída para
  `agenda-vagas/check-static-05.log`, **fora da raiz** (por causa de um `../../` a mais). O arquivo
  só tinha a saída das ferramentas e foi apagado logo depois. As outras sondas temporárias
  (`api/.mutacoes/`, `api/.editar-openapi.py` e `api/.check-static.log`) ficaram dentro da raiz e
  foram apagadas.
- Um hook recusa comandos de shell acima de 7500 bytes (o limite do Windows). A edição do OpenAPI
  foi feita por um script gravado com Write e apagado depois.
- A cópia de trabalho já tinha finais de linha misturados antes da fase. O índice é LF, e com
  `core.autocrlf=true` o commit normaliza. Os arquivos que regravei por script ficaram em LF e o
  `openapi.yaml` continua em CRLF. O git avisa "LF will be replaced by CRLF", e o aviso é
  inofensivo.
