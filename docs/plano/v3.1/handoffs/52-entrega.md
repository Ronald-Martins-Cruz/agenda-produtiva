# Handoff: Fase 52 — Jornada de ponta a ponta e entrega

Estado: **completa**, com os três acertos de documento da revisão e a suíte completa de E2E (424 passaram) sobre
o código final. A tag `v3.1` é do coordenador, depois da integração.

## O que ficou pronto

A jornada do backlog (`jornada-backlog.spec.ts`) leva itens do quadro à agenda e de volta, no computador (os nove
passos do contrato) e no celular (criar, arrastar pelo toque longo, agendar pela folha, concluir na folha da
agenda e desfazer no Backlog). Nenhum código de produção mudou: a jornada passou com o que as fases 46 a 51
fizeram. O `design.md`, o `README.md` e o `CLAUDE.md` passaram a descrever o Backlog como parte da Agenda, e a
§12 do design virou "Para depois".

## Contratos para a próxima fase

Não há rota, forma nem page object novos. O que fica:

- **`app/spec/e2e/jornada-backlog.spec.ts`**, com o usuário 6 (`070-backlog.sql`), restaurando a massa antes de
  cada cenário e no fim do arquivo:
  - `no computador, o item vai do quadro à agenda e volta…` (1440 × 900), nove `test.step`, um por passo da
    regra 1 do contrato, cada um numa função `passoN…(j)`;
  - `no celular › o item se cria, se arrasta pelo toque longo…`, num `test.describe` com o Pixel 7 de
    `suporte/celular.ts` campo a campo (`viewport`, `userAgent`, `deviceScaleFactor`, `isMobile`, `hasTouch`),
    sem o `defaultBrowserType`, que o Playwright recusa num `describe`. Roda no projeto `chromium`, como os
    `*-celular.spec.ts`: a config não tem um projeto do celular, e não mudou.
  - A classe local `Jornada` junta os page objects (`PaginaBacklog`, `DialogoItemBacklog`, `GradeHorarios`,
    `PopoverDetalhes`, `AvisoDesfazer`, `Produtividade`) e três ajudantes (`arrastarEGravar`,
    `conferirHistorico`, `conferirIndicador`).
- **A âncora da §12 do design é `#12-para-depois`.** Os três links que apontavam `#12-backlog` (em
  `docs/mudancas-sem-plano/04`, `06` e `08`) foram acertados.
- O `Backlog.ts` não mudou: a jornada não usa o `segurarACarga()` nem o `erroDaCarga` (as duas pendências da 50
  continuam).

## TDD

- `jornada-backlog.spec.ts`: **os dois cenários passaram de primeira**, como se esperava de uma jornada sobre o
  que já existia. Uma quebra por cenário, aplicada por `sed`, rodada só aquele cenário (`-g`) e desfeita com
  `git checkout --` (o `git diff` do arquivo voltou vazio):
  - computador: em `RepositorioItemBacklogEmBDR.sincronizarSituacao`, o `then 'concluido'` virou `then
    'quadro'` (concluir a tarefa ligada não conclui o item). Falhou no passo 5: `Expected: "Concluídos (1)"`,
    `Received: "Concluídos (0)"`;
  - celular: em `_useArrasteCartao.arrasta`, o `pointerType === "touch"` virou `"pen"` (o dedo não arrasta).
    Falhou no primeiro passo: o `waitForResponse` do reordenar esgotou o tempo do teste (120 s).

## Decisões que tomei

- **Os itens que se agendam na jornada são da massa** ("Visitar o museu", que entrou em 06/09/2026, e "Atualizar
  o currículo", em 01/08/2024). A API carimba a entrada do item criado no spec com o instante real, e o "Do
  backlog · entrou em…" dele mudaria com o dia em que a suíte roda. Os itens criados pela jornada ("Consertar a
  torneira", "Ler um livro", "Revisar o portfólio") cobrem a criação, o peso, o arraste e o "Concluir" direto.
- **O arraste entre listas vem antes do agendar**, e o passo 4 confere que a tarefa ligada é de Casa: a tarefa
  leva a categoria que o arraste deu ao item.
- **A atrasada sai do relógio, e não da API:** a tarefa agendada para terça e deixada pendente fica atrasada
  quando o relógio anda para quarta (`pauseAt` e a tela aberta de novo).
- **Os dois desfazer cruzam de tela:** o da conclusão da tarefa ligada, feita na Agenda, é desfeito no Backlog
  (passo 6); o do "Concluir" direto, feito no Backlog, é desfeito na Agenda (passo 8). O design §5.9 não dizia
  que o aviso segue entre as duas telas; ganhou uma frase.
- **O "conta" do "Concluir" direto é conferido pelo indicador da semana:** "72%", "8 de 11 pontos" (a "Não fiz"
  de terça, 3, e a concluída de quarta, 8; a de sexta ainda não conta), e "0%", "0 de 3 pontos" depois do
  Desfazer.
- **No celular, só o reordenar pelo toque longo**, dentro da lista. Trocar de lista pelo dedo, com a rolagem da
  borda, é cenário do `backlog-celular.spec.ts`.
- **Design:** os títulos ficaram os reais (§2 "A tarefa", §5.13 "Backlog"…), sem renumerar. Mudou:
  - cabeçalho do documento (conferido ao fim da v3.1);
  - §1: um parágrafo sobre o Backlog, e "está em 'Para depois' (§12)";
  - §2: a linha "item do backlog" na tabela (opcional, só na avulsa) e duas frases no item "Ligada ao backlog"
    (editar o item não muda a tarefa; excluir o item deixa as tarefas, sem a ligação);
  - §5.9: o aviso entre a Agenda e o Backlog;
  - §5.13: o item "O item do backlog" no começo (o que ele é, a entrada, a situação, nenhuma tarefa vai para o
    backlog) e "que são as tarefas ligadas" no histórico;
  - §8.1: o backlog na lista da API, o tempo de espera e o otimista do arraste no app, e o `hoje` nas consultas
    do backlog;
  - §10: quatro jornadas, o Backlog nos specs do celular e a massa do usuário 6;
  - §11: a tabela da v3.1 (as 21 do escopo §10, sem as marcas de *proposta*, porque foram mantidas), com uma
    nota na 2 (a saída não aparece nos detalhes) e um parágrafo sobre o que do texto do escopo ficou de fora
    (o Agendar com peso e subcategoria; a folha que fecha deslizando); as decisões 8 e 23 da v2 ganharam a marca
    *(v3.1)*;
  - §12: o título "Para depois" e uma linha "No backlog", com o escopo §8 e duas pendências da 49 (a saída nos
    detalhes, o Agendar com peso e subcategoria). Não pus "mandar uma tarefa para o backlog" nem "a entrada à
    mão": contrariam as decisões 4 e 12 do escopo, que são do usuário, e não são "para depois".
  - §5.2, §5.6, §8.3, §8.4 e §9 já estavam certas (conferidas contra a migração 011 e os handoffs); não mudaram.
- **README:** o Backlog na abertura, o `/backlog` nos endereços, as quatro telas (na gaveta e no celular), um item
  do Backlog em "Como fica no celular", uma seção "O Backlog" com os fluxos, e "Backlog" virou "Para depois" em
  "O que fica de fora", com quatro itens do backlog.
- **`CLAUDE.md`:** uma frase do Backlog no resumo, "As quatro telas (Agenda, Backlog, Analise e Categorias)", e
  "que termina com a tag `v3.1`" na linha da versão atual, que continua "Versao atual: v3.1".

## Decisões para o `decisoes.md` (seção da fase 52)

As de cima, resumidas: os itens agendados da jornada são da massa, pela entrada real do item criado; a
atrasada pelo relógio; os dois desfazer cruzando de tela (e a frase na §5.9); o celular num `describe` do
`chromium`, sem projeto novo; a §12 "Para depois" com a linha "No backlog", sem o que contraria as decisões 4 e
12; a tabela da v3.1 na §11; e o `Backlog.ts` sem mudança.

## Conferência do `escopo.md` da v3.1

| Item | Veredito |
|---|---|
| §1 O item separado da tarefa (título, descrição, peso, categoria; sem data, hora, término, repetição) | Feito (46) |
| §1 Nasce no quadro, com a entrada carimbada pela API, sem edição | Feito (46) |
| §1 Nenhuma tarefa da agenda vai para o backlog | Feito (por ausência) |
| §1 Nunca conta na produtividade nem na Análise | Feito |
| §1 A situação segue as tarefas ligadas | Feito com desvio registrado (47): excluir a ligada concluída que concluía o item o devolve ao quadro |
| §2 A tela `/backlog`, o link entre Agenda e Análise, o cabeçalho só com o título | Feito (48) |
| §2 Uma lista por categoria ativa, com a contagem e a soma da API; o quadro rola, a página não | Feito com desvio registrado (46, 48): as listas são das categorias raiz, e o topo é "3 itens · 16 pts" |
| §2 A ordem manual; arrastar reordena e troca de lista; sem desfazer | Feito (50, e 51 no toque) |
| §2 "+ Adicionar um item", peso 5 | Feito (48) |
| §2 "Concluídos (N)" e "Descartados (N)" recolhidos | Feito (48) |
| §2 A categoria arquivada; excluir sem itens; mover a subcategoria leva os itens ao fim | Feito (46) |
| §3 O cartão: título, etiqueta, peso, espera, marca | Feito (48, 49) |
| §3 A subcategoria opcional; arrastar para outra lista a tira | Feito (50) |
| §3 O clique abre os detalhes; folha no compacto | Feito (49, 51) |
| §3 Os detalhes: campos, "Entrou em", histórico, ações | Feito (49); a saída do item não aparece (pendência da 49, agora no design §11 e §12) |
| §4 Agendar: data e horário | Feito com desvio registrado (49): a tela não troca o peso nem a subcategoria |
| §4 A tarefa ligada como as outras, sem repetição, com "Do backlog · entrou em…" | Feito (47, 49) |
| §4 Um agendamento por vez | Feito (46 índice, 47, 49) |
| §4 A marca: agendado, atrasado, "Não fiz em" | Feito (47, 49) |
| §4 "Não fiz" devolve a sem agenda; excluir tira a tentativa do histórico | Feito (47) |
| §4 A atrasada não sai sozinha; "Não fiz e agendar de novo" | Feito (47, 49) |
| §5 Concluir a ligada conclui o item; desmarcar ou desfazer o devolve no lugar | Feito (47); a jornada confere |
| §5 "Concluir" nos detalhes; com a pendente, conclui ela | Feito (47, 49) |
| §5 Descartar e Restaurar, sem desfazer; com pendente não descarta, e os detalhes dizem por quê | Feito (46, 47, 49) |
| §5 Excluir com desfazer; as tarefas ficam, sem a ligação | Feito (46); o desfazer religa as tarefas |
| §6 As listas lado a lado, o quadro rola, a rolagem para no começo da lista | Feito (51); o `snap` depois do dedo não foi visto num celular de verdade |
| §6 O toque longo arrasta; as bordas rolam o quadro e a lista | Feito com desvio registrado (51): a borda só rola na direção do ponteiro |
| §6 O toque simples abre; folhas pela base | Feito com desvio registrado (51): a folha não fecha deslizando |
| §7 A produtividade, a Análise, a atrasada e a grade como estavam | Feito |
| §8 Fora da v3.1 | Nada foi feito, como pedido; o que pode voltar está no design §12 |
| §9 Sete fases, migração `011` | Feito |

## Pendências do `ESTADO.md` da v3.1 que esta fase resolveu

Nenhuma em código. Duas ficaram registradas no design (§11 e §12), como coisa para depois, sem conserto: "O
Agendar não troca o peso nem a subcategoria" e "A saída do item não aparece nos detalhes". O comentário da
`050-analise.sql` (a primeira categoria da API é a 77), que a 48 deixou para a 52 e o `ESTADO.md` cita em "Massa
de teste nova", foi acertado. As do `segurarACarga()` e do `erroDaCarga` continuam: a jornada não os usa.

## O que ficou pendente

- O nome do teste `gaveta.spec.ts:33` ainda diz "nas três telas". É o nome de um teste de outra fase; não mexi.

## Arquivos fora do "Você possui"

- `docs/mudancas-sem-plano/04-backlog-por-categoria.md`, `06-comparacao-periodo-anterior.md` e
  `08-atalhos-de-teclado.md`: o link `#12-backlog` virou `#12-para-depois`, e, no 06 e no 08, "do backlog" virou
  "de 'Para depois'" na mesma frase (o pedido do subcoordenador).
- Li além do "Leia" (o contrato não listava o que uma jornada E2E precisa): os page objects `Backlog.ts`,
  `GradeHorarios.ts`, `PopoverDetalhes.ts`, `AvisoDesfazer.ts`, `Produtividade.ts`, `Casca.ts`, `Gaveta.ts`,
  `Cabecalho.ts`, `celular.ts`, `toque.ts`, `arrastar.ts`, `relogio.ts`, `massa.ts`, `sessao.ts` e `painel.ts`; os
  specs `backlog-ciclo-vida.spec.ts` e `jornada-celular.spec.ts` (o molde); `playwright.config.ts`,
  `eslint.config.js` (o limite de 80 linhas por função vale nos specs), `app/CLAUDE.md` e a skill
  `testes-automatizados-frontend`; a massa `070-backlog.sql` e a `050-analise.sql`; a migração 011; e, para as
  quebras, `RepositorioItemBacklogEmBDR.ts`, `_useArrasteCartao.ts` e `textosDaAgenda.ts`.

## Números medidos

- `jornada-backlog.spec.ts` sozinho: os dois cenários e o setup em ~30 s (o do computador, ~20 s).

## Verificação

Depois da última mudança no código (o spec; depois dele só mudaram documentos), na raiz da vaga 1, um comando por
vez:

- `pnpm -C api check:static`: passou (type-coverage 100,00 %, 15160 de 15160; Semgrep, 8 regras em 94 arquivos e
  0 achados).
- `pnpm -C api test`: 42 arquivos, 995 testes passaram (68,2 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou (0 avisos).
- `pnpm -C app exec playwright test spec/e2e/jornada-backlog.spec.ts --project=chromium`, três vezes seguidas,
  sem repetição: **3 passaram** em cada uma (o setup e os dois cenários), em 29,9 s, 30,4 s e 30,5 s.
- `pnpm -C app test:e2e spec/e2e/jornada-backlog.spec.ts`: **3 passaram em 29,7 s**, nenhum `flaky`.

**Specs da mudança:** só o `jornada-backlog.spec.ts`. Nenhum arquivo de `app/spec/e2e/suporte/` mudou. As outras
mudanças fora de documento são comentários (`RotaAgenda.tsx`, `050-analise.sql`); a da massa não muda dado
nenhum, e o seed com ela rodou em todas as rodadas acima (o `preparar-banco` e o `restaurarMassa`).

### Depois da revisão

A revisão não achou bloqueio e pediu três acertos, só de documento (o spec e o código não mudaram):

1. `README.md`, "As categorias", **Excluir**: só vale para a categoria sem nenhuma tarefa **e sem nenhum item no
   Backlog**, mesmo concluído ou descartado.
2. `docs/mudancas-sem-plano/08-atalhos-de-teclado.md:34`: "ficam no backlog" virou "ficam para depois", com o
   link `../design.md#12-para-depois`.
3. `README.md`, "O Backlog", as exceções da decisão 20: com uma tarefa pendente na agenda, **Concluir** conclui
   essa tarefa, no dia dela, em vez de criar outra, e **Descartar** fica desabilitado (os detalhes dizem por
   quê). Conferido no handoff da 47 ("Com pendente: conclui essa tarefa, no dia dela"), no da 49 e no
   `backlog-ciclo-vida.spec.ts` (o `descartar` desabilitado com o `motivoDoDescarte`). O `design.md` §5.13 já dizia
   as duas coisas e não mudou.

Depois deles, na raiz da vaga 1, sem nada mais rodando nela:

- `pnpm -C app test:e2e` (a suíte completa, sem filtro): **424 passaram em 25,5 min**, nenhum `flaky`, nenhuma
  falha.

Os quatro comandos baratos e a jornada (acima) rodaram sobre o mesmo código; os acertos foram só de documento.

## Surpresas

- **A config não tem um projeto do celular.** O celular dos specs é o `test.use(CELULAR)` no topo do arquivo,
  no projeto `chromium`. Num `describe`, o Playwright recusa o `defaultBrowserType` do Pixel 7; os outros campos
  valem lá.
- **A entrada do item criado no spec é o instante real**, e não o "hoje" parado: daí os itens agendados serem os
  da massa (ver Decisões).
- **O aviso de desfazer segue entre a Agenda e o Backlog** nos dois sentidos, e o "Desfazer" recarrega a tela
  aberta (a grade e o indicador na Agenda; o quadro no Backlog). O design não dizia isso.
- **A quebra do celular custou 2 min**: sem o arraste, o `waitForResponse` do reordenar espera até o tempo do
  teste acabar.
- **O `git checkout --` depois da quebra do `_useArrasteCartao.ts` o devolveu com CRLF** (a cópia de trabalho
  tinha LF, das edições por script da 51). O conteúdo é o mesmo, e o `git status` não o mostra.
- **O contrato** dava nomes de seção do design que não existem (o subcoordenador já os corrigiu), pedia a suíte
  completa na regra 4 (ela é depois da revisão) e não listava os page objects e specs que uma jornada precisa ler.
