# Lista de atrasadas na gaveta

> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.

A tarefa atrasada continua no dia dela e nunca passa para hoje
([design §2](../design.md#2-a-tarefa)). A produtividade de um período passado
sobe quando você conclui as pendências dele
([design §4.1](../design.md#41-a-regra)). Mas, para achá-las, é preciso
voltar período por período: nenhuma tela mostra o que ficou para trás.

## Como seria

- Um painel **"Atrasadas (N)"** na gaveta da Agenda, abaixo do painel
  Produtividade e da pizza do planejado (fase 31). Ele lista as ocorrências
  pendentes com data antes de hoje, da mais recente para a mais antiga, com
  a cor da categoria, o título e a data.
- O quadradinho conclui ali mesmo, com o aviso de desfazer
  ([design §5.9](../design.md#59-desfazer)). O clique no título leva à visão
  Dia daquela data.
- As tarefas marcadas como "Não fiz"
  ([13-estado-nao-fiz.md](13-estado-nao-fiz.md)) não entram na lista. Então a
  lista diminui de dois jeitos: concluindo ou marcando "Não fiz". Mover e
  excluir também tiram a tarefa da lista, mas mexem na produtividade do
  passado.
- Uma rota nova na API (`GET /atrasadas?hoje`) expande as séries do começo
  delas até ontem. A expansão de 300 séries em `PERIODO_MAXIMO_DIAS` levou de
  28 a 79 ms na fase 01, então o custo é aceitável.

## Em aberto

- **Até quando olhar para trás:** desde sempre ou nos últimos N dias (uma
  constante nova no design §9).
- **Muitas atrasadas:** uma diária esquecida por meses enche a lista. Dá para
  mostrar as primeiras e um "ver todas", ou agrupar por série ("Alongar ·
  12 atrasadas").

## Custo

Médio: uma rota na API com testes de expansão e o painel no app.
