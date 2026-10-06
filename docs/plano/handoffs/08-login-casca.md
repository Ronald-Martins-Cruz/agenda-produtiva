# Handoff 08: Login e casca

Estado: **completa**. Os cinco comandos passam: api `check:static` (0 findings) e `test` (120 em 10
arquivos, a API não foi tocada); app `typecheck`, `typecheck:e2e`, `lint` (0 erros; 2 avisos, os dois em
arquivos vendorizados do shadcn) e `test:e2e` (28 specs mais o setup). A suíte rodou três vezes seguidas
(`--repeat-each=3`): 85 de 85. Esta versão inclui os cinco ajustes da revisão (ver "Ajustes da revisão").

## O que ficou pronto

Login com sessão (`GET /sessao` na entrada, "Sair" no avatar, volta à rota guardada depois de entrar, e 401
de sessão inválida em uso derrubando a sessão). A casca com cabeçalho, barra lateral recolhível,
minicalendário e área principal com o cabeçalho das colunas, em rotas `/dia|semana|mes/:ano/:mes/:dia`. Os
tokens dos dois temas seguem o sistema, com Roboto. O `DataCivil` do app roda sobre inteiros, e os textos
vêm do `Intl`.

## Contratos para as próximas fases

### Rotas (`app/src/app/router.tsx`)

| Caminho | O que faz |
|---|---|
| `/login` | Pública. Sem sessão, mostra o formulário. Com sessão (inclusive logo depois de entrar), vai para `?volta=` ou para `/`. |
| `/` | `Navigate replace` para `/semana/AAAA/M/D` de hoje. |
| `/:visao/:ano?/:mes?/:dia?` | `visao` ∈ `dia`, `semana`, `mes`. Data ausente, inválida ou fora da faixa exibível (abaixo) leva a hoje na mesma visão. Uma URL fora da forma canônica (`06`, barra final) vai para a canônica, sem zeros (`/semana/2026/10/6`). Visão desconhecida leva a `/`. |
| `*` | Leva a `/`. |

Tudo, menos `/login`, fica sob a rota de layout `ExigeSessao`. A data **da URL** é a data exibida: na
Semana, `/semana/2026/10/6` mostra 4 a 10/10 e o ‹ vai para `/semana/2026/9/29` (± 7 dias). No Mês, ± 1
mês mantendo o dia, ou o último dia de um mês mais curto (`/mes/2026/1/31` › `/mes/2026/2/28`). Trocar de
visão mantém a data. Toda navegação da casca **empilha** no histórico; ir para o caminho atual não empilha.

**Faixa exibível (regra das pontas):** uma data da URL só vale se a tela inteira dela cabe no intervalo do
`DataCivil` (0001-01-01 a 9999-12-31). A tela de uma data usa também o mês anterior e o seguinte (a semana
que cruza o mês; as 6 semanas do minicalendário, que começam no domingo antes do dia 1 e acabam no máximo
no dia 14 do mês seguinte). Por isso **o primeiro e o último mês do intervalo ficam de fora**: valem as
datas de **0001-02-01 a 9999-11-30** (`ehDataExibivel` em `@/entities/visao`, a partir de `DATA_MINIMA` e
`DATA_MAXIMA` do `DataCivil`). Fora disso, a data é tratada como inválida e vai para hoje na mesma visão
(`/dia/1/1/1` e `/semana/9999/12/31` vão para hoje). As setas do minicalendário ficam desabilitadas quando o
mês seguinte (ou o anterior) sairia da faixa. O ‹ › do cabeçalho numa ponta (`/mes/1/2/1` ‹) leva a uma
data fora da faixa, e portanto a hoje, sem erro.

### Composição: onde cada fase encaixa (`routes/agenda/RotaAgenda.tsx`)

```tsx
<Casca visao={visao} data={data} hoje={dataDeHoje}
       menuUsuario={<MenuUsuario />}
       produtividade={/* fase 11: indicador do cabeçalho */}
       painelProdutividade={/* fase 11: painel abaixo do minicalendário */}
       aoCriar={/* fase 12: ação do botão Criar */}>
  {/* fases 09 e 10: o corpo da visão */}
</Casca>
```

- `hoje` é lido **uma vez por render**, na rota (`hoje()` de `@/shared/lib/data-civil`), e desce por prop.
  Quem precisar de "hoje" o recebe daí.
- **Área principal** (`features/casca/ui/_AreaPrincipal.tsx`): `<main>` (o painel em `--background`, raio
  `--raio-painel`) > `<section aria-label="Semana|Dia|Mês" data-visao>` > `<div role="table" aria-label="Colunas: …">` >
  `<div role="row">`, que leva primeiro a calha das horas (`w-calha`, `aria-hidden`; só no Dia e na Semana)
  e depois um `role="columnheader"` por coluna. Abaixo vem `<div class="min-h-0 flex-1 overflow-auto">{children}</div>`.
  - Dia e Semana: o nome acessível da coluna é a data por extenso ("terça-feira, 6 de outubro de 2026").
    A coluna de hoje leva `aria-current="date"`. O texto visível é "ter." (CSS `uppercase`) mais "6".
  - Mês: 7 colunas com o nome do dia da semana ("domingo"), texto "dom.".
  - A fase 09 é dona da grade e pode reestruturar. Se mudar esses nomes ou papéis, atualize o page object
    `AreaPrincipal` e `spec/e2e/area-principal.spec.ts` (não apague os cenários).
- **Espaços reservados:** `[data-espaco="produtividade"]` no cabeçalho, entre o título e o seletor de visão,
  e `[data-espaco="painel-produtividade"]` na barra lateral. O período da visão vem de
  `periodoDaVisao(visao, data)` (`@/entities/visao`).

### Sessão (`@/features/sessao`)

- `ProvedorSessao` envolve o `RouterProvider` (`app/App.tsx`). `useSessao()` devolve
  `{ estado, entrar, sair }`, e `estado.tipo` é `carregando`, `anonimo` (`saiu`) ou `autenticado`
  (`usuario: Usuario { id, nome, email }`).
- **Ponto único do 401 em uso:** o `RequisicaoService.fetch` lê o corpo de toda resposta 401 (num `clone()`).
  Se `codigo === "SessaoInvalidaException"`, avisa os ouvintes de `requisicaoService.aoPerderSessao(fn)`
  (devolve o cancelamento). O provedor muda para `anonimo`, e o `ExigeSessao` leva a
  `/login?volta=<pathname+search>`. O login recusado (`NaoAutorizadoException`) e o `GET /sessao`
  (`SemSessaoException`) **não** disparam. Rota nova protegida não precisa de nada: basta passar pelo
  `requisicaoService`.
- O `?volta=` só aceita caminho interno: começa com `/`, não com `//` nem `/login`, e não tem `\`.
- Erro do login, em texto (`role="alert"`): 401 dá "E-mail ou senha incorretos."; qualquer outra falha,
  "Não foi possível entrar. Tente de novo.".

### `DataCivil` do app (`@/shared/lib/data-civil`)

Tem a mesma semântica da API: string `AAAA-MM-DD` com marca, anos de 0001 a 9999, domingo = 0. A
aritmética roda sobre o número do dia (algoritmo "days from civil"), sem `Date`.

- Tipos: `DataCivil`, `PartesData = { ano, mes, dia }`. Limites: `DATA_MINIMA` (0001-01-01) e
  `DATA_MAXIMA` (9999-12-31).
- Criar e ler: `ehDataCivil(texto)`, `dataCivil(texto)` (lança `RangeError`), `dePartes({ano, mes, dia})`
  (`null` se não existe), `partesDe(data)`.
- Aritmética: `somarDias`, `somarMeses` (limita o dia ao fim do mês), `diasEntre(inicio, fim)` (positivo se
  `fim` é depois), `comparar` (-1/0/1), `diaDaSemana`, `inicioDaSemana` (domingo), `semanaDe(data)` (7
  dias), `primeiroDoMes`, `ultimoDoMes`, `mesmoMes(a, b)`, `ehBissexto`.
- `gradeDoMes(data, semanasMinimas = SEMANAS_MINIMAS_MES)`: `DataCivil[][]` com semanas de domingo a
  sábado, da semana do dia 1 até cobrir o último dia, com pelo menos 5 semanas (logo, 5 ou 6; o
  minicalendário pede 6).
- `hoje()`: a data civil pelo relógio e pelo fuso do navegador. É o único `new Date()` do app.
- Textos (`Intl` pt-BR, formatados em UTC a partir das partes): `mesEAno` "outubro de 2026", `mesAbreviado`
  "out.", `mesAbreviadoEAno` "out. de 2026", `diaMesEAno` "6 de outubro de 2026", `dataPorExtenso`
  "terça-feira, 6 de outubro de 2026", `diaDaSemanaAbreviado` "ter.", `diaDaSemanaPorExtenso`
  "terça-feira", `inicialDoDiaDaSemana` "T", `numeroDoDia` "6".

### Visão (`@/entities/visao`)

`Visao` (`"dia" | "semana" | "mes"`), `VISOES`, `VISAO_INICIAL` (`semana`), `ehVisao`;
`periodoDaVisao(visao, data)` devolve `{ inicio, fim }` (o dia; domingo a sábado; dia 1 ao último dia);
`deslocar(visao, data, passos)` (‹ = -1, › = +1); `contem(periodo, data)`;
`caminhoDaVisao(visao, data)` devolve `/semana/2026/10/6`; `dataDosSegmentos({ano, mes, dia})` devolve
`DataCivil | null` (`null` também fora da faixa exibível); `ehDataExibivel(data)`; `tituloDoPeriodo(visao, data)`.

**Formato do título:**

| Caso | Título |
|---|---|
| Dia | "6 de outubro de 2026" |
| Mês | "outubro de 2026" |
| Semana dentro de um mês | "outubro de 2026" |
| Semana entre dois meses | "set. – out. de 2026" (meia-risca com espaços) |
| Semana entre dois anos | "dez. de 2026 – jan. de 2027" |

### Tokens (`app/src/index.css`)

As variáveis cruas ficam em `:root` (tema claro) e em `@media (prefers-color-scheme: dark) { :root {…} }`.
O `@theme inline` as expõe como utilitários do Tailwind. A variante `dark:` do Tailwind também segue o
sistema. Os do shadcn (`background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`,
`accent`, `destructive`, `border`, `input`, `ring` e os `-foreground`) têm o uso de sempre; os da Agenda:

| Token | Utilitário | Claro / escuro | Uso |
|---|---|---|---|
| `--superficie` | `bg-superficie` | `#f8fafd` / `#1b1b1b` | fundo da casca: cabeçalho, barra lateral e `body` |
| `--background` | `bg-background` | `#ffffff` / `#131314` | o painel da área principal (e o cartão do login) |
| `--linha` | `border-linha` | `#dde3ea` / `#3c4043` | linhas da grade (cabeçalho das colunas) |
| `--sobreposicao` | `hover:bg-sobreposicao` | 8 % do texto | camada de hover dos botões de ícone, do Hoje e dos dias |
| `--hoje`, `--hoje-foreground` | `bg-hoje text-hoje-foreground` | `#0b57d0`/branco; `#a8c7fa`/`#062e6f` | círculo de hoje (colunas e minicalendário) |
| `--selecao`, `--selecao-foreground` | `bg-selecao` | `#c2e7ff`/`#001d35`; `#004a77`/`#c2e7ff` | o período exibido no minicalendário |
| `--criar`, `--criar-foreground` | `bg-criar` | `#ffffff` / `#37393b` | o botão Criar |
| `--primary` | `text-primary` | `#0b57d0` / `#a8c7fa` | ícone "Agenda", "+" do Criar, dia da semana de hoje, avatar |
| `--muted-foreground` | `text-muted-foreground` | `#444746` / `#c4c7c5` | texto secundário, dias de outro mês |
| `--sombra-criar`, `--sombra-popover` | `shadow-criar`, `shadow-popover` | | Criar; menus e cartões flutuantes |
| `--raio-painel` (1rem) | `rounded-painel` | | a área principal e o cartão do login |
| `--radius` (0.5rem) | `rounded-lg` etc. | | raios do shadcn |
| `--altura-cabecalho` (4rem) | `h-cabecalho` | | altura do cabeçalho |
| `--largura-barra` (16rem) | `w-barra` | | barra lateral; o bloco ≡ + "Agenda" tem a mesma largura |
| `--largura-calha` (4.5rem) | `w-calha` | | calha das horas no Dia e na Semana |

A fonte é `"Roboto Variable"` (`@fontsource-variable/roboto` 5.3.0), em `--font-sans`, aplicada no `body`.
A largura mínima é `style={{ minWidth: LARGURA_MINIMA_PX }}` na raiz da casca.

### Constantes (`app/src/shared/config/constantes.ts`)

Todas as do design §9 que o app usa, com os valores da API (só `ALTERACOES_GUARDADAS` ficou de fora),
mais duas só do app: `SEMANAS_MINIMAS_MES = 5` e `SEMANAS_MINICALENDARIO = 6`.

### Page objects e suporte (`app/spec/e2e/suporte/`)

- `relogio.ts`: `AGORA` (terça, 06/10/2026, 10:00 −03:00) e `fixarRelogio(page, quando = AGORA)`
  (`install` + `pauseAt`). As consequências estão documentadas no próprio arquivo.
- `sessao.ts`: `USUARIO_ATIVO` (`usuario.ativo@example.com` / `senha-correta`, "Usuario Ativo") e
  `entrar(page, caminho = "/")`, que abre o caminho sem sessão, entra pelo login (o `?volta=` devolve ao
  caminho) e devolve a `Casca`.
- `cor.ts`: `luminancia("rgb(r, g, b)")`, a luminância relativa (WCAG) de uma cor computada, para comparar
  temas sem escrever cor à mão.
- `PaginaLogin`: `email`, `senha`, `botaoEntrar`, `erro` (`role=alert`), `abrir()`, `entrar(email, senha)`.
- `Casca`: `raiz` (`data-testid="casca"`), `cabecalho`, `barraLateral`, `areaPrincipal`, `abrir(caminho)`
  (com sessão já aberta), `esperar()`, `esperarCaminho("/semana/2026/10/6")` (compara só o `pathname`) e
  `lerFundo()`, que devolve `{ fundo, token, sistemaEscuro }`.
- `Cabecalho` (landmark `banner`): `menuPrincipal` ("Menu principal", com `aria-expanded`), `hoje`,
  `anterior` / `proximo` (por regex; os nomes são "Semana anterior", "Próxima semana", "Dia anterior",
  "Próximo dia", "Mês anterior", "Próximo mês"), `titulo` (h1), `seletorVisao` ("Visão: Semana", texto
  "Semana"), `avatar` ("Conta: Nome (email)", texto = inicial), `escolherVisao("Dia"|"Semana"|"Mês")` (já
  confere que o menu fechou), `sair()`.
- `BarraLateral` (`complementary` "Barra lateral"): `regiao`, `criar`, `miniCalendario`.
- `MiniCalendario` (região "Minicalendário"): `grade` (`role=grid`, com o nome "outubro de 2026"),
  `mesAnterior`, `proximoMes`, `dia("sexta-feira, 20 de novembro de 2026")`, `diasDoPeriodo` (gridcells
  `selected`) e `hoje` (`[aria-current=date]`).
- `AreaPrincipal`: `main`, `visao("Semana")` (região), `colunas`, `coluna(nome)`, `colunaDeHoje`.

**Como escrever um spec:**

```ts
test.beforeEach(async ({ page }) => { await fixarRelogio(page); });
test("...", async ({ page }) => {
  const casca = await entrar(page, "/semana/2026/10/6");
  await casca.cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/13");
});
```

**Relógio:** chame `fixarRelogio` antes do primeiro `goto`. Para andar o tempo, `await page.clock.runFor(ms)`.
Para mudar de dia, `await page.clock.pauseAt(new Date("…-03:00"))` seguido de `await page.reload()`.
Medido nesta fase, com o relógio pausado:
- os menus do Radix **animam** (computado `animation-name: enter`, `0.1s`; ao fechar, `exit`, `0.1s`) e
  **somem normalmente**: o `exit` termina e o menu desmonta em ~280 ms reais, sem `runFor`. A animação CSS
  não passa pelo relógio falso;
- o **clique fora** de um menu aberto não fecha nada (o menu continuou aberto). Depois de
  `page.clock.runFor(1)`, o mesmo clique fechou. O Esc e escolher um item fecham sem `runFor`.

## TDD (etapa vermelha por comportamento)

- Login certo, login errado, raiz e "Sair": todos vermelhos com `waiting for getByLabel('E-mail')` (não havia
  `/login`).
- Rota protegida volta depois de entrar: vermelho em `toHaveURL`, recebendo `/mes/2026/12/25` (sem
  redirecionamento). Mutação: com `destinoDepoisDeEntrar` devolvendo sempre `/`, falhou recebendo
  `/semana/2026/10/6`.
- Sair encerra a sessão: mutação sem a chamada ao `POST /logout`, e o `goto` seguinte ficou em
  `/semana/2026/10/6`.
- ‹ › e Hoje nas três visões, dia 31 no Mês e troca de visão: vermelhos esperando o botão
  `/^(Dia|Semana|Mês) anterior$/` e o `/^Visão:/`.
- Semana entre dois anos: passou de primeira, porque o título já existia na iteração da sessão. Mutação: sem
  o ano no início, recebeu "dez. – jan. de 2027".
- Data inválida leva a hoje: passou de primeira, porque a rota já existia. Mutação: data inválida indo para
  `/`, recebeu `/semana/2026/10/6`.
- Voltar e avançar: vermelho na falta do botão. Mutação: `navigate(…, { replace: true })`, recebeu
  `about:blank` no voltar.
- ≡ recolhe, Criar, minicalendário (setas, clique, destaques): vermelhos sem o `complementary` "Barra
  lateral". Mutação no destaque: só o dia da data, recebeu 1 em vez de 7.
- Colunas da área principal: vermelhas sem a região "Semana"/"Dia"/"Mês". Mutação: sem `aria-current`,
  recebeu 0 em vez de 1.
- Tema: vermelho com o escuro igual ao claro (`not "rgb(248, 250, 253)"`). Ficou verde com o bloco
  `prefers-color-scheme: dark`.
- 401 em uso: nenhuma tela desta fase faz requisição protegida, então verifiquei com um spec **avulso,
  removido depois**. Ele entra, limpa os cookies e chama `POST /usuarios` (protegida) pelo próprio
  `requisicaoService` do app, importado via `/src/shared/api/index.ts` do Vite. Resultado: 401, `/login`
  com `volta=/mes/2026/11/20` e retorno à rota depois de entrar. Mutação: sem o aviso no `fetch`, ficou em
  `/mes/2026/11/20`. Ver Pendente.

Ajustes da revisão:
- Tema com os temas trocados: com o `@media (prefers-color-scheme: dark)` invertido de propósito para
  `light`, os dois cenários de `tema.spec.ts` falharam só na asserção nova da luminância (escuro 0,954 contra
  claro 0,011, esperado menor). Restaurado, ficou verde.
- Datas nas pontas (`/dia/1/1/1`, `/semana/9999/12/31`): vermelho com `RangeError: Data fora do intervalo
  0001 a 9999` na tela de erro do React Router (o h1 não apareceu).
- Setas do minicalendário nas pontas (`/mes/1/2/1`, `/mes/9999/11/30`): vermelho em `toBeDisabled`
  (Received: enabled). Clicar nelas derrubava a tela do mesmo jeito.
- Guarda do `?volta=`: os cenários passaram de primeira (a guarda já existia). Mutação: com
  `destinoDepoisDeEntrar` devolvendo `volta` sem conferir, `//exemplo.com` caiu na tela de erro do React
  Router ("External navigation is not allowed") e ficou em `/login?volta=%2F%2Fexemplo.com`, e
  `/login?volta=/mes/2026/12/25` seguiu até `/mes/2026/12/25`. Restaurada, ficou verde. Um `?volta=/login`
  puro **não** prova a guarda: sem ela, `/login` com sessão já redireciona para `/`. Por isso o cenário usa
  uma rota aninhada no `/login`.

## Decisões que tomei

- **Seletor de visão como menu** (`DropdownMenu`, com `menuitemradio`), como o botão "Semana ▾" do Google,
  e não `ToggleGroup`.
- **A rota guardada vai em `?volta=`** (sobrevive ao reload). O "Sair" vai a `/login` sem `volta`
  (`estado.saiu`).
- **O 401 em uso é reconhecido pelo `codigo`** `SessaoInvalidaException`, como a API pretende (comentários de
  `SemSessaoException`/`SessaoInvalidaException`), e não por "qualquer 401", porque o login recusado também
  responde 401.
- **Camadas:** `entities/visao` (visão, período, rota, título), porque as fases 09, 10 e 11 também precisam
  disso e uma feature não importa outra. A `features/casca` não conhece a sessão: o avatar e os espaços
  entram por prop, compostos na rota (regra 2 da skill FSD).
- **Minicalendário:** sempre 6 semanas, para não mudar de altura. Ele é remontado com `key={data}` e volta
  ao mês da data a cada navegação, como no Google. No Mês, o "período exibido" destacado são todos os dias
  do mês.
- **"Sair" com falha de rede** vai ao login do mesmo jeito (`finally`), mas a promessa relançada fica sem
  tratamento (ver Pendente).
- **Arquivos privados com `_`:** todo arquivo de `features/casca/ui/` fora do `index.ts` tem o prefixo,
  inclusive `_textosDaVisao.ts` e `_useIrPara.ts`, que a revisão não listou mas seguem a mesma regra da
  skill FSD. O nome dos componentes não muda (`_AreaPrincipal.tsx` exporta `AreaPrincipal`).
- **Regra das pontas:** a mais simples que garante a tela inteira dentro do intervalo é tirar o primeiro e
  o último mês dele (ver "Faixa exibível" em Rotas). Ela também vale para as setas do minicalendário, que
  podiam derrubar a tela a partir de uma data válida.
- **Textos de data:** `Date` só dentro de `formatacao.ts` (instante UTC formatado em UTC) e em `hoje()`.
- **`DataCivil` sobre inteiros**, sem `Date.UTC`, seguindo a lição da fase 01 (D).
- **shadcn:** adicionei `button`, `dropdown-menu`, `input`, `field`, `avatar` (com `label` e `separator`) em
  `shared/shadcn/`. Corrigi o vendorizado (ver Surpresas) e importei `shadcn/tailwind.css`, que define as
  variantes `data-open:`/`data-closed:` usadas nos menus.
- O Criar é um `<button>` próprio (`_BotaoCriar.tsx`) com tokens, e não o `Button` do shadcn com cores
  sobrescritas.

## Ajustes da revisão

1. `tema.spec.ts`: além de "fundo = token em vigor" e "temas diferentes", o fundo escuro tem luminância
   menor que o claro (`suporte/cor.ts`), sem cor escrita à mão.
2. `fumaca.spec.ts` chama `fixarRelogio` antes do `goto`.
3. Datas da URL fora da faixa exibível (0001-02-01 a 9999-11-30) vão para hoje na mesma visão, e as setas
   do minicalendário param nos meses que ainda cabem. Dois cenários novos em `navegacao.spec.ts`.
4. A guarda do `?volta=` ganhou dois cenários em `sessao.spec.ts` (`//exemplo.com` e
   `/login?volta=/mes/2026/12/25`), e os dois levam à semana de hoje.
5. Os arquivos privados de `features/casca/ui/` ganharam o prefixo `_` (`_AreaPrincipal`, `_BarraLateral`,
   `_Cabecalho`, `_CabecalhoColunas`, `_MiniCalendario`, `_NavegacaoPeriodo`, `_SeletorVisao`,
   `_textosDaVisao`, `_useIrPara`). O comportamento não mudou.

## Arquivos fora do "Você possui"

- `app/index.html`: `lang="en"` passou a `pt-BR` e `<title>app</title>` a `Agenda`.
- `app/spec/e2e/fumaca.spec.ts` (**desvio**): o spec do template esperava o título "Front-end inicializado"
  em `/`, e o contrato troca a raiz pela semana de hoje. Mantive o arquivo e o nome do teste, e agora ele
  confere que o app sobe e mostra o login na raiz sem sessão, com `fixarRelogio` antes do `goto` como todo
  spec. Nenhum teste foi apagado.
- `app/src/routes/inicio/Inicio.tsx` foi removido (`git rm`, já no índice). Era a página do template, sem
  uso.

## Pendente

- **E2E do 401 em uso, no produto:** a fase 09 é a primeira a fazer requisição protegida (`GET /ocorrencias`) e
  deve ter o cenário:
  `entrar(page, "/semana/2026/10/6")` → `page.context().clearCookies()` → `cabecalho.proximo.click()` →
  URL `/login` com `volta=/semana/2026/10/13` → entrar → `esperarCaminho("/semana/2026/10/13")`.
- `spec/prints/inicio.prints.ts` (fora do plano) ficou como estava. Sem sessão, a raiz mostra o login, que
  tem um h1, então ele ainda roda.
- `@fontsource-variable/geist` continua no `package.json`, sem uso (veio do template).
- **Decididas pelo subcoordenador, sem mexer aqui:** o `sair()` relança o erro quando a rede falha, e isso
  vira promessa rejeitada sem tratamento no `onSelect` do menu; o E2E permanente do 401 em uso entra no
  contrato 09; `SEMANAS_MINIMAS_MES` e `SEMANAS_MINICALENDARIO` entram no design §9.

## Números

- E2E: 28 specs em ~47 s; `--repeat-each=3`, 85/85 em 2,1 min. Os specs levam de 0,8 a 2 s cada.
- Build (`vite build`, só para conferir os utilitários): CSS de 71,3 kB (13,4 kB gzip), JS de 461 kB
  (147 kB gzip).
- A **primeira** execução depois de instalar dependências levou ~13 s no primeiro `goto` (o Vite otimizando
  `radix-ui`/`lucide`). Com `--timeout=10000`, isso estoura; com o padrão de 30 s, passa.

## Surpresas

- **O shadcn CLI 4.21 ignora o alias `utils`** do `components.json`: ele importou `cn` do pacote npm `cn`
  e o instalou. Troquei os imports para `@/shared/lib/tailwind` e removi o pacote. Quem rodar `shadcn add`
  depois precisa repetir isso.
- O vendorizado reprovou no projeto: o `DropdownMenuCheckboxItem` quebra com `exactOptionalPropertyTypes`
  (tirei o `checked` desestruturado, que agora vai pelo spread), e o `field.tsx` tem `==` (o `eqeqeq`
  reprova; virou `===`). Ficaram dois avisos de lint do vendorizado (`button.tsx` exporta `buttonVariants`;
  `field.tsx` usa índice como `key`).
- As variantes `data-open:` dos componentes novos só funcionam com `@import "shadcn/tailwind.css"`.
- O atributo `hidden` com a classe `flex` funciona porque o preflight do Tailwind v4 põe `display: none
  !important` em `[hidden]`.
- **O contrato não listou** o que diz a forma da sessão. Li `api/src/rotas/registrarRotas.ts`,
  `AutenticacaoControlador`, `GestorAutenticacao`, `Autenticacao.ts`, as exceções de sessão e
  `api/sql/teste/005-usuarios-login.sql` para saber `POST /login`, `GET /sessao`, `POST /logout`, os
  códigos de 401 e o usuário de teste.
