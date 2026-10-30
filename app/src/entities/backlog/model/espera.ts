import {
  DIAS_POR_ANO_DA_ESPERA,
  DIAS_POR_MES_DA_ESPERA,
} from "@/shared/config/constantes";
import { dePartes, diasEntre, type DataCivil } from "@/shared/lib/data-civil";

/**
 * Há quanto tempo um item espera no backlog, na unidade em que o cartão a
 * mostra (design §5.13): "hoje", em dias, em meses ou em anos.
 */
export type Espera =
  | { unidade: "hoje" }
  | { unidade: "dias" | "meses" | "anos"; quantidade: number };

/**
 * O dia civil local (o do fuso do navegador) de um instante ISO, como a
 * entrada do item (`criadoEm`), ou `null` se o texto não é um instante.
 */
export function diaDaEntrada(instante: string): DataCivil | null {
  const momento = new Date(instante);
  if (Number.isNaN(momento.getTime())) {
    return null;
  }
  return dePartes({
    ano: momento.getFullYear(),
    mes: momento.getMonth() + 1,
    dia: momento.getDate(),
  });
}

/**
 * Há quanto tempo o item espera, do dia civil local da entrada até `hoje` (o
 * do navegador): 0 dias é "hoje"; de 1 a `DIAS_POR_MES_DA_ESPERA` − 1, em
 * dias; daí até `DIAS_POR_ANO_DA_ESPERA` − 1, em meses (os dias divididos
 * por `DIAS_POR_MES_DA_ESPERA`, para baixo); daí em diante, em anos (por
 * `DIAS_POR_ANO_DA_ESPERA`, para baixo). Uma entrada depois de hoje (o
 * relógio do navegador atrasado em relação ao da API) também é "hoje".
 */
export function esperaDesde(criadoEm: string, hoje: DataCivil): Espera {
  const entrada = diaDaEntrada(criadoEm);
  const dias = entrada === null ? 0 : diasEntre(entrada, hoje);
  if (dias <= 0) {
    return { unidade: "hoje" };
  }
  if (dias < DIAS_POR_MES_DA_ESPERA) {
    return { unidade: "dias", quantidade: dias };
  }
  if (dias < DIAS_POR_ANO_DA_ESPERA) {
    return {
      unidade: "meses",
      quantidade: Math.floor(dias / DIAS_POR_MES_DA_ESPERA),
    };
  }
  return {
    unidade: "anos",
    quantidade: Math.floor(dias / DIAS_POR_ANO_DA_ESPERA),
  };
}
