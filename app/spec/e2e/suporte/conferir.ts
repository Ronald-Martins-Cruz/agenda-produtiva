import { expect, type Page } from "@playwright/test";

import { Casca } from "./Casca";
import { GradeHorarios } from "./GradeHorarios";
import { PopoverDetalhes } from "./PopoverDetalhes";

// Conferências do que ficou gravado, pela grade e pelos detalhes. As datas
// entram como `AAAA-MM-DD`; a grade nomeia os dias por extenso.

const MS_NO_DIA = 24 * 60 * 60 * 1000;

function meioDia(data: string): Date {
  return new Date(`${data}T12:00:00Z`);
}

/** O caminho da visão Dia ou Semana que mostra a data (`/semana/2026/10/6`). */
export function caminho(visao: "dia" | "semana", data: string): string {
  const [ano = "", mes = "", dia = ""] = data.split("-");
  return `/${visao}/${ano}/${String(Number(mes))}/${String(Number(dia))}`;
}

/** A data por extenso, como as colunas do Dia e da Semana a nomeiam. */
export function porExtenso(data: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(meioDia(data));
}

/** O domingo da semana da data, `AAAA-MM-DD`. */
function domingoDe(data: string): string {
  const dia = meioDia(data);
  return new Date(dia.getTime() - dia.getUTCDay() * MS_NO_DIA)
    .toISOString()
    .slice(0, 10);
}

/** As datas agrupadas por `chave`, na ordem em que aparecem. */
function agrupar(
  datas: readonly string[],
  chave: (data: string) => string,
): Map<string, string[]> {
  const grupos = new Map<string, string[]>();
  for (const data of datas) {
    grupos.set(chave(data), [...(grupos.get(chave(data)) ?? []), data]);
  }
  return grupos;
}

/**
 * Confere, na visão Semana, os dias em que a tarefa com hora aparece e os em
 * que não aparece, na coluna de horários do dia. A coluna mostra todas as
 * tarefas com hora do dia.
 */
export async function conferirNaSemana(
  page: Page,
  titulo: string,
  presentes: readonly string[],
  ausentes: readonly string[],
): Promise<void> {
  const casca = new Casca(page);
  const grade = new GradeHorarios(page);
  const semanas = agrupar([...presentes, ...ausentes], domingoDe);
  for (const [domingo, datas] of semanas) {
    await casca.abrir(caminho("semana", domingo));
    for (const data of datas) {
      await expect(
        grade.tarefa(grade.coluna(porExtenso(data)), titulo),
        presentes.includes(data) ? `${titulo} em ${data}` : `${titulo} fora de ${data}`,
      ).toHaveCount(presentes.includes(data) ? 1 : 0);
    }
  }
}

/** Abre os detalhes da tarefa com hora na Semana e confere a repetição em texto. */
export async function conferirTexto(
  page: Page,
  titulo: string,
  data: string,
  texto: string,
): Promise<void> {
  const casca = new Casca(page);
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  await casca.abrir(caminho("semana", data));
  const tarefa = grade.tarefa(grade.coluna(porExtenso(data)), titulo);
  await expect(tarefa, `${titulo} em ${data}`).toHaveCount(1);
  await tarefa.click();
  await expect(detalhes.titulo).toHaveText(titulo);
  await expect(detalhes.texto(texto)).toBeVisible();
}
