import { test as setup } from "@playwright/test";

import { restaurarMassa } from "../e2e/suporte/massa";

setup("restaura a massa compartilhada do banco de testes", async () => {
  setup.setTimeout(60_000);
  await restaurarMassa();
});
