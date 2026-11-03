# detalhes-tarefa

O popover de detalhes de uma tarefa (design §5.6) e as ações dele: concluir
ou desmarcar, marcar ou desmarcar o "Não fiz" (fase 34), editar (vai à
página de edição) e excluir (a repetida pergunta o escopo antes). Esc,
clique fora e Fechar fecham.

## Interface pública

- `useDetalhes(): ControleDetalhes`: o estado, guardado pela rota.
  `abrir(ocorrencia, ancora)` (o clique numa tarefa das grades), `alvo`,
  `abertura` (o número da abertura atual; muda a cada `abrir`), `fechar()`
  (fecha o que estiver aberto: a rota, ao abrir a criação) e
  `fecharAbertura(abertura)` (fecha só se o aberto ainda é essa abertura: é
  o que os detalhes usam para fechar a si mesmos, e concluir ou excluir que
  termina depois de o usuário abrir outra tarefa não fecha a outra).
- `PopoverDetalhes({ detalhes, hoje })`: o popover (`dialog` "Detalhes da
  tarefa"; no compacto, a folha pela base, pelo `PopoverOuFolha`), dentro do `ProvedorOcorrencias`, do `ProvedorAlteracoes` e do
  roteador:
  - título (`heading`), data e horário no formato do Google ("terça-feira, 6
    de outubro · 14:00 – 16:30", ou "· 23:00 – 07:00 (dia seguinte)" quando
    atravessa a meia-noite, pelo `textoDoHorario` de `@/entities/tarefa`; a
    data é a do início, também aberta pela parte da manhã; com o ano só se
    não for o de hoje; na de dia inteiro com duração, "terça-feira, 6 de
    outubro · 2 h", fase 56), a repetição em
    texto (`descreverRepeticao`, com a regra lida de `GET /tarefas/:id` só
    nas repetidas), a categoria pelo caminho ("Saúde › Sono", ou "Saúde" na
    tarefa direto na categoria; a arquivada também, sem marca), com o
    quadradinho da cor (`AmostraCor`, `data-testid="amostra-cor"`),
    "Peso N" e a descrição. O quadradinho do título tem a cor da tarefa
    (`useCorDaTarefa`, esmaecida na concluída; vazado na "Não fiz", só com a
    borda na cor; `data-testid="cor-da-tarefa"`). A "Não fiz" tem, logo
    depois do título, a linha "Não fiz" com o ✕ (`MarcaNaoFiz` de
    `@/entities/ocorrencia`). A categoria sai de
    `useCategoriaDaTarefa` de `@/entities/categoria`; sem ela (as categorias
    ainda não chegaram), a linha não aparece. Na tarefa agendada de um item
    do backlog (`ocorrencia.origemBacklog`, fase 49), depois da categoria,
    "Do backlog · entrou em 06/09/2026" (`_OrigemNoBacklog`, com o
    `dataDaEntrada` de `@/entities/backlog`);
  - na concluída com duração (com hora, ou de dia inteiro com duração), a
    linha "Feito em 5 h de 5 h" (`_LinhaFeitoEm`, fase 58), com o tempo
    feito (`ocorrencia.minutosFeitos`: o realizado, ou o planejado sem ele) e
    o planejado (`ocorrencia.duracao`), no formato da Análise. O clique no
    tempo o troca pelo `CampoDuracao` "Feito em", aberto com o tempo feito,
    com "Cancelar" e "Salvar" (só com uma duração válida). Salvar vai a
    `tarefaService.definirTempoRealizado(alvo, minutos)` (`PUT
    /tarefas/:id/tempo-realizado`, com a `dataOriginal` na ocorrência, sem
    perguntar o escopo) e registra `"alterarTempo"` (o aviso "Tempo
    alterado"); depois, como as outras ações, fecha e recarrega;
  - "Não fiz" (ou "Desmarcar 'Não fiz'", na "Não fiz") ao lado de "Marcar
    como concluída" / "Marcar como não concluída" (`_AcoesDaSituacao`),
    "Editar tarefa", "Excluir tarefa" e "Fechar". O "Não fiz" vai a
    `tarefaService.definirNaoFeita(alvo, naoFeita)` (`PUT
    /tarefas/:id/nao-feita`), com a `dataOriginal` na ocorrência de série,
    sem perguntar o escopo, como a conclusão. Marcar numa concluída tira a
    conclusão, e concluir uma "Não fiz" tira a marca: quem faz é a API;
  - depois que a API aceita: `registrar(id, acao)` ("concluir", "desmarcar",
    "marcarNaoFeita", "desmarcarNaoFeita", "alterarTempo" ou "excluir"), fecha e chama o
    `recarregar`. Se recusa, mostra o erro (`alert`) e continua aberto;
  - excluir a avulsa sai direto; numa ocorrência de série, o popover dá
    lugar ao `DialogoEscopo` ("Excluir tarefa recorrente"): "cancelado" fecha
    tudo sem excluir; um escopo vai à API como veio;
  - editar navega para `caminhoDaEdicao(ocorrencia)`: `/tarefas/:id/editar`,
    com `?data=<dataOriginal>` numa ocorrência de série, e o estado da
    navegação `{ voltar: <caminho desta agenda>, ocorrencia }` (a página de
    edição da fase 13 volta para `voltar` e abre com a ocorrência como ela
    está aqui, mesmo movida com "esta").

## Segmentos

- `model/`: `caminhoDaEdicao`. Puro.
- `ui/`: o hook, o popover, o fluxo aberto (`_DetalhesAbertos`), as ações
  (`_useAcoesTarefa`) e a repetição em texto (`_useTextoDaRepeticao`).
