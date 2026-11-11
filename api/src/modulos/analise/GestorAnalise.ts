import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { type Categoria } from "../categoria/Categoria.js";
import { type RepositorioCategoria } from "../categoria/RepositorioCategoria.js";
import { type DataCivil } from "../data-civil/DataCivil.js";
import { percorrerContaveis } from "../tarefa/MontagemOcorrencias.js";
import { type RepositorioTarefa } from "../tarefa/RepositorioTarefa.js";
import { STATUS_ENTRADA_INVALIDA } from "../tarefa/ValidadorTarefa.js";
import { type Analise, SomaDaAnalise } from "./Analise.js";
import { type CargaDoDia, SomaDaCarga } from "./Carga.js";
import { type FatiasDaAnalise, SomaDasFatias } from "./Fatias.js";
import { type ValidadorAnalise } from "./ValidadorAnalise.js";

type Soma = Pick<SomaDaAnalise, "somar" | "somarVarias">;

/**
 * A Analise do usuario (design 4.4). Le as ocorrencias do periodo exato pelo
 * mesmo caminho da produtividade (sem a vespera que atravessa a meia-noite:
 * a tarefa pertence ao dia do inicio) e a arvore atual das categorias, e soma
 * pelas regras puras de `Analise.ts`, `Fatias.ts` e `Carga.ts`. O "agora" (o
 * dia e a hora) vem do navegador, por parametro.
 */
export class GestorAnalise {
  constructor(
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly repositorioCategoria: RepositorioCategoria,
    private readonly validadorAnalise: ValidadorAnalise,
  ) {}

  async doPeriodo(usuarioId: number, consultaBruta: unknown): Promise<Analise> {
    const { de, ate, hoje, hora } = this.validadorAnalise.consulta(consultaBruta);
    const categorias = await this.repositorioCategoria.listar(usuarioId);
    const soma = new SomaDaAnalise(de, ate, { hoje, hora });
    await this.somarOcorrencias(usuarioId, de, ate, soma);

    return soma.resultado(categorias);
  }

  async dasFatias(usuarioId: number, consultaBruta: unknown): Promise<FatiasDaAnalise> {
    const { de, ate, hoje, hora, categoria } = this.validadorAnalise.fatias(consultaBruta);
    const categorias = await this.repositorioCategoria.listar(usuarioId);
    const pedida = categoria === undefined ? null : categoriaPedida(categorias, categoria);
    const soma = new SomaDasFatias(de, ate, { hoje, hora });
    await this.somarOcorrencias(usuarioId, de, ate, soma);

    return soma.resultado(categorias, pedida);
  }

  /** A carga planejada de cada dia: o planejado, que nao depende do "hoje". */
  async dosDias(usuarioId: number, consultaBruta: unknown): Promise<CargaDoDia[]> {
    const { de, ate } = this.validadorAnalise.dias(consultaBruta);
    const soma = new SomaDaCarga();
    await this.somarOcorrencias(usuarioId, de, ate, soma);

    return soma.resultado();
  }

  /** As ocorrencias de `[de, ate]`, como na produtividade, sem montar a lista. */
  private async somarOcorrencias(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
    soma: Soma,
  ): Promise<void> {
    const dados = await this.repositorioTarefa.listarDoPeriodo(usuarioId, de, ate);

    percorrerContaveis(dados, de, ate, {
      uma: (data, campos, concluida, minutosRealizados) => {
        soma.somar(data, campos, concluida, minutosRealizados);
      },
      varias: (datas, campos, concluida) => {
        soma.somarVarias(datas, campos, concluida);
      },
    });
  }
}

/** A categoria do detalhe: do usuario, e do primeiro nivel. */
function categoriaPedida(categorias: readonly Categoria[], id: number): Categoria {
  const pedida = categorias.find((categoria) => categoria.id === id);
  if (pedida === undefined) {
    throw new NaoEncontradoException("Categoria nao encontrada");
  }
  if (pedida.ehSubcategoria) {
    throw new EntradaInvalidaException(
      ["categoria: categoria deve ser uma categoria, e nao uma subcategoria"],
      STATUS_ENTRADA_INVALIDA,
    );
  }
  return pedida;
}
