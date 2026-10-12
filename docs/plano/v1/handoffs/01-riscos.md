# Handoff 01: Riscos técnicos

Estado: **completa**. Os quatro experimentos têm veredito com números. O app voltou ao estado da fase 00
(`package.json`, `pnpm-lock.yaml` e `router.tsx` iguais ao HEAD, sem `@dnd-kit` no `node_modules`, sem rota de
spike), e os cinco comandos de verificação passam: api `check:static` (0 findings) e `test` (111 em 9
arquivos); app `typecheck`, `lint` e `test:e2e` (2).

## O que ficou pronto

Os quatro riscos foram medidos. O arraste com Pointer Events próprios passa exatamente os mesmos testes que o
dnd-kit, sem dependência. O padrão de relógio (`install` + `pauseAt` antes do `goto`) fixa "hoje", a linha e
o aviso de 8 s, e convive com o arraste e com o Popover do Radix. A comparação de prints tem agora um
procedimento e uma ferramenta de pixel exato. E 3660 dias cabem folgados, **desde que** o motor itere sobre
inteiros. O código fica em `spikes/` só como referência, fora de build e de lint.

## Vereditos

### A. Arrastar e soltar: **Pointer Events próprios**

**Números.** Os dois jeitos passam os 6 cenários (grade → grade com dia e hora exatos, encaixe de 15 min,
grade → faixa, faixa → grade, mês, clique × arraste, 20 arrastes seguidos), cada um com relógio real e com
relógio pausado. São 24 testes por execução e 112 arrastes de verdade (`page.mouse`, 10 passos). Rodei o
arquivo inteiro 5 vezes sem falha depois dos ajustes (1 + `--repeat-each=3` + 1 final), o que dá mais de 560
arrastes, mais 20 repetições do teste de clique. Leva ~1 s por teste.

**Por que não o dnd-kit:**
- Custo: `@dnd-kit/core` 6.3.1, que puxa `utilities` e `accessibility`, pesa **42,6 kB minificado e 13,9 kB
  gzip** (iife com `react` externo, medido com o Vite). A implementação própria tem ~150 linhas.
- O `delta` do `onDragEnd` **soma a rolagem**. Na faixa → grade, deu 583 px contra 247 px reais. A diferença,
  336 px, é o `scrollTop` da grade (7 h × 48 px), e a hora saía 7 h errada (18:30 em vez de 11:30). Para
  acertar, o código com dnd-kit precisa rastrear o ponteiro por conta própria. Sobra dele só a detecção do
  alvo, que o `elementFromPoint` faz em uma linha.
- O bloco arrastado é cortado pelo `overflow` da grade, então o dnd-kit exige `DragOverlay`. O `autoScroll`
  padrão (limiar de 20 % da borda) mudaria a hora de destino, e por isso desliguei. Ele usa `setInterval`,
  que o relógio pausado congelaria (isso eu **não medi**).
- O que o dnd-kit dá de graça (sensor de teclado, região `aria-live`) o design não pede. Ele suprime o clique
  depois do arraste sozinho; a versão própria faz isso com um `ref` (abaixo).

**Limiar clique × arraste: 5 px** (distância euclidiana desde o `pointerdown`). Provado nos dois jeitos: 4 px
continua sendo clique e abre os detalhes; 6 px vira arraste e não abre nada. Proposta: constante
`LIMIAR_ARRASTE_PX = 5` no §9 (só no app).

**Como a implementação própria funciona** (`spikes/app/src/routes/__spike/arraste/Ponteiro.tsx`):
- No `pointerdown` do bloco (só `button === 0`), guarda a origem, o deslocamento da pega e o tamanho, e liga
  `pointermove` e `pointerup` na `window`. O arraste só começa depois do limiar.
- Durante o arraste aparece um fantasma `position: fixed` num portal em `document.body`, com
  `pointer-events: none`, que segue o ponteiro mantendo a pega. O original fica com opacidade 0,4.
- No `pointerup`, o alvo é `document.elementFromPoint(x, y)?.closest("[data-alvo]")`. As zonas levam
  `data-alvo="grade:AAAA-MM-DD"`, `faixa:…` ou `mes:…`.
- Para suprimir o clique depois de um arraste, um `ref` vira `true` no fim do arraste. O `onClick` do bloco o
  consome e o `pointerdown` seguinte o zera. **Não use `setTimeout`** para isso: com o relógio pausado ele não
  dispara e engole o próximo clique de verdade.
- Hooks precisam começar com `use` (o `react-hooks/rules-of-hooks` reprovou `usarContexto`). Use
  `useContextoPonteiro`, por exemplo.

**Hora de destino (§5.8), em `modelo.ts`:**
- **grade → grade:** `minutos = original + round(ΔY / pxPorPasso) × 15`, onde `ΔY` é o deslocamento real do
  ponteiro e `pxPorPasso = alturaHora × 15 / 60` (12 px com hora de 48 px). O bloco anda com a pega, como no
  Google. Soltar a 14:22 encaixa em 14:15; a 14:23, em 14:30 (testado).
- **faixa → grade:** `minutos = floor((Y − topo da coluna) / pxPorPasso) × 15`, o slot sob o ponteiro.
- O resultado fica limitado a `[00:00, 23:45]`. Na **faixa** a hora vira `null`; no **mês** a data muda e a
  hora fica.

> **Nota do subcoordenador, depois da revisão:** a fórmula grade → grade acima é relativa e só foi testada
> com horas alinhadas e sem rolagem durante o arraste. Ela erra quando a grade rola no meio do arraste (o
> fantasma fica sobre 11:00 e a fórmula dá 10:00) e não encaixa uma hora fora da grade (10:07 + 4 passos dá
> 11:07). A fase 14 usa o trecho sob o topo do fantasma, medido no `pointerup`; vale o contrato 14.

**Helper de teste** (pronto para `app/spec/e2e/support/arrastar.ts` ou onde a fase 08 puser os page objects):

```ts
import type { Locator, Page } from "@playwright/test";

/** Um elemento (centro) ou um ponto relativo ao canto superior esquerdo dele. */
export type PontoDeArraste =
  | Locator
  | { locator: Locator; posicao: { x: number; y: number } };

type OpcoesArraste = {
  /** Movimentos intermediarios entre origem e destino (padrao 10). */
  passos?: number;
};

async function resolver(
  page: Page,
  ponto: PontoDeArraste,
): Promise<{ x: number; y: number }> {
  const locator = "posicao" in ponto ? ponto.locator : ponto;
  await locator.waitFor({ state: "visible" });
  const caixa = await locator.boundingBox();
  if (caixa === null) {
    throw new Error(`arrastar: sem caixa para ${locator.toString()}`);
  }
  const relativo =
    "posicao" in ponto
      ? ponto.posicao
      : { x: caixa.width / 2, y: caixa.height / 2 };
  const x = caixa.x + relativo.x;
  const y = caixa.y + relativo.y;
  const janela = page.viewportSize();
  if (janela && (x < 0 || y < 0 || x >= janela.width || y >= janela.height)) {
    throw new Error(
      `arrastar: ponto (${x}, ${y}) fora da janela; role a grade antes. ${locator.toString()}`,
    );
  }
  const acerta = await locator.evaluate(
    (el, p) => el.contains(document.elementFromPoint(p.x, p.y)),
    { x, y },
  );
  if (!acerta) {
    throw new Error(
      `arrastar: o ponto (${x}, ${y}) cai em outro elemento que cobre ${locator.toString()}`,
    );
  }
  return { x, y };
}

/**
 * Arrasta com o mouse real do Playwright: desce na origem, anda ate o destino
 * em `passos` movimentos (cruzando o limiar de arraste no caminho) e solta.
 * Os dois pontos sao medidos antes do mouse descer.
 */
export async function arrastar(
  page: Page,
  origem: PontoDeArraste,
  destino: PontoDeArraste,
  opcoes: OpcoesArraste = {},
): Promise<void> {
  const de = await resolver(page, origem);
  const para = await resolver(page, destino);
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(para.x, para.y, { steps: opcoes.passos ?? 10 });
  await page.mouse.up();
}
```

**Como usar** (page object da grade). Agarre o bloco 4 px abaixo do topo, com
`{ locator: bloco, posicao: { x: 20, y: 4 } }`. O destino é um ponto da coluna do dia:
`{ locator: coluna, posicao: { x: 20, y: minutos / 1440 × alturaDaColuna + 4 } }`, com a altura tirada do
`boundingBox()` da coluna, nunca de constante no spec. Com a pega e o destino no mesmo +4 px, o `ΔY` é
múltiplo exato do passo. Para a faixa ou para a célula do mês, basta passar o `Locator` (vai ao centro).
Assert pelo nome acessível: `toHaveAccessibleName("Tarefa A, 2026-10-08 14:15")`.

**Sem `waitForTimeout`** (exigência da fase 14). Para provar que o arraste não abriu os detalhes, basta
`await expect(detalhes).toHaveCount(0)` logo depois do assert de posição. O clique é evento discreto: o React
aplica o estado antes de o `mouse.up` do Playwright voltar. Prova: tirei o `ref` de supressão e o teste
falhou nessa linha, sem espera nenhuma.

**Armadilhas medidas:**
- Bloco sobre bloco: a pega caiu no bloco de cima e arrastou a tarefa errada, em silêncio. Por isso o helper
  faz *hit-test* e lança erro.
- Ponto fora da janela: o helper lança erro e manda rolar antes. Com a grade rolada para 07:00 em 1440 × 900,
  os alvos de 08:00 a 18:00 ficaram visíveis.

### B. Relógio fixo: **`install` + `pauseAt` antes do `goto`**, base **terça, 06/10/2026, 10:00 (−03:00)**

```ts
export const AGORA = new Date("2026-10-06T10:00:00-03:00");

export async function fixarRelogio(page: Page, quando: Date = AGORA): Promise<void> {
  await page.clock.install({ time: quando });
  await page.clock.pauseAt(quando);
}
// no spec: await fixarRelogio(page); await page.goto("/...");
```

**Números** (fuso `America/Sao_Paulo`, `locale` pt-BR):
- `new Date()` na página dá `2026-10-06T13:00:00.000Z` exato, e "hoje" sai `2026-10-06`, com 600 minutos.
- Às 23:30 locais (`2026-10-07T02:30Z`), "hoje" é `2026-10-06` e os minutos são 1410. Para provar que não é o
  relógio real, a mesma conta com `2027-01-15T02:30Z` dá `2027-01-14`.
- Linha da hora atual (`setInterval` de 60 s): parada em 600; `runFor(60_000)` leva a 601. Esperar 1,5 s
  reais não move nada.
- Temporizador de 8 s: depois de `runFor(7999)` o aviso continua visível; depois de mais `runFor(1)`, some.
- O relógio sobrevive ao `reload`: `pauseAt(new Date("2026-10-07T08:00:00-03:00"))` seguido de
  `page.reload()` mostra `2026-10-07` e 480 minutos. É assim que a jornada da fase 16 "avança para segunda".
- Os 24 testes de arraste passam com o relógio pausado, inclusive o Popover do Radix abrindo no clique e
  fechando no Esc.

**Alternativas descartadas:**
- `install` depois do `goto` não alcança o que a página já calculou: "hoje" fica com a data real.
- `setFixedTime` fixa o `Date`, mas os timers continuam reais. O `runFor` não dá erro e a linha não anda
  nunca, então não serve para a linha nem para o aviso.
- `install` sem pausa: o tempo falso corre junto com o real. `runFor(7000)` mais `runFor(1000)` funciona,
  mas não dá para afirmar o "não antes" de forma determinística.

**Consequência:** com o relógio pausado, nada que dependa de `setTimeout`, `setInterval` ou
`requestAnimationFrame` acontece sem `runFor`. Isso vale para o app e para as bibliotecas (por exemplo, o
`FocusScope` do Radix devolve o foco com `setTimeout(0)`, e há atrasos de tooltip). Spec que espere um desses
efeitos chama `await page.clock.runFor(n)`. Animação CSS não passa por esse relógio, mas isso **não verifiquei**.

> **Nota do subcoordenador, depois da revisão:** o Radix registra o listener de clique fora com
> `setTimeout(0)`. Com o relógio pausado, clicar fora de um popover ou diálogo aberto não o fecha até um
> `runFor`; o Esc fecha. O revisor reproduziu o mecanismo num script avulso, não no Radix em si. Entrou nos
> contratos 08, 10 e 12.

### C. Prints e comparação

> **Descartado depois da fase, a pedido do usuário (06/10/2026):** a comparação de prints saiu do plano
> (ver `decisoes.md`). Esta seção fica só como registro, e nenhuma fase segue o procedimento abaixo. O que
> continua valendo é a prova de que o tema chega à página, que virou E2E no contrato 08.

**`pnpm -C app prints`** rodou e gerou `inicio-dark.png` e `inicio-light.png` em 1280 × 720 (o
`Desktop Chrome`), 12 776 bytes cada, **com o mesmo sha256** (`54df1edd…`). A página do template não tem
tema; o `colorScheme` chega, sim. No cartão de teste do spike (classes `dark:` do Tailwind),
`matchMedia("(prefers-color-scheme: dark)").matches` deu `true` no escuro e `false` no claro. O fundo saiu
`#171717` no escuro e `#ffffff` no claro (lidos por pixel), e os PNG diferem.

**Como cada fase de tela prova que o tema chegou** (resolve a pendência da 00): o spec de prints faz duas
afirmações antes do `screenshot`:
1. `expect(await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(tema === "escuro")`;
2. a cor computada do fundo da casca (`getComputedStyle(...).backgroundColor`) é a do token daquele tema.

Um print escuro idêntico ao claro passa a reprovar o spec, e não fica só no olho do agente.

**Viewport 1440 × 900**, `deviceScaleFactor` 1. Tamanhos: cartão de teste com 17,3 KiB no escuro e 17,6 KiB
no claro; página inicial com 14,1 KiB; a janela inteira em 2x com 55,7 KiB; um recorte de seção em 2x com
6,6 KiB. É barato, então gere à vontade.

**O que o agente enxerga** (teste cego, semente 7: estimei pelo PNG e só depois li a verdade):

| Medida | Resultado a olho, em 1440 × 900 a 1x |
|---|---|
| Cor (6 amostras) | erro de **até 8 por canal**, em geral de 1 a 4. **Não** acerta a cor exata. |
| Diferença de cinza entre metades (0, 2, 4, 8, 16) | separou 0, 2 e 16; **trocou 4 com 8** |
| Vãos de 8, 9, 10, 12 e 16 px | todos exatos |
| Alturas de 40, 41, 42, 44 e 48 px | todas exatas |
| Fontes de 12, 13, 14, 16 e 20 px | todas exatas |

A ressalva: são formas isoladas sobre fundo liso e uma amostra só. Numa tela densa, 1 ou 2 px a olho não é
confiável. Texto sai com antialiasing de subpixel (franjas coloridas), então **cor se lê em preenchimento,
nunca em texto**.

**Ferramenta:** `node spikes/prints/pixel.mjs`, sem dependência (decodifica PNG com `zlib`). Lê a cor exata de
um pixel, os trechos de cor ao longo de uma linha ou coluna (o que dá medidas exatas) e faz recortes ampliados
para o `Read`. Validada contra a verdade: `#020ffa` exato, vão de 16 px e altura de 48 px exatos.

**Procedimento para as fases 08 a 16:**
1. **Spec:** `app/spec/prints/<fase>-<tela>.prints.ts`, com `fixarRelogio` (B), a massa fixa, viewport
   1440 × 900 e `colorScheme` por `test.use`, mais as duas afirmações de tema acima.
2. **Nome:** `app/prints/<fase>-<tela>-<tema>.png`, com tema `escuro` ou `claro` (as palavras das
   referências). Exemplo: `09-semana-escuro.png`. Recortes de popover via `locator.screenshot()`:
   `12-detalhes-escuro.png`.
3. **Escala da referência:** antes de comparar, descubra a escala das referências. O README pede tela de
   1440 px ou mais com zoom de 100 %, mas não fixa a escala do Windows. Meça um elemento de tamanho
   conhecido; a hora da grade do Google tem 48 px de CSS. Se for 60 px, a escala é 1,25. A fase 08 registra
   esse número e converte tudo para px de CSS.
4. **Comparar:**
   1. Estrutura, a olho, com o `Read` nos dois PNG.
   2. **Números com o `pixel.mjs`**, nos dois PNG e nos mesmos pontos: cores de fundo, bloco, linha da hora
      e cabeçalho; altura da hora, do bloco e da faixa; vãos e raios.
   3. Detalhe fino com `recortar … 3` dos dois lados.
5. **Handoff:** a lista dos prints gerados; uma tabela com medida, referência (px de CSS), app e se bate; as
   diferenças aceitas, com motivo. "Sem marca do Google" é esperada, e as outras pedem motivo.

### D. Custo da expansão: **`PERIODO_MAXIMO_DIAS` fica em 3660**, com uma condição

Script: `node spikes/expansao/medir.mts [dias]`, Node 24.4.1, que importa o `DataCivil` real da API. As
séries vêm de uma semente fixa e começam até 365 dias antes do período. O término é "nunca" em 60 % delas,
"em data" em 20 % e "após N" em 20 %, e cada série tem 20 exceções. Mediana de 7 rodadas, depois de 2 de
aquecimento. As variantes concordam ocorrência a ocorrência (`V1 == V2 true`).

| 3660 dias | V1: por série, dia a dia, com `DataCivil` (strings) | V2: dia a dia, sobre uma tabela de dias inteiros pré-calculada | V3: como V2, só somando pesos |
|---|---|---|---|
| 300 séries (100 diárias, 100 semanais, 100 mensais), 263 021 ocorrências | **5286 ms** (4493 ms na 2ª rodada) | **79 ms** (72 ms) | 60 ms |
| 900 séries (300 de cada), 747 720 ocorrências | 15 163 ms | 215 ms | 138 ms |
| 300 diárias, 515 381 ocorrências | 3847 ms | 101 ms | 73 ms |
| 42 dias, 300 séries (mês) | 149 ms | 3 ms | 4 ms |

O JSON de todas as ocorrências de 3660 dias pesa 16 MB com 300 séries e 45,6 MB com 900.

**Veredito.** 3660 dias cabem com folga (79 ms contra o alvo de 300 ms) **se** o laço do motor rodar sobre
número de dia inteiro. Com uma chamada de `DataCivil` (parse por regex mais `Date.UTC`) por dia, até a
expansão ingênua fica 60 vezes mais lenta e estoura o alvo. *(Nota do subcoordenador: o V1 faz de 4 a 6
chamadas por dia de cada série, não uma. Na máquina do revisor, os tempos saíram cerca de 3 vezes menores,
na mesma proporção: V1 1540 ms, V2 28 ms, V3 19 ms com 300 séries.)* Mesmo num mês (42 dias), essa versão leva
149 ms, porque anda desde o início de cada série. Outras consequências:
- a produtividade **soma** e não materializa ocorrências nem as serializa;
- a listagem de tarefas só é pedida para a janela da visão (no máximo 42 dias).

## Emendas propostas aos contratos

> **Nota do subcoordenador:** aplicadas depois da revisão, com correções nas da 03 (o teste de custo com
> ~300 regras, não uma; a aritmética de dia inteiro dentro do `DataCivil`, que passa a ser da 03 também) e
> na da 14 (hora de destino pelo topo do fantasma), e com acréscimos à 08 (viewport 1440 × 900), 10, 11 e
> 12 (relógio pausado). Vale o texto dos contratos; o abaixo fica como registro.

**Fase 03 (motor):**
- O critério "nenhum `Date` local: só o `DataCivil`" continua, mas o laço da expansão itera **inteiros**. Há
  dois caminhos: exportar do `DataCivil` `paraDiaAbsoluto` e `deDiaAbsoluto` (hoje privadas), ou um
  `diaAbsoluto(data)`/`deDia(n)` público. O `DataCivil` fica só nas bordas.
- Comece a iteração no início do período quando o término não for "após N" (alinhando o intervalo pela
  aritmética). Com "após N", conte desde o início, com N ≤ 999.
- Custo (tarefa 11): uma diária sem término em 3660 dias, abaixo de **300 ms**. Medido: ~0,3 ms por série
  diária no V2.

**Fase 06:** `GET /produtividade` com 3660 dias e 300 séries abaixo de **300 ms** no handler. A soma é
agregada, sem lista de ocorrências.

**Fase 08 (casca):**
- Crie o `fixarRelogio`/`AGORA` (B) como suporte de spec, com todo spec chamando antes do `goto`.
- ~~Crie as duas afirmações de tema no spec de prints, o viewport 1440 × 900 e o nome
  `<fase>-<tela>-<tema>.png`.~~ *(Descartada com os prints. A afirmação de tema já está no contrato 08,
  como E2E.)*
- ~~Meça e registre a escala das referências (C, passo 3).~~ *(Descartada com os prints.)*
- ~~O `pixel.mjs` pode ir para `app/scripts/` ou ficar em `spikes/prints/`, e quem o usa cita o caminho.~~
  *(Descartada com os prints: ele fica em `spikes/prints/`.)*

**Fase 09 (Dia e Semana):**
- "Relógio fixo em 06/10/2026": use `fixarRelogio(page)`, ou seja, `install` + `pauseAt` às 10:00 antes do
  `goto`.
- A linha anda com `await page.clock.runFor(60_000)`. A atualização da linha é um `setInterval` de 60 s;
  nada de `requestAnimationFrame` contínuo, que congela com o relógio pausado.
- A rolagem inicial é calculada no carregamento com o relógio falso (10:00).
- ~~Prints conforme o procedimento C.~~ *(Descartada com os prints.)*
- As colunas de dia e a faixa já devem expor o que o arraste da 14 vai usar: um alvo por coluna de dia e por
  célula da faixa, com nome acessível, e a altura da hora vinda de uma constante ou token de CSS.

**Fase 14 (arrastar):**
- **Abordagem: Pointer Events próprios, sem biblioteca.** Tire "`app/package.json` (se a 01 escolheu
  biblioteca)" de "Você possui".
- `LIMIAR_ARRASTE_PX = 5` em `app/src/shared/config/constantes.ts`. As fórmulas de hora são as de A.
- Supressão do clique por `ref`, nunca por `setTimeout`.
- Helper: o `arrastar` acima, com *hit-test*.
- "Esc durante o arraste cancela" não foi provado no spike. Implemente com `keydown` na `window` durante o
  arraste e teste com `page.keyboard.press("Escape")` antes do `mouse.up`.
- Rolagem automática durante o arraste ficou fora do spike. Se for implementada, use `runFor` com o relógio
  pausado e mantenha os alvos dos testes visíveis.
- "Nenhum `waitForTimeout`" é possível: use `toHaveCount(0)` logo depois do assert de posição.

**Fase 16 (entrega):**
- "Relógio começando no domingo, 04/10/2026, 08:00": `fixarRelogio(page, new Date("2026-10-04T08:00:00-03:00"))`.
- "Avançar para segunda e recarregar": `pauseAt(new Date("2026-10-05T08:00:00-03:00"))` mais `reload()`.
  Provado que o relógio falso sobrevive ao reload.
- O aviso de desfazer fica na tela até um `runFor(8000)`. Para desfazer, basta clicar, sem espera.
- ~~Conferência visual final pelo procedimento C.~~ *(Descartada com os prints.)*

**Design §9:**
- Acrescentar `LIMIAR_ARRASTE_PX` = 5 (§5.8, só no app).
- Em `PERIODO_MAXIMO_DIAS`, trocar "a fase 01 mede o custo" por "medido na fase 01: 79 ms com 300 séries em
  laço de inteiros".

## TDD (etapa vermelha)

A fase é experimental e não tem código de produto. Escrevi a página de spike antes dos specs, então a etapa
vermelha de cada comportamento foi provada por **mutação** (quebrar, ver falhar, desfazer):
- Encaixe de 15 min: com `Math.round` trocado por `Math.floor`, o teste do encaixe falhou nos dois jeitos
  ("14:30" esperado, "14:15" recebido).
- Mês mantém a hora: com a hora zerada no alvo `mes`, falhou nos dois jeitos ("08:30" sumiu).
- Faixa → grade: o primeiro dnd-kit errou de verdade (18:30 em vez de 11:30), por causa do `delta` com
  rolagem; o conserto o fez passar.
- Limiar: com 2 px, falhou no dnd-kit (o gesto de 4 px não abriu os detalhes).
- Supressão do clique: sem o `ref`, o ponteiro falhou em `toHaveCount(0)` (Received 1), também sem
  `waitForTimeout`.
- 20 seguidos: a primeira versão falhou na 3ª iteração porque a pega caiu num bloco sobreposto. Daí veio o
  *hit-test* no helper e os alvos sem sobreposição.
- Relógio: com "hoje" calculado por getters UTC, os dois testes de 23:30 falharam. Com intervalo de 120 s, a
  linha não chegou a 601. Com aviso de 7999 ms, `runFor(7999)` já o escondeu.
- Prints: o cego foi feito antes de abrir o JSON de verdade, e o `pixel.mjs` foi conferido contra ela.

## Decisões que tomei

- **Config de Playwright própria do spike** (`spec/spikes/playwright.spikes.config.ts`): só o Vite, na porta
  4175, sem API e sem banco, viewport 1440 × 900, fuso e locale iguais aos do projeto. O projeto `chromium`
  só olha `spec/e2e`, então o spike não rodaria lá. O spike não tocou banco nenhum; o `pnpm prints` e o
  `test:e2e` usaram só o banco de testes (seed).
- Detalhes no spike com o **Popover do Radix** (`radix-ui`, já instalado), para provar o clique × arraste e o
  relógio pausado com a mesma peça do produto.
- No dnd-kit: `PointerSensor` com `distance: 5`, `pointerWithin`, `DragOverlay` sem animação e
  `autoScroll={false}`, para comparar de igual para igual.
- Custo do pacote medido em `iife`: o Vite em modo lib `es` não tira espaços (dava 53,9 kB / 15,9 kB gzip).
- Expansão: três variantes, para separar o custo do laço ingênuo do custo das strings.

## Pendente

Nada da fase. Ficaram sem prova, com o caminho indicado nas emendas da 14 e em B: o Esc cancelando o arraste
e a rolagem automática. Animação CSS sob relógio pausado, idem.

## Números / ambiente

- Node 24.4.1, pnpm 10.15.0, Playwright 1.63.0, Chromium headless, Windows 11.
- Spike de arraste: 24 testes por execução em ~55 s. Spike completo (arraste, relógio, variantes,
  diagnóstico e visual): 41 testes em 1,1 min.
- Prints e expansão: nas seções C e D.

## Como reproduzir o spike

```bash
cp -r spikes/app/src/routes/__spike app/src/routes/
cp -r spikes/app/spec/spikes app/spec/
cp spikes/app/src/app/router.spike.tsx app/src/app/router.tsx
CI=true pnpm -C app add @dnd-kit/core@6.3.1
pnpm -C app exec playwright test -c spec/spikes/playwright.spikes.config.ts
# depois: apagar as cópias, git checkout -- app/package.json app/pnpm-lock.yaml app/src/app/router.tsx,
# CI=true pnpm -C app install --frozen-lockfile
```

## Surpresas

- O `delta` do dnd-kit inclui a rolagem dos ancestrais: 583 px contra 247 px reais. Foi o erro mais caro do
  spike, e silencioso, porque a hora saía 7 h errada.
- Bloco sobre bloco faz o mouse pegar a tarefa errada sem erro nenhum. Por isso o *hit-test* no helper.
- `react-hooks/rules-of-hooks` exige o prefixo `use`, então um hook com nome em português (`usarX`) reprova o
  lint. Convenção para o projeto: `useX` mesmo com o resto em português.
- `setFixedTime` aceita `runFor` sem erro, mas não move o `Date`. Parece funcionar e não funciona.
- **Contrato incompleto:**
  - o `router.tsx` fica em `app/src/app/router.tsx`;
  - o contrato não previa a config de Playwright separada;
  - para escrever as emendas, li fora da lista os contratos 03, 06, 09, 14 e 16 (só os trechos de relógio,
    custo e prints), o design §3 (para a expansão ser realista), `docs/referencias/README.md` e os arquivos
    do app (config do Playwright, ESLint, router).
- Os prints oficiais usam 1280 × 720 (o padrão do `Desktop Chrome`), e não 1440 × 900. A fase 08 precisa pôr
  `viewport` no projeto `prints` do `playwright.config.ts`. *(Sem efeito: os prints saíram do plano.)*
