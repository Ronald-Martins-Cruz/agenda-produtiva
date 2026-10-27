# Desempenho da série nos detalhes

> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.

Boa parte das tarefas são hábitos repetidos (Sono, Atividade física e
Alimentação estão na lista inicial). A produtividade do período mistura
tudo; o que interessa num hábito é o histórico daquela série.

## Como seria

- Nos detalhes de uma ocorrência repetida
  ([design §5.6](../design.md#56-detalhes)), uma linha a mais: "Nos últimos
  30 dias: 23 de 28" e, talvez, "Sequência: 5", as ocorrências concluídas
  seguidas até hoje. A de hoje, pendente, não quebra a sequência.
- Uma rota na API (`GET /tarefas/:id/desempenho?hoje`) usa a expansão que já
  existe. Conta ocorrências, não pesos: dentro da série o peso é quase
  sempre o mesmo.

## Em aberto

- **"Esta e as seguintes" corta a série** ([design §3.1](../design.md#31-escopos)):
  a série original termina na véspera e nasce uma série nova, que é outra
  tarefa. O histórico recomeça a cada edição desse tipo. Para não recomeçar,
  é preciso ligar a série nova à antiga (uma coluna `origem_id`, por
  exemplo); senão, aceitar o recomeço.
- **A janela:** 30 dias fixos (uma constante nova), ou desde o começo da
  série.
- **As excluídas** ficam fora. **As movidas** contam pela data efetiva.
- Se o estado "Não fiz" ([13-estado-nao-fiz.md](13-estado-nao-fiz.md)) existir, se
  ele quebra a sequência como a pendente.

## Custo

Pequeno a médio: uma rota com testes e uma linha nos detalhes. A ligação
entre séries, se entrar, pede migração.
