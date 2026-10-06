import {
  comparar,
  type DataCivil,
  dataCivil,
  dataDoDiaAbsoluto,
  diaAbsoluto,
} from "../data-civil/DataCivil.js";
import { expandir } from "../repeticao/MotorRepeticao.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";

/** A ultima data civil representavel: a busca nunca passa dela. */
const ULTIMA_DATA_CIVIL = dataCivil("9999-12-31");
/**
 * Primeira janela da busca, em dias; cada janela seguinte dobra. So afeta o
 * custo, nunca a resposta.
 */
const PRIMEIRA_JANELA_DIAS = 64;

/**
 * Se a serie ainda tem alguma ocorrencia visivel, isto e, uma que nao esta
 * entre as `excluidas` (a editada ou movida conta como visivel). A serie sem
 * termino sempre tem. Na finita, procura a primeira ocorrencia nao excluida
 * em janelas que dobram de tamanho a partir do inicio: com E exclusoes, ela
 * esta entre as E + 1 primeiras, e a busca nao expande ate o termino (uma
 * diaria ate 9999-12-31 tem ~2,9 milhoes de datas).
 */
export function temOcorrenciaVisivel(
  repeticao: Repeticao,
  inicio: DataCivil,
  excluidas: ReadonlySet<DataCivil>,
): boolean {
  const { termino } = repeticao;
  if (termino.tipo === "nunca") {
    return true;
  }

  // Com COUNT, o motor para sozinho na N-esima ocorrencia.
  const fim = termino.tipo === "em" ? termino.data : ULTIMA_DATA_CIVIL;
  let de = inicio;
  let janela = PRIMEIRA_JANELA_DIAS;
  while (comparar(de, fim) <= 0) {
    const ate = dataDoDiaAbsoluto(
      Math.min(diaAbsoluto(de) + janela - 1, diaAbsoluto(fim)),
    );
    if (expandir(repeticao, inicio, de, ate).some((data) => !excluidas.has(data))) {
      return true;
    }
    if (ate === fim) {
      return false;
    }
    de = dataDoDiaAbsoluto(diaAbsoluto(ate) + 1);
    janela *= 2;
  }

  return false;
}
