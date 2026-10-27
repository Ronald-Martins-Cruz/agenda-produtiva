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
