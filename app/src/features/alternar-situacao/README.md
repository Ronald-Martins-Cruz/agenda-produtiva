# alternar-situacao

O clique no ícone de uma tarefa nas grades (design §5.3, ajuste da v2.1),
que alterna a situação dela sem abrir os detalhes: a pendente vai a
concluída, a concluída a "Não fiz" e a "Não fiz" de volta a pendente. O app
não decide nada além do passo: manda a rota de sempre, e a API cuida do
resto (marcar "Não fiz" numa concluída tira a conclusão).

## Interface pública

- `AlternarSituacao({ children })`: envolve a grade da visão e chama
  `children(aoAlternar)` com o clique. Precisa estar dentro do
  `ProvedorOcorrencias` e do `ProvedorAlteracoes` (a rota da agenda a põe
  junto do arraste, em `_GradeDaVisao`).
- `AoAlternarSituacao` (o que as grades recebem; elas declaram a mesma
  forma): `(ocorrencia) => void`.

## Como funciona

- O passo sai de `proximaSituacao(ocorrencia.situacao)`, de
  `@/entities/ocorrencia`:
  - a concluída: `tarefaService.definirConclusao(alvo, true)`, "concluir";
  - a "Não fiz": `tarefaService.definirNaoFeita(alvo, true)`,
    "marcarNaoFeita";
  - a pendente (a partir da "Não fiz"): `definirNaoFeita(alvo, false)`,
    "desmarcarNaoFeita".
- Numa série, vai a `dataOriginal` da ocorrência, sem perguntar o escopo,
  como nos detalhes.
- Depois que a API aceita: `registrar(id, acao)` (o aviso de desfazer, com o
  texto da ação) e o `recarregar`. Se recusa: `avisarFalha("Não foi possível
  alterar a tarefa.")`, e a tarefa fica como estava.
- Enquanto o passo de uma ocorrência espera a API e a recarga, outro clique
  nela não faz nada: com a situação ainda não recarregada, ele mandaria o
  mesmo passo de novo, e o desfazer pegaria essa segunda alteração.

O ícone é o `AlternadorDaSituacao` de `@/entities/ocorrencia`, que as grades
desenham: o círculo vazio (`data-testid="icone-pendente"`), o círculo com o ✓
(`icone-concluida`) ou o ✕ (`marca-nao-fiz`). Com o clique, ele é um botão
dentro do da tarefa, com o nome do que faz ("Concluir", "Marcar como não
feita" ou "Marcar como pendente"); o clique não sobe (não abre os detalhes
nem a criação), e o `pointerdown` sobe (o arraste começa pelo ícone também).

## Segmentos

- `ui/`: o componente, o hook (`_useAlternarSituacao`) e o tipo do clique.
