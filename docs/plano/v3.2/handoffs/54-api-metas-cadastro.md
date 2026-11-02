# Handoff: Fase 54 — API: as metas, modelo e cadastro

## O que ficou pronto

A migração `013` cria `meta` e `meta_valor`. O módulo `api/src/modulos/meta/`
cria, lista, edita (o valor da semanal com vigência; o valor e as datas da
fixa), encerra e exclui metas, sem desfazer. Excluir uma categoria, ou uma
cuja subcategoria seja alvo de uma meta, mesmo encerrada, é recusado com 409.

## Contratos para a próxima fase

Todas as rotas exigem sessão (401 sem ela) e filtram pelo dono: a meta de
outro usuário responde 404, como a inexistente. Os 422 vêm como
`"campo: mensagem"`. Nenhuma rota grava no diário `alteracao` nem responde
`alteracaoId`. O contrato está em `api/docs/openapi.yaml` (0.16.0).

### Forma

`Meta` (`MetaDto`, sempre com todas as chaves):

```
{ id,
  categoriaId: number | null,          // o alvo; nulo = todas as tarefas
  medida: "produtividade" | "vezes" | "horas",
  periodo: "semanal" | "fixo",
  de: "AAAA-MM-DD",                    // semanal: o domingo da semana de criação
  ate: "AAAA-MM-DD" | null,            // semanal: nulo em andamento; o sábado da
                                       //   última semana depois de encerrada
  valores: [{ desde, valor }] }        // em ordem de desde; na fixa, um só
```

O valor está na unidade gravada: percentual (1 a 100), vezes (1 a
`META_VEZES_MAXIMA`) ou **minutos** (1 a `META_HORAS_MAXIMAS` × 60 = 59940).
O valor que vale numa semana é o da última vigência com `desde` até o domingo
dela. O `MetaDto` é uma classe que recebe a `Meta`: a fase 57 acrescenta o
progresso ao lado desses campos.

### Rotas

| Rota | Resposta | Recusas |
|---|---|---|
| `GET /metas` | 200, `Meta[]`, em ordem de criação (id), em andamento e encerradas. | |
| `POST /metas?hoje` `{ categoriaId, medida, periodo, valor, de?, ate? }` | 201, `Meta`. Semanal: `de` = domingo da semana de `hoje`, `ate` nulo. Fixa: `de` e `ate` pedidos (pode começar antes de hoje). Uma vigência, desde `de`. | 422: `hoje`, corpo, `de`/`ate` na semanal, falta de `de`/`ate` na fixa, `de > ate`, mais de `PERIODO_MAXIMO_DIAS`, valor fora da faixa, categoria de outro usuário ou inexistente (`categoriaId: categoria nao encontrada`). 409: categoria arquivada (`A categoria "X" está arquivada.`) |
| `PATCH /metas/:id?hoje` | 200, `Meta`. Semanal: só `{ valor }`, que vale desde o domingo da semana de `hoje` (upsert em `(meta_id, desde)`; nunca antes de `de`); corpo vazio não muda nada. Fixa: `{ valor?, de?, ate? }` sobre o guardado, e a vigência única passa a valer desde o `de` final. | 422: alvo, medida ou período no corpo (`categoriaId: o alvo da meta nao se edita` etc.), `de`/`ate` na semanal, valor fora da faixa da medida guardada, datas da fixa. 409: semanal encerrada (`A meta encerrada não se edita.`). 404 |
| `POST /metas/:id/encerrar?hoje` | 200, `Meta`, com `ate` = sábado da semana anterior à de `hoje`. A vigência com `desde` depois desse `ate` é apagada. | 409: fixa (`Só a meta semanal se encerra.`), já encerrada (`A meta já está encerrada.`), começou na semana de `hoje` ou depois (`A meta começou nesta semana e não pode ser encerrada: exclua-a.`). 404; 422 |
| `DELETE /metas/:id` | 204, sem corpo. Apaga a meta e as vigências. | 404; 422 |
| `DELETE /categorias/:id` | | 409 `Não é possível excluir uma categoria com metas.` (a categoria ou uma subcategoria dela, meta em andamento ou encerrada). Confere depois das tarefas e do backlog. |

`hoje` é obrigatório nas três rotas que o recebem, também no `POST` da fixa,
que não o usa (a tela sempre o manda).

### Assinaturas públicas

- `GestorMeta`: `listar(usuarioId)`, `criar(usuarioId, consulta, corpo)`,
  `editar(usuarioId, parametros, consulta, corpo)`,
  `encerrar(usuarioId, parametros, consulta)`, `excluir(usuarioId, parametros)`.
  Construtor: `(RepositorioMeta, RepositorioCategoria, ValidadorMeta, Relogio)`;
  `Instanciador.getGestorMeta()`.
- `RepositorioMeta` (interface, `RepositorioMetaEmBDR`): `emTransacao`,
  `listar`, `buscarPorId`, `buscarParaAlterar` (`for update of m`), `criar`
  (meta e primeira vigência; devolve o id), `gravarValor` (upsert),
  `redefinirPeriodoFixo`, `encerrar`, `excluir`. As vigências vêm na mesma
  consulta, por `json_agg` ordenado por `desde`.
- `Meta` (entidade): os campos do DTO mais `usuarioId`, e `semanalEncerrada`.
  `MEDIDAS_META`, `PERIODOS_META`, `MedidaMeta`, `PeriodoMeta`, `VigenciaMeta`.
- `RepositorioCategoria.idsComMeta(ids)`.
- Constantes: `META_VEZES_MAXIMA = 999`, `META_HORAS_MAXIMAS = 999` em
  `api/src/config/constantes.ts`.

### Para a fase 57

- A semanal em andamento tem `ate` nulo; o "fim" do histórico é o período
  consultado. A encerrada tem `ate` num sábado, e as vigências não passam dele.
- A vigência de uma semana é a última com `desde` ≤ domingo dela; a primeira
  é sempre a de `de` (o `PATCH` nunca grava antes de `de`).
- A fixa "encerrada" (o `ate` passou) não é marcada em lugar nenhum: depende
  do `hoje`, e é da 57.

## TDD

- Migração: os 8 cenários de `MigracaoMeta.spec.ts` falharam com
  `relation "meta" does not exist`.
- `GestorMeta.spec.ts` (46 testes): todos vermelhos com o gestor em esqueleto
  (`nao implementado`). Como esse vermelho é fraco, conferi os principais
  quebrando o código de propósito, numa rodada com quebras que não se cruzam:
  a faixa do valor (`>= 0` no mínimo) derrubou os 3 `it.each` das medidas; o
  `desde` sem o limite do `de`, o "hoje antes do começo"; o `>= 0` virando
  `> 0` no encerrar, "a que começou na semana de hoje"; tirar o 409 da
  encerrada, "recusa editar a semanal encerrada"; não apagar as vigências da
  fixa, os dois testes de editar a fixa; o `delete` do encerrar com `+ 7`,
  "encerrar apaga a vigência"; tirar o dono do `buscar`, os três testes de
  "outro usuário" (editar, encerrar, excluir). Numa rodada anterior,
  `order by v.desde desc` derrubou o teste do `listar`.
- Categoria (`GestorCategoria.spec.ts`, +3): os dois de recusa falharam com
  `RepositorioException` (a chave `on delete restrict` virava 500 em vez de
  409). "Exclui a categoria depois de excluir a meta dela" passou de
  primeira; com `idsComMeta` respondendo todos os ids, falhou.
- `MetaControlador.spec.ts` (7): vermelhos com 404 (rotas não registradas), e
  o de `DELETE /categorias` com 204 em vez de 409.

## Decisões que tomei

- **A categoria arquivada é 409, não 422.** O item 3 do contrato diz "a
  arquivada é recusada, como na tarefa; de outro usuário ou inexistente,
  422", e o cenário 3 junta as três com "(422)". Segui o texto da regra: na
  tarefa, a arquivada é 409 com `A categoria "X" está arquivada.`, e a
  inexistente é 422 com `categoriaId: categoria nao encontrada`. Se a revisão
  preferir 422, é trocar a exceção em `exigirCategoriaAtiva`.
- **O `PATCH` da semanal nunca grava antes de `de`.** Com um `hoje` anterior
  ao começo (relógio do navegador atrasado), a vigência vai para `de`, e não
  para um domingo antes dele, que faria a edição sumir atrás da vigência
  inicial.
- **Encerrar com `hoje` antes do começo é o mesmo 409** de "começou nesta
  semana": `ate` ficaria antes de `de`.
- **Encerrar apaga as vigências com `desde` depois do novo `ate`.** Mudar o
  valor na semana de hoje e encerrar em seguida deixava uma vigência que não
  vale em semana nenhuma, e a tela mostraria como "valor atual" um número
  que nunca foi cobrado.
- **Mensagens:** as de 409 em pt-BR com acento, porque vão para a tela como
  vieram (como as das categorias); as de 422 e o 404 sem acento, como as
  vizinhas. Os textos estão no OpenAPI e na tabela acima.
- **Na fixa, o `PATCH` sempre reescreve** as datas e a vigência (mesmo com o
  corpo vazio), e confere `de <= ate` e o máximo sobre o resultado (o pedido
  sobre o guardado).
- **`DELETE /metas/:id` responde 204**, como o `DELETE /categorias/:id`.
- **O DTO não traz `criadoEm`/`atualizadoEm`**: a tela não os usa; as colunas
  existem e são carimbadas pelo relógio.
- **A `100` do percentual e o `60` dos minutos** são constantes nomeadas no
  `ValidadorMeta` (`PERCENTUAL_MAXIMO`, `MINUTOS_NA_HORA`), e não no
  `constantes.ts`: não são números de comportamento escolhidos, e o contrato
  só deu as duas `META_*`.
- O "outro usuário" do `MetaControlador.spec.ts` é o 4: o 2 da massa está
  inativo, e a sessão dele dá 401.

## Arquivos fora do "Você possui"

- `api/src/modulos/categoria/RepositorioCategoria.ts`: a interface ganhou
  `idsComMeta` (o contrato dava o `GestorCategoria` e o `EmBDR`, e o método
  precisa estar no contrato do repositório).

## O que ficou pendente

- As constantes no app (`app/src/shared/config/constantes.ts`): o
  `decisoes.md` diz "na API e no app, com a fase 54", mas o contrato desta
  fase proíbe mexer no app. Ficam para a 59, que é a primeira a usá-las; o
  design §9 já diz isso.
- O título do design §8.3 ("fechado pelas fases ...") não ganhou o 54, para
  não colidir com a 53 no rebase. Quem integrar pode acrescentá-lo.

## Números medidos

| Arquivo | Testes |
|---|---|
| `spec/modulos/meta/GestorMeta.spec.ts` | 46 (novo) |
| `spec/modulos/meta/MigracaoMeta.spec.ts` | 8 (novo) |
| `spec/modulos/meta/MetaControlador.spec.ts` | 7 (novo) |
| `spec/modulos/categoria/GestorCategoria.spec.ts` | 65 (+3) |

A suíte da API ficou com 1059 testes em 45 arquivos.

## Verificação

Depois da última mudança no código:

- `pnpm -C api check:static`: passou (saída 0). type-coverage 100,00%
  (16731/16731), dependency-cruiser sem violações (114 módulos, 393
  dependências), Semgrep com 8 regras em 101 arquivos e 0 achados.
- `semgrep scan --no-git-ignore src/modulos/meta src/modulos/categoria`: 8
  regras em 14 arquivos, 0 achados (o `check:static` só varre o que o git
  rastreia, e o módulo novo ainda não está commitado).
- `pnpm -C api test`: 45 arquivos, 1059 testes passaram (107 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e spec/e2e/categorias.spec.ts`: 15 passaram em 1,1 min,
  nenhum `flaky`. É o único spec que exclui categoria (os outros que usam
  "Excluir" excluem tarefa ou item do backlog). A fase não mexe no app nem
  na massa que os outros specs veem (só o `truncate` ganhou as tabelas
  novas), então a suíte completa não roda.

## Surpresas

- Em zod 4, uma chave `z.undefined()` sem `.optional()` é obrigatória: o
  corpo sem ela dava `categoriaId: Invalid input`. As três chaves proibidas
  do `PATCH` são `z.undefined({ error }).optional()`.
- O `superRefine` do objeto roda mesmo quando o `refine` de uma data falhou
  (o refine não interrompe), e `diasEntre` lançava `RangeError` (500) com a
  data inválida. A conta do período só roda com as duas datas válidas.
- O `semgrep:test` do `check:static` imprime um traceback do Python sobre
  `semgrep\rules\api-conventions.yml`, mas termina com "6/6 All tests
  passed" e saída 0. Não é desta fase.
- O `check:static` limita o Semgrep aos arquivos rastreados pelo git: um
  módulo novo, antes do commit, não é varrido. Rodei o Semgrep à mão nele.
