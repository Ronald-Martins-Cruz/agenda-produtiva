import type { MetaDaSemana, ProgressoDaMetaDaSemana } from "@/entities/meta";
import { partesDe, type DataCivil } from "@/shared/lib/data-civil";
import { textoDaDuracao } from "@/shared/lib/duracao";

/*
 * Os textos e o desenho de uma linha do painel "Metas da semana" (escopo
 * v3.2 §4.2): só escrevem o que a API deu. O número, o valor e o veredito
 * são dela; a tela não conta nem julga nada.
 */

export const TITULO_DO_PAINEL = "Metas da semana";
export const SEM_METAS = "Nenhuma meta nesta semana.";
export const FALHA_NA_CARGA = "Não foi possível carregar as metas.";
/** O alvo sem categoria. */
export const TODAS_AS_TAREFAS = "Todas as tarefas";

/** A barra cheia: o número chegou ao valor (ou passou dele). */
const BARRA_CHEIA = 100;
/** A produtividade sem nada que conte, como o "—" da Análise. */
const SEM_NUMERO = "—";
const DIGITOS_DO_DIA_E_DO_MES = 2;

function comZeros(numero: number): string {
  return String(numero).padStart(DIGITOS_DO_DIA_E_DO_MES, "0");
}

/** O número sobre o valor, na unidade da medida: "72% de 80%", "2 de 3 vezes", "6 h 30 de 10 h". */
function numeroDaMedida({ medida, progresso }: MetaDaSemana): string {
  const { numero, valor } = progresso;
  switch (medida) {
    case "produtividade":
      return `${numero === null ? SEM_NUMERO : `${String(numero)}%`} de ${String(valor)}%`;
    case "vezes":
      return `${String(numero ?? 0)} de ${String(valor)} ${valor === 1 ? "vez" : "vezes"}`;
    case "horas":
      return `${textoDaDuracao(numero ?? 0)} de ${textoDaDuracao(valor)}`;
  }
}

/**
 * "31/12", com o ano quando ele não é o de hoje ("15/01/2027"). É o ano de
 * hoje, e não o da data exibida: a mesma semana diz o mesmo em qualquer dia
 * dela (a que vira o ano tem dois).
 */
function dataCurta(data: DataCivil, hoje: DataCivil): string {
  const { ano, mes, dia } = partesDe(data);
  const diaEMes = `${comZeros(dia)}/${comZeros(mes)}`;
  return ano === partesDe(hoje).ano ? diaEMes : `${diaEMes}/${String(ano)}`;
}

/**
 * O número da linha: o da medida, e na fixa o fim do período inteiro
 * ("76% de 80% · até 31/12").
 */
export function numeroDaMeta(meta: MetaDaSemana, hoje: DataCivil): string {
  const numero = numeroDaMedida(meta);
  return meta.periodo === "fixo"
    ? `${numero} · até ${dataCurta(meta.progresso.ate, hoje)}`
    : numero;
}

/** A marca do veredito à direita do alvo: o texto, a dica no hover e o tom. */
export type MarcaDoVeredito = { texto: string; dica: string; classe: string };

/**
 * ✓ na atingida, ✗ na não atingida e "Sem tarefas" na neutra, como na tela
 * Metas; nada em andamento nem na que ainda não começou.
 */
export function marcaDoVeredito(
  veredito: ProgressoDaMetaDaSemana["veredito"],
): MarcaDoVeredito | null {
  switch (veredito) {
    case "atingida":
      return { texto: "✓", dica: "Atingida", classe: "font-medium text-primary" };
    case "nao_atingida":
      return { texto: "✗", dica: "Não atingida", classe: "font-medium text-destructive" };
    case "neutra":
      return {
        texto: "Sem tarefas",
        dica: "Nenhuma tarefa conta neste período",
        classe: "text-xs text-muted-foreground",
      };
    case "em_andamento":
    case "futura":
      return null;
  }
}

/**
 * Quanto do valor o número cobre, de 0 a 100: a largura da barrinha, que
 * satura no valor (vezes e horas podem passar dele). É conta de desenho,
 * como a parte de uma fatia na pizza.
 */
export function parteDaBarra({ numero, valor }: ProgressoDaMetaDaSemana): number {
  if (numero === null) {
    return 0;
  }
  return Math.min(BARRA_CHEIA, Math.round((numero / valor) * BARRA_CHEIA));
}
