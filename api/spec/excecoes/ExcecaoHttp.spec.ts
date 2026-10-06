import { describe, expect, it } from "vitest";
import { EntradaInvalidaException } from "../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../src/excecoes/NaoEncontradoException.js";

describe("ExcecaoHttp", () => {
  it("serializa codigo com o nome da excecao", () => {
    const excecao = new NaoEncontradoException("Usuario nao encontrado");

    expect(excecao.toJSON()).toEqual({
      codigo: "NaoEncontradoException",
      errors: ["Usuario nao encontrado"],
    });
  });

  it("preserva multiplas mensagens no envelope de erro", () => {
    const excecao = new EntradaInvalidaException([
      "id deve ser um numero",
      "id deve ser maior que zero",
    ]);

    expect(excecao.toJSON()).toEqual({
      codigo: "EntradaInvalidaException",
      errors: ["id deve ser um numero", "id deve ser maior que zero"],
    });
  });
});
