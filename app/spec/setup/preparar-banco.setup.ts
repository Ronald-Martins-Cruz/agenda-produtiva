import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { test as setup } from "@playwright/test";

const execFileAsync = promisify(execFile);
const diretorioApi = fileURLToPath(
  new URL("../../../api/", import.meta.url),
);

setup("restaura a massa compartilhada do banco de testes", async () => {
  setup.setTimeout(60_000);

  if (process.platform === "win32") {
    await execFileAsync(
      process.env.ComSpec ?? "cmd.exe",
      ["/d", "/s", "/c", "pnpm db:seed"],
      { cwd: diretorioApi },
    );
    return;
  }

  await execFileAsync("pnpm", ["db:seed"], { cwd: diretorioApi });
});
