# Handoff 45 — Jornada no celular e entrega

Estado: **completa**. Verificação antes da revisão: os quatro comandos baratos e a jornada três vezes seguidas.
Depois da revisão, os cinco comandos com a suíte E2E completa (fim do arquivo).

## O que ficou pronto

A v3 foi usada de ponta a ponta numa jornada E2E no Pixel 7 emulado (`app/spec/e2e/jornada-celular.spec.ts`): o login,
a Semana e o Dia compactos, a gaveta como folha, Categorias, a criação pelo toque na grade e na faixa, a série pela
página de edição, concluir pelo ícone e pela folha, o "Não fiz", o desfazer pelo aviso na base, o arraste pelo toque
longo, a Semana com os pontos e o %, o painel e a pizza na gaveta, a Análise em Pontos, em Horas e no Mês, as
Preferências e o sair e entrar. Ela passou de primeira e três vezes seguidas, e duas mutações provam que pega o que
afirma. Nenhum bug apareceu. O `design.md` (§1, §5, §10, §11, §12 e três frases), o `CLAUDE.md`, o README (a parte do
usuário), a nota do topo do `escopo.md` e o `VERSOES-INSTALADAS.md` descrevem o sistema como ele ficou, e o projeto
`prints` ganhou as quatro telas no Pixel 7.

## A jornada

**Usuário:** o 4 da massa (`usuario.jornada@example.com` / `senha-correta`, `006-usuario-jornada.sql`), sem tarefas e
com a lista inicial (Carreira azul, FAR rosa, Saúde verde), o mesmo das jornadas da v1 e da v2; a massa é restaurada
antes e no fim. **Aparelho:** `test.use(CELULAR)` (Pixel 7, 412 × 839, `isMobile`, toque). **Relógio:**
`fixarRelogio(page, 05/10/2026 08:00 −03:00)` (segunda) antes do `goto`; no passo 7, `pauseAt(06/10 08:00)` +
`reload` (terça). Um `test` só, com 13 `test.step`, cada um uma função `passoN(jornada)`, e a classe `Jornada` com os
page objects e as conferências (o molde da `jornada-v2`). Quase tudo é `tap()`; o arraste é o `segurarEArrastar` do
`suporte/toque.ts` (o dedo do CDP, com o relógio da página andando os 500 ms). Leva uns 20 s por rodada.

Tarefas: "Estudar para a prova" (Carreira › Concursos, seg 05, 14:00 – 16:30, peso 6), "Dormir" (Saúde › Sono, seg 05,
23:00 – 07:00, peso 4), "Alongamento" (Saúde › Atividade física, diariamente desde seg 05, 06:00 – 06:30, peso 2, pela
folha e "Mais opções"), "Aula de inglês" (Carreira › Inglês, a subcategoria criada no passo 2, ter 06, 19:00 – 20:30,
peso 5, depois arrastada para 20:00 – 21:30) e "Almoço com a família" (FAR, qua 07, dia inteiro, peso 3, pela faixa).

| Passo | O que acontece | Conferido |
|---|---|---|
| 1 | login → `/semana/2026/10/5`; o toque no número de segunda | o login sem rolagem; o título curto "out. de 2026", o ≡ com `aria-expanded="false"` e a gaveta fora do DOM, 7 colunas, hoje = segunda, "—" com a dica "Nenhuma tarefa conta neste período"; `/dia/2026/10/5`, "5 de out. de 2026", 1 coluna; sem rolagem (documento e painel) |
| 2 | ≡ › Categorias; "Nova subcategoria" em Carreira: "Inglês"; ≡ › Agenda | a folha abre e fecha pelo link; o título do diálogo; a árvore com Inglês; sem rolagem; a volta ao `/dia/2026/10/5` |
| 3 | o toque às 14:10 (folha 14:00 – 15:00; término 16:30) e às 23:10 (término 07:00, "(dia seguinte)") | a folha pela base, de lado a lado; o texto "14:00 – 16:30" e 150 min de altura; 60 min da noite do Dormir; o indicador e a dica: 0 de 6 → 0 de 10 |
| 4 | a série: o toque às 06:10, a categoria pelo toque, "Mais opções", "Diariamente" | a página traz o título, a data, o início, o término, a categoria e o peso; sem rolagem na página; a volta ao Dia de segunda; 0 de 12; a carga "12 pts · 11 h" |
| 5 | › terça: a aula pela grade; › quarta: o almoço pela faixa; "Hoje" | na terça, a manhã do Dormir (7 h de altura), o alongamento e a aula; "—"; a carga "7 pts · 2 h"; na quarta, a folha com a data 2026-10-07 e "Dia inteiro" marcado, o almoço na faixa, a carga "5 pts · 30 min" |
| 6 | o ícone do alongamento; a folha do estudo, "Marcar como concluída"; o ícone do Dormir e "Desfazer" no aviso | "concluída" sem abrir os detalhes; o aviso "Tarefa concluída" na base, de lado a lado; 2 de 12 = **16%** (16,67); os detalhes na folha (o intervalo, "Carreira › Concursos", "Peso 6"); 8 de 12 = **66%** (66,67); o Dormir concluído dá **100%**, e o "Desfazer" o devolve, 8 de 12 |
| 7 | terça; "Hoje"; a manhã do Dormir pela folha | o canto de segunda com "66%" (sem carga); `/dia/2026/10/6`, "6 de out. de 2026"; 0 de 7; a carga inteira "7 pts · 2 h" (o "2 h" à vista); a folha diz "segunda-feira, 5 de outubro · 23:00 – 07:00 (dia seguinte)" e "Saúde › Sono"; a manhã fica "concluída", e a terça continua 0 de 7 |
| 8 | o toque longo na aula e o dedo até 20:00 | o fantasma "Movendo: Aula de inglês, 20:00" com o dedo pousado; depois, nenhum fantasma nem folha, "Aula de inglês, 20:00", o texto "20:00 – 21:30" (a duração mantida), o topo em 1200 min, o aviso "Tarefa movida" na base; 0 de 7; sem rolagem |
| 9 | o seletor › Semana; o toque no alongamento de quinta (bloco de ~52 px), "Não fiz" | `/semana/2026/10/6`, "out. de 2026"; antes, 12 de 19 = **63%** (63,16); a folha "quinta-feira, 8 de outubro · 06:00 – 06:30"; "não feita" e o aviso "Tarefa marcada como não feita"; depois, 12 de 21 = **57%** (57,14); as tarefas de cada dia (abaixo); sem o ícone nos blocos; o canto: domingo vazio, segunda "100%", terça "7 pts" (nome "… 7 pts · 2 h"), quarta "5 pts" ("… 5 pts · 30 min"), quinta a sábado "2 pts" e nenhum %; sem rolagem |
| 10 | ≡ (a folha da gaveta) | `aria-expanded="true"`; o painel "57%" e "12 de 21 pontos"; a pizza "Carreira: 11 pontos, 37%", "FAR: 3 pontos, 10%", "Saúde: 16 pontos, 53%", o rótulo "Planejado · 4–10 out." e a legenda |
| 11 | › Análise (da folha); Pontos e Horas | `/analise/semana/2026/10/6`, "4 – 10 de out. de 2026"; a coluna "Planejado" sem o período; as 9 linhas e os números da tabela abaixo; o indicador 57% e o `title` do Total "12 de 21 pontos" (o painel); as pizzas; as barras "Carreira, seg 5: 6 pontos" e "Saúde, seg 5: 6 pontos"; em Horas, a tabela, o `title` "11 h de 13 h 30" e as pizzas "Carreira: 4 h, 27%", "Saúde: 11 h, 73%", "Carreira: 2 h 30, 23%", "Saúde: 8 h 30, 77%"; sem rolagem nas duas |
| 12 | o seletor › Mês | `/analise/mes/2026/10/6`, "outubro de 2026"; Carreira 11, 6, 54%; FAR 3, 0, —; Saúde **58**, 6, 60% (o alongamento 27 vezes); Atividade física **54**, 2, 33%; Total **72**, 12, 57% ("12 de 21 pontos"); as barras "Carreira, 4–10 out.: 6 pontos" e "Saúde, 4–10 out.: 6 pontos"; sem rolagem |
| 13 | avatar › Preferências: Dia, Salvar; avatar › Sair; entrar | o diálogo com Semana marcado e sem rolagem; Dia marcado; salvar não muda a tela (`/analise/mes/2026/10/6`); `/login`; a raiz abre `/dia/2026/10/6`, "6 de out. de 2026", com a manhã do Dormir concluída, o alongamento e a aula às 20:00; 0 de 7; a carga "7 pts · 2 h"; sem rolagem |

A semana no passo 9: segunda com o alongamento, o estudo e o Dormir concluídos; terça com a manhã do Dormir
(concluída), o alongamento e a aula às 20:00; quarta com o alongamento e o almoço na faixa; quinta com o alongamento
"não feita"; sexta e sábado com o alongamento; domingo vazio.

A semana com hoje = terça (as contas estão no topo do spec e em cada passo):

| Linha | Pontos (planejado, concluído, cumprimento) | Horas |
|---|---|---|
| Carreira | 11, 6, 54% (6 de 11) | 4 h, 2 h 30, 62% (150 de 240 min) |
| Concursos | 6, 6, 100% | 2 h 30, 2 h 30, 100% |
| Inglês | 5, 0, 0% | 1 h 30, 0 min, 0% |
| FAR e FAR (geral) | 3, 0, — (nada conta) | 0 min, 0 min, — |
| Saúde | 16, 6, 60% (6 de 10) | 11 h, 8 h 30, 89% (510 de 570 min) |
| Atividade física | 12, 2, 33% (2 de 6: segunda, terça e a quinta "Não fiz") | 3 h, 30 min, 33% |
| Sono | 4, 4, 100% | 8 h, 8 h, 100% |
| Total | 30, 12, 57% (12 de 21, o painel) | 15 h, 11 h, 81% (660 de 810 min) |

O arredondamento para baixo aparece em 16,67 → 16, 66,67 → 66, 63,16 → 63, 57,14 → 57, 54,55 → 54, 33,33 → 33,
89,47 → 89, 62,5 → 62 e 81,48 → 81; o das partes da pizza, ao inteiro mais próximo, em 36,67 → 37, 53,33 → 53, 26,67
→ 27, 73,33 → 73, 22,73 → 23 e 77,27 → 77.

**Três vezes seguidas:** `pnpm -C app exec playwright test spec/e2e/jornada-celular.spec.ts --project=chromium
--repeat-each=3`: **3 de 3** (com o `preparar-banco`, 4 passaram em 1,2 min).

## Bugs achados

Nenhum. A jornada passou de primeira nos 13 passos, com as contas feitas à mão antes de rodar. Fora dela, uma sonda
descartável (um spec temporário, apagado depois; cópia em `vaga1-sonda-1024.spec.ts` no scratchpad) mediu a pendência
da fase 43 que nunca tinha sido medida, a Agenda a 1024 px na semana que vira o ano (`/semana/2026/12/29`, gaveta
aberta, 1024 × 768): o título largo "dez. de 2026 – jan. de 2027" cabe (270 px, de 443 a 713), o indicador vai de 721
a 777, o seletor "Visão" de 859 a 960 e o avatar começa em 968: nada se sobrepõe, e o documento não rola (1024 de
1024). Nada a corrigir.

## TDD e as mutações

A jornada é cobertura de comportamento que já existia: passou de primeira. Duas mutações provam que ela falha pelo
motivo certo; as duas foram desfeitas (`git checkout` no arquivo, `git status` limpo nele):

1. **API, a futura "Não fiz" deixa de contar** (`api/src/modulos/produtividade/Produtividade.ts`,
   `ultimoDiaQueConta`: `concluida || naoFeita ? this.ate : …` → `concluida ? this.ate : …`): falha no **passo 9**,
   depois do "Não fiz" de quinta: o indicador esperava "57%" e recebeu "63%" (`title` "12 de 19 pontos").
2. **App, o toque longo nunca começa o arraste** (`app/src/features/mover-tarefa/ui/_pressao.ts`: o
   `window.setTimeout(comecar, TOQUE_LONGO_MS)` do dedo → `undefined`): falha no **passo 8**: o fantasma "Movendo: Aula
   de inglês, 20:00" não aparece (`element(s) not found`) com o dedo pousado no destino.

Sem bug, não houve conserto nem etapa vermelha de produção.

## Conferência do escopo (§1 a §8)

| Item | Veredito | Onde está o teste |
|---|---|---|
| §1 Largo de 1024 px em diante; a largura mínima sai; a casca não força largura nem rola na horizontal | Cumprida | `casca-celular` ("a 1023 px a gaveta é a folha…; a 1024 px, a de hoje"); a sonda desta fase (a Agenda a 1024 px, sem rolar) |
| §1 Compacto abaixo de 1024, no celular e na janela estreita; tudo o que o largo faz | Cumprida | os sete `*-celular.spec.ts`; `grade-celular` (900 px com o mouse); jornada passos 1 a 13 |
| §1 O que não muda (regras na API, URLs, textos, cores, tema, desfazer, virada do dia, relógio) | Cumprida | a suíte de sempre a 1440 × 900, sem mudar de afirmação desde a 39 (handoffs 39 a 44); a jornada acha tudo pelos mesmos nomes e URLs |
| §1 Nenhum gesto além do toque longo | Cumprida | ausência: não há código de deslizar, pinça nem puxar; design §5 |
| §1 O hover sem equivalente no toque | Cumprida | ausência (decisão 8); design §5 e §12 (backlog) |
| §2 Cabeçalho em duas linhas, sem o nome "Agenda"; a primeira linha nunca quebra | Cumprida | `casca-celular` ("o cabeçalho no celular", 4 cenários, e o de 360 px) |
| §2 O título curto no Dia e na Semana; os da Análise | Cumprida | `casca-celular` ("no Dia e na Semana, o título é o curto"); jornada passos 1, 7, 9 e 11 |
| §2 Os campos De e Até do Personalizado | Cumprida com ressalva | `analise-celular` ("os campos De e Até ficam numa linha própria…"). Ressalva: ficam na primeira linha do painel, logo abaixo do cabeçalho, e não na segunda linha dele (decisões das fases 39 e 43) |
| §2 A gaveta como folha pela esquerda, fechada por padrão; ≡, link, fundo e Esc; o mesmo conteúdo; no largo, como antes | Cumprida | `casca-celular` ("a gaveta no celular", 4 cenários, e a fronteira); `gaveta.spec`; jornada passos 1, 2, 10 e 11 |
| §2 O painel na largura toda | Cumprida | `casca-celular` |
| §2 Nenhuma tela rola na horizontal (Agenda, Análise, Categorias, edição, login) | Cumprida com ressalva | `casca-celular` ("sem rolagem horizontal no celular", 4), `grade-celular`, `tarefa-celular` (a edição), `analise-celular`, `categorias-celular`; jornada em cada tela (documento e painel). Ressalva, a 360 px: a edição com "(dia seguinte)" rola, e a tabela da Análise invade 4 px da margem (pendências das fases 42 e 43); a 412 px, nada |
| §3 O Dia: a calha estreita, o cabeçalho, o canto com o % ou a carga inteira | Cumprida | `grade-celular` ("o Dia no celular", 2); jornada passos 4, 5 e 7 |
| §3 A Semana: sete dias de uns 50 px, sem ícone, o número menor, o canto só com o % ou os pontos | Cumprida | `grade-celular` ("a Semana no celular", 3); jornada passo 9 |
| §3 O toque simples: detalhes, criação, Dia | Cumprida | `grade-celular` ("o toque na grade", "o número do dia"); jornada passos 1, 3, 5, 6, 7 e 9 |
| §3 O dedo rola a grade sobre um bloco; nenhum arraste sem o toque longo | Cumprida | `grade-celular` ("o dedo que começa num bloco rola a grade…"); `arrastar-celular` ("o dedo que anda antes do toque longo…", "um pointercancel antes…") |
| §3 A área de toque maior do ícone no Dia | Cumprida com ressalva | `grade-celular` ("o ícone no Dia", e com o mouse a 900 px); jornada passo 6. Ressalva: a área efetiva é de 32 × 24 px num bloco de 30 min e 33 × 22 px na faixa, cortada pela tarefa (decisão da fase 41) |
| §3 Faixa, "+N mais", linha da hora e rolagem inicial iguais; o bloco agrupado com a folha | Cumprida | `grade-celular` ("+N mais"); `tarefa-celular` ("o bloco agrupado no celular") |
| §4 Criação, detalhes e o grupo como folhas pela base, com os mesmos nomes; Fechar, Esc, toque fora | Cumprida | `tarefa-celular` (a criação, a folha, os detalhes, o grupo); jornada passos 3 a 7 e 9 (a folha pela base, de lado a lado) |
| §4 A edição, o escopo, o Personalizar e o descartar cabem; a categoria no toque | Cumprida (412 px) | `tarefa-celular` ("a página de edição e os diálogos no celular", 3); jornada passos 3 a 5 (o campo pelo toque) e 4 (a página) |
| §4 O aviso na base, de lado a lado, por cima das folhas | Cumprida | `tarefa-celular` (3 cenários); jornada passos 6, 8 e 9 |
| §5 Análise: pizzas empilhadas, barras na largura toda, tabela sem o sufixo, o alternador e o detalhe iguais | Cumprida | `analise-celular` (7 cenários); jornada passos 11 e 12 |
| §5 Categorias: a árvore, o ⋮ e os diálogos no toque | Cumprida | `categorias-celular` (4); jornada passo 2 |
| §5 Preferências: o diálogo cabe; Dia e Semana | Cumprida | `categorias-celular` ("as Preferências no celular"); `preferencias.spec` ("o diálogo oferece só Dia e Semana"); jornada passo 13 |
| §6 Segurar `TOQUE_LONGO_MS`: o fantasma sob o dedo, a página parada, soltar move em 15 min, o escopo, fora cancela | Cumprida com ressalva | `arrastar-celular` (16 cenários); jornada passo 8. Ressalva: o toque longo só foi visto no Chromium emulado (conferir no celular, abaixo) |
| §6 A rolagem automática perto das bordas | Cumprida | `arrastar-celular` (com o dedo, com o aviso na tela e com o mouse) |
| §6 Segurar e soltar sem andar não faz nada; o toque simples abre os detalhes; o mouse igual | Cumprida | `arrastar-celular` ("segurar sem andar e soltar…"); `arrastar-tarefa.spec` sem mudança |
| §6 Não se arrastam no toque: a manhã, o bloco agrupado e as linhas da folha dele | Cumprida | `arrastar-celular` ("o que não se arrasta no toque", 3) |
| §7 O app chama a API no host da página, na porta `VITE_API_PORTA`; sem a porta, nenhuma requisição e o aviso | Cumprida | `acesso.spec` (1 e 3); a URL antiga não está no design, no `CLAUDE.md` nem no README |
| §7 O Vite atende o host da tailnet e recusa os outros | Cumprida | `acesso.spec` (2) |
| §7 API e app só no loopback; o `tailscale serve`; HTTP, HTTPS opcional; a `ORIGIN` do celular; o README | Cumprida com ressalva | configuração e documentação: design §7 e §8.6, README "No celular" (conferido nesta fase), `seguranca.md` (cenário Tailnet). Ressalva: o caminho de verdade até o celular só se confere no aparelho (conferir no celular, abaixo) |
| §8 A Agenda com Dia e Semana; a Análise com o Mês | Cumprida | `preferencias.spec` ("o diálogo oferece só Dia e Semana"); `analise.spec`; jornada passos 9 e 12 |
| §8 `/mes/...` leva à semana da data, sem ficar no histórico; a que não vale, à raiz | Cumprida | `navegacao.spec` ("/mes com uma data leva à semana dessa data…", "/mes com uma data que não vale, ou sem data, leva à raiz") |
| §8 O link "Análise" abre a semana do dia ou da semana exibida | Cumprida | `gaveta.spec` ("do Dia, a Análise abre a semana…", "da Semana, …"); jornada passo 11 |
| §8 As Preferências com Dia ou Semana; a `010` converte `mes`; `PATCH` com `mes` é 422 | Cumprida com ressalva | `MigracaoPreferencia.spec` ("recusa a visao mes…"), `PreferenciaControlador.spec` ("PATCH com a visao mes… 422"). Ressalva: a conversão da `010` não tem teste automático (o migrador a aplica antes da suíte); foi conferida à mão no handoff 38 |
| §8 Saem a grade mensal, o page object, os cenários só do Mês, `SEMANAS_MINIMAS_MES` | Cumprida | ausência (handoff 38) |

## Conferência das decisões

**Escopo §12:**

| # | Veredito |
|---|---|
| 1 | Cumprida: o mesmo `pnpm dev`, nenhum app nativo nem build; o acesso é configuração (§7 acima), com a ressalva do aparelho |
| 2 | Cumprida (§1 acima) |
| 3 | Cumprida (§8 acima) |
| 4 | Cumprida (§2 acima) |
| 5 | Cumprida (§3 acima; jornada passos 4, 7 e 9) |
| 6 | Cumprida (§4 acima) |
| 7 | Cumprida, com a ressalva do aparelho (§6 acima). A 44 não ficou ⛔ |
| 8 | Cumprida (ausência); o design §5 e o backlog dizem |
| 9 | Cumprida (ausência) |
| 10 | Cumprida (`acesso.spec`) |
| 11 | Cumprida com a ressalva do aparelho (§7 acima) |
| 12 | Cumprida: os sete `*-celular.spec.ts` no projeto `chromium`, sem um segundo projeto |

**Decisões da montagem (`decisoes.md`):** cumpridas, cada uma com o teste da fase que a pôs em pé: as oito fases e a
ordem; a media query num lugar só (`LARGURA_LAYOUT_LARGO_PX`, o `--breakpoint-largo`, o `useLayoutCompacto`;
`casca-celular`, a fronteira); o toque pelo tipo do ponteiro (`grade-celular` com o mouse a 900 px); o Pixel 7 por
arquivo; o `semRolagemHorizontal`; a gaveta e as folhas como o `Dialog` do Radix, com um componente só
(`PopoverOuFolha`); os controles do cabeçalho rearrumados por CSS (com a troca de `order` por `max-largo:` da 39); o
título curto ao lado do longo; a URL da API do host da página, sem porta padrão (`acesso.spec`); o
`HOSTS_PERMITIDOS`; sem `dev:rede` no caminho (o `app/CLAUDE.md` diz agora); a `010` que converte antes de apertar
(conferida à mão); o período do mês na Análise (`analise.spec`, jornada passo 12); `/mes` só redireciona; o toque
longo pelo temporizador da página e o `touchmove` não passivo (`arrastar-celular`); o `openapi.yaml` em `0.12.0`; a
`LARGURA_MINIMA_PX` fora da API; a tag `v3.0` é do coordenador.

**Decisões da construção (fases 38 a 44 no `decisoes.md`):** todas valem como estão, e o design já as diz onde mudam o
comportamento (a rota `/mes` num arquivo próprio; os campos De e Até no painel; a folha modal da gaveta com o ≡ no
mesmo lugar; o aviso sem porta; o dedo do CDP no lugar do gesto sintético; a área de toque pelo `pointer-coarse:`; a
carga que corta pela direita; o `PopoverOuFolha` com `ancora` ou `gatilho`; a folha que fecha pelo foco fora; o aviso
por cima das folhas, que abrem espaço para ele; o título da Análise que corta no largo estreito; o
`semRolagemHorizontalNoPainel`; o motor único do arraste; a rolagem automática pela pilha do ponto; um dedo de cada
vez; o `contextmenu` não tratado). Nenhuma foi contrariada pela jornada.

## O design, o CLAUDE.md, o README e o escopo

- **design.md**, contra a tabela do escopo §11: as seções que as fases reescreveram (§4.2, §4.3, §5 e a abertura,
  §5.2, §5.3, §5.4, §5.5, §5.6, §5.7, §5.8, §5.9, §5.10, §5.11, §5.12, §7, §8.3, §8.4, §8.6, §9 e §10) descrevem o
  sistema. Esta fase escreveu o cabeçalho do documento (o uso no celular, pela tailnet), o §1 (Dia e Semana; nesta
  máquina e no celular, pela tailnet; os dois layouts; o celular saiu do que fica de fora), um parágrafo na abertura do
  §5 (o toque pelo tipo do ponteiro, o único gesto, o hover sem equivalente), o §10 (a jornada da v3, os specs
  `*-celular`, as duas conferências do compacto, o dedo do CDP e os prints no Pixel 7), o §11 (a subseção "v3
  (montagem de 27/10/2026)", com as 12 decisões e o link para o `decisoes.md`, e as decisões antigas que a v3 reviu
  anotadas com *(v3)*: v2 1, 18 e 23 e v2.1 8) e o §12 (sai "Celular e layout responsivo"; entram "o detalhe do hover
  ao toque" e "uma visão de lista para o celular"; "Programação" sai de "Visões Ano, Programação e N dias", porque
  é a visão de lista). E tirou as três ocorrências de "1280" (§4.3, §5.11 e a linha do `LARGURA_LAYOUT_LARGO_PX` no
  §9), que eram medidas de quem testou, por "numa tela comum de notebook" e "a largura mínima que a casca exigia até
  a v2.1" (ver Decisões).
- **CLAUDE.md**, "O que é esse projeto": o uso pelo `pnpm dev` desta máquina, aberto nela e no celular, pela tailnet,
  e os dois layouts ("Dia ou Semana" a 38 já tinha posto). Em "Acessibilidade", "usa o mouse no PC ou o toque no
  celular (v3)" virou "usa o mouse no PC e o toque no celular", como o contrato pede; o resto da regra não mudou. A
  seção do plano é do coordenador.
- **app/CLAUDE.md** (a linha do `dev:rede`, autorizada pelo subcoordenador): "`dev` exposto na rede local. Nao e o
  caminho do celular: o celular abre o `dev` de sempre pela tailnet (README, "No celular")."
- **README**, a parte do usuário: a abertura (abre também no celular), "No celular" conferido de ponta a ponta (as
  portas, os dois `.env`, o `serve`, o reinício, o endereço, o HTTPS; bate com o design §7 e §8.6 e com o
  `seguranca.md`) com uma frase a mais (o login vale 30 dias, como no PC) e uma subseção nova, "Como fica no celular"
  (o cabeçalho e a gaveta, o Dia, a Semana, as folhas e o aviso, o toque longo, o hover), o arraste e o desfazer no
  celular em "O que dá para fazer", as pizzas e o hover na Análise, "O que fica de fora" sem o celular e sem a
  largura mínima, e o backlog sem o celular e com os dois itens novos.
- **escopo.md**: a nota do topo diz que a v3 foi construída (fases 38 a 45) e que o design é a referência, com o link
  para este handoff e para o `decisoes.md`.
- **Critério:** `grep -E "1280|Desktop apenas|VITE_API_URL|LARGURA_MINIMA_PX|SEMANAS_MINIMAS_MES"` no design, no
  `CLAUDE.md` e no README: vazio. "Mês" só aparece como período da Análise, como a visão que saiu (§5.2, §5.4, §5.12,
  o README e o favorito antigo) e nas decisões da v1, anotadas.

## Pendências: veredito

As do `ESTADO.md` da principal (o mais novo, com as da 44) e as dos handoffs da v3.

**Da v3:**

| Pendência (fase) | Veredito |
|---|---|
| Ajuste de 27/10/2026 (`--retries=1`, a suíte uma vez por fase) | **Aceita**, registro de processo. |
| O cenário "sem porta" e o ambiente (40) | **Aceita**, instrução: não exportar `VITE_API_PORTA` no shell que roda o E2E. |
| Não conferido sem o celular (40): o `Host` do `serve` e o `strictPort` | **Conferir no celular** (abaixo, item 1). |
| `dev:rede` no `app/CLAUDE.md` (40) | **Resolvida aqui.** |
| O design ainda lista o celular como fora de escopo (40) | **Resolvida aqui** (§1). |
| Comentários da casca com o Mês (38) | Já fechada pela 39. |
| Carga sobre o número do dia no largo estreito (39) | Já fechada pela 41. |
| Seletor sobre o avatar a 1024 px, na Análise (39) | Já fechada pela 43. |
| `largo:` e os breakpoints do Tailwind (39) | **Aceita**, aviso permanente para quem mexer no CSS; nenhuma fase combinou os dois. |
| O commit da 39 fechado pelo coordenador | **Aceita**, registro. |
| A tabela da Análise a 360 px (43) | **Aceita**: 4 px de margem, sem rolar; o Pixel 7 e 375 px ficam certos. Candidata a uma fase de ajustes do compacto, junto com a edição a 360 px, se o aparelho for estreito. |
| A Agenda a 1024 px na semana que vira o ano (43) | **Fechada aqui, por medição** (a sonda em "Bugs achados"): o seletor termina 8 px antes do avatar, e o título cabe. |
| Conferência de rolagem no painel (43) | Já fechada pela 41. |
| O `title` das colunas da Análise (43) | **Aceita** (decisão da 43). |
| A formatação das tabelas do `design.md` no `git stash` | **Com o usuário.** Recomendação: `git stash drop`; o `design.md` mudou na 45, e reaplicar o stash daria conflito. |
| Carga com três dígitos no largo estreito (41) | **Aceita**: raro ("100 pts" entre 1024 e ~1110 px com a gaveta aberta), e o `title` traz a carga inteira. |
| A prova de "o dedo não arrasta" é instantânea (41) | Já fechada pela 44. |
| A área de toque efetiva abaixo de 40 px (41) | **Aceita** (decisão da 41). |
| E2E na bateria (28/10) | **Aceita**, instrução de ambiente. Esta fase rodou na tomada, sem outra vaga. |
| A folha pula quando o aviso entra ou sai (42) | **Aceita**; candidata se incomodar no aparelho (reservar o espaço sem deslocar, ou animar). |
| A edição a 360 px com "(dia seguinte)" (42) | **Candidata a fase futura** (um `flex-wrap` na linha das horas de `CamposHorario.tsx`). A jornada roda a 412 px e não passa por ela; não é bug que esta fase ache. |
| Teclado do celular na criação (42) | **Conferir no celular** (item 2). |
| O toque longo não foi visto num celular de verdade (44) | **Conferir no celular** (item 3). |
| O tremor do dedo contra o limiar (44) | **Conferir no celular** (item 4). |
| O CDP solta os dedos por id crescente (44) | **Aceita**, registrada no `suporte/toque.ts`; a jornada usa um dedo. |
| Guarda sem etapa vermelha (42) | **Aceita**, defesa sem caminho alcançável. |
| Comentários que só falam em popover (42) | **Candidata a limpeza** (duas docstrings, `_BlocoDoGrupo.tsx` e `_TarefaDoGrupo.tsx`); fora do que esta fase possui. |
| A folha do grupo é modal (42) | **Aceita**, instrução para o E2E; a jornada a seguiu (o `toHaveCount(0)` só sem folha aberta, "aberta" pelo `data-state`). |
| O laço do `requestAnimationFrame` na desmontagem (44) | **Aceita** (sem efeito; dentro da pendência da fase 14). |

**Da v2.1:**

| Pendência (fase) | Veredito |
|---|---|
| Versão do `openapi.yaml` (35) | Já fechada (`0.12.0`). |
| Números da massa fixos (35) | **Aceita**, instrução. |
| Diálogo de Preferências com a carga falhada (37) e Recarga depois de salvar (37) | **Aceitas**; candidatas junto com a "Falha de carga sem aviso", porque no celular, pela tailnet, a rede falha mais. |
| Logs das vagas no mesmo scratchpad (37) | **Aceita**; esta fase usou o prefixo `vaga1-`. |
| O "·" cortado da carga sem E2E (36) | **Aceita** no largo; fechada no compacto pela 41. |
| Asserções "sem %" por construção (36) | **Aceita.** |
| A aparência da "Não fiz" em três lugares (34) | **Aceita**; candidata a refatoração. |
| Nenhum teste prova que a carga não muda com o "Não fiz" (35/36) | **Coberta no E2E pela jornada** (passo 9): a quinta, com o único alongamento "Não fiz", mostra "2 pts"; se o "Não fiz" saísse da carga, a quinta ficaria sem carga. O caso no `Carga.spec.ts` continua faltando, como defesa na API. |

**Da v2:**

| Pendência (fase) | Veredito |
|---|---|
| Vigia da manhã sem o guarda do botão (24) | **Candidata a fase futura**, como estava. |
| API de teste cai com `ECONNRESET` (24) | **Candidata a fase futura**: o `pool.on("error")`, que vale também para o `pnpm dev` que o celular usa. |
| Fantasma sobre a faixa (24) | **Aceita**, só visual. |
| Ano nas pontas do calendário (30) | **Aceita.** |
| Regra do Personalizado em duas cópias (30) | **Aceita.** |
| Massa da Análise (30) | **Aceita**, informativa; a jornada usou o usuário 4. |
| Concluída esmaecida nos popovers (28) | **Aceita**, só visual. |
| Candidatas a fase futura do veredito da 32 (`pool.on("error")`, o guarda da vigia, o `openapi.html`) | Continuam candidatas (escopo §9). |
| VERSOES-INSTALADAS incompleto (32) | **Resolvida aqui** (ver abaixo). |
| Comentário velho na massa, `007-categorias.sql:16` (32) | **Candidata a limpeza**; a jornada não pediu a massa, e o arquivo fica fora do que esta fase possui. |
| Specs do app fora do typecheck (32) | Já fechada. |
| "Mais opções" sem page object (32) | **Aceita**: a 42 criou o `PopoverCriacao.maisOpcoes`, que a jornada usa; os quatro specs antigos continuam achando o botão direto. |
| `react-is` emprestado (31) | **Aceita.** |
| `chart.tsx` com o import trocado (31) | **Conferida**: o `chart.tsx` não mudou desde a v2.1 (importa `cn` de `@/shared/lib/tailwind`), e o pacote `cn` não voltou ao `package.json` depois do `shadcn add sheet` da 39. Continua o aviso para um `--overwrite`. |
| Tons que se repetem (31) | **Aceita.** |
| A web-design-guidelines (31) | Já fechada pela 43. |
| A Agenda pede `GET /analise` a cada carga (31) | **Aceita.** |
| Spec da API com erro de tipo (27) | Já fechada. |
| A duração se perde quando o Início passa por vazio (25) | **Aceita.** |
| O texto do fantasma repete o do bloco (25) | **Aceita.** |
| As duas partes da meia-noite com o mesmo nome (24) | **Aceita**; a jornada procura cada parte dentro da coluna. |
| Regra da massa do usuário 1 (22, 24) | **Aceita**, regra permanente. |
| Categoria conferida fora da transação (22), Corridas nas categorias (20), Frase do 409 duplicada (22) | **Aceitas** (um usuário, chamadas em sequência). |
| Tela de Categorias com a carga falhando (26) | **Aceita**; candidata com a "Falha de carga sem aviso". |
| Lacunas de teste das categorias no app (26) | **Aceita** (a jornada da v2 cobre o sair e entrar). |
| Lacunas de teste da 005 (20) | **Aceita.** |

**Da v1 e da v1.1:** **aceitas**, pelos motivos do handoff 16 e dos de origem, e nenhuma apareceu nesta fase: a
página de edição que duplica a criação, o spec do migrador, o parser de `date[]`, o Semgrep intermitente e só nos
rastreados (esta fase deu `git add` antes do `check:static`), o "Sair" com a rede fora, a faixa expandida sem limite,
os testes de custo (o da produtividade, o copiado da Análise), a referência ingênua duplicada, a operação durante um
desfazer, excluir duas vezes, o arraste durante um movimento pendente (o toque e a rolagem automática já fechados pela
44), fechar a aba com mudança, o atalho enganoso e a ocorrência movida aberta pelo endereço, o E2E intermitente, o
aviso que volta, a volta depois de criar pela página e a senha no histórico. **A "Falha de carga sem aviso" (09)** é a
**candidata a fase futura** mais provável de aparecer no uso: no celular, pela tailnet, a rede cai mais que no
loopback, e a grade só fica vazia. **Com o usuário**, como estavam: a decisão de produto do clique com um popover
aberto (no compacto já decidida pela 42: o toque fora só fecha a folha), a ocorrência que some com "Todas" e os dias
úteis com "Todas" (18 e 19). **Sem fase**, por decisão do usuário: as respostas fora de ordem (15).

## Conferência manual no celular

Quatro coisas que o E2E (o Chromium emulado) não alcança e que só um celular de verdade, pela tailnet, mostra. A
ordem é a do uso: abrir, criar, arrastar.

1. **O caminho pela tailnet** (fase 40: o `Host` que o `serve` repassa e o `strictPort` do Vite).
   - *O que olhar:* com o README "No celular" feito, o `pnpm dev` do app (ou o atalho) sobe sem erro de porta, e o
     celular abre `http://<maquina>.<tailnet>.ts.net:4710`, entra e mostra a semana.
   - *O esperado:* o login aparece (e não uma página do Vite dizendo que o host está bloqueado, "Blocked request"),
     entrar funciona, e a agenda carrega as tarefas. O app sobe na 4710 mesmo com a 4710 publicada pelo Tailscale
     (ele escuta em `127.0.0.1`, e o `serve` só na interface do Tailscale).
   - *Se falhar:* com o "Blocked request", a linha `HOSTS_PERMITIDOS=.ts.net` no `app/.env.development` e reiniciar o
     app (sem o `Host` repassado, o Vite recebe `localhost` e aceita de qualquer jeito). Se o login abre mas entrar
     falha (CORS), a origem do celular na `ORIGIN` do `api/.env.development`, com o mesmo `http`/`https` e a porta
     4710, e reiniciar a API. Se o app não sobe por porta em uso (o `strictPort`), tirar a publicação da 4710
     (`tailscale serve --http=4710 off`) e publicar o app noutra porta da tailnet
     (`tailscale serve --bg --http=8710 4710`), abrir `…ts.net:8710` no celular e trocar na `ORIGIN` a origem do
     celular para `:8710`. Nada disso muda código. A API escuta no mesmo loopback: se ela também não subir na 4711
     pelo mesmo motivo, a configuração não basta (o app chama a API na `VITE_API_PORTA` do host da página, a mesma
     porta no PC e na tailnet), e o conserto vira uma fase *(nota do subcoordenador, depois da revisão)*.
2. **O teclado na criação** (fase 42).
   - *O que olhar:* no Dia, tocar num horário vazio: a folha sobe, o título ganha o foco e o teclado abre.
   - *O esperado:* digitar o título e chegar ao "Salvar" (rolando a folha ou fechando o teclado), sem a folha ficar
     presa atrás do teclado.
   - *Se falhar:* o Chrome do Android, por padrão, põe o teclado por cima da página sem encolhê-la. O conserto mais
     curto é `interactive-widget=resizes-content` no `<meta name="viewport">` do `app/index.html` (o teclado passa a
     encolher a página, e a folha sobe junto). A alternativa é não focar o título sozinho no compacto (o
     `aoAbrirFoco` da criação no `PopoverOuFolha`). Cada um com o seu cenário no `tarefa-celular.spec.ts`.
3. **O toque longo de verdade** (fase 44).
   - *O que olhar:* no Dia, segurar uma tarefa parada por meio segundo e arrastá-la para outra hora; e segurar e
     soltar sem andar.
   - *O esperado:* depois de meio segundo, o bloco que anda aparece sob o dedo, a página não rola, e soltar move a
     tarefa (com o aviso "Tarefa movida"); segurar e soltar sem andar não faz nada. Nenhum menu do navegador, seleção
     de texto ou balão aparece no meio.
   - *Se falhar:* se o arraste cai sozinho perto dos 500 ms, ou aparece o menu de contexto, um ouvinte de
     `contextmenu` com `preventDefault` enquanto a pressão do dedo está armada, em `acompanharPressao`
     (`app/src/features/mover-tarefa/ui/_pressao.ts`), como o handoff 44 descreve. Se o que aparece é a seleção do
     título ou o balão do Android, `select-none` (e `-webkit-touch-callout: none`) nas tarefas da grade. Cada um com
     o seu cenário no `arrastar-celular.spec.ts`.
4. **O tremor do dedo** (fase 44, revisor).
   - *O que olhar:* segurar tarefas do jeito natural, sem cuidado de deixar o dedo imóvel, umas dez vezes.
   - *O esperado:* o arraste começa quase sempre; quando o dedo anda de propósito antes do meio segundo, a grade rola.
   - *Se falhar:* se o arraste não começa com frequência (o dedo treme mais que os 5 px do `LIMIAR_ARRASTE_PX` nos
     500 ms; a folga do Android é de uns 21 px no Pixel 7), um limiar próprio do dedo, uma constante nova no design
     §9 (por exemplo, 10 px), usada só no desarme do temporizador do toque em `acompanharPressao`, com o cenário "o
     dedo que anda antes do toque longo" do `arrastar-celular.spec.ts` ajustado ao limiar novo.

## Contratos para a próxima fase

- **A jornada da v3:** `app/spec/e2e/jornada-celular.spec.ts`, um `test` com 13 passos (`passo1` … `passo13`) e a
  classe `Jornada` (os page objects e as conferências `naColuna`, `doDia`, `planejado`, `esperarIndicador` (o texto
  e o `title` do indicador), `semNadaRolando` (o documento e o painel), `irPelaGaveta`, `tocarNoMenu`,
  `escolherVisao`, `escolherCategoria` (o campo pelo toque), `esperarFolhaNaBase`, `esperarAvisoNaBase`,
  `esperarTarefas` e `preencherESalvar`). Um passo novo é uma função e um `test.step` a mais.
- **`GradeHorarios.tocarNaFaixa(dia)`** (novo): o `clicarNaFaixa` com `tap()`, para os specs do celular.
- **Prints no Pixel 7:** `app/spec/prints/celular.prints.ts`, oito testes (o Dia, a Semana, a Análise da semana e
  Categorias, nos temas escuro e claro), com o usuário ativo da massa e o relógio em 06/10/2026 10:00, gravando
  `app/prints/celular-<tela>-<tema>.png`. Roda com `pnpm prints`, junto do `inicio.prints.ts`.
- **O usuário 4** é das três jornadas: sem tarefas e com a lista inicial intocada na massa.

## Decisões que tomei

- **A mesma semana e os mesmos títulos da jornada da v2**, com outra história: a v2 já provou a regra das categorias
  e do arquivar; a do celular prova o toque. As contas mudam (o "Não fiz" e o desfazer entram), e por isso o spec tem
  a tabela própria no topo.
- **O "Não fiz" numa futura (a quinta)**, e não numa de hoje: assim ele muda o número (a futura "Não fiz" passa a
  contar, 63% → 57%), e a mutação 1 tem o que pegar. De quebra, a quinta com o "Não fiz" prova que a carga não muda
  com ele.
- **O desfazer no Dormir concluído por engano**, e o Dormir concluído de novo na terça, pela manhã: a jornada desfaz
  uma conclusão de verdade (100% → 66%) e ainda conclui pela parte da manhã, como a v2.
- **O arraste na aula, de 19:00 para 20:00**, com a pega no título (`x: 60`), como o `arrastar-celular` (longe da área
  de toque do ícone).
- **As ajudas do toque ficaram na classe `Jornada`**, e não nos page objects compartilhados (como a `jornada-v2`), menos
  o `tocarNaFaixa`, que é o par do `tocarNoHorario` que a 41 pôs no `GradeHorarios`.
- **"1280" saiu do design trocando a medida pelo que ela queria dizer.** O critério pede nenhum "1280" no design; as
  três ocorrências eram medidas de quem testou (a carga que quebra na Semana com a gaveta aberta, o título da Análise
  que cabe inteiro, e a largura mínima que a 39 trocou). Viraram "numa tela comum de notebook" e "a largura mínima
  que a casca exigia até a v2.1"; o número continua nos handoffs e no `escopo.md`, que são registro. Pelo mesmo
  critério, a tabela da v3 no §11 diz "a largura mínima da casca sai" (decisão 2), e a decisão 10 não cita a variável
  antiga; a 7 perdeu "É a última fase e pode ser cortada", que já não vale. O texto literal fica no escopo §12.
- **No backlog do §12, "Programação" saiu de "Visões Ano, Programação e N dias"**, porque é a visão de lista que
  entrou como item próprio ("uma visão de lista para o celular, a 'Programação' do Google").
- **`VERSOES-INSTALADAS.md`:** além das duas linhas da pendência, o `shadcn` passou da tabela de execução para a de
  desenvolvimento, onde o `package.json` o tem desde um ajuste entre a v2.1 e a v3, e uma seção "Depois do setup"
  diz o que entrou à mão e que a v3 não instalou nada (o `sheet.tsx` é cópia do `shadcn add sheet` sobre o
  `radix-ui` 1.7.0).
- **Os prints não foram gerados.** O protocolo do construtor diz "não gere nem compare prints"; o arquivo foi
  conferido pelo `typecheck`, pelo `lint` e pelo `playwright test --project=prints --list` (os oito testes novos
  listados). A primeira rodada de `pnpm prints` é do usuário.

## Desvios do contrato e arquivos fora do "Você possui"

- `app/CLAUDE.md`: só a linha do `dev:rede` (autorizada pelo subcoordenador, no prompt).
- `app/spec/e2e/suporte/GradeHorarios.ts`: o `tocarNaFaixa` (dentro de `app/spec/e2e/**`, que esta fase possui).
- Nenhum arquivo de produção mudou (as duas mutações foram desfeitas). A massa (`api/sql/teste/**`) não mudou.
- Li além do "Leia": `app/spec/e2e/suporte/dedo.ts`, `painel.ts`, os page objects que a jornada usa (`Casca`,
  `Cabecalho`, `Gaveta`, `AreaPrincipal`, `GradeHorarios`, `PopoverCriacao`, `PopoverDetalhes`, `AvisoDesfazer`,
  `Produtividade`, `DialogoPreferencias`, `PaginaAnalise`, `PaginaCategorias`, `PaginaEdicao`, `CampoCategoria`,
  `PaginaLogin`, `relogio`, `massa`, `sessao`, `alternador`), o começo do `tarefa-celular.spec.ts` e do
  `arrastar-celular.spec.ts` (os moldes), o `playwright.config.ts`, o `eslint.config.js` (o `../../`), o
  `IndicadorProdutividade.tsx` (a dica no `title`), o `_textos.ts` do desfazer (os textos do aviso), o
  `Produtividade.ts` da API e o `_pressao.ts` do app (as mutações), o `package.json`, o lockfile e o `chart.tsx`
  (as versões e a pendência da 31). O pedido do subcoordenador já citava o `dedo.ts`.

## Números

- Jornada da v3: uns 20 s por rodada; a primeira, com o `preparar-banco`, 23,8 s; `--repeat-each=3`: 3 de 3 em
  1,2 min.
- As mutações: 31,0 s (a 1, até o passo 9) e a 2 até o passo 8.
- A sonda dos 1024 px: o seletor de 859 a 960, o avatar em 968 (8 px de folga), o título de 270 px; a 1100 e a
  1280 px, a mesma folga.

## Verificação

Depois da última mudança no código (os arquivos novos no índice, `git add`, sem commit):

- `pnpm -C api check:static`: código 0; type-coverage 100 % (11828 / 11828); dependency-cruiser sem violação (98
  módulos); Semgrep 8 regras válidas, os testes das regras e 0 achados em 85 arquivos, sem erro intermitente.
- `pnpm -C api test`: 37 arquivos, **881 testes**, todos passaram (86 s), os de custo inclusive.
- `pnpm -C app typecheck`: sem erros (`tsc -b` e os specs).
- `pnpm -C app lint`: 0 erros e 0 avisos.
- `jornada-celular.spec.ts --repeat-each=3`: 3 de 3 (acima). Nenhum outro spec foi tocado além do `GradeHorarios.ts`
  (um método novo, só a jornada o usa).
- `pnpm -C app test:e2e` (a suíte completa): depois da revisão.

Depois da revisão, que não bloqueou nada, o subcoordenador corrigiu dois textos: o plano B do `strictPort`, acima,
e o `dev:rede` da tabela de comandos do README. Nenhum código mudou. Em seguida rodou os cinco comandos, nesta
ordem e um de cada vez:

- `check:static`: código 0 (Semgrep, 0 achados em 85 arquivos).
- `api test`: 37 arquivos, 881 testes, todos passaram.
- `typecheck` e `lint`: sem erros.
- `test:e2e`: **373 passaram**, sem `flaky`, em 32,4 min, das 14:43 às 15:15 de 28/10/2026. A jornada passou em 21,1 s.
  O notebook rodou na bateria do começo ao fim, de 76 % a ~47 %, e por isso a rodada passou dos 20 min. O log de
  energia não teve Kernel-Power 42 nem 107 nessa hora, e não houve suspensão.

## Surpresas

- A jornada passou de primeira nos 13 passos, como as da v1 e da v2: as fases do compacto encaixaram sem costura, e os
  page objects valeram no celular sem mudar (só o `tocarNaFaixa` faltava).
- O `title` do indicador do cabeçalho é a forma de conferir os pontos sem abrir a gaveta: no compacto, o painel só
  existe com a folha aberta, e a jornada abre a folha uma vez só (passo 10).
- A Agenda a 1024 px, que a 43 deixou sem medir, cabe com 8 px de folga na semana que vira o ano: o título curto da
  Agenda ("dez. de 2026 – jan. de 2027") é bem menor que o da Análise.
- O `CLAUDE.md` já dizia "Dia ou Semana" (a 38) e "o toque no celular (v3)" (a montagem); faltava o uso pela
  tailnet.
