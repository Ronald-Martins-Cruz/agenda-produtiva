# tarefa (entidade)

A tarefa como a API a guarda (a avulsa ou a série inteira) e o que várias
features fazem com ela: criar (fase 12), editar (13), mover (14).

## Interface pública

- `Tarefa` e `Repeticao` (classes com `deObjeto`): a resposta de
  `GET /tarefas/:id`. Numa série, `data` é o início e `concluida` é sempre
  `false`. `Repeticao` achata a união da API: `frequencia`, `intervalo`,
  `diasSemana` (só na semanal), `mensal` (só na mensal) e `termino`.
- Tipos: `Escopo` (`"esta" | "seguintes" | "todas"`) e `ESCOPOS`,
  `RespostaEscopo` (`Escopo | "cancelado"`), `InicioTarefa` (`{ data, hora }`,
  `hora` nula = dia inteiro), `Rascunho` (`InicioTarefa & { titulo }`, o
  fantasma que as grades desenham), `DadosNovaTarefa` (o corpo do
  `POST /tarefas`) e `AlvoOcorrencia` (`{ tarefaId, dataOriginal }`).
- `tarefaService` (`TarefaService`): `criar(dados)`, `editar(alvo,
  mudancas, escopo)` (fase 13), `buscar(id, signal?)`,
  `definirConclusao(alvo, concluida)`, `mover(alvo, mudancas, escopo)`
  (fase 14: só `data` e `hora`) e `excluir(alvo, escopo)`. Os que
  alteram devolvem o `alteracaoId` (número); qualquer resposta não-ok vira
  `Error`. Na avulsa (`dataOriginal` nula), a conclusão, a edição e a
  exclusão não mandam `dataOriginal` nem `escopo`.
- `MudancasTarefa` (fase 13): o corpo do `PATCH`, só com os campos que o
  usuário mudou (`titulo`, `descricao`, `data`, `hora`, `peso`,
  `repeticao`). `DadosNovaTarefa` aceita a `repeticao` (uma série nova).
- `Repeticao.toJSON()` (fase 13): a repetição na forma que a API recebe (a
  união por frequência, sem `diasSemana`/`mensal` de outra frequência); o
  `JSON.stringify` dos corpos de `criar` e `editar` a usa.
- `descreverRepeticao(repeticao, inicio)`: a repetição em texto, como o
  Google ("Diariamente, 4 vezes", "Semanal: cada segunda-feira, quarta-feira
  e sexta-feira, até 30 de outubro de 2026", "Mensal na última sexta-feira",
  "Anual em 6 de outubro", "Todos os dias úteis (segunda a sexta-feira)",
  "A cada 2 semanas: cada terça-feira"). `inicio` é a `data` da série.
- `DialogoEscopo({ aberto, titulo, escopos?, aoResponder })`: o diálogo
  modal "Esta tarefa" / "Esta e as seguintes" / "Todas as tarefas", com
  Cancelar e OK. A primeira opção oferecida vem marcada; `aoResponder` é
  chamado uma vez por abertura, com o escopo (OK) ou `"cancelado"` (Cancelar,
  Esc, clique fora). Quem abre fecha (`aberto = false`). Só pergunta: a regra
  do escopo é da API.
- `nomeDoFantasma(rascunho)`, `tituloDoRascunho(rascunho)` e
  `TEXTO_DO_ESCOPO`: textos de tela compartilhados pelas grades e pelo
  diálogo.
