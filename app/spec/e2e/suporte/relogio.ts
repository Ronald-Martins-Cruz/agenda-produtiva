import type { Page } from "@playwright/test";

/**
 * O "agora" de todos os specs: terça-feira, 06/10/2026, 10:00 em São Paulo
 * (-03:00). "Hoje" no app é 2026-10-06 e a semana de hoje vai de 4 a 10 de
 * outubro.
 */
export const AGORA = new Date("2026-10-06T10:00:00-03:00");

/*
 * Conta só o que já terminou (design §4.1, ajuste de 11/11/2026). Na semana
 * do design §4.1 (api/sql/teste/010, bloco 1: A dom 04, B seg 05, C ter 06
 * sem hora, D ter 06 14:00 – 14:30, E qua 07, F qui 08):
 * - no `AGORA`, contam a A e a B: 5 de 8 (62%);
 * - em `TERCA_14H30`, a D terminou: 5 de 10 (50%);
 * - em `QUARTA_10H`, a terça acabou, e a C também conta: 13 de 18 (72%).
 */

/** Terça, 06/10/2026, 14:30: a D (14:00 – 14:30) acabou de terminar. */
export const TERCA_14H30 = new Date("2026-10-06T14:30:00-03:00");

/** Quarta, 07/10/2026, 10:00: a terça acabou, com a C (sem hora) e a D. */
export const QUARTA_10H = new Date("2026-10-07T10:00:00-03:00");

/** Um minuto, a releitura do relógio da tela (`CADENCIA_RELOGIO_MS`). */
export const UM_MINUTO_MS = 60_000;

/**
 * Quanto o relógio é instalado ANTES de `quando`. Depois do `install` o
 * relógio falso anda junto com o real; se passar 1 ms até o `pauseAt(quando)`
 * (máquina sob carga), o destino já é passado e o Playwright lança "Cannot
 * fast-forward to the past". Instalando 1 s antes, o `pauseAt` sempre avança.
 * A página nunca vê essa margem, porque `fixarRelogio` roda antes do `goto`
 * e o relógio já está parado em `quando` quando ela carrega.
 */
export const MARGEM_INSTALACAO_MS = 1000;

/**
 * Instala o relógio falso do Playwright em `quando` e o deixa PARADO. Chame
 * antes do primeiro `page.goto`: o que a página calcula no carregamento
 * ("hoje", a rolagem inicial) já sai com o relógio falso, e ele sobrevive a
 * `reload`.
 *
 * Consequências do relógio parado, para o app e para as bibliotecas:
 * - `setTimeout`, `setInterval` e `requestAnimationFrame` só andam com
 *   `await page.clock.runFor(ms)`. Spec que espera um efeito desses (a linha
 *   da hora, o aviso de desfazer) anda o relógio explicitamente.
 * - O clique fora de um popover, menu ou diálogo do Radix só fecha depois de
 *   `await page.clock.runFor(1)`: o Radix registra o ouvinte de clique fora
 *   com `setTimeout(0)`. O Esc fecha sem isso.
 * - Animação CSS não passa por este relógio: os menus do Radix abrem e fecham
 *   com animação normalmente (medido na fase 08).
 *
 * Para mudar a hora no meio do spec: `await page.clock.pauseAt(novaData)` e,
 * se a página precisar recalcular "hoje", `await page.reload()` (antes do
 * primeiro `goto`, o `pauseAt` basta). Sem recarregar, a tela relê o relógio
 * a cada minuto (`CADENCIA_RELOGIO_MS`, fase 17) e, com a hora nova, pede de
 * novo o que conta (ajuste de 11/11/2026): `await page.clock.runFor(60_000)`
 * passa a virada do dia para a tela (ver `virada-do-dia.spec.ts`), e
 * `andarAte` leva a tela aberta a outra hora.
 */
export async function fixarRelogio(
  page: Page,
  quando: Date = AGORA,
): Promise<void> {
  await page.clock.install({
    time: new Date(quando.getTime() - MARGEM_INSTALACAO_MS),
  });
  await page.clock.pauseAt(quando);
}

/**
 * A tela fica aberta até `quando`, sem recarregar: o relógio parado pula para
 * lá sem disparar timer nenhum (`setSystemTime`) e anda um minuto
 * (`runFor`). Nesse minuto, a releitura do relógio da tela
 * (`CADENCIA_RELOGIO_MS`) vê a hora nova, e a tela pede de novo o que conta
 * (a produtividade, o % por dia, as metas, a Análise). Ela vê uma hora entre
 * `quando` e um minuto depois, qualquer que seja a fase do timer. Os outros
 * timers desse minuto também disparam: o aviso de desfazer, de 8 s, some.
 */
export async function andarAte(page: Page, quando: Date): Promise<void> {
  await page.clock.setSystemTime(quando);
  await page.clock.runFor(UM_MINUTO_MS);
}
