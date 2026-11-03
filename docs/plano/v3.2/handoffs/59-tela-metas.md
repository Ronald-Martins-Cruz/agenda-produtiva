# Handoff 59 — App: a tela Metas

Estado: **completa**. A suíte completa de E2E (a massa nova a pede) fica para depois da revisão, como o
subcoordenador combinou; a verificação da fase está no fim.

## O que ficou pronto

A casca tem a quinta tela, `/metas`, com o link "Metas" (ícone `Target`) entre Backlog e Análise e só o
título no cabeçalho. Ela mostra as metas em andamento e as futuras em cartões (o alvo com a cor, o que pede,
a barra e o número do período atual, o veredito da API, o histórico recolhido da semanal), as encerradas
recolhidas abaixo, e cria, edita, encerra e exclui, num diálogo no largo e numa folha pela base no compacto.
A massa ganhou o usuário 7, com oito metas.

## Contratos para a próxima fase

### Rota e gaveta

- `router.tsx`: `{ path: "metas", Component: RotaMetas }`, filha da `RotaCasca`. `RotaMetas`
  (`routes/metas/RotaMetas.tsx`): `<NoCabecalho><TituloDaTela>Metas</TituloDaTela></NoCabecalho><TelaMetas />`.
  Nada na gaveta (`NaGaveta` não é usado).
- `TELAS = ["agenda", "backlog", "metas", "analise", "categorias"]` (`features/casca/model/tela.ts`); nome
  "Metas" e ícone `TargetIcon` em `features/casca/ui/_textosDaGaveta.ts`. `telaDoCaminho("/metas")` é
  `"metas"`, e `destinosDaGaveta` ganhou `metas: "/metas"` (`routes/casca/_destinosDaGaveta.ts`). Das Metas,
  a Análise segue a última agenda (ou a semana de hoje), como do Backlog, sem código novo.

### `@/entities/meta` (para a 60, que também mexe aqui)

Cada peça num arquivo de nome próprio; os genéricos são só os `index.ts` e o `README.md`, que a 60 também
deve ter: na integração, é juntar as linhas.

| Arquivo | O que é |
|---|---|
| `model/definicaoDaMeta.ts` | `MEDIDAS_META`, `MedidaMeta`, `PERIODOS_META`, `PeriodoMeta`, `SituacaoMeta`, `VereditoMeta` e os `eh*` |
| `model/ProgressoDaMeta.ts` | classe `{ de, ate, valor, numero: number \| null, veredito }`, o `Progresso` da API (o `progresso` do `GET /metas/semana` da 60 tem a mesma forma: pode usar esta classe) |
| `model/VigenciaDaMeta.ts` | classe `{ desde, valor }` |
| `model/MetaComProgresso.ts` | classe do `GET /metas?hoje`: `{ id, categoriaId, medida, periodo, de, ate, valores, situacao, periodoAtual, historico }` |
| `model/pedidosDaMeta.ts` | `DadosNovaMeta` (corpo do `POST`) e `MudancasMeta` (do `PATCH`) |
| `api/CadastroDeMetasService.ts` | `cadastroDeMetasService`: `listar(hoje, signal?)` → `MetaComProgresso[]`; `criar(hoje, dados)`, `editar(id, hoje, mudancas)`, `encerrar(id, hoje)`, `excluir(id)` → `void`. Não-ok vira `Error`; no 409, a mensagem da API; no resto, "Não foi possível carregar as metas." / "...salvar a meta." / "...encerrar a meta." / "...excluir a meta." |
| `ui/useListaDeMetas.ts` | `useListaDeMetas()` → `{ metas, carregando, falhou, recarregar }`, estado local (sem provedor): carrega ao montar, a cada `recarregar` (o ponto único, estável, cancela a anterior, nunca rejeita) e na virada do dia |

Valor e número vêm na unidade gravada (horas em minutos); a tela converte. Nada do `GET /metas/semana`
foi criado.

### Peças compartilhadas que mudaram

- **`CampoCategoria`** (`@/entities/tarefa`) ganhou a prop opcional `semCategoria?: { texto, escolhida,
  aoEscolher }`: uma opção sem categoria no topo da lista, filtrada pelo mesmo trecho, que o campo mostra sem
  cor quando `escolhida`. Sem a prop, nada muda para a criação, a edição e o backlog.
- **Os campos de data do Personalizado** saíram de `features/analise` para `@/entities/visao`, sem mudar
  de comportamento: `CampoData` (público; o `_SeletorData`, o `_GradeDoSeletor` e o `_CabecalhoDoSeletor`
  privados, ao lado), `lerDataDigitada`, `formatarDataDigitada`, `DataLida` (`model/dataDigitada.ts`) e
  `validarPeriodo`, `camposDoPeriodo`, `EntradaDoPeriodo`, `CamposDoPeriodo` (`model/periodoDigitado.ts`).
  `periodoEscolhido` e `camposDizem` ficaram na Análise.
- **Constantes** (`shared/config/constantes.ts`, bloco da fase 59): `META_VEZES_MAXIMA = 999` e
  `META_HORAS_MAXIMAS = 999`.

### Page objects (`app/spec/e2e/suporte/`)

- **`Metas.ts`** (novo): `USUARIO_METAS` (usuário 7); `PaginaMetas` (`novaMeta`, `emAndamento` = `list`
  "Metas em andamento", `botaoEncerradas` = "Encerradas (N)", `encerradas` = `list` "Metas encerradas",
  `vazio`, `erroDaCarga` = o `alert` do `main`, `dialogo`, `cartao(nome, lista?)`, `nomesDosCartoes(lista?)`,
  `resumos(lista?)` → `{ alvo, pedido, progresso, veredito }[]`, `abrir()`, `falharACarga()` (o `GET /metas`
  responde 500), `arquivarNaApi(nome)`); `CartaoMeta` (`raiz` = `listitem` com o nome "<alvo> · <pedido>",
  `alvo`/`pedido`/`progresso`/`veredito` por `data-testid` (`alvo-da-meta`, `pedido-da-meta`,
  `progresso-da-meta`, `veredito-da-meta`), `amostra`, `barra` (`progressbar`, `aria-valuenow` de 0 a 100),
  `botaoHistorico`, `historico` (`list` "Histórico"), `linhasDoHistorico()`, `acoes` ("Ações da meta"),
  `itemDoMenu(nome)`, `itensDoMenu()`, `acao(nome)`); `DialogoMeta` (`dialogo` pelo título, `titulo`,
  `categoria` = `CampoCategoria`, `medida(nome)` e `periodo(nome)` (`radio`), `valor` (`spinbutton`),
  `horas`/`minutos` (no `group` "Valor"), `de`, `ate`, `salvar`, `cancelar`, `encerrar`, `excluir`, `erro`,
  `texto(t)`, `esperarFechar()`, `salvarEFechar()`).
- **`Gaveta.ts`**: só o `NomeTela` ganhou `"Metas"` (e o comentário do `link`).

### A massa (`api/sql/teste/080-metas.sql`, nova)

O **usuário 7** ("Usuario Metas", `usuario.metas@example.com`, `senha-correta`), com a lista inicial (ids 77 a
88): **a primeira categoria criada pela API passa a ser a 89** (a 050 e a 070 dizem isso). Catorze tarefas de
id explícito (86 a 99; a sequence continua em 100), de 15/09 a 08/10/2026, com hora, de dia inteiro com
duração, com tempo realizado, "Não fiz", atrasada e futura. Oito metas de id explícito (1 a 8; a sequence fica
em 8, e a primeira criada pela API é a 9): em andamento, a semanal de vezes de Atividade física (2 até 26/09 e
3 desde 27/09, com 3 semanas de histórico), a de produtividade de Todas (72% de 80%), a de horas de Concursos
(desta semana: não se encerra), a fixa de horas de Atividade física (já atingida), a fixa de produtividade de
Tratamento da dor (neutra) e a fixa futura de FAR; encerradas, a semanal de Sono e a fixa de horas de Saúde
(atingida). O cabeçalho do arquivo conta cada número. O `MigracaoPreferencia.spec.ts` conta 7 usuários.

## TDD

- `metas.spec.ts` (13 cenários) e `metas-celular.spec.ts` (2), com os page objects, escritos antes do
  código: **vermelho em 15 de 15, pelo comportamento**: `/metas` caía na agenda (o título era "outubro de
  2026", e "out. de 2026" a 412 px) e a gaveta não tinha o link Metas (os nomes sem ele). Depois do código,
  os 15 passaram na primeira rodada.
- Como esse vermelho foi o mesmo para todos, conferi os principais com quebras de propósito, depois do verde,
  em duas rodadas (desfeitas, conferidas com `diff`): o "Encerrar" habilitado na semanal desta semana
  (`>= 0` virando `> 0` em `comecouNestaSemana`) derrubou "encerrar e excluir"; o "Todas as tarefas" fora
  da lista derrubou "cria uma de período fixo" e "a carga que falha"; a edição da semanal sem conferir se o
  valor mudou derrubou "mudar o valor da semanal" (Salvar habilitado sem mudança); o aviso do valor só nas
  horas derrubou "cria uma semanal de vezes"; o aviso da carga só sem metas derrubou "a carga que falha".
- `backlog-quadro.spec.ts`: a lista dos links esperada ganhou "Metas" (o comportamento mudou de propósito).
- **Na revisão** (o ano data a data e a semana neutra): primeiro os testes. "Cria uma de período fixo" passou
  a usar Até 31/01/2027 e a esperar "de 01/10 a 31/01/2027"; o describe novo "em outro ano" tem dois
  cenários com hoje em 05/01/2027 (`page.clock.pauseAt`, sem mexer na massa: as semanais seguem abertas e as
  fixas de 2026 encerram). **Vermelho nos 3, pelo comportamento:** o cartão "de 01/10 a 31/01/2027" não
  existia (era "de 01/10/2026 a 31/01/2027"); o histórico deu "27 dez. 2026–2 jan. 2027" e "20–26 dez." no
  lugar de "27 dez. 2026–2 jan." e "20–26 dez. 2026"; o cartão "de 01/12/2026 a 31/01" não existia. A linha
  neutra não chegou a ser conferida nesse vermelho (o teste parou antes), e por isso a quebrei depois do
  verde: com a neutra sem marca, o teste falhou com `"27 dez. 2026–2 jan. · — de 80%"`.
- O caso "com hoje em 2026, a semana que cruza o ano" ("27 dez.–2 jan. 2027") não dá para exercitar no
  histórico: o histórico só tem semanas antes da de hoje. A regra é a mesma função das outras.

## Decisões que tomei

- **Os campos de data foram para `@/entities/visao`.** O contrato pede "os campos de data do Personalizado
  da Análise", que eram privados de `features/analise`; uma feature não importa outra, e `shared` não pode
  depender do `ehDataExibivel` de `entities/visao`. Movi os arquivos com `git mv` (as cinco renomeações estão
  no índice), sem mudar o comportamento, e o `_PeriodoPersonalizado` passou a importá-los de lá.
- **"Todas as tarefas" pelo `CampoCategoria`**, com uma prop opcional, em vez de um campo próprio: o
  contrato pede o campo da tarefa. O rótulo continua "Categoria", e o campo começa vazio ("Escolha a
  categoria"), como na tarefa.
- **O formulário abre em Produtividade e Toda semana**, sem alvo nem valor; trocar a medida esvazia o valor
  (as unidades são outras). O valor de vezes e de produtividade é um `spinbutton` "Valor", com "%" ou
  "vezes" ao lado; o de horas, o grupo "Valor" com "Horas" e "Minutos", como o campo de duração (não reusei o
  `CampoDuracao`, que tem o máximo de 23 h 59 dentro dele, e a fase 58 pode estar mexendo nele). Fora da
  faixa: "Entre 1% e 100%.", "Entre 1 e 999 vezes.", "Entre 1 min e 999 h.". O erro das datas é o texto do
  Personalizado, sem `alert` (o único `alert` da janela é a recusa da API).
- **Editar só habilita o Salvar com mudança** que vale, como os detalhes do item do backlog. O valor do
  formulário é o do período atual (`periodoAtual.valor`), e é ele que o cartão mostra no "o que pede".
- **Os textos que o contrato não dava:** "Em andamento" (o `h2` da lista); "Nenhuma meta em andamento." só
  com encerradas; a semanal encerrada diz "5 vezes por semana · até 26/09"; a neutra mostra "— de 80%" e
  "Sem tarefas"; a futura mostra a barra e o número da API ("0 de 4 vezes") e "Começa em 01/12" no lugar do
  veredito; no histórico, a de vezes fica "2 de 3", sem "vezes". As confirmações: "Encerrar a meta?" e
  "Excluir a meta?", com o botão em vermelho, sem fundo.
- **O ano, data a data** (na revisão, para seguir a regra que a fase 60 fixou no design §4.3): toda data
  que não é do ano de hoje leva o ano, e só ela. Com hoje em 2026, "de 01/11 a 31/01/2027" e "27 dez.–2
  jan. 2027"; com hoje em 2027, "de 01/12/2026 a 31/01", "20–26 dez. 2026" e "27 dez. 2026–2 jan."; vale
  também para o "até" da semanal encerrada e o "Começa em". Decisão minha, que o pedido não cobria: as
  duas pontas de uma semana do mesmo ano, fora do ano de hoje, dizem o ano uma vez só, no fim ("29 nov.–5
  dez. 2026"), como o "20–26 dez. 2026". A semana do histórico deixou o `periodoCurtoDaAnalise` (que põe o
  ano nas duas pontas só quando os anos delas diferem) por um formatador da tela (`semanaCurta`, em
  `_textos.ts`).
- **A semana neutra do histórico** (na revisão) escreve o número como as outras e como o cartão, com a
  marca do veredito no lugar do ✓/✗: "Sem tarefas 4–10 out. · — de 80%". A marca de cada semana fica nas
  cores do veredito do cartão (`_corDoVeredito.ts`: ✓ em destaque, ✗ em vermelho, "Sem tarefas" em cinza;
  na encerrada, tudo no cinza do cartão).
- **A barra** vai de 0 a 100 do valor (`floor(numero × 100 ÷ valor)`, saturada), na cor da categoria do
  alvo, na de destaque em "Todas as tarefas" e em cinza na encerrada. É apresentação: nenhum veredito sai
  dela.
- **O "Encerrar" desabilitado** traz embaixo, no próprio menu, "Uma meta desta semana se exclui.". A regra
  (`de` no domingo da semana de hoje ou depois) é a mesma da recusa 409 da API, em `features/metas/model`.
- **A recusa testada é real:** o cenário arquiva FAR pela API (como outra aba faria) depois de a tela
  carregar as categorias, e o `POST` responde o 409 `A categoria "FAR" está arquivada.`.
- **A massa tem tarefas de setembro**, além das de outubro do contrato, para o histórico ter ✓ e ✗ com o
  valor antigo, e **uma fixa encerrada a mais** (Saúde, horas), para a Encerradas mostrar o resultado final
  da fixa, que a regra 4 pede.

## Arquivos fora do "Você possui"

- `app/src/entities/visao/**` (`index.ts`, `model/dataDigitada.ts` e `model/periodoDigitado.ts`,
  `ui/CampoData.tsx` e os três privados do seletor) e `app/src/features/analise/**` (`model/index.ts`,
  `model/periodoPersonalizado.ts`, `ui/_PeriodoPersonalizado.tsx`, `README.md`): a mudança dos campos de
  data (acima).
- `app/src/entities/tarefa/ui/CampoCategoria.tsx`, `_ListaCategorias.tsx` e o `README.md` da entidade: a
  prop `semCategoria`.
- `app/src/features/casca/model/tela.ts` e `ui/_textosDaGaveta.ts` (o `Tela` e os nomes moram aqui, e não em
  `_destinosDaGaveta.ts`, como na fase 48), `features/casca/README.md` (a linha do `TELAS`) e o comentário de
  `routes/casca/RotaCasca.tsx` (cinco telas).
- `app/spec/e2e/backlog-quadro.spec.ts` (a lista dos links).
- `api/spec/modulos/preferencia/MigracaoPreferencia.spec.ts` (6 → 7 usuários) e os comentários de
  `007-categorias.sql` (este na revisão: dizia 50), `050-analise.sql` e `070-backlog.sql` (a primeira
  categoria da API, 89): o contrato os previa.
- **O "Leia" ficou incompleto:** li também `features/analise` (os campos de data e a validação),
  `entities/tarefa/ui/CampoCategoria.tsx` e `_ListaCategorias.tsx`, `shared/lib/duracao.ts`,
  `shared/ui/CampoDuracao.tsx`, `shared/hooks`, `shared/lib/data-civil`, `entities/visao/ui/tituloDaAnalise.ts`,
  o provedor e o serviço de `entities/backlog`, a `_JanelaDoItem` de `detalhes-item-backlog`, a barra de
  `features/produtividade`, o `eslint.config.js`, os ajudantes de spec (`celular`, `painel`, `portas`,
  `relogio`, `massa`, `sessao`, `PaginaAnalise`, `backlog-celular.spec.ts`), as migrações 012 a 014 e os
  specs da API que contam usuários, tarefas e metas.

## O que ficou pendente

- **"Quatro telas" que ficaram:** o design §1 ("São quatro telas"), o `CLAUDE.md` da raiz ("As quatro
  telas"), `app/src/routes/agenda/RotaAgenda.tsx:36` e `app/src/entities/categoria/README.md:18`. Fora das
  seções desta fase; ficam para a 61.
- **Em dobro com a fase 60** (integrada antes desta): o tipo do progresso (`ProgressoDaMeta` e
  `ProgressoDaMetaDaSemana`), a barra e a formatação dos textos, uma cópia em `features/metas` e outra em
  `features/metas-da-semana`. Escrevem igual, com uma diferença (revisor, segunda rodada): a barrinha do painel
  arredonda (`Math.round`, `_formatacaoDaMeta.ts:98`), e a da tela corta (`Math.floor`, `_BarraDaMeta.tsx:22`).
  Com 597 de 600 min, a da gaveta fica cheia sem ✓, contra o "cheia no valor" do §4.3; na unificação, o certo é
  o `floor`. O `numero` nulo em vezes e horas sai "0" no painel e "—" na tela (a API nunca o manda nulo nessas
  medidas).
- Nenhum spec confere que a seção "Metas da semana" não aparece em `/metas` (só a `RotaAgenda` a desenha).
- O `decisoes.md` ganhou a seção da 59 pelo subcoordenador.

## Números medidos

O contrato não pediu medição. `metas.spec.ts` e `metas-celular.spec.ts`, sozinhos: 17 cenários (15 do
largo, com os dois da revisão, e 2 do celular) e o setup em 52 s.

## Verificação

**A final**, sobre o código rebaseado na `main` com a fase 60 (`e756ec3`), depois da última mudança no
código, pelo subcoordenador, nesta vaga, um comando por vez:

- `pnpm -C api check:static`: passou (type-coverage 100 %; dependency-cruiser sem violação, 115 módulos e
  407 dependências; Semgrep, 8 regras em 102 arquivos, 0 achados).
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e`, a **suíte completa**, sem filtro: **469 passaram e 1 `flaky`** (470 testes, em
  19,3 min). O `flaky` foi `preferencias.spec.ts:131` ("a volta do login sem tela guardada abre a visão
  escolhida"), que passou na repetição.

Depois dela, só mudou o `features/metas/README.md` (documento).

**Na revisão** (o ano data a data, a semana neutra e o comentário da `007`), sobre o código rebaseado na
`main` com a fase 58 (`e5ef3f9`), depois da última mudança, nesta vaga, um comando por vez:

- `pnpm -C api check:static`: passou (código 0). type-coverage 100 % (18485 / 18485); dependency-cruiser sem
  violação (115 módulos, 407 dependências); Semgrep, 8 regras em 102 arquivos, 0 achados.
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**, em 80 s.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou (0 avisos).
- `pnpm -C app test:e2e spec/e2e/metas.spec.ts spec/e2e/metas-celular.spec.ts`: **18 passaram em 52 s** (15
  do largo, 2 do celular e o setup), **nenhum `flaky`**.
- **A suíte completa não rodou** nesta rodada, por decisão do subcoordenador: a fase 60 entra na `main`
  antes, e a suíte só vale sobre o código rebaseado com ela. Ela continua devida (a massa nova, e o
  `Gaveta.ts`, que quase todo spec importa pelo `Casca.ts`).
- **Da fase 58:** a tela Metas não mostra pontos (nada nela usa `pontosComUmaCasa` nem soma pontos) e carrega
  a lista por conta própria (`useListaDeMetas`), sem o `useOcorrencias` nem a `versao` dele: a ação nova
  `"alterarTempo"` não a afeta. Abrir a tela relê as metas.

Antes da revisão, na mesma vaga: os quatro comandos passaram, e os 13 specs da mudança (`metas`,
`metas-celular`, `backlog-quadro`, `gaveta`, `casca-celular`, `navegacao`, `analise`, `analise-celular`,
`categoria-tarefa`, `criar-tarefa`, `editar-tarefa`, `backlog-ciclo-vida` e `categorias`) deram 163 de 163
em 6,6 min, sem `flaky`.

## Surpresas

- **O contrato supunha os campos de data reaproveitáveis**, mas eram privados da Análise (ver Decisões).
- **O seed aceitou a massa de primeira**, e os números da API bateram com as contas à mão do cabeçalho do
  arquivo, inclusive os 72% da semana (14,5 de 20, com a corrida feita em 20 dos 40 min).
- O Prettier não é cobrado no projeto (os arquivos de antes também não passam no `--check`); segui o estilo
  dos vizinhos.
