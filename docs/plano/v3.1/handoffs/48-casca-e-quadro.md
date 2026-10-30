# Handoff: Fase 48 — A casca e o quadro do Backlog no desktop

Estado: **completa** (com a marca da agenda no cartão fora, por decisão do subcoordenador; ver "O que ficou
pendente").

## O que ficou pronto

A casca tem a quarta tela: `/backlog`, com o link "Backlog" na gaveta entre Agenda e Análise e o cabeçalho só
com o título. O quadro mostra uma lista por categoria raiz ativa, na ordem da árvore, com a cor, o nome e
"N itens · P pts"; os cartões trazem o título, a subcategoria como etiqueta, o peso e o tempo de espera. Cada
lista cria item pelo "+ Adicionar um item" (peso 5) e tem, no fim, "Concluídos (N)" e "Descartados (N)"
recolhidos. O quadro rola na horizontal por dentro do painel, e a página não, nos dois layouts.

## Contratos para a próxima fase

### Rota e casca

- `router.tsx`: `{ path: "backlog", Component: RotaBacklog }`, filha da `RotaCasca`.
- `RotaBacklog` (`routes/backlog/RotaBacklog.tsx`):
  `<ProvedorBacklog><NoCabecalho><TituloDaTela>Backlog</TituloDaTela></NoCabecalho><QuadroBacklog /></ProvedorBacklog>`.
  **Para a 49:** o diálogo dos detalhes entra aqui, dentro do `ProvedorBacklog` (uma feature nova, composta na
  rota com o quadro; o clique no cartão sobe por uma prop do `QuadroBacklog`, que hoje não tem nenhuma).
- `TELAS = ["agenda", "backlog", "analise", "categorias"]` (`features/casca/model/tela.ts`), nome "Backlog",
  ícone `KanbanIcon`. `telaDoCaminho("/backlog")` é `"backlog"`; o destino do link é `/backlog`; de lá, o link
  Análise segue a última agenda (ou a semana de hoje), como em Categorias.

### `@/entities/backlog`

- `ColunaBacklog` `{ id, nome, cor: CorCategoria | null, totalItens, somaPesos, concluidosCount,
  descartadosCount, itens, concluidos, descartados }` (as duas últimas são `[]` quando não pedidas).
- `ItemBacklog` `{ id, titulo, descricao, peso, categoriaId, subcategoria: SubcategoriaDoItem | null, ordem,
  situacao: "quadro" | "concluido" | "descartado", descartadoEm, concluidoEm, criadoEm, atualizadoEm }`;
  `SubcategoriaDoItem` `{ id, nome }`. Nenhum campo da tarefa ligada (ver Pendente).
- `backlogService.listar(signal?)` → `ColunaBacklog[]` (sempre com `incluirConcluidos=true&incluirDescartados=true`);
  `backlogService.criar({ titulo, categoriaId, peso?, descricao? })` → `ItemBacklog`. Não-ok vira `Error`
  genérico ("Não foi possível carregar o backlog.", "Não foi possível criar o item."); não lê a mensagem do 409.
  A 49 acrescenta aqui `editar`, `descartar`, `restaurar`, `excluir` (com `alteracaoId`) e as da 47.
- `ProvedorBacklog` / `useBacklog()` → `{ colunas, carregando, falhou, recarregar }`. **`recarregar()` é o ponto
  único**: depois de toda ação que muda itens (e depois do desfazer), chame-o; ele cancela a carga anterior e
  nunca rejeita. O provedor carrega ao montar (abrir a tela busca de novo).
- Tempo de espera: `esperaDesde(criadoEm, hoje)` → `Espera` (`{ unidade: "hoje" } | { unidade: "dias" |
  "meses" | "anos", quantidade }`), `diaDaEntrada(instante)` → `DataCivil | null` (o dia local) e
  `textoDaEspera(espera)` ("hoje", "há 1 dia", "há 3 meses", "há 2 anos"). Para o "Entrou em 12/10/2026 (há 17
  dias)" dos detalhes: `diaDaEntrada` com o `diaMesEAno` do `data-civil`, e `textoDaEspera(esperaDesde(...))`.
  Constantes `DIAS_POR_MES_DA_ESPERA` (30) e `DIAS_POR_ANO_DA_ESPERA` (365), design §9.

### `@/features/quadro-backlog`

- Público: só `<QuadroBacklog />`. Privados: `_ColunaDoQuadro`, `_CartaoItem` (prop `fora` para concluído e
  descartado), `_AdicionarItem` + `_FormularioNovoItem`, `_SecaoRecolhida`, `_useCliqueFora`, `_textos`.
- **Para a 50 (arraste):** cada lista é um `section` com `w-68 shrink-0 max-h-full`; os cartões do quadro são
  os `li` de `ul aria-label="Itens de <nome>"`, na ordem de `coluna.itens`; o quadro é o `section` "Quadro do
  backlog" com `overflow-x-auto` (o alvo da rolagem lateral automática). A coluna sabe o `coluna.id` (a raiz),
  que é o `categoriaId` de destino do reordenar.

### Nomes acessíveis e page objects (`app/spec/e2e/suporte/`)

- **`Backlog.ts`** (novo): `USUARIO_BACKLOG` (usuário 6); `PaginaBacklog` (`quadro` = `region` "Quadro do
  backlog", `colunas`, `coluna(nome)`, `nomesDasColunas()`, `corDoToken(cor)`, `larguraDoQuadro()`,
  `rolarQuadroParaOLado(px)`, `rolagemDoQuadro()`); `ColunaBacklog` (`regiao` = `region` com o nome da
  categoria, `titulo` (`h2`), `resumo` (`data-testid="resumo-da-lista"`), `amostra`, `itens` (`list` "Itens de
  X"), `adicionarUmItem`, `campoTitulo` (`textbox` "Título do item"), `adicionar`, `erro` (`alert`),
  `concluidos` / `descartados` (botões "Concluídos (N)", com `aria-expanded`), `listaConcluidos` /
  `listaDescartados` (`list` "Concluídos de X"), `cartao(titulo, lista?)`, `titulos(lista?)`, `abrirCampo()`,
  `criarComEnter(titulo)`, `corDaAmostra()`); `CartaoBacklog` (`raiz` = `listitem`, `titulo` (`h3`),
  `etiqueta` / `peso` / `espera` por `data-testid` (`etiqueta-subcategoria`, `peso-do-item`,
  `espera-do-item`), `riscado()`, `corDoTitulo()`).
- **`Gaveta.ts`**: `NomeTela` ganhou `"Backlog"`; `nomesDosLinks()` (novo).

### A massa (`api/sql/teste/070-backlog.sql`, nova)

O **usuário 6** ("Usuario Backlog", `usuario.backlog@example.com`, `senha-correta`), com a lista inicial (ids 62
a 73) e mais Casa (laranja), Lazer (roxo) e Antigos (cinza, arquivada), ids 74 a 76: **a primeira categoria
criada pela API passa a ser a 77** (o comentário da 050 ainda diz 62). Treze itens, com `criado_em` fixo
contra o "hoje" dos specs (06/10/2026), cobrindo hoje, 1 dia (pelo dia local), 12, 29, 30, 92, 364, 365 e 796
dias; Saúde tem 2 concluídos e 1 descartado; Antigos tem 1 item, fora do quadro. O detalhe está no cabeçalho
do arquivo. Para a 49: os itens que dela precisarem agendar ou concluir são deste usuário, e o spec que grava
restaura a massa antes de cada cenário e no fim.

## TDD

O `backlog-quadro.spec.ts` (11 cenários) e os page objects foram escritos antes do código. **Vermelho, os 11,
pelo comportamento:** `/backlog` caía na agenda (o `h1` era "outubro de 2026", e "out. de 2026" a 412 px), e o
link "Backlog" não existia (os nomes da gaveta sem ele; o clique esgotava o tempo).

Como o vermelho foi o mesmo para todos, quebrei de propósito, depois do verde, o que cada um protege (quatro
rodadas, uma mutação por cenário em cada; todas desfeitas):

| Mutação | Falhou |
|---|---|
| `TELAS` com o Backlog depois da Análise | o link entre Agenda e Análise (os nomes fora de ordem) |
| `useUltimaAgenda` sem memória | Análise e Agenda seguem a última agenda (`/analise/semana/2026/10/6`) |
| a amostra sempre `cinza` | as listas, a cor (`rgb(97, 97, 97)` em vez do azul) |
| o dia da entrada em UTC | os cartões: "Trocar o travesseiro" "hoje" em vez de "há 1 dia" |
| `dias <= 30` ainda em dias | os cartões: "há 30 dias" em vez de "há 1 mês" |
| `dias <= 365` ainda em meses | os cartões: "há 12 meses" em vez de "há 1 ano" |
| sem o "hoje" para a entrada depois de hoje | Enter cria: "há -24 dias" em vez de "hoje" |
| o peso enviado 3 | Enter cria: "3 pts" em vez de "5 pts" |
| sem o `recarregar()` depois de criar | Enter cria e o botão Adicionar (o cartão não aparece) |
| "Adicionar" como `type="button"` | o botão Adicionar (Enter continua criando) |
| sem o clique fora | Esc e o clique fora (o campo continuou) |
| Esc conferindo `"Esc"` | Esc e o clique fora |
| o título sem `trim` na validação | o título vazio ("Adicionar" habilitado com "   ") |
| sem o aviso da recusa | a API recusa (sem `alert`) |
| as seções começando abertas | concluídos e descartados (`aria-expanded="true"`) |
| a seção vazia sem `disabled` | concluídos e descartados ("Concluídos (0)" habilitado) |
| o título do `fora` sem `line-through` | concluídos e descartados (`riscado()` falso) |
| o cartão `fora` sem `text-muted-foreground` | concluídos e descartados (a cor do título igual à do quadro) |
| o quadro com `overflow-x-hidden` | a rolagem a 1440 px (a roda não rola o quadro) |

O cenário "abaixo de 1024 px" não falhou com o `overflow-x-hidden`: ele confere a página e que o conteúdo do
quadro é mais largo que a parte à vista, não a roda. A roda é do cenário do largo.

API: a massa nova faz o `MigracaoPreferencia.spec.ts` contar 6 usuários; com a constante antiga, ele falha
com `expected 6 to be 5`. Ver "Arquivos fora do contrato".

### Rodada de correção (revisão)

1. **A falha ao recarregar o quadro aparecia calada:** o aviso só vinha com `falhou` e nenhuma lista. Agora
   "Não foi possível carregar o backlog." aparece sempre que a última carga falhou, acima do quadro (fora do
   `section` "Quadro do backlog"), com as listas do último estado carregado; a carga seguinte que dá certo o
   tira. Cenário novo, "a carga do quadro" (o quadro carrega, a criação dá certo, o `GET /backlog` seguinte
   responde 500 por `page.route`; depois, sem a rota, uma segunda criação recarrega). **Vermelho pelo
   comportamento:** o `alert` não existia (`element(s) not found`). Mutações, desfeitas: o aviso depois do
   quadro (falhou a posição, `y` do aviso abaixo do do quadro) e o `falhou` que não volta a falso na carga
   que dá certo (falhou o `toHaveCount(0)` do fim).
2. **A seção aberta que esvaziava ficava presa** (desabilitada com `aria-expanded="true"`). Com N = 0, ela
   agora recolhe, qualquer que fosse o estado (o estado é ajustado no render). Nenhuma ação da tela esvazia
   uma seção nesta fase; sem teste novo.
3. **O peso padrão no texto:** a §5.13 e o README da entidade diziam que o peso padrão é regra da API. Agora
   dizem que o app cria com peso 5 (o contrato pediu) e que a API também usa 5 quando o peso falta.
4. **Design §1:** "São três telas" virou "São quatro telas", com o Backlog (§5.13). Os outros "três telas"
   ficam para a 52 (ver Pendente).
5. Este handoff: o `Gaveta.ts` em "Arquivos fora do contrato" e esta seção.

Contrato novo: `PaginaBacklog.erroDaCarga` (o `alert` do painel; o único enquanto nenhuma lista recusou uma
criação), `falharACarga()` (o `GET /backlog` responde 500 dali em diante) e `voltarACarregar()`. O
`QuadroBacklog` agora é um `div` em coluna com o aviso e o `section` do quadro (`min-h-0 flex-1`).

## Decisões que tomei

- **Um usuário só do backlog (o 6), e não o 1.** O `GestorBacklog.spec.ts` da 46 conta com o backlog do
  usuário 1 vazio (ordens 0, 1, 2; "3 criados no describe anterior"), e o `categorias.spec.ts` exclui
  Carreira e Sono do usuário 1. Os usuários 4 e 5 são das jornadas e da Análise. Custou uma linha num teste da
  API (abaixo).
- **Cinco listas na massa** (Casa e Lazer a mais): com a gaveta aberta a 1440 px, o painel tem 1168 px, e
  quatro listas de 272 px cabem; com cinco, o quadro rola. Casa fica vazia, para o "0 itens · 0 pts" e para a
  criação começar do zero.
- **O quadro pede sempre os concluídos e os descartados.** As seções precisam deles ao abrir, e o volume é de
  uso pessoal; buscar ao abrir a seção seria um segundo estado de carga.
- **O provedor mora na rota**, e não acima do roteador como o das categorias: o quadro só vale na tela dele, e
  abrir a tela de novo busca de novo (o que mudou na Agenda pela 47, por exemplo).
- **Depois de criar, o quadro recarrega da API**, sem acrescentar o item à mão: os números do topo são da API
  (decisão 14).
- **O campo fica aberto e vazio depois de criar**, como no Trello, para o próximo item; o foco volta a ele.
- **O clique fora é um `pointerdown` no documento fora do formulário**, e não o `blur`: não depende de o
  navegador focar o botão no clique (o Safari não foca), e o "Adicionar" dentro do formulário não conta como
  fora.
- **Sem botão de cancelar (X)** no campo: o contrato pede Esc e o clique fora, e o X seria um terceiro jeito.
- **"Concluídos (0)" e "Descartados (0)" ficam, desabilitados.** O contrato diz que os dois constam em cada
  lista; abrir uma seção vazia não mostraria nada.
- **O cartão concluído ou descartado não mostra o tempo de espera** ("há 66 dias" num item feito diria que ele
  ainda espera). Mostra o título riscado, a etiqueta e o peso.
- **Esmaecer é cor, não opacidade:** o cartão `fora` fica sem fundo, com o texto em `text-muted-foreground`. Com
  `opacity`, o texto cinza sobre o fundo da lista cairia abaixo de 4,5:1.
- **A entrada depois de hoje é "hoje"**, e não "há -N dias": acontece quando o relógio da API está adiantado
  em relação ao do navegador (nos specs, sempre: a API carimba o instante real, e o navegador está parado em
  06/10/2026).
- **O dia da entrada é o local**, por `new Date(criadoEm)` com `getFullYear/getMonth/getDate` (a conversão de
  instante em data civil, como o `agora()` faz com o relógio). Não há no `data-civil` um utilitário de
  instante para data; ficou em `entities/backlog/model/espera.ts` (`diaDaEntrada`), exportado para a 49.
- **As constantes da espera vão em `shared/config/constantes.ts` e no design §9** (só no app).
- **Visual:** lista `w-68` (272 px, a do Trello), `rounded-xl`, `bg-muted`; cartão `bg-card` com borda
  `border-linha` e `shadow-sm`; etiqueta em pílula `bg-muted`, peso em pílula com borda, espera à direita. O
  campo do título usa `bg-card` nos dois temas (o `Input` do shadcn é transparente).
- **Os textos de contagem seguem o "1 pt" da carga do dia** (`_textosDaCarga`): "1 item · 1 pt".

## O que ficou pendente

- **A marca da agenda no cartão** (item 4 da regra, "Distintivo de status de agenda": a data da tarefa ligada,
  "Atrasado desde…", "Não fiz em…") **vai para a fase 49**, por decisão do subcoordenador: o `GET /backlog` da
  46 não traz nada da tarefa ligada, e a 47 (que liga tarefa ao item) roda em paralelo. Não há campo nenhum
  disso no `ItemBacklog` do app nem lugar reservado no cartão; o cartão tem título, etiqueta, peso e espera.
- **"Três telas" que ficam para a 52** (decisão da revisão; o design §1 já diz quatro): o `CLAUDE.md` da raiz
  ("As tres telas (Agenda, Analise e Categorias) dividem a casca"), `app/src/routes/agenda/RotaAgenda.tsx:35`
  e `app/src/entities/categoria/README.md:18`.
- O comentário da `api/sql/teste/050-analise.sql` diz que a primeira categoria da API é a 62; agora é a 77
  (a 070 diz isso no cabeçalho). Fica para a 52.

## Arquivos fora do contrato

- `api/sql/teste/070-backlog.sql` (novo): a massa do quadro. Nenhuma rota põe item em concluído, e o tempo de
  espera precisa de `criado_em` fixo.
- `api/spec/modulos/preferencia/MigracaoPreferencia.spec.ts`: `usuariosDaMassa` de 5 para 6, e o comentário.
  É a contagem dos usuários da massa, que a 070 aumenta; o teste afirma o mesmo de antes (nenhum usuário da
  massa tem preferência).
- `app/src/features/casca/model/tela.ts`: o `Tela` mora aqui, e não em `_destinosDaGaveta.ts`, como o contrato
  diz.
- `app/src/shared/config/constantes.ts`: `DIAS_POR_MES_DA_ESPERA` e `DIAS_POR_ANO_DA_ESPERA`.
- `app/spec/e2e/suporte/Gaveta.ts`: o `NomeTela` com `"Backlog"` e o `nomesDosLinks()` novo (o contrato dava só
  o `Backlog.ts` novo).
- Só comentários e README: `features/casca/README.md`, `features/casca/ui/Casca.tsx`,
  `routes/casca/RotaCasca.tsx` (de três para quatro telas).
- `docs/design.md`: §1 (a frase "São quatro telas", pedida na revisão), a abertura de §5, §5.2 (a tela na
  casca, a gaveta, o cabeçalho, a URL, o compacto), §5.13 nova (no fim de §5) e §9. Não mexi no
  `decisoes.md` (é do subcoordenador).
- Li além do "Leia": `spec/e2e/suporte/sessao.ts`, `massa.ts`, `relogio.ts`, `celular.ts`, `cor.ts` e
  `PaginaCategorias.ts`; `gaveta.spec.ts` e `categorias.spec.ts` (para não quebrar as listas do usuário 1); a
  massa (`api/sql/teste/`, o script do seed, a migração 011) e os specs da API que contam usuários e itens;
  `features/categorias` (a tela vizinha, para o molde da seção recolhida); `shared/config/constantes.ts`,
  `shared/lib/data-civil`, `shared/hooks`, `shared/api`, `shadcn/button.tsx` e `input.tsx`, o `index.css`
  (tokens) e o `eslint.config.js`.

## Números medidos

- `backlog-quadro.spec.ts`: 12 cenários (11 e o da revisão) e o setup em 34 s (sozinho).
- Calculado pelas classes, e não medido: o painel a 1440 px com a gaveta aberta tem 1168 px (1440 − 256 da
  gaveta − 16 da margem); as cinco listas, com os vãos de 12 px e o `p-4`, pedem 1440 px. O spec só afirma
  que o conteúdo do quadro passa da parte à vista.

## Verificação

Depois da última mudança no código (a rodada de correção), nesta vaga, os cinco comandos, um por vez e nunca
duas suítes juntas:

- `pnpm -C api check:static`: passou (type-coverage 100,00 %, 13888 de 13888; dependency-cruiser sem
  violações, 105 módulos; Semgrep 8 de 8 testes das regras e 0 achados em 92 arquivos).
- `pnpm -C api test`: passou, 40 arquivos, 939 testes (67,7 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou (0 avisos).
- `pnpm -C app test:e2e`: **385 de 385** passaram em 25,0 min (com o `preparar-banco`), **nenhum `flaky`**,
  nenhuma falha.

Antes da revisão, só os specs tocados: `backlog-quadro` 12 de 12, `gaveta` 13 de 13, `casca-celular` 15 de 15
e `pizza-da-gaveta` 4 de 4 (com o setup). Na correção, o `backlog-quadro.spec.ts` sozinho deu 13 de 13 (12
cenários e o setup) em 34 s.

## Surpresas

- **O contrato supunha o `Tela` em `_destinosDaGaveta.ts`**; ele está em `features/casca/model/tela.ts`, e os
  nomes e ícones em `features/casca/ui/_textosDaGaveta.ts`.
- **O contrato não previa massa**, mas os cenários 4 e 5 precisam dela: só SQL põe item em concluído, e só um
  `criado_em` fixo dá um tempo de espera conferível. O item criado pela API no spec tem a entrada no instante
  real (depois do "hoje" parado dos specs), o que levou à regra da entrada depois de hoje.
- **A massa nova quebra um teste da API que conta os usuários** (`MigracaoPreferencia`), e o `GestorBacklog`
  da 46 depende do backlog do usuário 1 vazio: quem acrescentar itens à massa deve usar outro usuário.
- **O `switch-exhaustiveness-check` reprova um `switch` sobre `string | undefined` com `default`** ("Cases not
  matched: undefined"); o `telaDoCaminho` ficou com `if`.
- **Possível colisão com a 47:** se ela também acrescentar um usuário ou um arquivo `070-*.sql` à massa, o
  rebase das duas precisa renumerar (o id 6 e a sequência das categorias).
