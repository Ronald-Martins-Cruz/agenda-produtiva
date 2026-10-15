import { type Relogio } from "../relogio/Relogio.js";
import { Preferencias } from "./Preferencias.js";
import { type RepositorioPreferencia } from "./RepositorioPreferencia.js";
import { type ValidadorPreferencia } from "./ValidadorPreferencia.js";

/**
 * As preferencias do usuario da sessao (escopo v2.1 3). Sem desfazer e sem
 * `alteracaoId`: o dialogo tem "Cancelar".
 */
export class GestorPreferencia {
  constructor(
    private readonly repositorioPreferencia: RepositorioPreferencia,
    private readonly validadorPreferencia: ValidadorPreferencia,
    private readonly relogio: Relogio,
  ) {}

  /** As preferencias inteiras, com os padroes se o usuario nunca salvou. */
  async buscar(usuarioId: number): Promise<Preferencias> {
    return (
      (await this.repositorioPreferencia.buscar(usuarioId)) ??
      Preferencias.padroes()
    );
  }

  /**
   * Grava so o que muda, por cima das preferencias de agora (ou dos padroes),
   * e responde as preferencias inteiras. O corpo sem campo nenhum nao grava.
   */
  async editar(usuarioId: number, brutos: unknown): Promise<Preferencias> {
    const mudancas = this.validadorPreferencia.editar(brutos);
    const atuais = await this.buscar(usuarioId);
    if (Object.values(mudancas).every((valor) => valor === undefined)) {
      return atuais;
    }

    const novas = atuais.com(mudancas);
    await this.repositorioPreferencia.gravar(
      usuarioId,
      novas,
      this.relogio.agora(),
    );

    return novas;
  }
}
