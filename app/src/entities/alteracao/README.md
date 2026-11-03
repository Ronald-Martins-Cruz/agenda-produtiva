# alteracao (entidade)

O ponto único onde o `alteracaoId` de cada alteração fica guardado e onde mora
o aviso do canto inferior esquerdo, para o desfazer (fase 15).

## Interface pública

- `ProvedorAlteracoes({ children, usuarioId? })`: montado em `app/App.tsx`,
  acima do roteador; sobrevive à navegação (ir à página de edição e voltar).
  O `usuarioId` é o da sessão (`null` sem sessão): quando ele muda (sair, a
  sessão cair, entrar de novo), `ultima` e `aviso` voltam a `null`, e quem
  entra não vê o aviso da sessão anterior (fase 16).
- `useAlteracoes()` → `{ ultima, registrar, aviso, avisarFalha, avisarFalhaSe, fecharAviso }`:
  - `registrar(id, acao)`: chame logo depois que a API aceitar uma alteração,
    com o `alteracaoId` da resposta e a `AcaoAlteracao` (`"criar"`,
    `"editar"`, `"concluir"`, `"desmarcar"`, `"marcarNaoFeita"`,
    `"desmarcarNaoFeita"`, `"alterarTempo"` (corrigir o tempo realizado, fase 58), `"mover"`,
    `"excluir"`, e os do item do backlog,
    `"concluirItem"` e `"excluirItem"`, fase 49). Estável. Abre o aviso de
    desfazer para `concluir`, `desmarcar`, o "Não fiz" (fase 34), `alterarTempo`, `mover`,
    `excluir`, `concluirItem` e `excluirItem`, e fecha o aviso aberto para
    `criar` e `editar` (agendar um item do backlog registra `criar`);
  - `ultima`: `{ id, acao }` da última registrada, ou `null`. Cada
    `registrar` cria um objeto novo, mesmo com o mesmo id;
  - `aviso`: `AvisoDoCanto | null`, `{ chave, tipo: "desfazer", alteracao }`
    ou `{ chave, tipo: "falha", mensagem }`; só existe um por vez;
  - `avisarFalha(mensagem)` põe uma falha no lugar do aviso;
    `avisarFalhaSe(aviso, mensagem)` só se `aviso` ainda for o do canto;
    `fecharAviso(aviso)` fecha só se ele ainda for o do canto.
- `alteracaoService.desfazer(id)`: `POST /alteracoes/:id/desfazer` (não-ok vira
  `Error`).
- O provedor só guarda estado: não chama a API nem recarrega nada. Depois de
  alterar, quem alterou também chama `useOcorrencias().recarregar()`. Quem
  mostra o aviso e chama o desfazer é `features/desfazer-tarefa`.
