# Handoff 37 — Preferências: a visão inicial

Estado: **completa**. É uma retomada: o construtor anterior caiu por falha de rede, sem handoff, com a API, a
entidade do app, a raiz, a saída da edição, o menu, o E2E e os page objects no disco. Faltavam o diálogo
(`features/preferencias`), a composição dele na casca (o `RotaCasca` nem compilava, ver Surpresas) e o
`docs/design.md`. Verificação depois da última mudança no código: ver o fim.

## O que ficou pronto

A API guarda as preferências do usuário numa tabela própria (`009`), com `GET` e `PATCH /preferencias`; sem linha,
valem os padrões (`VISAO_INICIAL_PADRAO` = `semana`). No app, as preferências carregam uma vez por sessão, acima das
rotas; o menu do avatar ganhou "Preferências" (engrenagem, acima de "Sair"), que abre o diálogo "Abrir a agenda em"
Dia / Semana / Mês; a raiz `/` espera a carga e abre a visão escolhida na data de hoje (a Semana se a carga falha),
e a página de edição aberta pelo endereço volta, sem origem, à visão escolhida. O design ganhou o §5.12.

## Contratos para a próxima fase

### Rotas (as duas com o autenticador; valem sempre para o usuário da sessão; sem `alteracaoId`)

| Rota | Sucesso | Erros |
|---|---|---|
| `GET /preferencias` | 200, `{ visaoInicial: "dia" \| "semana" \| "mes" }`, inteiras; quem nunca salvou recebe `{ visaoInicial: "semana" }` | 401 |
| `PATCH /preferencias` `{ visaoInicial? }` | 200, as preferências **inteiras** depois da mudança. Só os campos enviados mudam; o primeiro salvar cria a linha (upsert por `usuario_id`), e `atualizado_em` é o instante do relógio. `{}` não grava nada e devolve as de agora | 401, 422 |

- **401:** `{ codigo: "SessaoInvalidaException", errors: ["Sessao invalida ou expirada"] }`.
- **422** (`EntradaInvalidaException`, nada é gravado):
  - `visaoInicial: visaoInicial deve ser dia, semana ou mes`: fora da lista (`"ano"`), com maiúscula (`"Semana"`),
    `null` ou número;
  - `campo desconhecido: tema` (o objeto é estrito; vários saem juntos, separados por `, `), também junto de um
    campo válido;
  - `Preferencias devem formar um objeto`: texto, lista ou corpo ausente.
- OpenAPI: `buscarPreferencias` e `editarPreferencias`, os schemas `VisaoInicial`, `Preferencias` e
  `EditarPreferencias` (`additionalProperties: false`), e a resposta `EntradaInvalidaPreferencias`.

### API por dentro

- **Banco (`009-preferencia.sql`):** `preferencia (usuario_id bigint primary key references usuario (id) on delete
  cascade, visao_inicial text not null, atualizado_em timestamptz not null)`, com o check
  `preferencia_visao_inicial_valida` (`dia`, `semana`, `mes`). Sem default: o padrão mora na API, que grava sempre
  as preferências inteiras. A migração não cria linha para ninguém e não depende da `008`.
- **Massa:** `001-limpar-tabelas.sql` trunca `preferencia`. Nenhum usuário da massa (1 a 5) tem linha; o
  `MigracaoPreferencia.spec.ts` confere isso.
- **Módulo `api/src/modulos/preferencia/`:** `Preferencias` (entidade: `visaoInicial`, `padroes()`,
  `com(mudancas)`; o arquivo também exporta `VISOES` e `ehVisao`), `MudancasPreferencias`, `ValidadorPreferencia`
  (`editar(brutos)`, `z.strictObject`, 422), `GestorPreferencia` (`buscar(usuarioId)`, `editar(usuarioId, brutos)`,
  com o `Relogio` para o `atualizado_em`), `RepositorioPreferencia` (`buscar(usuarioId) → Preferencias | null`,
  `gravar(usuarioId, preferencias, agora)`, o upsert) e `PreferenciaControlador` (`buscar`, `editar`).
- **Instanciador:** `getGestorPreferencia()`, `getRepositorioPreferencia()`, `getValidadorPreferencia()`, num bloco
  só no fim da classe (os campos junto dos métodos, para o rebase com as fases 33 e 35). As rotas, num bloco só no
  fim de `registrarRotas`.
- **Constante:** `VISAO_INICIAL_PADRAO = "semana"` no fim de `api/src/config/constantes.ts`.

### App

- **`@/entities/preferencias`** (README na pasta):
  - `Preferencias` (classe com `deObjeto`; valor desconhecido vira o padrão) e `Preferencias.padroes()`;
    `MudancasPreferencias` (`{ visaoInicial? }`);
  - `preferenciaService.buscar(signal?)` e `salvar(mudancas)`, que devolvem as preferências inteiras; não-ok vira
    `Error` ("Não foi possível carregar as preferências." / "...salvar as preferências.");
  - `ProvedorPreferencias({ usuarioId, children })`, em `app/App.tsx`, no `DadosDaSessao`, **dentro do
    `ProvedorCategorias`**, sob a sessão e acima do roteador (vale na casca e nas páginas da tarefa). Carrega
    `GET /preferencias` quando o `usuarioId` chega e de novo no `recarregar`. **Sair as descarta**: o estado é zerado
    no mesmo render em que o `usuarioId` muda, então quem entra (mesmo o mesmo usuário) espera a carga da sessão
    nova, e as de outro usuário nunca aparecem;
  - `usePreferencias()` → `{ preferencias, carregando, falhou, recarregar }`. `preferencias` são os padrões
    enquanto a primeira carga não chega e se ela falha (ficam as de antes num `recarregar` que falha). `carregando`
    é "a primeira carga desta sessão ainda não terminou". `recarregar()` é o **ponto único**: estável, nunca
    rejeita; chame depois de salvar.
- **A raiz** (`routes/agenda/RotaRaiz.tsx`): desenha `null` enquanto `carregando`; depois,
  `<Navigate replace to={caminhoDaVisao(preferencias.visaoInicial, hoje)} />`. Por ela passam o app aberto, o link
  "Agenda" da gaveta sem agenda aberta na aba (`_destinosDaGaveta` leva a `/`) e a volta do login sem `?volta=`.
- **A saída da edição** (`features/editar-tarefa/model/saida.ts`): `destinoAoSalvar(voltar, data, visaoInicial)` e
  `destinoAoFechar(voltar, data, visaoInicial)`; o `_EdicaoTarefa` passa `usePreferencias().preferencias.visaoInicial`.
- **`VISAO_INICIAL` saiu de `@/entities/visao`.** O padrão é `VISAO_INICIAL_PADRAO` em
  `app/src/shared/config/constantes.ts` (um literal `"semana"`, que o `shared` não pode tipar como `Visao`).
- **O menu** (`features/sessao/ui/MenuUsuario.tsx`): a prop **obrigatória** `aoAbrirPreferencias: () => void`; o
  `menuitem` "Preferências" (`SettingsIcon`) vem acima de "Sair".
- **O diálogo** (`@/features/preferencias`, README na pasta): `<DialogoPreferencias aberto aoFechar />`, controlado.
  A casca o compõe (`routes/casca/RotaCasca.tsx`): um `useState` de aberto, o `MenuUsuario` com
  `aoAbrirPreferencias`, e o diálogo ao lado da `Casca` (ele vai num portal). Nomes: `dialog` "Preferências",
  `heading` "Preferências", `radiogroup` "Abrir a agenda em" com os `radio` "Dia", "Semana" e "Mês", `button`
  "Cancelar" e "Salvar"; a falha é um `alert` ("Não foi possível salvar as preferências.").
- **Page objects:** `spec/e2e/suporte/DialogoPreferencias.ts` (`dialogo`, `titulo`, `visaoInicial`, `opcao(nome)`,
  `escolher(nome)`, `salvar`, `cancelar`, `erro`, `esperarFechar()`, `salvarVisao(nome)`) e
  `Cabecalho.abrirPreferencias()` (abre pelo menu e devolve o diálogo já visível).
- **E2E:** `spec/e2e/preferencias.spec.ts`, 11 cenários. Restaura a massa antes de cada um e no fim do arquivo,
  porque grava a preferência do usuário ativo; os outros specs abrem a raiz na semana.

### Como uma preferência nova entra

1. **A coluna:** uma migração nova em `preferencia`, com check se for uma lista. Como pode já haver linhas, ela
   precisa de `default` (o padrão) ou de um `update` que a preencha antes do `not null`; o padrão também vira uma
   constante em `api/src/config/constantes.ts` (e no design §9).
2. **A API:** o campo em `Preferencias` (`DadosPreferencias`, `padroes()`, `com()`) e em `MudancasPreferencias`; o
   campo opcional no `editarPreferenciasSchema` do `ValidadorPreferencia`, com uma mensagem para cada falha; o
   `select`, o `insert` e o `on conflict ... set` do `RepositorioPreferenciaEmBDR`; os schemas do OpenAPI. Sem o
   campo no validador, o `PATCH` o recusa como `campo desconhecido`.
3. **O app:** o campo em `Preferencias` (construtor e `deObjeto`, com o padrão para o valor desconhecido) e em
   `MudancasPreferencias`; a constante do padrão; o campo no `_FormularioPreferencias.tsx` (o estado inicial vem de
   `usePreferencias().preferencias`, e o campo entra no objeto do `salvar`), com o texto em `_textos.ts`; um
   método novo no page object `DialogoPreferencias`.

## TDD (etapa vermelha)

**O que o construtor anterior já tinha implementado** (a API inteira; no app, a entidade, o provedor, a raiz, a
saída da edição e o item do menu): a etapa vermelha dele não pode mais ser observada, e não há registro dela. O que
fiz no lugar foi conferir que cada teste falha pelo motivo certo, quebrando de propósito o que ele protege (cada
mutação desfeita):

| Mutação | Teste que falhou (e como) |
|---|---|
| `GestorPreferencia.buscar` ignorando a linha gravada | gestor "cria a linha... e o buscar devolve" e "dois usuarios nao se misturam" (`expected Preferencias{ visaoInicial: 'semana' }`); controlador "PATCH responde 200... e o GET devolve o gravado" |
| validador com `z.object` no lugar de `z.strictObject` | "recusa um campo desconhecido" e "...junto de um valido" (`promise resolved ... instead of rejecting`); controlador "PATCH com um campo desconhecido responde 422" (`expected 200 to be 422`) |
| `gravar` sem o `on conflict` | "salvar de novo atualiza a mesma linha" |
| `buscar` sem o filtro de dono | "dois usuarios nao se misturam" (`expected Preferencias{ visaoInicial: 'dia' }`) |
| controlador fixando o usuário 1 | "PATCH responde 200... e o GET devolve o gravado" |
| a raiz sem esperar a carga | "a raiz espera as preferências" (a URL já era `/semana/2026/10/6` com o `GET` preso) |
| o provedor sem descartar as da sessão anterior | "outro usuário que entra depois abre na semana" (abriu `/mes/2026/10/6`) |
| a carga que falha sem virar os padrões | "se as preferências não carregam, a raiz abre a semana" (a casca não apareceu) |
| `destinoAoFechar` e, à parte, `destinoAoSalvar` ignorando a preferência | "a página de edição aberta pelo endereço volta... à visão escolhida" (`/semana/2026/10/6`), nas duas |

**O diálogo, que implementei:** com o item "Preferências" no menu e a casca só guardando o "aberto" (sem diálogo),
os 11 cenários de `preferencias.spec.ts` falharam no mesmo passo,
`expect(getByRole('dialog', { name: 'Preferências' })).toBeVisible()` → `element(s) not found`
(`Cabecalho.ts:52`); o primeiro já tinha passado pela raiz abrindo a semana. Com o diálogo, 12 de 12 (os 11 e o
setup) em 1,3 min. Mutações do diálogo, cada uma desfeita:

| Mutação | Teste que falhou (e como) |
|---|---|
| o formulário abrindo sempre com Semana marcada | "Cancelar não grava" (`Mês` unchecked) e "sobrevive a sair e entrar" (`Dia` unchecked) |
| sem o `alert` da falha | "a falha ao salvar mostra o erro" (`element(s) not found`) |
| Salvar sem o `recarregar` depois | "salvar vale já nesta sessão: a Agenda da gaveta... abre o mês" (abriu a semana) |
| "Cancelar" salvando | "Cancelar não grava" (a raiz abriu `/dia/2026/10/6`) e "a falha ao salvar" (o diálogo não fechou no Cancelar) |

## Decisões que tomei (ou que achei tomadas e mantive)

- **Do construtor anterior, conferidas e mantidas:** o objeto estrito no `PATCH` (o contrato pede 422 para campo
  desconhecido; o `PATCH /categorias` ignora o que não conhece), o corpo `{}` sem gravar nada (como o `PATCH` vazio
  das categorias, que não mexe no `atualizado_em`), e o provedor que zera ao trocar de sessão mesmo para o mesmo
  usuário (as categorias guardam a árvore do mesmo usuário até a nova chegar; aqui a raiz decide por elas, e sair
  as descarta, como pede o contrato).
- **O diálogo mora na casca** (`RotaCasca`), não no `MenuUsuario`: uma feature não importa outra (tarefa 7). Ele é
  irmão da `Casca`, controlado por um `useState` dela.
- **O Salvar manda sempre o campo do diálogo** (`{ visaoInicial }`), mesmo sem mudança, e não só a diferença: é um
  campo, e quando a carga falhou o diálogo mostra a Semana (os padrões); mandar o que está marcado garante que o
  gravado é o que a tela mostra.
- **A falha mostra sempre o texto do diálogo**, qualquer que seja a causa: na rede fora, o `fetch` rejeita com
  `TypeError` ("Failed to fetch"), que não serve para a tela.
- **Enquanto salva, o Salvar fica desabilitado;** Cancelar, Esc e o clique fora ainda fecham (o pedido segue, e o
  recarregar também). Mudar a opção apaga o erro.
- **O diálogo, com a carga falhada, mostra a Semana** (os padrões), e não tenta recarregar ao abrir. É a borda de
  uma borda; fica registrada.
- **READMEs** em `entities/preferencias` e `features/preferencias`, como os das outras slices.
- No `preferencias.spec.ts`, troquei `import { Casca }` por `import type { Casca }` (o lint reprovava); não muda
  nenhum cenário.

## O que ficou pendente

Nada da fase. O §7 do design (as rotas que exigem sessão) e o título do §8.3 ("fechado pelas fases ..."), que
ficaram de fora aqui, foram acertados pelo subcoordenador antes do commit (`decisoes.md`, fase 37).

## Números medidos

O contrato não pediu medida.

## Verificação (depois da última mudança no código, nesta vaga)

Antes, `pnpm -C api db:recriar:teste` e `db:seed`: o banco `agenda_teste_3` nasceu vazio, o seed aplicou da `001`
à `007` e a `009` (registradas em `migracao`) e carregou a massa, com 5 usuários e 0 linhas em `preferencia`.

- `pnpm -C api check:static`: passou (tipos, lint, type-coverage 100,00 %, dependency-cruiser sem violações,
  Semgrep 0 achados em 89 arquivos, com os arquivos novos no índice por `git add`, sem commit).
- `pnpm -C api test`: 35 arquivos, 815 testes, todos passaram (177,5 s). Os da fase: 30 em
  `spec/modulos/preferencia/` (gestor 14, controlador 6, migração 10).
- `pnpm -C app typecheck`: passou. `pnpm -C app typecheck:e2e`: passou.
- `pnpm -C app lint`: passou, 0 problemas.
- `pnpm -C app test:e2e`: 284 testes em 28 arquivos (com o setup), 284 passaram em 18,3 min
  (`test-results/.last-run.json`: `passed`). `preferencias.spec.ts`: 11 de 11.

## Surpresas

- **O disco não compilava:** o `MenuUsuario` já exigia `aoAbrirPreferencias`, e o `RotaCasca` ainda o montava sem
  a prop (`TS2741`). O `typecheck` reprovava; o `lint` reprovava o `import` de tipo no spec.
- **`pnpm -C api test -- <spec>` não filtra** (o `--` chega ao Vitest e ele roda a suíte inteira); o filtro é
  `pnpm -C api test <spec>`.
- **A primeira rodada completa da API** (antes de qualquer mudança minha na API, que não houve) teve 1 falha de
  tempo, com as outras vagas rodando: `AnaliseControlador.spec.ts` "mede o custo de PERIODO_MAXIMO_DIAS com a massa
  e 300 series", `expected 335.9 to be less than 300`. A rodada da verificação passou inteira.
- **O scratchpad da sessão é o mesmo para as três vagas.** O log do meu E2E (`e2e.log`) foi sobrescrito no meio
  pela rodada da vaga 1, que usou o mesmo nome (os caminhos e a porta 4183 no arquivo eram dela). O resultado acima
  vem das linhas da minha rodada (`Running 284 tests`, `284 passed (18.3m)`, que batem com o `--list` desta vaga)
  e do `.last-run.json` desta vaga. Para as próximas: nome de log com a fase ou a vaga.
- **O contrato bastou.** Li também o `RotaCasca` (quem compõe o menu, que o contrato chama de "a casca") e os
  diálogos de Categorias e o `DialogoEscopo`, como molde do diálogo.
