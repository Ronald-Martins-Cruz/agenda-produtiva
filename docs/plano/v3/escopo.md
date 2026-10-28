# Agenda v3 — a Agenda no celular

> **Construída** (fases 38 a 45, de 27 a 28/10/2026). O
> [design.md](../../design.md) é a referência do sistema como ele ficou: o
> conteúdo daqui entrou nele, nas seções que o §11 lista, e as decisões do
> §12, no registro de decisões dele (§11). Este arquivo fica como o registro
> do que a v3 pediu e por quê, e não é mais atualizado. O pedido do usuário
> foi curto: tornar o sistema responsivo para usá-lo no celular,
> possivelmente pelo Tailscale, e, se coubesse, tirar a visão Mês; o resto
> foi decidido na montagem, sem pergunta (§12).
>
> *(A conferência de cada item, no [handoff da fase 45](handoffs/45-entrega.md).
> As decisões tomadas ao construir, no [decisoes.md](decisoes.md).)*

Hoje a Agenda é só para o PC: a casca exige 1280 px, a gaveta empurra o
conteúdo, os popovers ancoram no bloco, o arraste é do mouse, e API e app
escutam só no loopback desta máquina. A v3 faz a mesma agenda caber e
funcionar no celular, alcançada pela tailnet, sem app nativo, sem build de
produção e sem sincronização: é o mesmo `pnpm dev` desta máquina, aberto no
navegador do celular.

## 1. Dois layouts, pela largura

- **Largo**, a partir de `LARGURA_LAYOUT_LARGO_PX` (1024 px): a Agenda como é
  hoje. Substitui a largura mínima de 1280 (`LARGURA_MINIMA_PX`), que sai: a
  casca deixa de forçar largura e de rolar na horizontal.
- **Compacto**, abaixo disso: o celular, em pé ou deitado, e também uma
  janela estreita no PC. Tudo o que o largo faz, o compacto faz. O que muda é
  a arrumação: a casca (§2), a grade (§3), as janelas da tarefa (§4), a
  Análise e Categorias (§5); e o arraste, que no toque é pressionar e segurar
  (§6).
- **O que não muda:** as regras (continuam todas na API), as URLs, os textos,
  as cores, o tema pelo sistema, o desfazer, a virada do dia, o relógio da
  tela. O compacto e o largo são o mesmo app na mesma URL; a largura da
  janela decide.
- **Nenhum gesto novo além do toque longo** (§6): sem deslizar para trocar de
  dia ou de semana, sem pinça, sem puxar para atualizar. A decisão 18 da v2
  continua.
- **O hover não tem equivalente no toque** nesta versão: o detalhe que fica
  no hover ("8 de 10 pontos" do % do dia, o que a carga soma, o texto das
  colunas da Análise) continua no hover, e no celular não aparece. Os
  números à vista bastam; se faltar, vira fase (§9).

## 2. A casca compacta

- **Cabeçalho em duas linhas.** Na primeira, ≡, o título do período, o
  indicador de produtividade e o avatar; o ícone e o nome "Agenda" saem, por
  falta de espaço. Na segunda, "Hoje", ‹ › e, à direita, o seletor Dia /
  Semana. Na Análise, o mesmo molde: o seletor Semana / Mês / Ano /
  Personalizado e, no Personalizado, os campos De e Até. Em Categorias, só a
  primeira linha, com o título da tela.
- **O título curto:** no Dia, "6 de out. de 2026"; na Semana, "out. de 2026",
  "set. – out. de 2026" e "dez. de 2026 – jan. de 2027". Na Análise, os
  títulos de hoje já são curtos e ficam.
- **A gaveta vira uma folha sobreposta** pela esquerda, com o fundo
  escurecido, **fechada por padrão**. O ≡ a abre; tocar num link, no fundo,
  Esc ou o ≡ a fecham. O conteúdo é o mesmo do largo: os links das telas e,
  na Agenda, o painel Produtividade e a pizza do planejado. No largo, a
  gaveta continua empurrando o conteúdo e começando aberta.
- **O painel principal** ocupa a largura toda, sem as margens e os cantos
  arredondados do largo.
- **Nenhuma tela rola na horizontal** no compacto: Agenda (Dia e Semana),
  Análise, Categorias, a página de edição e o login.

## 3. A grade compacta (Dia e Semana)

- **O Dia é a visão principal do celular**, inteira: a calha das horas mais
  estreita, o cabeçalho com o dia da semana e o número, e o canto com o % do
  dia ou a carga inteira ("12 pts · 5 h"), como no largo.
- **A Semana mantém os sete dias.** Cada coluna fica com uns 50 px: o bloco
  mostra o que couber do título (a largura corta) e fica **sem o ícone** da
  situação; a faixa "dia inteiro" idem. O número do dia é menor, e o canto
  mostra só o % (até ontem) ou os pontos da carga ("12 pts", sem as horas).
  A Semana compacta serve para ver a carga dos dias e abrir um deles; o
  detalhe e a alternância da situação são no Dia ou nos detalhes.
- **O toque:** o toque simples numa tarefa abre os detalhes; num horário
  vazio, a criação; no número do dia, o Dia. O dedo rola a grade mesmo
  quando começa sobre um bloco: nenhum arraste começa sem o toque longo (§6).
  No Dia, o ícone da situação ganha área de toque maior (a área, não o
  desenho).
- A faixa "dia inteiro", o "+N mais", a linha da hora e a rolagem inicial não
  mudam. O bloco agrupado continua, e o popover dele vira folha (§4).

## 4. As janelas da tarefa no compacto

- **Folhas pela base da tela.** A criação, os detalhes e o popover do bloco
  agrupado abrem como uma folha que sobe pela base, na largura toda, com o
  fundo escurecido, com o mesmo conteúdo, os mesmos nomes e os mesmos botões
  do popover (o E2E os acha pelo mesmo nome). Fechar, Esc e o toque fora
  fecham. No largo, continuam popovers ancorados no bloco.
- **A página de edição**, o diálogo de escopo, o Personalizar e o "descartar
  mudanças" cabem na largura do celular; o campo de categoria abre e filtra
  no toque.
- **O aviso do canto** (desfazer e falhas) ocupa a base da tela, de lado a
  lado, e fica por cima das folhas.

## 5. Análise e Categorias no compacto

- **Análise:** as duas pizzas uma abaixo da outra, cada uma com a legenda; as
  barras na largura toda; a tabela com as colunas "Planejado", "Concluído" e
  "Cumprimento" sem o sufixo do período (ele está no título do cabeçalho; o
  detalhe continua no hover); os campos De e Até do Personalizado numa linha
  própria sob o cabeçalho. O alternador Pontos | Horas e o detalhe de uma
  categoria não mudam.
- **Categorias:** a árvore, o ⋮ e os diálogos cabem e funcionam no toque.
- **Preferências:** o diálogo cabe. As opções são Dia e Semana (§8).

## 6. Arrastar no toque

- **Pressionar e segurar** uma tarefa por `TOQUE_LONGO_MS` (500 ms) começa o
  arraste: o bloco fantasma aparece sob o dedo e anda com ele, e a página
  não rola enquanto ele anda. Soltar move, em passos de 15 min, com o
  escopo na repetida, como no mouse. Soltar fora da grade e da faixa
  cancela. Perto da borda de cima ou de baixo da grade, ela **rola sozinha**
  enquanto o dedo fica ali (`BORDA_ROLAGEM_ARRASTE_PX`,
  `ROLAGEM_ARRASTE_PX_POR_S`), porque no celular a grade visível é curta.
- Pressionar e soltar sem andar não faz nada; o toque simples continua
  abrindo os detalhes. O mouse não muda.
- Não se arrastam no toque: a manhã da que atravessa a meia-noite, o bloco
  agrupado e as linhas do popover dele (no largo, as linhas se arrastam pelo
  mouse; na folha do compacto, não).
- **É a última fase antes da entrega e pode ser cortada:** sem ela, no
  celular a tarefa muda de dia e hora pela página de edição.

## 7. O acesso pelo celular (Tailscale)

**Hoje.** API e app escutam só em `127.0.0.1`, e o app chama a API no
endereço fixo `VITE_API_URL` (`http://localhost:4711`). Do celular, nada
alcança a Agenda.

**Passa a ser.**

- **O app chama a API no mesmo host da página**, na porta `VITE_API_PORTA`
  (4711): no PC, `http://localhost:4711`; no celular,
  `http://<maquina>.<tailnet>.ts.net:4711`. `VITE_API_URL` sai. É coerente
  com o design §7: o cookie `SameSite=strict` já exige que app e API dividam
  o host.
- **API e app continuam só no loopback.** Quem publica as duas portas para a
  sua tailnet é o `tailscale serve`, que escuta só na interface do Tailscale
  e repassa para `127.0.0.1`. A rede local (o Wi-Fi) continua sem acesso;
  `dev:rede` não entra no caminho.
- **O Vite aceita o host da tailnet** (`HOSTS_PERMITIDOS` em
  `app/.env.development`; sem ele, só `localhost`), e **a `ORIGIN` da API
  lista a origem do celular** (`http://<maquina>.<tailnet>.ts.net:4710`),
  para o CORS.
- **HTTP mesmo:** o tráfego entre o celular e o PC vai cifrado pelo
  WireGuard do Tailscale, e `COOKIE_SECURE=false` continua. HTTPS fica como
  opção documentada (`tailscale serve --https`), sem mudar o código: o app
  usa o protocolo da página.
- **O que você faz uma vez**, pelo README: instalar o Tailscale no PC e no
  celular, rodar `tailscale serve --bg --http=4710 4710` e
  `tailscale serve --bg --http=4711 4711` (persistem entre reinícios),
  editar os dois `.env`, e abrir `http://<maquina>.<tailnet>.ts.net:4710` no
  celular. "Adicionar à tela inicial" do Chrome dá um ícone; nada a
  construir para isso. O atalho do PC não muda.

**Fica fora:** build de produção e subir sozinho no logon (backlog), HTTPS
obrigatório, PWA, uso sem rede e notificações.

## 8. Sai a visão Mês

- **A Agenda fica com Dia e Semana.** A Análise continua com Semana, Mês, Ano
  e Personalizado: o que sai é a grade mensal da agenda, não o período.
- **`/mes/AAAA/M/D` leva a `/semana/AAAA/M/D`** da mesma data (os favoritos
  antigos continuam valendo). O link "Análise" da gaveta abre a semana do dia
  ou da semana exibida.
- **Preferências:** "Abrir a agenda em" Dia ou Semana. Quem tinha Mês passa
  a Semana (migração `010`, que também aperta a restrição da tabela), e
  `PATCH /preferencias` com `mes` é 422.
- **Saem:** a grade mensal, o "+N mais" do Mês, o arraste no Mês, o % nas
  células, o ponto da cor da tarefa com hora, `SEMANAS_MINIMAS_MES`, o page
  object `GradeMensal` e os cenários que só existiam pelo Mês. O "+N mais"
  da faixa "dia inteiro" fica.
- **Por quê:** no celular, a grade de cinco semanas por sete dias não serve a
  nada; e no PC a Semana com a carga dos dias e a Análise do Mês cobrem o que
  o Mês dava. Menos uma visão para tornar compacta, menos código (a feature
  tem umas 860 linhas, mais o spec e o page object).
- **Se você mudar de ideia:** tire a fase 38 do plano (a 41 passa a depender
  só da 39, e a 45 de tudo o mais), e o Mês fica como está no largo, fora do
  compacto, com a migração `010` descartada.

## 9. Fora da v3

- O detalhe do hover ao toque (§1). Candidata a fase futura.
- Gestos: deslizar para trocar de dia ou de semana, pinça, puxar para
  atualizar.
- Uma visão de lista ("Programação") para o celular. Fica no backlog
  (design §12), ao lado das visões Ano e N dias.
- Tema manual e as outras preferências do backlog.
- PWA, uso sem rede, notificações, build de produção, HTTPS obrigatório.
- Arrastar as linhas do bloco agrupado no toque (§6).
- As mudanças sem plano 03 a 10. A 05 (E2E com a sessão reaproveitada) fica
  como está, e vale lembrar: a suíte já leva uns 18 min e a v3 acrescenta
  os cenários do celular.
- As candidatas a fase futura do veredito da fase 32 que a v2.1 não pegou
  (`pool.on("error")`, o guarda do botão na vigia da manhã, o
  `openapi.html`). Continuam nas pendências do [ESTADO.md](ESTADO.md).

## 10. Fases

| # | Fase | Depende de |
|---|---|---|
| 38 | [Sai a visão Mês](fases/38-sai-visao-mes.md) | — |
| 39 | [A casca compacta](fases/39-casca-compacta.md) | — |
| 40 | [A Agenda alcançável pelo celular](fases/40-acesso-celular.md) | — |
| 41 | [A grade compacta: Dia e Semana](fases/41-grade-compacta.md) | 38, 39 |
| 42 | [As janelas da tarefa no compacto](fases/42-janelas-compactas.md) | 39 |
| 43 | [Análise e Categorias no compacto](fases/43-analise-categorias-compactas.md) | 39 |
| 44 | [Arrastar no toque](fases/44-arrastar-toque.md) | 41, 42 |
| 45 | [Jornada no celular e entrega](fases/45-entrega.md) | 40, 43, 44 |

A 38, a 39 e a 40 começam juntas, uma em cada vaga. Quando a 39 chega à
`main`, a 42 e a 43 começam; a 41 espera também a 38. A 44 vem depois da 41
e da 42, e a 45 fecha. O caminho mais longo é 38/39 → 41 → 44 → 45: quatro
fases em fila. Migração: `010` (fase 38), que só converte `mes` em `semana`
na `preferencia` e aperta a restrição; roda no banco de uso real.

O E2E do celular roda no **Pixel 7 emulado** pelo Playwright (412 × 915,
toque), em specs próprios (`*-celular.spec.ts`) ao lado dos de sempre, na
mesma suíte e no mesmo comando. Os specs de hoje continuam a 1440 × 900 e
provam que o largo não mudou.

## 11. O que muda no que existe

Para quem conduzir as fases: o que cada seção do design perde ou ganha. Cada
fase reescreve as suas; a 45 confere o conjunto.

| Seção | Muda | Fase |
|---|---|---|
| design §1 e o `CLAUDE.md` ("O que é esse projeto") | a Agenda tem Dia e Semana; o uso é nesta máquina e no celular, pela tailnet; "celular" sai do que fica de fora | 38, 45 |
| design §4.2 e §4.3 | sai a linha do Mês dos períodos e o % nas células; o canto do cabeçalho no compacto | 38, 41 |
| design §5 (abertura) | "Desktop apenas (1280 px)" vira os dois layouts | 39 |
| design §5.2 | o seletor Dia / Semana; `/mes` leva à semana; o link "Análise"; a casca compacta (cabeçalho em duas linhas, a gaveta como folha) | 38, 39 |
| design §5.3 | sai o que falava do Mês; a grade compacta e o toque | 38, 41 |
| design §5.4 | sai inteira ("removida na v3") | 38 |
| design §5.5, §5.6 | criar só pela grade e pela faixa; as folhas do compacto | 38, 42 |
| design §5.7 | a página de edição no compacto | 42 |
| design §5.8 | sai "Mês: muda o dia"; o arraste no toque | 38, 44 |
| design §5.9 | o aviso na base da tela no compacto | 42 |
| design §5.10, §5.11 | Categorias e Análise no compacto | 43 |
| design §5.12 | Dia ou Semana | 38 |
| design §7 e §8.6 | a tailnet, `VITE_API_PORTA`, `HOSTS_PERMITIDOS`, a `ORIGIN` do celular | 40 |
| design §8.3 e §8.4 | a restrição da `preferencia` e o 422 do `mes` | 38 |
| design §9 | sai `LARGURA_MINIMA_PX` e `SEMANAS_MINIMAS_MES`; entram `LARGURA_LAYOUT_LARGO_PX`, `TOQUE_LONGO_MS`, `BORDA_ROLAGEM_ARRASTE_PX` e `ROLAGEM_ARRASTE_PX_POR_S` | 38, 39, 44 |
| design §10 | o Pixel 7 no E2E; a massa sem o que era só do Mês | 39, 38 |
| design §11 e §12 | o registro da v3; o backlog sem "Celular e layout responsivo" | 45 |
| `README.md` | "No celular" (o Tailscale e os `.env`); sem o Mês; o que fica de fora | 40, 38, 45 |
| `docs/seguranca.md` | o cenário da tailnet | 40 |

**O que quebra de propósito:**

- **O Mês sai:** `grade-mensal.spec.ts` e o page object `GradeMensal.ts`
  saem; os specs que usavam o Mês só como caminho (`produtividade`,
  `carga-do-dia`, `nao-fiz`, `alternador`, `cores-agenda`,
  `pizza-da-gaveta`, `gaveta`, `navegacao`, `preferencias`, `jornada`,
  `jornada-v2`, `virada-do-dia`, `area-principal`, `arrastar-tarefa`,
  `criar-tarefa`, `detalhes-tarefa`, `editar-tarefa`, `editar-data-serie`,
  `repeticao-gravada`, `analise`, `sessao`) passam a usar o Dia ou a Semana
  e afirmam o mesmo; o que afirmava o Mês em si sai, listado no handoff da
  38 com o motivo. No app, tudo o que lê `"mes"` de `Visao`.
- **`VITE_API_URL` sai:** o `playwright.config.ts` e o
  `app/.env.development` (seu) passam a `VITE_API_PORTA`.
- **`LARGURA_MINIMA_PX` sai** da API e do app.

## 12. Registro de decisões (montagem de 27/10/2026)

Tomadas na montagem, sem pergunta, a partir do pedido de duas linhas. Valem
até o usuário mudá-las.

| # | Decisão |
|---|---|
| 1 | A v3 torna a Agenda usável no celular, pela tailnet, sem app nativo e sem build de produção: o mesmo `pnpm dev` desta máquina. |
| 2 | Dois layouts pela largura: largo (de 1024 px) e compacto (abaixo). O celular usa o compacto; uma janela estreita no PC também. A largura mínima de 1280 sai. |
| 3 | A visão Mês sai da Agenda; a Análise continua com o Mês. `/mes/...` leva à Semana da data; nas Preferências, quem tinha Mês passa a Semana. |
| 4 | No compacto, o cabeçalho tem duas linhas (título e % em cima; Hoje, ‹ › e o seletor embaixo), sem o nome "Agenda"; a gaveta é uma folha sobreposta, fechada por padrão. |
| 5 | A Semana compacta mantém os sete dias: blocos sem ícone e com o texto cortado pela largura, e o canto só com o % ou os pontos. O Dia é a visão principal do celular. |
| 6 | Criação, detalhes e o popover do bloco agrupado abrem como folhas pela base da tela no compacto, com o mesmo conteúdo. |
| 7 | Arrastar no toque é pressionar e segurar; a grade rola sozinha perto das bordas. É a última fase e pode ser cortada. |
| 8 | O detalhe do hover não ganha equivalente no toque nesta versão. |
| 9 | Nenhum gesto além do toque longo (a decisão 18 da v2 continua). |
| 10 | O app chama a API no host da página, na porta `VITE_API_PORTA`; `VITE_API_URL` sai. |
| 11 | O acesso pelo celular é por `tailscale serve`, com API e app ainda só no loopback, em HTTP (cifrado pelo WireGuard). HTTPS é opção documentada. |
| 12 | O E2E do celular roda no Pixel 7 emulado, em specs próprios na mesma suíte; os specs de hoje provam que o largo não mudou. |

As decisões técnicas da montagem, que não foram perguntadas, estão em
[decisoes.md](decisoes.md).
