# Handoff 60 — App: o painel "Metas da semana" e a Produtividade inteira

Estado: **completa**. A API não mudou (nem o `openapi.yaml`). Nenhuma migração, nenhuma massa nova.
Verificação no fim deste arquivo.

## O que ficou pronto

Na gaveta da Agenda, abaixo da Produtividade, a seção recolhível "Metas da semana" mostra as metas da semana
exibida, de `GET /metas/semana`, uma por linha (o alvo com a cor, o veredito, a barrinha e o número), e se
atualiza com o resto da gaveta. O "Planejado" e a pizza passaram para dentro do painel Produtividade: recolher
o painel recolhe tudo. No largo e na folha do compacto.

## Contratos para as próximas fases

### O app

- **`<PainelMetasDaSemana data hoje />`** (`@/features/metas-da-semana`): `data` é a da visão (no Dia, o dia;
  o painel mostra a semana dela), `hoje` o do navegador. Precisa do `ProvedorOcorrencias` acima (lê a
  `versao`) e do `ProvedorCategorias` (o nome e a cor do alvo, por `buscar(categoriaId)`).
- **`<PainelProdutividade>{abaixo}</PainelProdutividade>`** (`@/features/produtividade`): ganhou `children`
  opcional, desenhado abaixo do período exibido, dentro do conteúdo recolhível, na largura da gaveta (um
  `-mx-4` desfaz o recuo do painel, e a pizza fica no mesmo lugar horizontal de antes). A `RotaAgenda` põe
  ali o `ProvedorAnaliseDaRota` com o `PlanejadoNaGaveta`, e logo abaixo do painel o `PainelMetasDaSemana`.
- **`<SecaoRecolhivel titulo className?>{conteúdo}</SecaoRecolhivel>`** (`@/shared/ui/SecaoRecolhivel`, novo):
  o cabeçalho das seções da gaveta (o botão com o título e a seta, `aria-expanded`/`aria-controls`, a
  `section` com o nome do título), que começa aberta, recolhe sozinha e deixa o conteúdo `hidden`, mas
  montado. A Produtividade e as Metas da semana o usam. O `className` vai no conteúdo (padrão `flex flex-col
  gap-4 px-2 pt-1 pb-2`, o de antes do painel).
- **`@/entities/meta`** (só o do painel; a 59 traz o resto):
  - `MetaDaSemana` (`id`, `categoriaId: number | null`, `medida: "produtividade" | "vezes" | "horas"`,
    `periodo: "semanal" | "fixo"`, `progresso`), com `deObjeto`. Ficam de fora `de`, `ate` e `valores`: o
    painel usa só o `progresso`.
  - `ProgressoDaMetaDaSemana` (`de`, `ate`, `valor`, `numero: number | null`, `veredito: "atingida" |
    "nao_atingida" | "em_andamento" | "neutra" | "futura"`), com `deObjeto`. É o `ProgressoMeta` do OpenAPI:
    a 59 deve ter o mesmo com outro nome, e a 61 pode juntar.
  - `metasDaSemanaService.daSemana(data, hoje, signal?)` → `MetaDaSemana[]` (`MetasDaSemanaService`).
  - Os tipos das uniões não são exportados (a feature usa `MetaDaSemana["medida"]` e
    `ProgressoDaMetaDaSemana["veredito"]`), para não disputar nome com os da 59.
- **Onde ficou a formatação** (para a 61 unificar com a da tela Metas): `features/metas-da-semana/ui/
  _formatacaoDaMeta.ts`, privado: `numeroDaMeta(meta, hoje)` ("72% de 80%", "— de 80%", "2 de 3
  vezes", "1 de 1 vez", "6 h 30 de 10 h", e na fixa "· até 31/12" ou, com o ano diferente do de hoje,
  "· até 15/01/2027"),
  `marcaDoVeredito(veredito)` (texto, dica e classe: "✓", "✗", "Sem tarefas", ou `null`), `parteDaBarra
  (progresso)` (0 a 100, saturada) e os textos do painel (`TITULO_DO_PAINEL`, `SEM_METAS`, `FALHA_NA_CARGA`,
  `TODAS_AS_TAREFAS`). As horas usam o `textoDaDuracao` de `@/shared/lib/duracao`.

### Quando o painel pede de novo (`features/metas-da-semana/ui/_useMetasDaSemana.ts`, privado)

- `GET /metas/semana?data=<domingo da semana>&hoje=<hoje>`. A chave é `domingo/hoje`: trocar de semana ou
  virar o dia descarta as metas de antes no mesmo render (nada de outra semana aparece, nem na falha); andar
  de dia no Dia, dentro da mesma semana, não pede de novo.
- O gatilho é a `versao` do `useOcorrencias`, o ponto único de recarregar: criar, concluir, corrigir o tempo,
  editar, mover, excluir e desfazer pedem de novo, e as metas de antes ficam até as novas chegarem (sem
  piscar).
- Uma carga nova cancela a anterior (`AbortController`). É o mesmo desenho do `ProvedorAnalise`; o
  `useConsulta` da produtividade é privado de `entities/produtividade`, e não o movi (ver Decisões).
- Ações nas metas e nas categorias são de outras telas: voltar à Agenda remonta o painel e pede de novo.

### Page objects (`app/spec/e2e/suporte/MetasDaSemana.ts`, novo)

- **`MetasDaSemana`**: `secao` (a `region` "Metas da semana" dentro da gaveta), `alternar` (o botão do
  cabeçalho), `linhas` (os `listitem`), `linha(alvo)` (pelo texto exato do alvo: "FAR › Habilidades sociais",
  "Todas as tarefas"), `naLinha(alvo, texto)` ("1 de 3 vezes", "✓", "Sem tarefas"), `barra(alvo)` (o
  `progressbar`, com `aria-valuenow`) e `texto(t)` ("Nenhuma meta nesta semana.").
- **`semRolagemHorizontalDentro(raiz)`** (no mesmo arquivo, na revisão): o `semRolagemHorizontalNoPainel`
  (`painel.ts`) para fora do `main`, sobre qualquer contêiner; o spec o usa na folha da gaveta, cujo `nav` é
  `overflow-y-auto` e rolaria para o lado por dentro sem o documento passar da janela. Pode descer para
  `celular.ts` ou `painel.ts` quando outro spec precisar.
- **`MetasPelaApi`** (as metas pela API, de dentro da página, com a sessão de quem entrou):
  `idDaCategoria(nome)`, `criar(NovaMeta, hoje)` → id e `mudarValor(id, valor, hoje)`. `NovaMeta` leva o alvo
  pelo nome (`null` = todas), a medida, o valor na unidade gravada e o período (`de`/`ate` na fixa).
- `Gaveta.ts` **não mudou** (o `planejado` continua achando a pizza na gaveta). `Produtividade.ts` mudou só no
  comentário (a pizza está dentro do painel).

### A tela

- A linha: na primeira linha, o quadradinho da cor (`AmostraCor`, 10 px, cantos de 2 px; um espaço vazio do
  mesmo tamanho em "Todas as tarefas"), o alvo (o `caminho` da categoria, cortado com reticências e inteiro no
  `title`) e o veredito à direita (✓ `text-primary`, ✗ `text-destructive`, "Sem tarefas" pequeno e cinza; a
  dica no `title`). Embaixo, a barrinha de 6 px (o trilho `bg-sobreposicao`, o preenchimento na cor da
  categoria, ou a de destaque em "Todas as tarefas") e o número em `text-xs` cinza.
- Enquanto a primeira carga da semana não chega, a seção fica vazia (nem "Nenhuma meta").

## TDD

- `metas-da-semana.spec.ts` (9 cenários na primeira entrega): **vermelho em 9 de 9**, pelo comportamento: a região "Metas da
  semana" não existia (`element(s) not found` nas linhas e no "Nenhuma meta nesta semana.", e `toHaveCount(1)`
  com 0 linhas). As metas foram criadas pela API sem erro já nessa rodada.
- `produtividade.spec.ts`, "o painel recolhe e expande inteiro, com o planejado e a pizza": vermelho em
  `expect(pizza.figura).toBeHidden()` (a pizza ficava à vista com o painel recolhido).
- `pizza-da-gaveta.spec.ts`, o primeiro cenário: vermelho na `figure` "Planejado · …" procurada dentro da
  região Produtividade (`element(s) not found`).
- Nenhum cenário passou de primeira, e por isso não houve quebra proposital.
- **Na revisão:**
  - "o fim da fixa leva o ano quando ele não é o de hoje, qualquer que seja o dia da semana na URL" (novo,
    10º cenário, resposta fixa de `GET /metas/semana` na semana de 27/12/2026 a 02/01/2027): vermelho em
    `/semana/2027/1/1`, com o código de antes, que recebeu "até 31/12/2026" e "até 15/01" no lugar de "até
    31/12" e "até 15/01/2027".
  - O cenário do celular ganhou o `semRolagemHorizontalDentro(folha)` e passou de primeira (o código não rola).
    Quebra: a linha da meta com `min-w-[400px]`; o cenário falhou só na asserção nova (`nav… overflow-y-auto…:
    424 px numa caixa de 256 px`), com as caixas e o `semRolagemHorizontal` do documento passando. Desfeita, e
    o arquivo conferido com `cmp` contra a cópia.

## Specs que já existiam e mudaram (o comportamento mudou)

| Spec | Cenário | O que mudou |
|---|---|---|
| `produtividade.spec.ts` | "o painel recolhe e expande como Os meus calendários" → "…recolhe e expande inteiro, com o planejado e a pizza, como…" | é o cenário 1 do contrato: recolhido, também o percentual, a barra e a pizza ficam escondidos; mostrado, o percentual, os pontos, a pizza e a legenda voltam. O que já afirmava (os pontos, o indicador do cabeçalho) ficou |
| `pizza-da-gaveta.spec.ts` | "na Semana, abaixo do painel Produtividade, a pizza…" → "na Semana, no painel Produtividade, abaixo dos pontos, a pizza…" | a pizza "abaixo da caixa do painel" (que agora a contém) virou a pizza dentro da região Produtividade e abaixo dos pontos. O resto (as fatias, o rótulo, a legenda, as cores) não mudou |

## Decisões que tomei

1. **`SecaoRecolhivel` em `shared/ui`** (arquivo novo, fora do "Você possui"): as duas seções têm "o mesmo
   cabeçalho e a mesma seta", e uma feature não importa a outra. O cabeçalho saiu do `PainelProdutividade` sem
   mudar (o mesmo DOM, as mesmas classes, os mesmos nomes acessíveis).
2. **A pizza entra pelo `children` do painel, composta na rota**, porque ela é de `features/analise` e o painel
   de `features/produtividade`. O `PlanejadoNaGaveta` não mudou.
3. **O alvo é o caminho** ("FAR › Habilidades sociais"), e não só o nome: duas subcategorias podem ter o mesmo
   nome em categorias diferentes, e é como os detalhes da tarefa e a lista do campo de categoria a escrevem.
4. **"1 de 1 vez"** no singular; a produtividade sem nada que conte escreve "— de 80%" (o "—" da Análise), com
   "Sem tarefas" à direita.
5. **O fim da fixa ganha o ano quando não é o de hoje** ("até 15/01/2027"). O contrato só dava "até 31/12".
   Na primeira entrega era o ano da data exibida; na revisão, o subcoordenador decidiu pelo de hoje: com o da
   data exibida, a semana que vira o ano dizia "até 15/01/2027" em `/semana/2026/12/29` e "até 15/01" em
   `/semana/2027/1/1`.
6. **A barrinha** é conta de desenho, como a parte de uma fatia: `numero / valor`, arredondado, saturado em 100
   (vezes e horas passam do valor), 0 sem número. A cor é a do alvo.
7. **O pedido leva o domingo da semana** como `data`, e a chave é a semana: no Dia, passar de segunda para
   terça não consulta de novo nem pisca.
8. **A carga é um hook da feature, e não o `useConsulta`**: ele é privado de `entities/produtividade` (outra
   fase é dona) e o painel é o único a usar a consulta. São ~40 linhas no desenho do `ProvedorAnalise`. Se a 61
   quiser, o `useConsulta` desce para `shared/hooks` e os dois o usam.
9. **`entities/meta` sem `README.md` e sem `index.ts` de segmento**: só o `index.ts` do slice, que exporta
   direto dos arquivos (`./model/MetaDaSemana`, `./api/MetasDaSemanaService`), com nomes próprios do painel.
   A 59 cria a entidade dela ao mesmo tempo; assim o rebase de uma sobre a outra tem um conflito só (as linhas
   de exportação do `index.ts`, que se somam). Quem integrar pode passar as exportações para os índices de
   segmento da 59.
10. **Cenários além dos sete do contrato**, baratos e no mesmo spec: os textos das três medidas e dos
    vereditos, sobre uma resposta fixa de `GET /metas/semana` (`page.route`, como o `carga-do-dia`); a falha
    da carga (regra 6); "só na gaveta da Agenda, abaixo da Produtividade" (regra 2 e decisão 27), que
    passa pelo Backlog, pela Análise e por Categorias; e, na revisão, o ano do "até" na semana que vira o ano.
11. **O valor antigo** (cenário 5): a semanal é criada com `hoje = 2026-09-29` (começa em 27/09, com 3) e o
    valor passa a 5 com `hoje = 2026-10-06`. A semana de hoje diz "1 de 5 vezes"; a de 27/09, "0 de 3 vezes",
    com o ✗ (acabou sem nenhuma).
12. **A fixa do cenário 3** é de vezes, em Habilidades sociais, de 01/10 a 31/12, valor 5: "2 de 5 vezes · até
    31/12", porque a semana só tem a C e o período inteiro tem também o relatório de 20/10, concluído
    adiantado. Os números foram contados na massa (010, 020, 040, 060 e 070) e conferidos pela tela.

## O que ficou pendente

- "Corrigir o tempo", editar, mover, excluir e a virada do dia não têm E2E próprio no painel: passam pelo
  mesmo gatilho (a `versao`) e pela mesma chave (o `hoje`) que o cenário de concluir e desfazer exercita.
- O comentário de `Gaveta.ts` ainda diz "o painel Produtividade e a pizza", sem as metas: o subcoordenador
  pediu para não mexer nele sem necessidade (a 59 mexe).

## Números medidos

O contrato não pediu medição. `metas-da-semana.spec.ts` sozinho: 10 cenários e o setup em 42 s; com o
`produtividade` e o `pizza-da-gaveta`, na primeira entrega, 26 testes (com o setup) em 52 s.

## Verificação

### Depois do rebase sobre a 58 (a que vale)

Pelo subcoordenador, sobre o código rebaseado na `main` com a fase 58 (`e5ef3f9`). O rebase só teve
conflito em documentos (`docs/design.md` §4.3 e `decisoes.md`), resolvido com os dois lados; o código entrou
sem conflito. O painel já relê pela `versao` do `useOcorrencias`, que o `recarregar()` da 58 muda depois de
corrigir o tempo (`"alterarTempo"`) e de desfazer; ele não mostra pontos.

- `pnpm -C api check:static`, `pnpm -C api test` (51 arquivos, 1183 testes), `pnpm -C app typecheck` e
  `pnpm -C app lint`: passaram (código 0).
- `pnpm -C app test:e2e` com os 22 specs abaixo e o `tempo-realizado` da 58 (que olha o painel
  Produtividade): **238 passaram** (com o setup) em 8,8 min, nenhum `flaky`.

### Depois da revisão

O que a revisão mudou: o ano do "até" da fixa passou a ser comparado com o de hoje (`_formatacaoDaMeta.ts`,
`_LinhaDaMeta.tsx`, `PainelMetasDaSemana.tsx`, o README da feature), com o cenário novo; o cenário do celular
confere também a rolagem dentro da folha da gaveta (`semRolagemHorizontalDentro`, em `suporte/MetasDaSemana.ts`);
e o `docs/design.md` §4.3 diz que o ano é o de hoje, que a `futura` também fica sem marca e que as metas da
semana são consultadas de novo na virada do dia.

Rodada na raiz da vaga 3, depois da última mudança no código (depois dela, só este handoff), uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0). type-coverage sucesso; dependency-cruiser sem violação (115
  módulos, 407 dependências); `semgrep:test` 8 de 8; Semgrep com 8 regras em 102 arquivos, 0 achados.
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**, em 91 s.
- `pnpm -C app typecheck`: passou (código 0), com o `typecheck:e2e`.
- `pnpm -C app lint`: passou (código 0), nenhum erro nem aviso.
- `pnpm -C app test:e2e` com os **22 specs da mudança**: **228 passaram** (com o setup) em 8,8 min, nenhum
  `flaky`. Os 15 de antes (abaixo) e os sete que importam `suporte/Produtividade.ts`: `analise-celular`,
  `arrastar-tarefa`, `detalhes-tarefa`, `duracao-dia-inteiro`, `editar-tarefa`, `grade-celular` e
  `jornada-backlog`. Log: `fase60-revisao-e2e.log`, no scratchpad da sessão.
- A suíte completa não roda: a fase não mexe na massa nem no setup do E2E.

### Na primeira entrega

Rodada na raiz da vaga 3, depois da última mudança no código de então, uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0). type-coverage sucesso; dependency-cruiser sem violação (115
  módulos, 407 dependências); `semgrep:test` 8 de 8; Semgrep com 8 regras em 102 arquivos, 0 achados. A API não
  mudou.
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**, em 81 s.
- `pnpm -C app typecheck`: passou (código 0), com o `typecheck:e2e`.
- `pnpm -C app lint`: passou (código 0), nenhum erro nem aviso.
- `pnpm -C app test:e2e` com os **15 specs da mudança**: **148 passaram** (com o setup) em 5,2 min, nenhum
  `flaky`. Os specs: `metas-da-semana` (novo), `produtividade` e `pizza-da-gaveta` (alterados); `gaveta`,
  `casca-celular`, `jornada-celular`, `jornada-v2`, `jornada`, `alternador`, `analise`, `nao-fiz`,
  `virada-do-dia`, `backlog-quadro` e `carga-do-dia` (exercitam a gaveta da Agenda, o painel Produtividade ou
  a pizza); e `desfazer` (o concluir e o desfazer, que agora também pedem as metas de novo).
- **A suíte completa não roda**: a fase não mexe na massa (`api/sql/teste/`) nem no setup do E2E.

## Surpresas

- **O "Leia" ficou incompleto para os números e o padrão dos specs.** Li também: `entities/analise`
  (`ProvedorAnalise`, o serviço), `entities/categoria` (`AmostraCor`, `resumo.ts`, `useCategorias`),
  `shared/lib/duracao.ts` e `data-civil`, o `eslint.config.js`, `_FiguraDoGrafico.tsx`, `_Gaveta.tsx` e
  `_GavetaCompacta.tsx`; a massa `007`, `010`, `020`, `040`, `060` e `070`; o `openapi.yaml` (as metas); e os
  ajudantes e specs de que copiei o padrão (`sessao`, `massa`, `relogio`, `portas`, `rede`, `celular`,
  `Casca`, `Cabecalho`, `Grafico`, `AvisoDesfazer`, `Backlog.ts` com o `ApiDoBacklog`, `desfazer.spec.ts`,
  `duracao-dia-inteiro.spec.ts` e `carga-do-dia.spec.ts`).
- **Um redirecionamento com erro de digitação** criou um arquivo vazio fora da raiz (`/tmp/null`, do Git Bash),
  apagado logo em seguida. Nada mais saiu da raiz e do `scratchpad`.
