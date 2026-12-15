# tarefa (entidade)

A tarefa como a API a guarda (a avulsa ou a série inteira) e o que várias
features fazem com ela: criar (fase 12), editar (13), mover (14).

## Interface pública

- `Tarefa` e `Repeticao` (classes com `deObjeto`): a resposta de
  `GET /tarefas/:id`. Numa série, `data` é o início e `concluida` é sempre
  `false`. `horaFim` (fase 25) é o término, `null` sem hora. `categoriaId`
  (fase 27) é a categoria, sempre presente. `origemBacklog` (fase 49;
  `OrigemBacklog` `{ id, criadoEm }`, também na `Ocorrencia`) é o item do
  backlog de onde a tarefa veio, com a entrada dele, ou `null`. `Repeticao` achata a união da API: `frequencia`, `intervalo`,
  `diasSemana` (só na semanal), `mensal` (só na mensal) e `termino`.
- Tipos: `Escopo` (`"esta" | "seguintes" | "todas"`) e `ESCOPOS`,
  `RespostaEscopo` (`Escopo | "cancelado"`), `InicioTarefa` (`{ data, hora }`,
  `hora` nula = dia inteiro), `Rascunho` (`InicioTarefa & { horaFim,
  titulo }`, o fantasma que as grades desenham; `horaFim` nulo sem hora ou
  com o término incompleto), `DadosNovaTarefa` (o corpo do `POST /tarefas`,
  com o `horaFim` sempre que há hora e a `categoriaId`, obrigatória) e
  `AlvoOcorrencia` (`{ tarefaId, dataOriginal }`).
- `tarefaService` (`TarefaService`): `criar(dados)`, `editar(alvo,
  mudancas, escopo)` (fase 13), `buscar(id, signal?)`,
  `definirConclusao(alvo, concluida)`, `definirNaoFeita(alvo, naoFeita)`
  (fase 34: `PUT /tarefas/:id/nao-feita`), `definirTempoRealizado(alvo,
  minutos)` (fase 58: `PUT /tarefas/:id/tempo-realizado`, `null` volta ao
  planejado; numa série, com a `dataOriginal`, sem escopo), `mover(alvo, mudancas, escopo)`
  (fase 14: só `data` e `hora`) e `excluir(alvo, escopo)`. Os que
  alteram devolvem o `alteracaoId` (número); qualquer resposta não-ok vira
  `Error`. Na avulsa (`dataOriginal` nula), a conclusão, o "Não fiz", a
  edição e a exclusão não mandam `dataOriginal` nem `escopo`.
- `MudancasTarefa` (fase 13): o corpo do `PATCH`, só com os campos que o
  usuário mudou (`titulo`, `descricao`, `data`, `hora`, `horaFim`, `peso`,
  `categoriaId`, `repeticao`). A `hora` e o `horaFim` vão juntos quando um dos dois mudou. `DadosNovaTarefa` aceita a `repeticao` (uma série nova).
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
  diálogo. `textoDoHorario(hora, horaFim)` (fase 25): o horário dos
  detalhes, "14:00 – 16:30", "23:00 – 07:00 (dia seguinte)" quando atravessa
  a meia-noite, só a hora sem término.

### O par Início e Término (fase 25)

- `CamposHorario({ horario, aoMudar })`: os dois campos `type="time"`,
  "Início" e "Término", lado a lado, como no Google. O popover rápido e a
  página de edição o usam (é o único lugar do par); quem o usa o esconde com
  "Dia inteiro". Mudar o início chama `aoMudar` com o término andado junto
  (`comInicio`, mantendo a duração); mudar o término muda só ele. Ao lado do
  término, "(dia seguinte)" quando ele atravessa a meia-noite; embaixo, o
  aviso "O término precisa ser diferente do início." quando são iguais. Quem
  usa desabilita o Salvar por `horarioValido`.
- Model (`model/horario.ts`, puro): `HorarioDigitado` (`{ hora, horaFim }`,
  o texto dos campos), `terminoPadrao(hora)` (`DURACAO_PADRAO_MINUTOS`
  depois, dando a volta: 23:30 → 00:30), `duracaoDoHorario(hora, horaFim)`
  (minutos, 0 a 1439, ou `null` com um campo incompleto), `comInicio`,
  `atravessaMeiaNoite(hora, horaFim)` (menor que o início e diferente de
  00:00, como a API), `terminoIgualAoInicio` e `horarioValido` (as duas horas
  completas e diferentes). Nada disso grava: quem decide é a API.

### "Dia inteiro" e a Duração (fase 56)

- `Tarefa.duracaoMinutos: number | null` (logo depois de `horaFim`), a
  duração da de dia inteiro; `DadosNovaTarefa.duracaoMinutos` (nula sem ela e
  com hora) e `MudancasTarefa.duracaoMinutos?` (vai com a hora e o término,
  os três juntos, quando qualquer um mudou).
- Model (`model/horario.ts`, puro): `QuandoDigitado` (`HorarioDigitado` com
  `diaInteiro` e `duracao`, a `DuracaoDigitada` de `@/shared/lib/duracao`);
  `comDiaInteiro(quando, marcado, levarDuracao)`: marcar, com
  `levarDuracao` (a tarefa que já existe), põe na Duração a do horário;
  desmarcar com uma duração põe o término no início mais ela;
  `quandoValido(quando)` (com "Dia inteiro", a duração vazia ou de 1 min a
  23 h 59; sem ele, `horarioValido`) e `duracaoDoQuando(quando)` (a duração
  que vai para a API, ou `null`). Os três formulários (criação, edição e
  Agendar) os usam, com o `CampoDuracao` de `@/shared/ui/CampoDuracao`.

### O tempo realizado (fase 58)

- `Tarefa.minutosRealizados: number | null` (logo depois de `concluida`): o
  tempo informado da avulsa concluída com duração; na série, sempre `null`
  (o da ocorrência está em `Ocorrencia.minutosRealizados`, de
  `@/entities/ocorrencia`). `Tarefa.minutosFeitos` (e `Ocorrencia.minutosFeitos`):
  o tempo feito, que é o informado ou, sem ele, o planejado; `null` na que
  não está concluída ou não tem duração (e na série). É o que a linha "Feito
  em" dos detalhes e o campo da página de edição mostram.

### O campo Categoria (fase 27)

- `CampoCategoria({ categoriaId, aoMudar })`: a categoria da tarefa, no
  popover rápido e na página de edição (é o único lugar do campo). Um
  `combobox` "Categoria" (o rótulo ao lado, com o ícone) que mostra a cor e
  o caminho da escolhida ("Saúde › Sono"), ou "Escolha a categoria"
  (`ESCOLHA_A_CATEGORIA`) com `categoriaId` nula. A categoria da tarefa que
  foi arquivada depois aparece como "Saúde › Sono (arquivada)"
  (`textoDaCategoria`). O clique abre, num popover do Radix, o `Command` do
  shadcn (cmdk): o filtro (`combobox` "Filtrar categorias") e a lista
  (`listbox` "Categorias", uma `option` por categoria ativa, com a cor e o
  caminho, na ordem da árvore; a escolhida vem marcada). O filtro é o
  `filtrarCategorias` de `@/entities/categoria` (por trecho, sem diferença
  de maiúsculas e acentos), e não o do cmdk. O clique, as setas e o Enter
  escolhem (cmdk; o Enter não envia o formulário de quem usa); Esc fecha só
  a lista (a camada do Radix). Escolher chama `aoMudar(id)` e fecha a lista.
  Com `semCategoria` (`{ texto, escolhida, aoEscolher }`, fase 59), a lista
  ganha no topo uma opção sem categoria, filtrada pelo mesmo trecho: o
  "Todas as tarefas" do alvo da meta, que o campo mostra sem cor quando
  `escolhida`.
- Lê `useCategorias()` (`ativas` e `buscar`): precisa estar sob o
  `ProvedorCategorias`. Não guarda a escolha: quem usa a controla e
  desabilita o Salvar sem ela.

### Seletor de repetição e Personalizar

- `SeletorRepeticao` e `DialogoPersonalizar` (UI), junto com `atalhos`,
  `comparacao`, `escolha`, `personalizada` e `regraAndada` (model puro),
  compartilhados entre o popover rápido de criação (`criar-tarefa`) e a
  página completa (`editar-tarefa`).
