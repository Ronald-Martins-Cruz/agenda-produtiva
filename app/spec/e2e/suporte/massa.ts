import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const diretorioApi = fileURLToPath(new URL("../../../../api/", import.meta.url));

/**
 * Devolve o banco de testes à massa compartilhada (`pnpm db:seed` da API, o
 * mesmo do setup). Os specs que ALTERAM tarefas (criar, concluir, excluir)
 * chamam isto antes de cada cenário, para começar da massa, e depois do
 * arquivo, para não deixar nada para os specs seguintes, que leem a massa
 * intacta (as contas de produtividade, o "+N mais" de 12/10).
 */
export async function restaurarMassa(): Promise<void> {
  if (process.platform === "win32") {
    await execFileAsync(
      process.env.ComSpec ?? "cmd.exe",
      ["/d", "/s", "/c", "pnpm db:seed"],
      { cwd: diretorioApi },
    );
    return;
  }
  await execFileAsync("pnpm", ["db:seed"], { cwd: diretorioApi });
}
