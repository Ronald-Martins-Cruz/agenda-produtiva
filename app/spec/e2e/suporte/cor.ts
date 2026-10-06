/**
 * Luminância relativa (WCAG, de 0 = preto a 1 = branco) de uma cor
 * computada no formato `rgb(r, g, b)` ou `rgba(r, g, b, a)`.
 */
export function luminancia(corComputada: string): number {
  const canais = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(
    corComputada,
  );
  if (canais === null) {
    throw new Error(`luminancia: cor fora do formato rgb(): ${corComputada}`);
  }
  const [r, g, b] = canais.slice(1, 4).map((canal) => {
    const c = Number(canal) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}
