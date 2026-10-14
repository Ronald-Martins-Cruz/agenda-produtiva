import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const diretorioApi = fileURLToPath(new URL("../../../../api/", import.meta.url));

/**
 * Devolve o banco de testes à massa compartilhada (o script do `pnpm db:seed`
 * da API, o mesmo do setup). Os specs que ALTERAM tarefas (criar, concluir,
 * excluir) chamam isto antes de cada cenário, para começar da massa, e depois
 * do arquivo, para não deixar nada para os specs seguintes, que leem a massa
 * intacta (as contas de produtividade, o "+N mais" de 12/10).
 *
 * Roda o script pelo node direto, sem o cmd e o pnpm: eles custavam ~1,3 s
 * por chamada, e uma rodada do E2E restaura a massa ~100 vezes. Se o
 * `db:seed` do `api/package.json` mudar, mude aqui também.
 */
export async function restaurarMassa(): Promise<void> {
  await execFileAsync(process.execPath, ["scripts/popular-dados-teste.cjs"], {
    cwd: diretorioApi,
  });
}
