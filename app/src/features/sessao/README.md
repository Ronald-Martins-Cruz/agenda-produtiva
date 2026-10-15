# sessao

Login, sessão e "Sair" (design §5.1 e §7). Dona única do estado da sessão no app.

## Interface pública (`@/features/sessao`)

- `ProvedorSessao`: envolve o `RouterProvider` (em `app/App.tsx`). Pergunta `GET /sessao` na entrada e
  derruba a sessão quando qualquer requisição responde 401 `SessaoInvalidaException`
  (`requisicaoService.aoPerderSessao`).
- `useSessao()`: `{ estado, entrar(email, senha), sair() }`. `estado.tipo` é `carregando`, `anonimo`
  (`saiu: boolean`) ou `autenticado` (`usuario: Usuario`). `entrar` devolve `"entrou" | "recusado" | "falhou"`.
- `ExigeSessao`: rota de layout das telas protegidas. Sem sessão, vai a `/login?volta=<rota atual>`; depois do
  "Sair", a `/login` sem `volta`.
- `FormularioLogin`: e-mail, senha, "Entrar" e o erro em texto (`role="alert"`).
- `MenuUsuario`: o avatar com a inicial do nome e o menu com "Preferências" e "Sair". "Preferências" chama
  `aoAbrirPreferencias`; a casca (`RotaCasca`) o compõe com o diálogo de `features/preferencias`.
- `destinoDepoisDeEntrar(searchParams)`, `caminhoDoLogin(rota)`, `CAMINHO_LOGIN`: o `?volta=` só aceita
  caminho interno.
- `Usuario` (`id`, `nome`, `email`, `deObjeto`) e `sessaoService` (`consultar`, `entrar`, `sair`).
