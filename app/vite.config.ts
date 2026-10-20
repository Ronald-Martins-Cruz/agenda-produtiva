import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(({ mode }) => {
  // Porta fixa do app/.env.development, para não colidir com outros projetos
  // na 5173. O Playwright passa a dele por --port, que vale sobre esta.
  const { PORTA } = loadEnv(mode, __dirname, "PORTA");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // Só o loopback: a Agenda é de um usuário, nesta máquina. O atalho e o
      // Playwright também falam com 127.0.0.1; `pnpm dev:rede` expõe na rede.
      host: "127.0.0.1",
      ...(PORTA ? { port: Number(PORTA) } : {}),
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
