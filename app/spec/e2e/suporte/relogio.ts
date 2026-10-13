import type { Page } from "@playwright/test";

/**
 * O "agora" de todos os specs: terça-feira, 06/10/2026, 10:00 em São Paulo
 * (-03:00). "Hoje" no app é 2026-10-06 e a semana de hoje vai de 4 a 10 de
 * outubro.
 */
export const AGORA = new Date("2026-10-06T10:00:00-03:00");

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
 * se a página precisar recalcular "hoje", `await page.reload()`. Sem
 * recarregar, a tela relê o relógio a cada minuto (`CADENCIA_RELOGIO_MS`,
 * fase 17): `await page.clock.runFor(60_000)` passa a virada do dia para a
 * tela (ver `virada-do-dia.spec.ts`).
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
