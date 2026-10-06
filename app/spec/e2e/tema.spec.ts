import { expect, test } from "@playwright/test";

import { luminancia } from "./suporte/cor";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

const TEMAS = [
  { tema: "dark", outro: "light" },
  { tema: "light", outro: "dark" },
] as const;

for (const { tema, outro } of TEMAS) {
  test.describe(`com o sistema em ${tema}`, () => {
    test.use({ colorScheme: tema });

    test("o fundo da casca é o token --superficie desse tema, diferente do outro", async ({
      page,
    }) => {
      await fixarRelogio(page);
      const casca = await entrar(page, "/semana/2026/10/6");

      const atual = await casca.lerFundo();
      expect(atual.sistemaEscuro).toBe(tema === "dark");
      expect(atual.token).not.toBe("rgba(0, 0, 0, 0)");
      expect(atual.fundo).toBe(atual.token);

      await page.emulateMedia({ colorScheme: outro });
      const doOutro = await casca.lerFundo();
      expect(doOutro.sistemaEscuro).toBe(outro === "dark");
      expect(doOutro.fundo).toBe(doOutro.token);
      expect(doOutro.fundo).not.toBe(atual.fundo);

      // O escuro é o escuro: temas trocados no CSS reprovam aqui.
      const escuro = tema === "dark" ? atual : doOutro;
      const claro = tema === "dark" ? doOutro : atual;
      expect(luminancia(escuro.fundo)).toBeLessThan(luminancia(claro.fundo));
    });
  });
}
