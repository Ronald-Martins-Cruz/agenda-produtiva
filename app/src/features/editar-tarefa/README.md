# editar-tarefa

A página de edição (design §5.7), no molde da página "Mais opções" do
Google: título, data, o par "Início" e "Término" (`CamposHorario`, de
`@/entities/tarefa`, o mesmo do popover rápido) ou "Dia inteiro" com a Duração (`CampoDuracao`,
fase 56: marcar a caixa numa tarefa que existe leva a duração do horário, e o `PATCH` leva a hora,
o término e a duração juntos quando um deles mudou), repetição (atalhos e
"Personalizar…"), categoria (`CampoCategoria`, de `@/entities/tarefa`, o mesmo
do popover rápido; fase 27), peso e descrição, com o "×" de fechar e
"Salvar". A mesma
página cria uma tarefa nova com todos os campos (o "Mais opções" do popover
rápido). O app só mostra e pede: a regra da repetição e dos escopos é da
API. A tarefa agendada de um item do backlog (`tarefa.origemBacklog`, fase
49) não se repete: no lugar do seletor, "Tarefas do backlog não se
repetem." (`_SemRepeticao`), e o `PATCH` nunca leva a `repeticao`.

## Interface pública

- `PaginaEditarTarefa({ tarefaId, dataOriginal, ocorrencia, voltar })`: a
  página de uma tarefa que existe. Carrega `GET /tarefas/:id`; numa série,
  os campos são os da ocorrência `dataOriginal` (a que veio em `ocorrencia`,
  dos detalhes; sem ela, procurada no dia da data original em
  `GET /ocorrencias`; se não está lá, a série nessa data). Uma série sem
  `dataOriginal` edita a primeira ocorrência.
- `PaginaNovaTarefa({ digitado, voltar })`: a página de uma tarefa nova,
  com o que veio digitado do popover rápido (`digitado`) ou vazia no próximo
  horário cheio de hoje.
- `CamposDigitados`: o que o "Mais opções" traz (`titulo`, `data`, `hora`,
  `horaFim`, `diaInteiro`, `categoriaId`, `peso`, `descricao`).

A categoria abre com a da ocorrência (ou da tarefa); na nova, vazia, e
"Salvar" fica desabilitado sem ela (`dadosDoFormulario` devolve `null`). A
arquivada aparece como "Saúde › Sono (arquivada)" e não está na lista; sem
trocá-la, ela não vai no `PATCH` e continua valendo. Mudar a categoria numa
repetida oferece os três escopos, como o peso, e o `PATCH` leva a
`categoriaId` só quando ela mudou (`mudancasEntre`).

`voltar` é o caminho da agenda de onde a página foi aberta.

Na tarefa que abre concluída com duração, o campo **"Feito em"** (`_CampoFeitoEm`, o `CampoDuracao` dos
detalhes, fase 58) vem logo abaixo da data e do horário, com o tempo feito (`minutosFeitos` da
ocorrência, ou da avulsa). Some com "Dia inteiro" e a Duração vazia (`comFeitoEm`: sem duração, a API
apaga o tempo). O vazio não vale (`feitoEmValido`), e mudá-lo conta como mudança (`formularioMudou`).

## Comportamento

- **O tempo feito ao salvar** (fase 58): quando o "Feito em" mudou (`tempoAoSalvar`), ele vai por
  `PUT /tarefas/:id/tempo-realizado` (com a `dataOriginal` na ocorrência, sem escopo), **antes** do
  `PATCH` dos outros campos, se houver: nos escopos "seguintes" e "todas" o tempo anda com a conclusão, e
  a ocorrência pode sair da série de antes. Só o tempo não pergunta o escopo. As duas alterações
  registram `"editar"`: a edição não tem desfazer (design §5.9).

- **Salvar:** a tarefa nova vai por `POST /tarefas` (com a `repeticao`); a
  avulsa, por `PATCH` direto; numa ocorrência de série, o `DialogoEscopo`
  ("Editar tarefa recorrente") pergunta antes, sem "Esta tarefa" só quando
  o **usuário** mudou a repetição (`repeticaoMudou`; design §3.1: mudar a
  data, a hora ou o título oferece os três, e o atalho que só acompanhou a
  data não conta), e "Cancelar" volta ao formulário sem salvar. O `PATCH`
  leva só os campos que mudaram (`mudancasEntre`), com a `hora` e o
  `horaFim` sempre juntos quando qualquer um dos dois mudou (só o término,
  em "seguintes" ou "todas", juntaria a hora da série ao término novo;
  handoff 21); com "Esta tarefa", nunca a `repeticao`. Com "seguintes" e "todas" e a data mudada, vai a de um
  atalho ou do "Personalizar…", mesmo com a estrutura da série ("Todos os
  dias úteis"), e não vai a regra da série, que a API anda sozinha a partir
  da ocorrência (`repeticaoAoSalvar`, fase 19). Sem
  mudança nenhuma (também quando, sem a `repeticao`, não sobra nada), nada
  vai à API e a página só sai. A alteração aceita guarda o
  `alteracaoId` (`registrar(id, "criar" | "editar")`). Depois, a página
  sai para a visão de `voltar` (ou a inicial) na data da tarefa, e a agenda,
  que monta de novo, carrega a grade e a produtividade. Se a API recusa,
  "Não foi possível salvar a tarefa." (`alert`) e a página continua.
- **Sair sem salvar:** com mudança não salva (na tarefa nova, também com um
  título que veio digitado), o "×" e o voltar do navegador abrem
  "Descartar alterações não salvas?": "Continuar editando" fica, "Descartar"
  sai. Sem mudança, o "×" volta direto para `voltar` (ou para a visão
  inicial na data da tarefa).
- **Atalhos** (`atalhosDaData`): calculados da data do formulário e
  refeitos quando ela muda. A repetição mostrada sai da **escolha**
  (`EscolhaRepeticao`) e da data atual, nunca do caminho da data: um atalho
  escolhido acompanha a data (`regraDoAtalhoNaData`: "cada terça" vira
  "cada quinta"; ir a 20/10 e voltar a 27/10 devolve "na última"); uma regra
  do "Personalizar…" que não é atalho também parte da data atual ("Mensal no
  dia 6" levada a 08/10 é "Mensal no dia 8", como a API a lerá); a regra
  com que a página abriu, quando não é atalho (a escolha `fixa`), é a da
  série na data com que a página abriu, e em outra data anda como a API a
  anda sem `repeticao` no `PATCH` (`regraAndada`, fase 19): os dias da
  semana andam *d* dias, o ordinal, o dia do mês e o dia e o mês saem da
  data nova, e o "Termina em" anda *d*. *d* é a data nova menos a data
  original da ocorrência (numa ocorrência movida, não a mostrada). Assim, o
  que a página mostra é o que "Esta e as seguintes" e "Todas" gravam
  (com a ressalva do "após *N*" em "seguintes", design §5.7). Concluir o "Personalizar…" sem mudar nada
  (sem tocar nos campos, ou com a mesma estrutura) mantém a escolha. A
  página abre com a regra da tarefa
  como atalho só se ela for o mesmo atalho, com o mesmo significado, na data
  original e na mostrada (`escolhaInicial`): numa ocorrência movida de
  "Mensal na primeira terça-feira" para uma sexta, ela fica fixa (e mostra
  "na primeira terça-feira" até a data mudar). A regra
  com que a página abriu fica na lista, para o usuário voltar a ela.
- **Personalizar…** abre "Repetição personalizada": a cada *N* dias,
  semanas, meses ou anos (1 a `INTERVALO_REPETICAO_MAXIMO`), os dias da
  semana, "no dia 6" / "na primeira terça-feira" / "na última", e o término
  (nunca, em uma data a partir da data da tarefa, após 1 a
  `OCORRENCIAS_MAXIMAS` ocorrências). "Concluir" fica desabilitado enquanto
  a regra é inválida.

## Segmentos

- `model/`: o formulário (`FormularioEdicao`, `formularioDaTarefa`,
  `formularioNovo`, `comData`, `dadosDoFormulario`, `formularioMudou`, o
  "Feito em" com `comFeitoEm`, `feitoEmValido` e `tempoAoSalvar`,
  `repeticaoMudou`, `repeticaoAoSalvar`), os atalhos (`atalhosDaData`, `atalhoDa`,
  `regraDoAtalhoNaData`), a regra da série andada (`regraAndada`), a escolha (`EscolhaRepeticao`, `escolhaInicial`,
  `escolhaDe`, `escolhaAoConcluir`, `repeticaoDaEscolha`,
  `mesmaEscolhaNaData`), o Personalizar
  (`Personalizada`, `personalizadaInicial`, `repeticaoDaPersonalizada`,
  `mesmosCampos`, `opcoesMensais`), as mudanças e os escopos (`mudancasEntre`,
  `semARepeticao`, `escoposPara`) e a saída (`destinoAoSalvar`, `destinoAoFechar`). Puro.
- `ui/`: as duas páginas, o formulário, o seletor de repetição, os diálogos
  (Personalizar e Descartar) e os hooks de carga, de salvar e de saída.
