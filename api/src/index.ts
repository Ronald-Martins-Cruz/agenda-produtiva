import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { carregarEnv } from "./config/env.js";
import { GestorConexao } from "./conexao/GestorConexao.js";
import { Instanciador } from "./instanciador/Instanciador.js";
import { registrarRotas } from "./rotas/registrarRotas.js";

/**
 * So o loopback: a Agenda e de um usuario, nesta maquina (design 7). Sem o
 * host, o Node escutaria em todas as interfaces e a API ficaria aberta a rede
 * local, que o firewall do Windows costuma liberar para o node.
 */
const HOST_LOCAL = "127.0.0.1";

async function bootstrap(): Promise<void> {
  // Carrega e valida o ambiente cedo: preserva o fail-fast em produção.
  const env = carregarEnv();

  const pool = await new GestorConexao().conexaoPostgres({
    database: env.dbName,
    host: env.dbHost,
    port: env.dbPort,
    user: env.dbUser,
    password: env.dbPassword,
  });

  const app = express();

  app.use(
    cors({
      origin: env.origin,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Accept", "Content-Type", "Authorization"],
      credentials: true,
      maxAge: 3600,
    }),
  );
  // Antes do express.json(): o cookie de sessao precisa estar parseado para
  // qualquer rota, inclusive as que nao recebem corpo JSON.
  app.use(cookieParser());
  app.use(express.json());

  const instanciador = new Instanciador(pool, env.autenticacao);

  registrarRotas(app, instanciador);

  const loggerHttp = instanciador.getLoggerHttp();
  app.use(loggerHttp.criarLogErroHttp());

  const exceptionMiddleware = instanciador.getExceptionMiddleware();
  app.use(exceptionMiddleware.criarExceptionsHandler());

  app.listen(env.port, HOST_LOCAL, () => {
    console.info(`App rodando em http://localhost:${env.port}`);
  });
}

void bootstrap().catch((error: unknown) => {
  console.error("Falha ao inicializar a API", error);
  process.exit(1);
});
