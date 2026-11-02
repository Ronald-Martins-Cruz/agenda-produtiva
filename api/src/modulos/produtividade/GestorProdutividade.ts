import { type DataCivil } from "../data-civil/DataCivil.js";
import { percorrerContaveis } from "../tarefa/MontagemOcorrencias.js";
import { type RepositorioTarefa } from "../tarefa/RepositorioTarefa.js";
import {
  type Produtividade,
  type ProdutividadeDoDia,
  SomaDoPeriodo,
  SomaPorDia,
  tempoDe,
} from "./Produtividade.js";
import { type ValidadorProdutividade } from "./ValidadorProdutividade.js";

type Soma = SomaDoPeriodo | SomaPorDia;

/**
 * A produtividade do usuario (design 4). Le as ocorrencias pelo mesmo caminho
 * do `GET /ocorrencias` e soma pela regra pura de `Produtividade.ts`. O "hoje"
 * e o do navegador, por parametro: nada aqui le o relogio.
 */
export class GestorProdutividade {
  constructor(
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly validadorProdutividade: ValidadorProdutividade,
  ) {}

  async doPeriodo(usuarioId: number, consultaBruta: unknown): Promise<Produtividade> {
    const { de, ate, hoje } = this.validadorProdutividade.consulta(consultaBruta);
    const soma = new SomaDoPeriodo(de, ate, hoje);
    await this.somarOcorrencias(usuarioId, de, ate, soma);

    return soma.resultado();
  }

  async dosDias(
    usuarioId: number,
    consultaBruta: unknown,
  ): Promise<ProdutividadeDoDia[]> {
    const { de, ate, hoje } = this.validadorProdutividade.consulta(consultaBruta);
    const soma = new SomaPorDia(de, ate, hoje);
    await this.somarOcorrencias(usuarioId, de, ate, soma);

    return soma.resultado();
  }

  /**
   * A mesma consulta e as mesmas regras de excecao do `GET /ocorrencias`
   * (`listarDoPeriodo` e a montagem), sem montar nem ordenar a lista: num
   * periodo de 10 anos ela passa de 250 mil ocorrencias.
   */
  private async somarOcorrencias(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
    soma: Soma,
  ): Promise<void> {
    const dados = await this.repositorioTarefa.listarDoPeriodo(usuarioId, de, ate);

    percorrerContaveis(dados, de, ate, {
      uma: (data, campos, concluida, naoFeita, minutosRealizados) => {
        soma.somar(data, campos.peso, concluida, naoFeita, tempoDe(campos, minutosRealizados));
      },
      varias: (datas, { peso }, concluida, naoFeita) => {
        soma.somarVarias(datas, peso, concluida, naoFeita);
      },
    });
  }
}
