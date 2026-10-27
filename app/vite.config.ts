import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(({ mode }) => {
  // Porta fixa do app/.env.development, para não colidir com outros projetos
  // na 5173. O Playwright passa a dele por --port, que vale sobre esta.
  // HOSTS_PERMITIDOS (separados por vírgula) são os nomes, além de localhost
  // e IPs, com que o Vite aceita ser chamado: ".ts.net" libera as máquinas
  // da tailnet, que chegam pelo `tailscale serve` (README, "No celular").
  const { PORTA, HOSTS_PERMITIDOS } = loadEnv(mode, __dirname, [
    "PORTA",
    "HOSTS_PERMITIDOS",
  ]);
  const hostsPermitidos = (HOSTS_PERMITIDOS ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter((host) => host !== "");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Só o loopback: a Agenda é de um usuário, nesta máquina. O atalho e o
      // Playwright também falam com 127.0.0.1; o celular chega pela tailnet,
      // com o `tailscale serve` repassando para cá. `pnpm dev:rede` expõe na
      // rede local, e não entra nesse caminho.
      host: "127.0.0.1",
      ...(PORTA ? { port: Number(PORTA) } : {}),
      // Vazia ou ausente, fica o padrão do Vite: só localhost e IPs.
      ...(hostsPermitidos.length > 0 ? { allowedHosts: hostsPermitidos } : {}),
      // Ocupada, falha em vez de pular para a seguinte, fora do ORIGIN da API.
      strictPort: true,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
