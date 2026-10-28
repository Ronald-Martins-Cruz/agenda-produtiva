# Decisões tomadas durante a construção — v3

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê. As das versões anteriores
estão em [../v1/decisoes.md](../v1/decisoes.md),
[../v1.1/decisoes.md](../v1.1/decisoes.md),
[../v2/decisoes.md](../v2/decisoes.md) e
[../v2.1/decisoes.md](../v2.1/decisoes.md).

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 38 — decisões técnicas da montagem do plano

As decisões de produto estão no [escopo.md](escopo.md) §12, tomadas na
montagem sem pergunta. Estas são as técnicas, tomadas ao detalhar as fases.

**Oito fases, três delas sem dependência.** O Mês (38), a casca (39) e o
acesso (40) não dividem código: a 38 mexe na visão e nas preferências, a 39
na moldura, a 40 na URL da API e na configuração. As três começam juntas. As
fases do compacto (41, 42 e 43) dependem da 39, porque é ela que define como
o app sabe que está compacto e que cria o E2E do celular. A 41 depende também
da 38, porque reescreve o cabeçalho das colunas, que hoje tem o ramo do Mês.
O arraste no toque (44) vem por último, porque é o mais arriscado e o mais
dispensável. A 45 fecha, como a 32 fechou a v2.

**O app sabe que está compacto por uma media query, num lugar só.** A
constante `LARGURA_LAYOUT_LARGO_PX` (1024, design §9, só no app) é o ponto
de corte. Dois consumidores: um breakpoint do Tailwind (`--breakpoint-largo`
no `@theme` de `index.css`, que dá o variante `largo:`), para o CSS; e o hook
`useLayoutCompacto()` em `shared/hooks`, que lê `matchMedia` com a mesma
largura, para o que é comportamento (a gaveta como folha, a janela como
folha). 1024 é o `lg` do Tailwind e deixa o largo inteiro para qualquer
laptop; abaixo disso, o compacto. O valor mora em dois lugares (a constante e
o token do CSS), como a paleta; a fase 39 anota isso no `index.css`.

**Toque é pelo tipo do ponteiro, não pela largura.** O que depende do dedo
(não começar o arraste no `pointerdown`, o toque longo) olha
`pointerType === "touch"` do evento. Uma janela estreita no PC continua com o
arraste do mouse; um tablet largo com o dedo usa o toque longo. As duas
decisões (largura e ponteiro) são independentes.

**O E2E do celular usa o Pixel 7 do Playwright, por arquivo.** Cada spec do
celular começa com `test.use(CELULAR)`, onde `CELULAR` é
`devices["Pixel 7"]` (412 × 915, `isMobile`, `hasTouch`), de
`spec/e2e/suporte/celular.ts`. O projeto `chromium` não muda: os specs de
hoje continuam a 1440 × 900 e são a prova de que o largo não mudou. Não há
um segundo projeto, porque a suíte já leva uns 18 min e um projeto
duplicaria tudo; os cenários do celular são só os do compacto e do toque. Os
page objects valem nos dois layouts: as folhas e a gaveta compacta mantêm os
papéis e os nomes acessíveis dos popovers e da gaveta de hoje.

**`semRolagemHorizontal(page)`** é a conferência padrão do compacto, no
mesmo arquivo de suporte: `document.documentElement.scrollWidth` não passa
de `clientWidth`. Cada tela do compacto tem um cenário com ela.

**A gaveta compacta e as folhas são o `Dialog` do Radix, pelo shadcn.** A
gaveta compacta é um `Sheet` (o `sheet.tsx` do shadcn, que é o `Dialog` com
lado) pela esquerda; a criação, os detalhes e o popover do grupo são o mesmo
`Sheet` pela base. Um componente de `shared/ui` escolhe, pelo
`useLayoutCompacto`, entre o `Popover` ancorado (largo) e o `Sheet` pela base
(compacto), com os mesmos `children` e o mesmo `aria-label`, para as três
janelas usarem uma coisa só e os page objects não mudarem. Dentro da folha, a
rolagem é da própria folha, que não passa de 90 % da altura da tela.

**Os controles do cabeçalho se rearranjam por CSS, no mesmo `NoCabecalho`.**
O espaço da tela no cabeçalho continua um só; no compacto ele quebra em duas
linhas (`flex-wrap`), e cada controle diz em que linha fica (`order` e
`basis-full` sob `largo:`). O título e o indicador ficam na primeira; Hoje,
‹ ›, o seletor e, na Análise, os campos do Personalizado, na segunda. O
avatar fica na primeira linha. O mecanismo é da fase 39; a 43 só cuida dos
campos De e Até.

**O título curto do compacto mora ao lado do longo**, em
`entities/visao/ui/tituloDoPeriodo.ts`, e o cabeçalho escolhe pelo layout.
Não é uma regra: é formatação.

**A URL da API sai do host da página.** `RequisicaoService` monta
`${location.protocol}//${location.hostname}:${VITE_API_PORTA}`. Sem
`VITE_API_PORTA`, o app não sobe (um erro claro no console e na tela de
login), porque uma porta padrão escondida no código seria o tipo de automação
que o usuário já recusou. O `playwright.config.ts` passa a porta da API de
teste por `VITE_API_PORTA`. `VITE_API_URL` sai de todo lugar versionado (o
`playwright.config.ts` e o README). Os `app/.env.development` e
`app/.env.production` são do usuário, fora do git: o handoff da 40 e o
`ESTADO.md` dizem o que trocar neles.

**`HOSTS_PERMITIDOS` é lido pelo `vite.config.ts` como o `PORTA`**: uma
lista separada por vírgula que vira `server.allowedHosts`. Vazia, o Vite
fica com o padrão (só `localhost` e IPs). Um sufixo com ponto na frente
(`.ts.net`) libera qualquer máquina da tailnet, que é o que o README sugere.

**Sem `dev:rede` no caminho do celular.** O `tailscale serve` repassa para o
loopback, então a regra do design §7 ("só o loopback") continua verdadeira, e
a rede local não ganha nada. O `dev:rede` e o `preview:rede` ficam como estão,
sem uso no fluxo.

**A migração `010` converte antes de apertar.** Primeiro `update preferencia
set visao_inicial = 'semana' where visao_inicial = 'mes'`, depois a
restrição `preferencia_visao_inicial_valida` é refeita com `('dia',
'semana')`. Sem guarda: roda no banco de uso real, que pode ter a linha com
`mes`. O diário `alteracao` não guarda preferências. A conversão não tem
teste automático possível com o migrador de hoje (quando a suíte roda, a
`010` já está aplicada); a fase 38 confere a restrição nova e o 422 por
teste, e a conversão à mão no banco de teste, registrada no handoff.

**O período do mês continua existindo para a Análise.** `periodoDaVisao` e
`deslocar` perdem o ramo `"mes"` junto com o tipo `Visao`, mas a aritmética
do mês passa a funções com nome próprio em `entities/visao/model/periodo.ts`
(`periodoDoMes`, `deslocarMeses`, ao lado de `periodoDoAno`), porque
`periodoDaAnalise.ts` e `tituloDaAnalise.ts` a usam. `TIPOS_COM_REFERENCIA`
da Análise e `TIPOS_DE_FATIA` ficam como estão.

**`/mes/...` é uma rota que só redireciona**, no `router.tsx`, para
`/semana/...` com a mesma data (`replace`), ou para a raiz se a data não
vale. Não há mais `RotaAgenda` para o Mês.

**O arraste no toque arma um temporizador no `pointerdown` de ponteiro
`touch`** e só começa o arraste quando ele dispara sem o dedo ter andado o
limiar; até lá, o `pointermove` que passa do limiar ou o `pointercancel`
(o navegador começou a rolar) desarmam. Depois de armado, um ouvinte
`touchmove` não passivo chama `preventDefault`, para a página não rolar com o
fantasma. A rolagem automática é um `requestAnimationFrame` enquanto o dedo
está na faixa das bordas. O temporizador usa o relógio da página, para o
`page.clock` do E2E andá-lo. No E2E, o dedo é o `Input.dispatchTouchEvent`
do CDP; a fase 44 prova primeiro, num cenário mínimo, que esses eventos
chegam ao app como `pointerdown` de `touch`, e para se não chegarem.

**A versão do `openapi.yaml` sobe para `0.12.0` na fase 38**, que é a única
da v3 que toca o contrato (o `enum` da visão inicial). A pendência da fase 35
(a versão parada em `0.10.0`) já foi fechada por um ajuste depois da v2.1: o
contrato está em `0.11.0`.

**`LARGURA_MINIMA_PX` sai da API junto com a do app**, porque a API nunca a
leu, e o design §9 passa a marcar a constante nova como "só no app".

**A tag da versão é `v3.0`.** A pasta não tem ponto (README do plano).

---

## Fase 38 — Sai a visão Mês

**A rota `/mes` mora num arquivo próprio.** As decisões da montagem diziam
"uma rota que só redireciona, no `router.tsx`". A rota está declarada lá, mas
o componente, que só desenha um `<Navigate replace>`, mora em
`routes/agenda/RotaMes.tsx` (um componente por arquivo). A data que não vale
vai à raiz, que respeita as Preferências, e não a hoje na Semana.

**`analiseDaAgenda(data)` perdeu a visão.** Com um caso só (a semana da
data), o parâmetro não decidia nada. `periodoDoMes` e `deslocarMeses` ficam
fora da fachada de `entities/visao`, como o `periodoDoAno`: só
`periodoDaAnalise.ts` as usa.

**O rótulo do Mês na gaveta morava nos textos da Análise**, e não no
`PlanejadoNaGaveta.tsx` que o contrato citava: `features/analise/ui/_textosDosGraficos.ts`
e `_textosDaAnalise.ts` perderam o `mes` da agenda, porque o `Record<Visao, …>`
não compilaria. O período Mês da Análise e as fatias não mudaram.

**Fora do "Você possui", só o mínimo:** `DataCivil.gradeDoMes` sem o padrão
`SEMANAS_MINIMAS_MES` (o único chamador já passa `SEMANAS_SELETOR_DATA`),
`PercentualDoDia` sem a prop `doMes`, e comentários. Os comentários da casca
fora do contrato (`_SeletorVisao.tsx`, `ControlesDaAgenda.tsx` e
`features/casca/README.md`) ficaram como estavam, ainda com "Dia / Semana /
Mês", para não colidir com a fase 39.

**Os cenários E2E que só passavam pelo Mês afirmam o mesmo por outro
caminho** (tabela no handoff). O % de um dia até hoje vem do indicador do
Dia, que é o período de um dia (o cabeçalho de hoje mostra a carga); os
números de outubro vêm do Mês da Análise. O `conferirNaSemana` continua só na
coluna: a revisão barrou um "coluna ou faixa", que deixava de provar que a
tarefa conferida tinha hora. O arraste com "Todas" de `repeticao-gravada`
trocou "mensal no dia 15, 15/11 → 05/12" por "mensal no dia 30, 30/11 →
05/12", porque a Semana não alcança três semanas adiante; a regra provada é a
mesma (design §3.1).

**O design mudou além das seções do contrato,** para não ficar falso: o §4.2
(a Semana da Análise é a mesma da agenda; o Mês vai do dia 1 ao último), o
§6 (a cor e a "Não fiz" em contorno sem o popover do "+N mais" do Mês: o
texto em contorno fica sempre sobre o `--background`, e o `--popover` só
aparece no quadradinho vazado dos detalhes) e, no §11, a nota da decisão 6 da
v1, ao lado da que o contrato pedia na 5.

---

## Fase 39 — A casca compacta

**As classes do compacto são `max-largo:`, por cima das do largo**, e não
`order` e `basis-full` sob `largo:`, como dizia a montagem. As do largo
ficaram literais, então o largo não muda por construção. O `@theme` dá os
dois variantes, `largo:` e `max-largo:`; só o `main` usa `largo:`.

**O breakpoint é `1024px`, em px.** Assim o CSS e o `matchMedia` do
`useLayoutCompacto` concordam com qualquer tamanho de fonte padrão do
navegador. O custo é a ordem: o Tailwind 4.3.3 compara a unidade antes do
valor, e "px" vem antes de "rem", então o `largo:` sai no CSS antes de `sm:`,
`md:` e `lg:`, e o `max-largo:` antes de `max-xl:` e `max-2xl:`. No mesmo
elemento e na mesma propriedade, o breakpoint menor vence acima de 1024 (o
`sm:max-w-lg` do `DialogContent` do shadcn venceria um `largo:max-w-…`). Hoje
ninguém combina os dois; o handoff avisa as fases 41 a 43.

**A primeira linha do cabeçalho compacto nunca quebra.** O ≡, o indicador e
o avatar ficam nela, e o título cede: encolhe e corta com reticências (o
texto inteiro fica no DOM, para os page objects). Sem isso, num `flex-wrap`,
o indicador e o avatar desciam antes de o título encolher, e o cabeçalho
ganhava uma terceira linha na semana que vira o ano (a Análise a 412 px, a
Agenda a 360 px). Achado do revisor, decisão do subcoordenador. O design
§5.2 diz isso.

**A folha da gaveta é modal, cobre a altura toda e repete o ≡ e a marca no
topo**, no mesmo lugar do ≡ do cabeçalho. A modal tira o cabeçalho dos
cliques e da árvore de acessibilidade, e o ≡ repetido mantém o "o ≡ abre e
fecha" no mesmo lugar para o dedo. O título que o Radix exige é a marca
visível ("Agenda"), e não um texto escondido. Sair do compacto fecha a folha:
quem volta a encontra fechada. O design §5.2 diz isso.

**Os campos De e Até do Personalizado continuam no conteúdo da Análise**
(`TelaAnalise`), e não na segunda linha do cabeçalho, como pediam o escopo §2
e a montagem: eles nunca estiveram no `NoCabecalho`, e levá-los é mexer na
Análise por dentro, que é da fase 43. Se forem para o cabeçalho, só no
compacto, porque no largo eles não cabem a 1280 px (decisão da v2). O
contrato da 43 ganhou uma emenda com isso.

**`Cabecalho.menuPrincipal` é procurado na página, e não no `banner`**, para
valer nos dois layouts: com a folha aberta, o `banner` sai da árvore de
acessibilidade, e o ≡ que resolve é o da folha. No largo há um ≡ só, o de
sempre, e nenhum spec mudou de afirmação.

---

## Fase 40 — A Agenda alcançável pelo celular

**Sem `VITE_API_PORTA`, nenhuma requisição sai.** O `RequisicaoService`
monta a URL uma vez, ao carregar o módulo. Sem a porta (ausente, vazia ou só
com espaços), ele dá um `console.error` com `AVISO_SEM_PORTA_DA_API`, e todo
`fetch` rejeita com essa mensagem. Daí o `GET /sessao` falha, a sessão fica
anônima e a rota cai no login, que mostra o aviso em texto simples (um `<p>`,
sem `role="alert"`, porque o `alert` do formulário já existe). A mensagem diz
o que falta e onde, sem número no código. O design §7 diz isso.

**O caso sem porta tem E2E**, que o contrato não pedia: sem teste, uma porta
padrão poderia voltar sem ninguém notar. O cenário sobe no próprio spec um
segundo Vite (`createServer` com o `vite.config.ts` de verdade, `envDir:
false`, porta livre, sem watcher), com o cache de dependências próprio
(`app/node_modules/.vite-sem-porta`), para não reotimizar o Vite da suíte no
meio dela. O revisor aceitou. Ele é estável porque a suíte roda com um
worker só. O `envDir: false` não isola do `process.env`: com
`VITE_API_PORTA` exportado no shell que roda o E2E, esse cenário falha sem o
código estar errado.

**As portas de teste saem de `spec/e2e/suporte/portas.ts`** (`lerPortas()`),
que o `playwright.config.ts` e o `acesso.spec.ts` usam, porque o lint barra o
`../../` que o spec precisaria para importar o config. Os padrões continuam
4001 e 4173.

**O `request` do Playwright troca o `Host`**, então o cenário do
`HOSTS_PERMITIDOS` não precisou de `node:http`.

**"`git grep VITE_API_URL` não acha nada" vale fora de `docs/plano/`.** Os
contratos, os handoffs e as decisões do plano citam o nome e não mudam. O
critério da 45 já se limita ao design, ao `CLAUDE.md` e ao README.

---

## Fase 41 — A grade compacta: Dia e Semana

**O dedo do E2E é o `Input.dispatchTouchEvent`, e não o
`Input.synthesizeScrollGesture`** que o contrato pedia. O gesto sintético
com `gestureSourceType: "touch"` não rola nada no Chromium do Playwright: o
construtor sondou sobre um bloco, num horário vazio e na calha, e o revisor
confirmou numa página mínima (o `scrollTop` não muda com `"touch"`, e muda
com `"mouse"` e com o `dispatchTouchEvent`). O dedo mora em
`spec/e2e/suporte/dedo.ts` (`Dedo.pousar`, `andar` e `levantar`), e a 44 o
usa para o toque longo, como as decisões da montagem já previam.

**A prova de que o dedo não arrasta é instantânea.** O cenário confere que
não há fantasma com 8 px andados, antes da folga do navegador (uns 15 px),
depois da qual o navegador rola e manda `pointercancel`. As conferências do
fim (a tarefa no lugar, nenhum `PATCH`, nenhum `dialog`) passariam também
com o código antigo, porque o `pointercancel` encerra o arraste. Se o arraste
do dedo voltar por engano, esse teste pode passar por acaso, mas nunca falha
sem motivo. A 44, que troca a volta por `ehToque` pelo toque longo, mantém um
cenário em que o dedo que anda antes do temporizador não arrasta.

**A área de toque do ícone segue o ponteiro grosso (`pointer-coarse:`), e
não a largura.** Na primeira versão ela valia em todo o compacto
(`max-largo:`), e o clique do mouse numa janela de 900 px, no começo do
título, alternava a situação em vez de abrir os detalhes (achado do revisor).
Decisão do subcoordenador, pela da montagem ("toque é pelo tipo do
ponteiro"): `pointer-coarse:` sozinho, no ícone e no corte da área nas
tarefas da faixa e do grupo. O Pixel 7 do Playwright dá `(pointer: coarse)`,
e um PC a 900 px dá `(pointer: fine)`; um cenário a 900 px com o mouse prova
que o clique ao lado do ícone abre os detalhes. Um tablet largo com o dedo
também ganha a área.

**A área de toque efetiva fica abaixo dos 40 px do contrato.** É um quadrado
de 40 px (`--area-toque`) centrado no ícone e cortado pela tarefa
(`overflow-hidden`): 32 × 24 px num bloco de 30 min e 33 × 22 px numa
tarefa da faixa. Passar da tarefa roubaria o toque do horário de cima e da
tarefa vizinha, e um quadrado de 40 px por dentro dela teria de sair do
centro do ícone ou cobrir 48 px do título. O desenho do ícone não muda. O
revisor aceitou.

**O canto da carga corta pela direita, com reticências** (pendência da fase
39, a carga sobre o número do dia no largo estreito). Entre 1024 e ~1110 px,
com a gaveta aberta, a coluna do largo é estreita demais para a carga ao lado
do nome: ela ia a três linhas, sobre o número, e o corte pela esquerda
mostrava outro número ("0 pts" no lugar de "10 pts"). Agora o "·" é um
`::after` dos pontos, a carga não passa de duas linhas, e cada parte corta
pela direita ("10 …" sobre "30 …" a 1024 px; "10 p…" de ~1065 a ~1110 px),
com o nome acessível e o `title` da carga inteira. A 1280 e a 1440 px nada
que se veja mudou: o revisor comparou o antes e o depois pixel a pixel.
Decisão do subcoordenador; o design §4.3 diz isso.

**O ícone da Semana compacta não é montado** (`semIcone`, que o
`GradeHorarios` decide pelo `useLayoutCompacto` e pelo número de dias), em
vez de escondido por CSS. As linhas do popover do bloco agrupado, abertas da
Semana compacta, continuam com o ícone e a área de toque; a 42 troca esse
popover pela folha.

**"Sem rolagem horizontal" na grade é a conferência da fase 43**,
`semRolagemHorizontalNoPainel(page)` (`spec/e2e/suporte/painel.ts`), ao lado
do `semRolagemHorizontal` do documento. A primeira versão da 41 tinha um
método próprio no page object (`GradeHorarios.transbordoHorizontal()`), que
saiu no rebase sobre a 43, a pedido do coordenador: uma conferência só, e
menos mudança nos page objects que a 42 também mexe. Uma mutação que alarga
as colunas prova que ela pega a grade. O que o método antigo via a mais (o
cabeçalho das colunas e a faixa, com `overflow-hidden`) corta e não rola.

---

## Fase 42 — As janelas da tarefa no compacto

**O `PopoverOuFolha` aceita `ancora` ou `gatilho`.** O contrato falava na
`AncoraFixa`, mas o bloco agrupado se ancora no próprio botão
(`PopoverTrigger`). Trocá-lo pela `AncoraFixa` mudaria o largo: o popover
deixaria de seguir o bloco na rolagem, e o clique no bloco com ele aberto o
reabriria em vez de fechar. A criação e os detalhes passam o retângulo; o
grupo passa o botão. No compacto, os dois viram a mesma folha.

**A folha fecha quando o foco vai para outra janela**, como o popover não
modal, e só se ainda estiver aberta. É o que tira a folha do grupo quando os
detalhes de uma linha abrem. Sem a guarda, abrir o diálogo de escopo pelos
detalhes desmontava tudo.

**A folha não tem `SheetTitle`**: o nome vem do `aria-label`, como no
popover. O `react-dialog` 1.2 instalado não reclama sem título (o handoff da
39 dizia que sim), e um título seria um segundo `heading` nos detalhes.

**O aviso de desfazer fica por cima das folhas e a folha abre espaço para
ele.** Na primeira entrega, o aviso (`z-60`) cobria a base das folhas por até
8 s. Os botões dos detalhes e as duas últimas linhas do grupo ficavam
embaixo dele, e o toque caía no aviso, que fechava a folha. Achado do
revisor, decisão do subcoordenador. Enquanto o aviso está na tela, a folha
aberta reserva na base a altura real dele, mais a margem e um respiro de
8 px. Tocar no aviso ("Desfazer" ou "×") não fecha a folha, porque ele está
por cima dela, não fora. No largo, o clique no aviso continua fechando o
popover, como antes. O mecanismo é uma peça só em `shared/ui`
(`porCimaDasFolhas.ts`, arquivo fora do contrato): o aviso publica a altura
numa variável CSS no `<html>`, e o `PopoverOuFolha` a lê. O design §5.9 diz
isso. O custo é que, com a folha aberta, o conteúdo dela sobe 68 px quando o
aviso entra e desce quando ele sai.

**A página de edição e os diálogos não mudaram.** A 412 px, nada passa da
largura, nem com "(dia seguinte)" no término. A 360 px, com "(dia seguinte)",
a página rola na horizontal: a linha das horas, em
`entities/tarefa/ui/CamposHorario.tsx`, não quebra. Ficou como pendência,
porque o contrato fala em 412 px.

**Os 90 % da altura são `max-h-[90svh]`, na classe.** É medida de tela, como
`w-104`, e não número de comportamento (design §9). O `svh` é a menor altura
visível do celular, com a barra do navegador à mostra.

**No rebase sobre a 41, um cenário dela fecha a folha antes de conferir o
bloco.** Em `grade-celular.spec.ts`, "o clique ao lado do ícone, já no
título, abre os detalhes e não alterna a situação" roda numa janela de
900 px, que é o compacto. Lá, os detalhes passaram a ser a folha modal, que
tira a grade da árvore de acessibilidade, e o bloco deixou de ser achado.
Decisão do subcoordenador: o cenário aperta Esc, espera a folha sair e só
então faz a mesma afirmação ("D, 14:00"). A afirmação e o `GradeHorarios`
não mudaram. Na mesma passada, o `tarefa-celular.spec.ts` trocou o
`tocarNoHorario` local pelo `GradeHorarios.tocarNoHorario` da 41.

---

## Fase 43 — Análise e Categorias no compacto

**O título da Análise corta no largo estreito** (a pendência "seletor sobre
o avatar a 1024 px", da 39). O contrato diz "no largo, nada muda"; o
subcoordenador permitiu o conserto desde que nada mudasse a 1280 px. O `h1`
de `_NavegacaoDaAnalise` passou a `min-w-0 truncate` nos dois layouts, e o
grupo Hoje / ‹ › / título a `min-w-0`: a 1024 px, na semana que vira o ano,
o título corta com reticências e o seletor fica antes do avatar; a 1280 px,
cabe inteiro. A casca não mudou. A Agenda a 1024 px (o `TituloDaTela`, ainda
`whitespace-nowrap` no largo) não foi medida; se tiver a mesma sobreposição,
o conserto é o mesmo.

**A rolagem dentro do painel tem conferência própria.** O
`semRolagemHorizontal` da 39 mede só o documento, e a Análise e Categorias
rolam dentro do `div` `overflow-auto` do painel: antes desta fase, a tabela
da Análise rolava ali no Pixel 7 (634 px numa caixa de 412) e nenhum teste
via. O `spec/e2e/suporte/painel.ts` (`semRolagemHorizontalNoPainel`, arquivo
novo para não colidir com as vagas 1 e 2) confere o `main` e todo contêiner
com rolagem dentro dele. A grade da 41 rola no mesmo painel: se ela tiver
criado uma conferência equivalente, as duas se unificam no rebase.

**O "período no `title`" da tarefa 1 do contrato** se leu pela regra: o
atributo `title` das colunas nunca teve o período (tem o detalhe, "Todas as
tarefas da semana, inclusive as futuras."), e continua igual. No compacto,
os rótulos são "Planejado", "Concluído" e "Cumprimento", escolhidos pelo
`useLayoutCompacto` (texto, não CSS, como a regra da 39), e o período fica no
`h1` do cabeçalho. As `figure` dos gráficos continuam com o período no nome.

**As pizzas empilham em todo o compacto**, também a 768 px, onde caberiam
lado a lado: a regra é "uma abaixo da outra" abaixo de 1024 px.

**A margem do compacto é 16 px** na Análise e em Categorias (24 no largo). O
⋮ de Categorias cresce para 40 px, a altura da linha. As Preferências não
mudaram: o `DialogContent` do shadcn já deixa 1 rem de cada lado.

**O eixo das barras no compacto vai nas props do Recharts** (`fontSize: 10`,
`minTickGap: 2`): o Recharts esconde os rótulos que se sobrepõem medindo o
texto pelo `fontSize` das props, e uma classe CSS menor não bastaria. Assim
os doze meses do Ano aparecem no Pixel 7.

**A `web-design-guidelines` foi aplicada** (a pendência da 31), com as
diretrizes baixadas uma vez pelo subcoordenador. Ficou o que é layout,
legibilidade e toque (`min-w-0` para cortar, nada rolando na horizontal, nome
longo quebrando na tabela, alvo de toque do ⋮); saiu tudo o que o `CLAUDE.md`
deixa fora (teclado, foco, leitor de tela), o que é global
(`touch-action`, `safe-area`, `theme-color`, fora desta fase) e o que mudaria
textos que os specs afirmam. A lista está no handoff.

---

## Fase 44 — Arrastar no toque

**O item 0 fechou**: o `Input.dispatchTouchEvent` do CDP chega ao app como
`pointerdown` com `pointerType` `touch`; o `setTimeout` da página anda com o
`page.clock.runFor`; e um `touchmove` não passivo com `preventDefault`
impede a rolagem sob o mesmo dedo, também quando é ligado depois de o dedo
pousar. Os números estão no handoff.

**O `touchmove` só é ligado quando o arraste começa** (o temporizador vence),
e sai com os outros ouvintes no fim. O dedo que rola a grade nunca passa por
um ouvinte não passivo, e a rolagem do celular não espera o JavaScript.

**Um motor só para o mouse e o dedo.** A pressão saiu do `useArraste` para
`mover-tarefa/ui/_pressao.ts` (`acompanharPressao`): a pega, o fantasma, o
fim e o "engolir" são os mesmos, e muda só o começar (o limiar no mouse, o
temporizador no dedo). Com o temporizador, o `touchmove` e a rolagem, a
função do hook passaria do limite de tamanho do lint. O revisor conferiu o
caminho do mouse linha a linha, e o `arrastar-tarefa.spec.ts` não mudou.

**A rolagem automática acha o contêiner pelo ponto**: percorre a pilha de
elementos sob o ponteiro (`elementsFromPoint`) e rola o primeiro ancestral
que rola na vertical. Assim não precisou de marca nas grades. Na primeira
entrega era só o elemento do topo (`elementFromPoint`), e o aviso de desfazer
na base do celular cobria quase toda a faixa de baixo da grade por 8 s:
achado do revisor, conserto decidido pelo subcoordenador. Como é código do
arraste, vale também para o mouse (o contrato pedia), e rola qualquer
contêiner com rolagem sob o ponteiro (a gaveta larga, por exemplo, onde
soltar cancela de todo jeito).

**Um dedo de cada vez.** Na primeira entrega, um segundo dedo na tela movia
o fantasma, soltava a tarefa onde levantava e cancelava o arraste do
primeiro, porque os ouvintes da `window` não olhavam o `pointerId`. Achado do
revisor, decisão do subcoordenador: com o dedo, a pressão só ouve o
`pointerId` do seu `pointerdown`, e enquanto uma pressão de dedo está viva
(armada ou arrastando) o `pressionar` de outro dedo é ignorado. O mouse não
é filtrado. O design §5.8 diz isso.

**As linhas da janela do grupo não se arrastam no toque pelo tipo do
ponteiro**, em qualquer largura (a decisão da montagem "Toque é pelo tipo do
ponteiro"): num tablet largo com o dedo, elas também não se arrastam. A
`_TarefaDoGrupo` pergunta `pointerType === "touch"` direto, porque o FSD
impede a grade de importar o `ehToque` interno do `mover-tarefa`.

**O `contextmenu` do toque longo não foi tratado.** No Chromium emulado,
segurar 1 s não dispara `contextmenu` nem `pointercancel`, e um tratamento
sem teste que o veja seria código sem etapa vermelha. Fica para a conferência
no aparelho, com o limiar de 5 px (contra a folga de 8 dp do Android).

**Dois cenários além da lista do contrato**: o `pointercancel` antes do toque
longo (a regra o cita, e sem ele nenhuma mutação do ouvinte falharia) e a
rolagem automática com o mouse, a 1440 × 900, no `arrastar-celular.spec.ts`,
para o `arrastar-tarefa.spec.ts` não mudar.

## Fase 45 — Jornada no celular e entrega

**O design não traz "1280" nem `VITE_API_URL`, nem citando.** O critério de
aceite os proíbe no design, e as decisões 2 e 10 do escopo §12 os citam ao
pé da letra. Na tabela da v3, no §11, as decisões 2, 7 e 10 ficam
parafraseadas, e o texto literal continua no escopo. Os três "1280" que
eram medidas de teste (§4.3, §5.11 e §9) viraram "numa tela comum de
notebook" e "a largura mínima que a casca exigia até a v2.1". O revisor
aceitou.

**A "Programação" do backlog virou "uma visão de lista para o celular"**,
como pede o §12 do contrato. Por isso saiu de "Visões Ano, Programação e N
dias", e o item não aparece duas vezes.

**A conferência manual no celular fica no handoff**, e não no README. São as
quatro pendências que o Chromium emulado não alcança: o `Host` e o
`strictPort` (40), o teclado na criação (42), o toque longo e o tremor
contra o limiar (44). Para cada uma, o handoff diz o que olhar e o conserto,
e o coordenador as leva ao `ESTADO.md`.

**O subcoordenador corrigiu dois textos depois da revisão**, os dois achados
menores do revisor. O plano B do `strictPort` no handoff passou a tirar a
publicação da 4710 antes de publicar a 8710, e diz que, se a API cair pelo
mesmo motivo, a configuração não basta. O `dev:rede` da tabela de comandos
do README ganhou o mesmo aviso do `app/CLAUDE.md`. Nenhum código mudou.

**Os prints do celular não foram gerados**: o protocolo do construtor
proíbe. O `celular.prints.ts` passou no typecheck, no lint e no
`--project=prints --list`, e a primeira rodada do `pnpm prints` fica com o
usuário.
