import "winston-daily-rotate-file";
import type { NextFunction } from "express";
import {
  createLogger,
  format,
  transports,
  type Logger as WinstonLogger,
} from "winston";
import { ExcecaoHttp } from "../excecoes/ExcecaoHttp.js";
import type { GestorExcecaoHttp } from "../excecoes/GestorExcecaoHttp.js";
import { RepositorioException } from "../excecoes/RepositorioException.js";

type ContextoLog = Record<string, unknown>;

type OpcoesLogger = {
  /** Prefixo do arquivo em `logs/` (ex.: "error" gera `logs/error-%DATE%.log`). */
  arquivo: string;
  /** Nivel minimo registrado, no vocabulario do winston (ex.: "error", "info"). */
  nivel: string;
  /** Espelha as entradas tambem no console (default: false). */
  console?: boolean;
};

type ErroSerializado = {
  nome?: string;
  mensagem?: string;
  mensagens?: string[];
  stack?: string;
};

type ContextoRequisicao = {
  metodo: string;
  rota: string;
  params: unknown;
  query: unknown;
  body: unknown;
};

type RequisicaoHttp = {
  readonly method: string;
  readonly originalUrl: string;
  readonly params: unknown;
  readonly query: unknown;
  readonly body: unknown;
};

type ManipuladorLogErroHttp = (
  error: unknown,
  req: RequisicaoHttp,
  res: unknown,
  next: NextFunction,
) => void;

export class LoggerWinston {
  // Alem das credenciais, o texto da tarefa: titulo e descricao sao dado
  // pessoal do usuario e nao vao para o arquivo de log.
  private static readonly CHAVES_SENSIVEIS = new Set([
    "cpf",
    "senha",
    "password",
    "token",
    "authorization",
    "secret",
    "titulo",
    "descricao",
  ]);

  private readonly winston: WinstonLogger;

  constructor(
    opcoes: OpcoesLogger,
    private readonly gestorExcecaoHttp: GestorExcecaoHttp,
  ) {
    this.winston = this.criarWinston(opcoes);
  }

  protected criarWinston(opcoes: OpcoesLogger): WinstonLogger {
    return createLogger({
      level: opcoes.nivel,
      format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json(),
      ),
      transports: [
        new transports.DailyRotateFile({
          filename: `logs/${opcoes.arquivo}-%DATE%.log`,
          datePattern: "YYYY-MM-DD",
          maxSize: "10m",
          maxFiles: "14d",
          zippedArchive: true,
          level: opcoes.nivel,
        }),
        ...(opcoes.console
          ? [new transports.Console({ level: opcoes.nivel })]
          : []),
      ],
    });
  }

  criarLogErroHttp(): ManipuladorLogErroHttp {
    return (
      error: unknown,
      req: RequisicaoHttp,
      _res: unknown,
      next: NextFunction,
    ): void => {
      const classificacao =
        this.gestorExcecaoHttp.classificarErroHttp(error);

      if (classificacao.deveRegistrarLog) {
        const requisicao = this.extrairContextoRequisicao(req);
        this.erroServidor(classificacao.eventoLog, error, { requisicao });
      }

      next(error);
    };
  }

  info(evento: string, contexto?: ContextoLog): void {
    this.registrar("info", evento, contexto);
  }

  aviso(evento: string, contexto?: ContextoLog): void {
    this.registrar("warn", evento, contexto);
  }

  erro(evento: string, contexto?: ContextoLog): void {
    this.registrar("error", evento, contexto);
  }

  erroServidor(evento: string, erro: unknown, contexto?: ContextoLog): void {
    this.erro(evento, { ...contexto, erro: this.serializarErro(erro) });
  }

  private serializarErro(erro: unknown): ErroSerializado {
    const alvo =
      erro instanceof RepositorioException ? (erro.erroOriginal ?? erro) : erro;

    if (alvo instanceof ExcecaoHttp) {
      return {
        nome: alvo.name,
        mensagens: alvo.mensagens,
        ...(alvo.stack ? { stack: alvo.stack } : {}),
      };
    }

    if (alvo instanceof Error) {
      return {
        nome: alvo.name,
        mensagem: alvo.message,
        ...(alvo.stack ? { stack: alvo.stack } : {}),
      };
    }

    return { mensagem: String(alvo) };
  }

  private extrairContextoRequisicao(
    req: RequisicaoHttp,
  ): ContextoRequisicao {
    return {
      metodo: req.method,
      rota: req.originalUrl.split("?")[0] ?? req.originalUrl,
      params: this.redigir(req.params),
      query: this.redigir(req.query),
      body: this.redigir(req.body),
    };
  }

  private redigir(valor: unknown): unknown {
    if (this.ehLista(valor)) {
      return valor.map((item) => this.redigir(item));
    }

    if (this.ehRegistro(valor)) {
      const resultado: Record<string, unknown> = {};
      for (const [chave, conteudo] of Object.entries(valor)) {
        resultado[chave] = this.ehChaveSensivel(chave)
          ? "[REDACTED]"
          : this.redigir(conteudo);
      }
      return resultado;
    }

    return valor;
  }

  private ehLista(valor: unknown): valor is unknown[] {
    return Array.isArray(valor);
  }

  private ehRegistro(valor: unknown): valor is Record<string, unknown> {
    return valor !== null && typeof valor === "object";
  }

  private ehChaveSensivel(chave: string): boolean {
    return LoggerWinston.CHAVES_SENSIVEIS.has(chave.toLowerCase());
  }

  private registrar(
    nivel: "info" | "warn" | "error",
    evento: string,
    contexto?: ContextoLog,
  ): void {
    if (contexto) {
      this.winston.log(nivel, evento, contexto);
    } else {
      this.winston.log(nivel, evento);
    }
  }
}
