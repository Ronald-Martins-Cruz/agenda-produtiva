import {
  type DataCivil,
  dataCivil,
  dataDoDiaAbsoluto,
  diaAbsoluto,
} from "../data-civil/DataCivil.js";
import { expandir } from "../repeticao/MotorRepeticao.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type ExcecaoOcorrencia } from "./ExcecaoOcorrencia.js";
import { type EstadoOcorrencia } from "./RepositorioTarefa.js";

const PRIMEIRO_DIA = diaAbsoluto(dataCivil("0001-01-01"));
const ULTIMO_DIA = diaAbsoluto(dataCivil("9999-12-31"));

/**
 * O que as `excecoes` viram numa serie nova (design 3.1, "seguintes" e
 * "todas"): cada conclusao (com o tempo realizado, fase 55), cada "Nao fiz"
 * (fase 33) e cada exclusao anda `dias` e so fica se a data
 * deslocada for uma ocorrencia da serie (`repeticao` a partir de `inicio`). A
 * edicao e descartada, e a linha que so tinha edicao some. O `deslocar` da
 * fase 03 nem sempre e um deslocamento exato: aqui nada supoe que a data
 * deslocada existe.
 */
export function migrarExcecoes(
  excecoes: readonly ExcecaoOcorrencia[],
  dias: number,
  repeticao: Repeticao,
  inicio: DataCivil,
): EstadoOcorrencia[] {
  const marcadas = excecoes.flatMap((excecao) => {
    const dia = diaAbsoluto(excecao.dataOriginal) + dias;
    const temMarca =
      excecao.excluida || excecao.concluidaEm !== null || excecao.naoFeitaEm !== null;
    // Uma data fora do calendario representavel nao existe em regra nenhuma.
    if (!temMarca || dia < PRIMEIRO_DIA || dia > ULTIMO_DIA) {
      return [];
    }
    return [{ excecao, dia }];
  });
  if (marcadas.length === 0) {
    return [];
  }

  // A expansao cobre so o trecho entre a primeira e a ultima data deslocada.
  const primeiro = marcadas.reduce((menor, { dia }) => Math.min(menor, dia), ULTIMO_DIA);
  const ultimo = marcadas.reduce((maior, { dia }) => Math.max(maior, dia), PRIMEIRO_DIA);
  const existentes = new Set(
    expandir(repeticao, inicio, dataDoDiaAbsoluto(primeiro), dataDoDiaAbsoluto(ultimo)),
  );
  return marcadas.flatMap(({ excecao, dia }) => {
    const dataOriginal = dataDoDiaAbsoluto(dia);
    const { excluida, concluidaEm, naoFeitaEm, minutosRealizados } = excecao;
    return existentes.has(dataOriginal)
      ? [{ dataOriginal, excluida, concluidaEm, naoFeitaEm, minutosRealizados }]
      : [];
  });
}
