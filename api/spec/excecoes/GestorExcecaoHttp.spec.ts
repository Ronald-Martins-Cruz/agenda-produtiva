import { describe, expect, it } from "vitest";
import { GestorExcecaoHttp } from "../../src/excecoes/GestorExcecaoHttp.js";
import { NaoEncontradoException } from "../../src/excecoes/NaoEncontradoException.js";

describe("GestorExcecaoHttp", () => {
  it("classifica excecao HTTP com codigo publico igual ao nome da excecao", () => {
    const classificacao = new GestorExcecaoHttp().classificarErroHttp(
      new NaoEncontradoException("Usuario nao encontrado"),
    );

    expect(classificacao).toEqual({
      status: 404,
      codigoPublico: "NaoEncontradoException",
      mensagensPublicas: ["Usuario nao encontrado"],
      deveRegistrarLog: false,
    });
  });

  // O codigo generico e a mensagem fixa existem para o mesmo fim: um erro nao
  // previsto nao pode vazar detalhe interno para o cliente.
  it("classifica erro inesperado com codigo publico generico", () => {
    const classificacao = new GestorExcecaoHttp().classificarErroHttp(
      new Error("Falha interna detalhada"),
    );

    expect(classificacao).toEqual({
      status: 500,
      codigoPublico: "ErroInesperado",
      mensagensPublicas: ["Erro inesperado"],
      deveRegistrarLog: true,
      eventoLog: "erro_inesperado",
    });
  });
});
