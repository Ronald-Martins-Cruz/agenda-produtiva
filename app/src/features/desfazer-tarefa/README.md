# desfazer-tarefa

O aviso do canto inferior esquerdo (design §5.9) e o desfazer. No compacto,
ele ocupa a base da tela, de lado a lado, por cima das folhas.

## Interface pública

- `AvisoDoCanto()`: monta o aviso do canto, que lê de `useAlteracoes().aviso`.
  Precisa estar dentro do `ProvedorOcorrencias` e do `ProvedorAlteracoes`
  (a rota da agenda o põe ao lado dos popovers).
- `AvisoDoCantoDaTela({ recarregar })` (fase 49): o mesmo aviso numa tela
  que não é a agenda; o "Desfazer" chama o `recarregar` dado (no Backlog, o
  do quadro). Só precisa do `ProvedorAlteracoes`.

## Como funciona

- O estado (um aviso só, `AvisoDoCanto` de `entities/alteracao`) mora no
  `ProvedorAlteracoes`: `registrar(id, acao)` abre o aviso de desfazer para
  concluir, desmarcar, marcar e desmarcar o "Não fiz", corrigir o tempo
  realizado nos detalhes (fase 58), mover e excluir, e
  fecha o aviso aberto para criar e
  editar; `avisarFalha(texto)` põe uma falha no lugar (o mover e o próprio
  desfazer). Quem mostra é esta feature, e as outras features só chamam o
  provedor (uma feature não importa outra).
- Textos: "Tarefa excluída", "Tarefa movida", "Tarefa concluída", "Tarefa
  marcada como não concluída", "Tarefa marcada como não feita" (o "Não fiz")
  e "Tarefa marcada como pendente" (desmarcar o "Não fiz"), "Tempo alterado"
  (corrigir o tempo realizado, fase 58); do backlog (fase
  49), "Item concluído" e "Item excluído"; falha: "Não foi possível
  desfazer". Concluir uma "Não fiz" é concluir: "Tarefa concluída".
- Todo aviso some em `DURACAO_AVISO_DESFAZER_MS`, no "×" (`Fechar`) ou quando
  outro o substitui; o tempo recomeça a cada aviso (`key` = `chave`).
- "Desfazer": `POST /alteracoes/:id/desfazer`, depois `recarregar()` (grade e
  produtividade do período visível na hora) e fecha o aviso. Falhou (409,
  404, rede): "Não foi possível desfazer" no lugar.
