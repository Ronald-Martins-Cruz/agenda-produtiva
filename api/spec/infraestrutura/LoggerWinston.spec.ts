import type { NextFunction } from "express";
import { describe, expect, it } from "vitest";
import { type Logger as WinstonLogger } from "winston";
import { GestorExcecaoHttp } from "../../src/excecoes/GestorExcecaoHttp.js";
import { LoggerWinston } from "../../src/infraestrutura/LoggerWinston.js";

type Registro = { nivel: string; evento: string; contexto: unknown };

/**
 * Troca o winston real por um que so guarda o que receberia: o arquivo em
 * `logs/` nao interessa aqui, e sim o que chega a ele depois da redacao.
 */
class LoggerEspiao extends LoggerWinston {
  readonly registros: Registro[] = [];

  protected override criarWinston(): WinstonLogger {
    const log = (nivel: string, evento: string, contexto: unknown): void => {
      this.registros.push({ nivel, evento, contexto });
    };
    return { log } as unknown as WinstonLogger;
  }
}

type ContextoGravado = { requisicao: { body: unknown; query: unknown } };

function criarLogger(): LoggerEspiao {
  return new LoggerEspiao(
    { arquivo: "teste", nivel: "error" },
    new GestorExcecaoHttp(),
  );
}

describe("LoggerWinston", () => {
  describe("criarLogErroHttp", () => {
    it("grava o erro inesperado com o corpo redigido e segue para o proximo middleware", () => {
      const logger = criarLogger();
      const erro = new Error("falhou");
      const recebidos: unknown[] = [];
      const next: NextFunction = (recebido?: unknown) => {
        recebidos.push(recebido);
      };

      logger.criarLogErroHttp()(
        erro,
        {
          method: "POST",
          originalUrl: "/tarefas?de=2026-10-01",
          params: {},
          query: { de: "2026-10-01", senha: "x" },
          body: {
            titulo: "Dentista",
            descricao: "Rua das Flores, 10",
            peso: 5,
            senha: "segredo",
          },
        },
        undefined,
        next,
      );

      expect(recebidos).toEqual([erro]);
      expect(logger.registros).toHaveLength(1);
      const [registro] = logger.registros;
      expect(registro?.nivel).toBe("error");
      expect(registro?.evento).toBe("erro_inesperado");
      const { requisicao } = registro?.contexto as ContextoGravado;
      // O texto da tarefa e dado pessoal: nao vai para o arquivo de log.
      expect(requisicao.body).toEqual({
        titulo: "[REDACTED]",
        descricao: "[REDACTED]",
        peso: 5,
        senha: "[REDACTED]",
      });
      expect(requisicao.query).toEqual({
        de: "2026-10-01",
        senha: "[REDACTED]",
      });
    });
  });
});
