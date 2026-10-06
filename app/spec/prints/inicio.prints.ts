import { test } from "@playwright/test";

for (const tema of ["dark", "light"] as const) {
  test.describe(`tema ${tema}`, () => {
    test.use({ colorScheme: tema });

    test(`pagina inicial (${tema})`, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.screenshot({
        path: `prints/inicio-${tema}.png`,
        fullPage: true,
      });
    });
  });
}
