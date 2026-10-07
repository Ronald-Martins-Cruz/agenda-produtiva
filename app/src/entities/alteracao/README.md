# alteracao (entidade)

O ponto único onde o `alteracaoId` de cada alteração fica guardado, para o
desfazer (fase 15).

## Interface pública

- `ProvedorAlteracoes({ children })`: montado em `app/App.tsx`, acima do
  roteador; sobrevive à navegação (ir à página de edição e voltar).
- `useAlteracoes()` → `{ ultima, registrar }`:
  - `registrar(id, acao)`: chame logo depois que a API aceitar uma alteração,
    com o `alteracaoId` da resposta e a `AcaoAlteracao` (`"criar"`,
    `"editar"`, `"concluir"`, `"desmarcar"`, `"mover"`, `"excluir"`). Estável;
  - `ultima`: `{ id, acao }` da última registrada, ou `null`. Cada
    `registrar` cria um objeto novo, mesmo com o mesmo id.
- Só guarda: não chama a API nem recarrega nada. Depois de alterar, quem
  alterou também chama `useOcorrencias().recarregar()`.
