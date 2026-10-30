# Atalhos de teclado nos detalhes

> **Ideia, ainda não decidida** (27/10/2026). Funcionalidade nova, fora do
> plano de fases. Veio de uma anotação curta: Esc para fechar a tarefa
> aberta e Del para excluí-la, ainda com a confirmação e, na recorrente, as
> opções de exclusão.

A metade do Esc já existe: ele fecha o popover de detalhes
([design §5.6](../design.md#56-detalhes)), os outros popovers e diálogos, e
cancela o arraste (§5.8). O que falta é o **Del**: com uma tarefa aberta,
excluir sem levar o mouse ao botão. É a menor fatia dos "Atalhos de teclado"
de "Para depois" ([design §12](../design.md#12-para-depois)).

## Como seria

- **Del com os detalhes abertos** faz o que o botão Excluir faz. Hoje o
  botão não pede confirmação: a avulsa sai na hora, com o aviso de desfazer
  por 8 s ([design §5.9](../design.md#59-desfazer)), e a repetida abre o
  diálogo de escopo ([design §3.1](../design.md#31-escopos)) antes de
  excluir. A tecla passa pelo mesmo caminho.
- **Só nos detalhes.** Na grade, sem tarefa aberta, a tecla não faz nada:
  não há tarefa selecionada fora do popover. Na página de edição (§5.7), Del
  continua apagando texto nos campos.
- **Só no app:** nenhuma rota muda.

## Em aberto

- **Confirmar o Del:** a tecla é mais fácil de apertar sem querer do que o
  botão. A anotação original supõe uma confirmação, e hoje não há nenhuma,
  só o desfazer. Ou o Del pergunta "Excluir esta tarefa?" e o botão não, ou
  os dois ficam iguais e o desfazer basta.
- **Mostrar o atalho** no botão ("Excluir · Del") ou na dica dele.
- **Outros atalhos junto:** o Google tem "c" para criar, "t" para hoje, "d"
  e "w" para as visões. Entram nesta mudança ou ficam para depois
  ([design §12](../design.md#12-para-depois)).
- **O `CLAUDE.md`** tira a navegação por teclado do escopo (foco, Tab,
  Enter). O atalho não é navegação, mas convém dizer isso lá, para o agente
  não recusar.

## Custo

Pequeno: um ouvinte de tecla no popover de detalhes e um teste E2E.
