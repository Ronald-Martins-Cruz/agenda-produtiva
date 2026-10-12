# Handoff 13: Página de edição e repetição

Estado: **completa**. Os cinco comandos passam na vaga 1: `pnpm -C api check:static` (código 0;
dependency-cruiser sem violação; Semgrep com 0 achados, sem "config files produced errors"; os arquivos
novos foram para o índice com `git add`, sem commit), `pnpm -C api test` (23 arquivos, 544 testes; a API
não mudou), `pnpm -C app typecheck` (e `typecheck:e2e`), `pnpm -C app lint` (0 erros; 3 avisos, todos em
vendorizados: os 2 de sempre e um igual ao do `button.tsx` no `toggle.tsx` novo, ver Decisões) e
`pnpm -C app test:e2e` (**125**: os 91 de antes e 34 novos; ver Números).

**Rodada 1 da revisão (decisão do subcoordenador):** "Esta tarefa" some só quando o **usuário** muda a
repetição (design §3.1); mudar só a data oferece os três escopos. A repetição mostrada passou a sair da
**escolha** do seletor e da data atual, e não do caminho que a data fez. Detalhes em "Salvar", na função de
atalhos, na Decisão 1 e no TDD da rodada.

**Rodada 2 da revisão (decisão do subcoordenador):** a escolha do usuário (atalho ou "Personalizar…")
parte sempre da data atual do formulário, e o texto sai dela; só a regra com que a página abriu fica fixa
na sua âncora. Concluir o "Personalizar…" sem mudar nada não muda a escolha.

## O que ficou pronto

`/tarefas/:id/editar` (com `?data=` numa ocorrência) é a página "Mais opções" do Google com o peso:
título, data, hora ou "Dia inteiro", repetição (atalhos calculados da data e "Personalizar…"), peso e
descrição, com "×" e "Salvar". `/tarefas/nova` é a mesma página para uma tarefa nova, aberta pelo "Mais
opções" do popover rápido com o que já foi digitado. Salvar uma ocorrência de série pergunta o escopo, o
`PATCH` leva só o que mudou, e sair com mudança não salva pergunta.

## Contratos para as próximas fases

### `@/entities/tarefa` (acréscimos; nada existente foi reescrito)

- **`tarefaService.editar(alvo: AlvoOcorrencia, mudancas: MudancasTarefa, escopo: Escopo | null):
  Promise<number>`**: `PATCH /tarefas/:id` com só as `mudancas`; numa ocorrência de série vão junto
  `escopo` e `dataOriginal`, na avulsa (`dataOriginal` nula) nenhum dos dois. Devolve o `alteracaoId`
  (a API devolve um número desde a fase 07); resposta não-ok vira `Error("Não foi possível salvar a
  tarefa.")`. O método fica **logo depois de `criar`** (e com uma linha de `import type` própria), e não
  no fim da classe, para não colidir com o `mover` da fase 14 no rebase.
- **`MudancasTarefa`** (`model/edicao.ts`): `{ titulo?, descricao?, data?, hora? (null = dia inteiro),
  peso?, repeticao? (null = tirar) }`. Mande só o que o usuário mudou (emenda da 05).
- **`DadosNovaTarefa.repeticao?: Repeticao | null`**: o `criar` passa a criar séries também (o corpo
  já ia por `JSON.stringify`, sem mudança no método).
- **`Repeticao.toJSON()`**: a repetição na forma que a API recebe (a união por frequência, com
  `diasSemana` só na semanal e `mensal` só na mensal; o esquema da API recusa campo de outra
  frequência). É o que faz `criar` e `editar` mandarem uma `Repeticao` direto no corpo. A fase 14, se
  mandar repetição no `mover`, ganha isso de graça.

### Rotas e estado da navegação

| Rota | Estado (`location.state`), opcional | Quem manda |
|---|---|---|
| `/tarefas/:id/editar[?data=AAAA-MM-DD]` | `{ voltar: string, ocorrencia: Ocorrencia }` | os detalhes (`_DetalhesAbertos`, "Editar tarefa") |
| `/tarefas/nova` | `{ voltar: string, digitado: { titulo, data, hora, diaInteiro, peso, descricao } }` | o "Mais opções" do popover rápido (`_BotaoMaisOpcoes`) |

- `voltar` é o caminho da agenda de onde a página foi aberta. Os dois são lidos com desconfiança em
  `routes/tarefa/_estadoDaNavegacao.ts` (só caminho do app, `Ocorrencia.deObjeto` num `try`).
- Sem estado (a página aberta pelo endereço): a ocorrência é procurada em `GET /ocorrencias` no dia
  da data original; se não está lá (foi movida com "esta"), a página mostra a série nessa data. Uma
  série sem `?data=` edita a primeira ocorrência (`dataOriginal` = início). `/tarefas/nova` sem estado
  começa no próximo horário cheio de hoje.
- **Depois de salvar:** a página troca a si mesma no histórico (`replace`) pela visão de `voltar` (a
  primeira parte do caminho; sem `voltar`, `VISAO_INICIAL`) **na data do formulário**. A agenda monta de
  novo e carrega grade e produtividade: a página está fora do `ProvedorOcorrencias`, então não chama o
  `recarregar` (não há o que recarregar lá).
- **"×" sem mudança:** `replace` para `voltar` exatamente (sem `voltar`, `VISAO_INICIAL` na data com
  que a página abriu).
- **`alteracaoId`:** `registrar(id, "editar")` em todo `PATCH` aceito e `registrar(id, "criar")` no
  `POST` da página nova. Editar não mostra desfazer (design §5.9); o `ProvedorAlteracoes` fica acima do
  roteador, então a fase 15 encontra `ultima.acao === "editar"` ao voltar à agenda.

### `@/features/editar-tarefa` (novo)

- `PaginaEditarTarefa({ tarefaId, dataOriginal, ocorrencia, voltar })` e `PaginaNovaTarefa({ digitado,
  voltar })`; `CamposDigitados`. O resto é interno (README da feature).
- **Salvar** (`_useSalvarEdicao`):
  - tarefa nova: `POST` (com a repetição);
  - avulsa: `PATCH` direto, sem diálogo (inclusive avulsa → série);
  - ocorrência de série: `DialogoEscopo` "Editar tarefa recorrente", com `escopos =
    ["seguintes", "todas"]` só quando o **usuário mudou a repetição** (`repeticaoMudou` →
    `escoposPara`), e os três nos outros casos, inclusive quando só a data, a hora ou o título mudou.
    "O usuário mudou a repetição" = a mostrada difere da que a página mostraria nesta data se ele nunca
    tivesse tocado no seletor (a regra inicial acompanhando a data do mesmo jeito); escolher outro atalho
    e voltar ao original não conta. "Cancelar"/Esc/clique fora voltam ao formulário sem pedido nenhum;
  - **com "Esta tarefa", o `PATCH` nunca leva `repeticao`** (a API dá 422 "a repeticao nao muda com o
    escopo esta"); com "seguintes" e "todas", a repetição de um atalho que acompanhou a data vai junto
    (ex.: terça → quinta manda `diasSemana: [4]`). Se, sem a `repeticao`, não sobra mudança, não há
    `PATCH`;
  - **sem mudança nenhuma, nada vai à API** e a página só sai (para a visão, como depois de salvar);
  - recusa: `alert` "Não foi possível salvar a tarefa." e a página continua (a mensagem não depende do
    prefixo `repeticao:` da pendência 05).
- **Para a fase 14:** a regra "só os campos que mudaram" (`mudancasEntre`) e a de escopos
  (`escoposPara`) moram no `model/` desta feature, não na entidade. O `mover` precisa da mesma
  disciplina (só `data`/`hora`, e `data` só se mudou), mas é outra feature: copie a ideia, não importe.

### A função de atalhos (`model/atalhos.ts`)

`atalhosDaData(data): { tipo, repeticao }[]`, na ordem `diaria`, `semanal`, `mensal` (o ordinal da data,
1 a 4), `mensalUltima` (só quando a data é a última do dia da semana no mês), `anual`, `diasUteis`; todos
com intervalo 1 e término "nunca". O texto de cada um é o `descreverRepeticao(repeticao, data)` da 12. O
seletor põe "Não se repete" antes e "Personalizar…" depois:

| Data (entrada) | Itens do seletor (saída) |
|---|---|
| ter 06/10/2026 | Não se repete · Diariamente · Semanal: cada terça-feira · Mensal na primeira terça-feira · Anual em 6 de outubro · Todos os dias úteis (segunda a sexta-feira) · Personalizar… |
| ter 27/10/2026 (4ª e última) | … Semanal: cada terça-feira · Mensal na quarta terça-feira · **Mensal na última terça-feira** · Anual em 27 de outubro … |
| sáb 31/10/2026 (5ª, a última) | … Semanal: cada sábado · **Mensal no último sábado** (sem ordinal) · Anual em 31 de outubro … |
| sáb 03/10/2026 | … Semanal: cada sábado · Mensal no primeiro sábado · Anual em 3 de outubro … |

- `atalhoDa(repeticao, data)`: o atalho que é a repetição (comparação estrutural, `mesmaRepeticao`), ou
  `null`.
- **A repetição mostrada sai da escolha e da data atual** (`model/escolha.ts`, revisão rodada 1). O
  formulário guarda `escolha: EscolhaRepeticao` e `dataValida` (a última data válida), e não a regra:
  - `{ tipo: "atalho", atalho }`: **acompanha a data** (`regraDoAtalhoNaData`). "Semanal: cada
    terça-feira" com a data em 08/10 é "Semanal: cada quinta-feira"; "Mensal na segunda quinta-feira" em
    29/10 (a quinta quinta-feira) é "Mensal na última quinta-feira", e em 15/10 "Mensal na terceira
    quinta-feira". Como sai só da escolha e da data, o vaivém não muda nada: "Mensal na última
    terça-feira" em 27/10, levada a 20/10 ("na terceira") e trazida de volta, é "na última" de novo;
  - `{ tipo: "regra", repeticao }` (rodada 2): uma regra do "Personalizar…" que não é atalho. Como
    toda escolha do usuário, **parte da data atual**: o texto e o que a regra não carrega (o dia do
    mês, o dia da semana da mensal, o dia e o mês da anual) saem dela, que é o que a API faz com a data
    de início. "Mensal no dia 6" escolhida em 06/10 e levada a 08/10 é "Mensal no dia 8" na tela e na
    série salva;
  - `{ tipo: "fixa", repeticao, ancora }`: "Não se repete", ou a regra com que a página abriu quando ela
    não é atalho na data mostrada (uma regra própria da série, ou a da série numa ocorrência movida).
    **Não acompanha a data**; o texto sai da `ancora` (a data de que a série parte).
  - As regras que não são atalho entram no seletor como item próprio, antes de "Personalizar…" (ex.:
    "Semanal: cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026", "Diariamente,
    4 vezes").
- `escolhaInicial(repeticao, original, mostrada)`: a regra da tarefa é atalho só se for o mesmo atalho,
  **com o mesmo significado** (`ancoraEquivalente`: o mesmo dia do mês, o mesmo dia da semana na mensal
  ordinal, o mesmo dia e mês na anual), na data original e na mostrada. Numa ocorrência de "Mensal na
  primeira terça-feira" movida de 03/11 para 06/11 (sexta), a página abre com "Mensal na primeira
  terça-feira" como item próprio (e não "na primeira sexta-feira"), e ela não acompanha a data depois;
  o mesmo com "Anual em 30 de setembro" mostrada em 02/10.
- O Personalizar devolve a regra e se algum campo foi tocado. `escolhaAoConcluir`: sem tocar nos campos,
  ou com a mesma estrutura da repetição mostrada, a escolha não muda (a regra da série numa ocorrência
  movida continua a da série, mesmo que o diálogo, calculado na data mostrada, a escreva de outro jeito);
  senão, ela vira atalho se for um atalho da data (`escolhaDe`), ou `regra`. Sem repetição mostrada ("Não
  se repete"), a regra do diálogo vale sempre. A escolha com que a página abriu fica na lista, para o
  usuário voltar a ela.

### "Repetição personalizada" (`model/personalizada.ts` e `ui/_FormularioPersonalizar.tsx`)

Abre com a repetição atual (sem repetição: a cada 1 semana, no dia da semana da data, termina nunca, como
o Google). "Repetir a cada" (1 a `INTERVALO_REPETICAO_MAXIMO`) e a unidade (dia/semana/mês/ano, no plural
quando o número não é 1); na semana, D S T Q Q S S (`ToggleGroup`, nome acessível = dia por extenso,
`aria-pressed`); no mês, "Mensal no dia 6" / "Mensal na primeira terça-feira" / "Mensal na última
terça-feira" (pela data); "Termina": Nunca, Em (a data, padrão a da tarefa, não antes dela) ou Após (1 a
`OCORRENCIAS_MAXIMAS`, campo vazio até o usuário digitar). "Concluir" desabilitado com regra inválida
(também a semanal sem dia); "Cancelar", Esc e clique fora não mudam nada.

### Sair sem salvar

- "Protegida" = algum campo diferente do que a página abriu (`formularioMudou`; com "Dia inteiro", a hora
  não conta; a repetição conta pelo mesmo `repeticaoMudou` dos escopos) **ou**, na tarefa nova, um título não vazio (o que veio digitado do popover ainda não foi
  salvo).
- Protegida, toda navegação para outro caminho fica presa no `useBlocker` do React Router: o "×" e o
  voltar/avançar do navegador abrem o diálogo **"Descartar alterações não salvas?"**, com **"Continuar
  editando"** (também Esc e clique fora; fica na página com tudo como estava) e **"Descartar"** (segue a
  navegação presa). Salvar libera a saída antes de navegar.
- **Não cobre** fechar a aba nem recarregar (`beforeunload`): não implementei (ver Pendente).

### Page objects (`app/spec/e2e/suporte/`)

- **`PaginaEdicao(page)`**: `pagina` (o `main` "Editar tarefa" ou "Nova tarefa"), `fechar`, `titulo`,
  `salvar`, `data`, `hora`, `diaInteiro`, `repeticao` (combobox; **o valor de cada item é o próprio
  texto**, então `toHaveValue("Semanal: cada terça-feira")` confere o selecionado), `peso`, `descricao`,
  `erro`, `dialogoDescartar`, `descartar`, `continuarEditando`; `esperar()`, `opcoesDeRepeticao()` (os
  textos, em ordem), `escolherRepeticao(texto)`. Constantes `NAO_SE_REPETE` e `PERSONALIZAR`.
- **`DialogoPersonalizar(page)`**: `dialogo`, `intervalo` (spinbutton "Repetir a cada"), `unidade`
  (combobox "Unidade", valores `diaria|semanal|mensal|anual`), `diaDoMes` (combobox "Dia do mês", valores
  `diaDoMes|ordinal|ultima`), `nunca`/`em`/`apos` (radios), `dataDoTermino`, `ocorrencias` (spinbutton),
  `concluir`, `cancelar`; `dia(nome)`, `escolherUnidade(texto)`, `concluirEFechar()` (espera o diálogo
  sumir, pelo mesmo motivo do `DialogoEscopo.escolher`).
- O diálogo de escopo da edição é o `DialogoEscopo(page, "Editar tarefa recorrente")` da 12.
- **`proximoPatch(page)`** (`rede.ts`, revisão): o próximo `PATCH /tarefas/:id` que sai do navegador;
  `(await pedido).postDataJSON()` confere o corpo ("só o que mudou"). Crie a promessa antes do clique.

## TDD (etapa vermelha)

Specs e page objects escritos antes do código. **Primeira rodada**, sem nada da fase: os 28 cenários
novos e o "editar" da 12 alterado falharam todos porque a página não existia (`getByRole('main', { name:
/^(Editar|Nova) tarefa$/ })…Título` não encontrado; `/tarefas/nova` caía na raiz). **Segunda rodada**,
com a página e os hooks, sem o estado da navegação nem o "Mais opções":

- volta à visão de onde veio: `Received: "/semana/2026/11/10"` (esperado `/mes/2026/11/10`);
- ocorrência movida: `Expected "2026-10-02", Received "2026-09-30"`;
- "Mais opções": o botão não existia (`waiting for … 'Mais opções'`).

Os outros já passavam com a página inteira (escrita de uma vez). O vermelho deles é a bateria de
**mutações** abaixo (rodadas em lote, cada uma mirando cenários diferentes, todas desfeitas a partir de
cópias e conferidas com `grep` depois):

| Mutação | Cenário que falhou |
|---|---|
| M1 sem "na última" nos atalhos | atalhos por data (`- Expected - 1`), acompanha a data, criar "Mensal na última sexta-feira" |
| M2 o atalho não acompanha a data (refeita na rodada 1 como N7: o atalho calculado sempre em 06/10) | acompanha a data (`Expected "Semanal: cada quinta-feira", Received "…terça-feira"`) |
| M3 `data` sempre no `PATCH` (refeita na rodada 1) | o corpo exato de "Esta tarefa" e o da Caminhada movida com "Todas" (`+ Received + 1`, a `data`), "sem mudança" e o vaivém (a página ficou: houve `PATCH`) |
| M4 sempre os três escopos (refeita na rodada 1 sobre `escoposPara(usuarioMudouARepeticao)`) | mudar a repetição e diária → avulsa (`Expected 2, Received 3`) |
| M5 cancelar o escopo salva com "todas" | cancelar volta ao formulário (a página saiu) |
| M6 sem o bloqueio | sair sem salvar e o "×" depois do "Mais opções" (diálogo não apareceu) |
| M7 salvar ignora a visão de origem | volta à visão (`/semana/2026/11/10`) |
| M8 sem procurar a ocorrência no dia | "Esta tarefa" reaberta pelo endereço (`Expected "Regar", Received "Água nas plantas"`; ver Surpresas: a 1ª versão do cenário deixou passar) |
| M9 ignora a ocorrência dos detalhes | ocorrência movida (`Received "2026-09-30"`) |
| M10 Personalizar ignora o intervalo na semana | "a cada 2 semanas…" (`Received "Semanal: cada segunda-feira e quarta-feira, 5 vezes"`) |
| M11 sem o máximo das constantes | limites (`Concluir` habilitado com 100) |
| M12 sem `toJSON` | toda criação com repetição e as conversões (a API recusa) |
| M13 "Mais opções" sem o digitado | "Mais opções" (`Expected "Dentista", Received ""`) |
| M14 tarefa nova com título digitado não protegida | "Mais opções" (o "×" não perguntou) |
| M15 o ordinal não vira "na última" na quinta ocorrência | acompanha a data (`Received "Mensal na segunda quinta-feira"`) |
| M16 a repetição própria não entra no seletor | ocorrência movida, "Esta tarefa", diária → avulsa, os três do Personalizar (`Received "Não se repete"`) |

### Rodada 1 da revisão

Cenários escritos antes da correção e rodados contra o código da primeira entrega:

- "mudar só a data oferece os três escopos" (o antigo "mudar a data também só oferece dois", invertido):
  `Expected 3, Received 2`;
- semanal "cada terça" com a de 13/10 levada a 15/10 e "Esta tarefa": `Expected 3, Received 2` opções;
- o vaivém (última terça → 20/10 → 27/10): `Expected "Mensal na última terça-feira", Received "Mensal na
  quarta terça-feira"` (o caso do revisor);
- ocorrência movida de "Mensal na primeira terça-feira": o "Esta tarefa" para movê-la não existia (o
  `radio` não apareceu).

Já passavam antes da correção, e o vermelho deles é mutação: o corpo exato de "Esta tarefa" (título),
o "Todas" semanal (com a regra) e a Caminhada movida com "Todas" (sem `data`). Mutações da rodada, todas
desfeitas e conferidas:

| Mutação | Cenário que falhou |
|---|---|
| N2 "Esta tarefa" leva a `repeticao` | semanal com "Esta tarefa" (`+ Received + 10`, a regra no corpo) |
| N3 nenhum escopo leva a `repeticao` | semanal com "Todas" (`- Expected - 10`) |
| N6 `escolhaInicial` sem `ancoraEquivalente` | ocorrência movida (`Received "Mensal na primeira sexta-feira"`) |
| N7 o atalho calculado sempre em 06/10 | acompanha a data |
| M3 e M4 refeitas | ver a tabela acima |

### Rodada 2 da revisão

- "Mensal no dia 6" (Personalizar, em 06/10) com a data levada a 08/10: contra o código da rodada 1,
  `Expected "Mensal no dia 8", Received "Mensal no dia 6"` (o caso do revisor: a tela mostrava uma regra
  e o `POST` criava outra). O cenário também confere a série salva no Mês (08/10 e 08/11, não 06/11) e o
  texto nos detalhes.
- Concluir o Personalizar sem mudar nada na ocorrência movida (Condomínio em 13/11): contra o código da
  rodada 1, `Expected "Mensal na primeira terça-feira", Received "Mensal na segunda sexta-feira"`.

| Mutação | Cenário que falhou |
|---|---|
| N8 `escolhaAoConcluir` só pela estrutura, sem o "não tocou nos campos" | Condomínio movido (`Received "Mensal na segunda sexta-feira"`) |
| N9 a regra do Personalizar fixa na data em que foi escolhida (o código da rodada 1) | "Mensal no dia 6" levada a 08/10 (`Received "Mensal no dia 6"`) |

## Decisões que o contrato e o design não fechavam

1. **Decisão do subcoordenador (design §3.1), na revisão:** "Esta tarefa" some só quando o **usuário**
   mudou a repetição. Mudar só a data (ou a hora, o título…) oferece os três escopos, e com "Esta
   tarefa" o `PATCH` não leva `repeticao`. A primeira entrega seguia a leitura literal do contrato ("sem
   'Esta tarefa' quando a repetição ou a data de início mudou") e escondia "Esta tarefa" também ao mudar a
   data; isso deixou de valer. O sinal é `repeticaoMudou(inicial, atual)`: a repetição mostrada contra a
   que a página mostraria nesta data sem o usuário tocar no seletor.
2. **O atalho acompanha a data** (como o Google; mantida na revisão): ao mudar a data, a repetição que é
   atalho vira o mesmo atalho na data nova. Com "seguintes" e "todas", ela vai no `PATCH` (é o caso de
   "cada terça" → "cada quinta"); com "esta", não vai. A diária, a anual, os dias úteis e as repetições
   próprias não mudam de estrutura. Com o atalho seguindo a data, a regra salva é a que a tela mostra.
   Desde a revisão, ele segue a data a partir da **escolha** (o tipo de atalho), não da regra anterior,
   então a regra mostrada não depende do caminho da data.
3. **Seletores nativos** (`NativeSelect`, como o peso da 12) para a repetição, a unidade e o "dia do mês",
   com o valor = o texto na repetição. "Personalizar…" é um item que abre o diálogo; o seletor é
   controlado e volta ao item atual.
4. **`ToggleGroup` do shadcn** para os dias da semana (regra da skill: conjunto de opções). O `shadcn add
   toggle-group` instalou o pacote `cn`; removi com `pnpm remove cn`, devolvi `package.json` e
   `pnpm-lock.yaml` ao estado do git (só tinham ficado com fim de linha diferente) e troquei os imports
   para `@/shared/lib/tailwind`. O `toggle.tsx` exporta `toggleVariants` junto do componente, como o
   `button.tsx`, e ganha o mesmo aviso `react-refresh/only-export-components` (deixei o arquivo como a CLI
   gera, sem `eslint-disable`).
5. **Sem mudança, "Salvar" não manda nada e sai** (como o Google), em vez de ficar desabilitado.
6. **Depois de salvar e no "×", `replace`** no histórico: o voltar do navegador não cai de novo numa página
   de edição velha (depois de um "seguintes", o id pode nem ser mais o da série).
7. **A ocorrência vem dos detalhes pelo estado da navegação**, porque a API não tem rota para uma
   ocorrência pela data original, e uma ocorrência movida com "esta" está em outro dia. Pelo endereço, o
   dia da data original em `GET /ocorrencias`; sem ela, a série nessa data (com "só o que mudou", salvar
   continua certo; só a tela mostra a série). Isso pediu uma mudança mínima nos detalhes (abaixo).
8. **A data do "Termina em"** começa na data da tarefa e não aceita antes dela; **o "Após"** começa vazio
   (o Google sugere 13; um número de comportamento sem casa no design §9, então não inventei).
9. **Tarefa nova pelo endereço** começa no próximo horário cheio de hoje (`inicioPadrao`, a mesma regra do
   "Criar"). Ela e o `PESOS`, o `CampoPeso` e os `CamposQuando` repetem os da `criar-tarefa`, porque uma
   feature não importa outra; são candidatos a descer para `shared`/`entities` se uma terceira precisar.
10. **O "×" fica à esquerda e "Salvar" à direita do título**, como no Google; a página é um `main` com o
    nome "Editar tarefa"/"Nova tarefa" e um `h1` só para leitor de tela.
11. **Pendência da fase 11 (seletor de data):** não se aplica. A página usa `input type="date"` como o
    popover da 12; não houve terceiro seletor de calendário para descer a `shared/ui`.

## Desvios do contrato e arquivos fora do "Você possui" (mudança mínima)

- **Escopos (revisão):** "sem 'Esta tarefa' quando a repetição ou a data de início mudou" do contrato
  virou "quando o usuário mudou a repetição" (Decisão 1, do subcoordenador). O cenário "mudar a data
  também só oferece dois escopos" foi invertido para "mudar só a data oferece os três escopos".

- **`app/spec/e2e/detalhes-tarefa.spec.ts`** (um cenário da 12): "leva à página de edição…" afirmava o
  texto provisório "A página de edição ainda não está pronta.", que o contrato manda trocar. Troquei só
  essa linha por "o `main` 'Editar tarefa' abre com o Título 'D'" (com um comentário); o `heading`
  "Editar tarefa" e as duas URLs continuam afirmados como antes.
- **`entities/tarefa`**: `editar` no `TarefaService`, `toJSON` na `Repeticao`, `repeticao?` em
  `DadosNovaTarefa`, `model/edicao.ts` novo, exportações e README. **O prompt dizia que o `tarefaService`
  já tinha o `editar`; não tinha** (o handoff 12 dizia que a 13 o acrescentaria). Nada do que existia foi
  reescrito; o `DialogoEscopo` não mudou.
- **`features/detalhes-tarefa/ui/_DetalhesAbertos.tsx`**: o `navegar` do "Editar tarefa" passou a mandar
  `{ state: { voltar: pathname, ocorrencia } }` (+ `useLocation`), e o README diz isso.
- **`features/criar-tarefa`** (o "Mais opções" é desta fase): `_BotaoMaisOpcoes.tsx` novo e uma linha no
  `_FormularioCriacao.tsx`; o botão "Salvar" de lá foi para uma linha só, para a função caber nas 80
  linhas do lint (sem mudança de comportamento).
- **`app/src/app/router.tsx`**: a rota `tarefas/nova`.
- **`shared/shadcn/toggle.tsx` e `toggle-group.tsx`** (CLI). `package.json` e o lockfile sem mudança.
- Nenhuma grade foi tocada. A API e a massa não mudaram.

## O que ficou pendente

- **(Revisão, rodada 2; não consertado, por decisão do subcoordenador.)** Numa ocorrência movida de série
  mensal ou anual, escolher o atalho de mesma estrutura e outro significado (no Condomínio, "Mensal na
  primeira terça-feira" movido para a sexta 06/11, escolher "Mensal na primeira sexta-feira") conta como
  mudança da repetição e tira "Esta tarefa", mas não salva nada da regra: a `repeticao` tem a mesma
  estrutura da série, então `mudancasEntre` não a manda (e a API, que compara pela RRULE a partir do
  início, a trataria como não enviada).
- O "Personalizar…" aberto sobre a regra fixa de uma ocorrência movida calcula as opções do mês na data
  mostrada: o Condomínio em 13/11 aparece no diálogo como "Mensal na segunda sexta-feira". Concluir sem
  tocar mantém a regra da série; mexer em qualquer campo aplica o que o diálogo mostra.

- **Fechar a aba ou recarregar com mudança não salva não pergunta** (sem `beforeunload`; só as navegações
  do app e o voltar/avançar). Ficou de fora por não ter um cenário confiável no Playwright.
- Com a sessão expirada na página com mudança, o redirecionamento ao login passa pelo mesmo "Descartar
  alterações não salvas?" (é uma navegação do app).
- Uma ocorrência movida com "esta", aberta **pelo endereço** (sem vir dos detalhes), mostra a série na
  data original (ver Decisão 7).
- A duplicação com a `criar-tarefa` (Decisão 9).

## Números

- E2E completo: 125 em 4,9 min (91 de antes e 34 novos), na rodada 2 da revisão. Os três specs da
  fase (`repeticao`, `editar-tarefa` e `editar-data-serie`, este da revisão): 34 cenários em ~2,5 min
  (cada um restaura a massa).
- API: 23 arquivos, 544 testes (sem mudança). Lint: 0 erros, 3 avisos (vendorizados).

## Surpresas

- **`page.goto(page.url())` não tira o estado da navegação.** No Chromium, ir ao mesmo endereço é um
  recarregar, que guarda o `history.state`: a primeira versão do cenário "reabre pelo endereço" passava
  com a mutação M8. Agora o cenário passa por `about:blank` antes.
- **Eventos de portal sobem pela árvore do React.** O `submit` do formulário de um diálogo (Radix, num
  portal) chegaria ao `onSubmit` do formulário da página se o diálogo fosse filho dele: os diálogos ficam
  irmãos do formulário, e o do Personalizar ainda chama `stopPropagation`.
- **Uma página em branco intermitente** no primeiro `goto` de um cenário (o login nunca aparece, timeout
  em `getByLabel('E-mail')`): duas vezes em seis rodadas, uma num cenário desta fase e outra num da 12
  (`criar-tarefa.spec.ts:236`). Rodando de novo, passaram; a suíte inteira seguinte passou limpa. Havia
  outras vagas rodando ao mesmo tempo (13 processos `chrome`, 9 `node`); parece o servidor do Vite lento,
  sem ligação com o código.
- O `shadcn add` instala o pacote `cn` (o lembrete do prompt estava certo).
- **Desvio de processo:** os logs das verificações e o script das mutações (com as cópias dos arquivos
  mutados, devolvidas e apagadas depois de cada lote) ficaram no diretório temporário da sessão, fora da
  raiz. Nada do projeto ficou lá além dessas cópias.
- **O contrato estava incompleto na seção "Leia".** Li também: o código que esta fase encaixa ou estende
  (`entities/tarefa`, `entities/ocorrencia`, `entities/alteracao`, `entities/visao`, `features/criar-tarefa`,
  `features/detalhes-tarefa`, rotas, roteador, `App`, `shared/lib/data-civil`, `shared/lib/hora`,
  constantes, os shadcn usados, `eslint.config.js`, `playwright.config.ts`, `components.json`), os page
  objects e specs da 12, a massa (`api/sql/teste/010` e `020`), o esquema do `POST`/`PATCH` em
  `api/src/modulos/tarefa/ValidadorTarefa.ts`, o `TarefaDto.ts` (o `alteracaoId` do `PATCH`), as rotas em
  `api/src/rotas/registrarRotas.ts` (para ver que não há rota de ocorrência) e as seções 05 e 12 de
  `docs/plano/v1/decisoes.md` (o prompt apontou).
