// Spike da fase 01: modelo em memoria para comparar dnd-kit x Pointer Events.

export const ALTURA_HORA_PX = 48;
export const PASSO_ARRASTE_MINUTOS = 15;
export const LIMIAR_ARRASTE_PX = 5;
export const MINUTOS_NO_DIA = 1440;
export const PX_POR_PASSO = (ALTURA_HORA_PX * PASSO_ARRASTE_MINUTOS) / 60;

export type Bloco = {
  id: string;
  titulo: string;
  data: string;
  hora: string | null;
};

export type TipoAlvo = "grade" | "faixa" | "mes";
export type Alvo = { tipo: TipoAlvo; data: string };

export type Medidas = {
  deltaY: number;
  ponteiroY: number;
  topoAlvo: number;
};

export function idDoAlvo(alvo: Alvo): string {
  return `${alvo.tipo}:${alvo.data}`;
}

export function alvoDoId(id: string): Alvo | null {
  const [tipo, data] = id.split(":");
  if (
    (tipo === "grade" || tipo === "faixa" || tipo === "mes") &&
    data !== undefined
  ) {
    return { tipo, data };
  }
  return null;
}

function somarDias(data: string, dias: number): string {
  const [ano, mes, dia] = data.split("-").map(Number);
  const ms = Date.UTC(ano ?? 0, (mes ?? 1) - 1, (dia ?? 1) + dias);
  return new Date(ms).toISOString().slice(0, 10);
}

export const SEMANA = Array.from({ length: 7 }, (_, i) =>
  somarDias("2026-10-04", i),
);
export const MES = Array.from({ length: 42 }, (_, i) =>
  somarDias("2026-09-27", i),
);
export const HORAS = Array.from({ length: 24 }, (_, i) => i);

export function minutosDe(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function horaDe(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function limitar(minutos: number): number {
  return Math.min(Math.max(minutos, 0), MINUTOS_NO_DIA - PASSO_ARRASTE_MINUTOS);
}

function minutosNaGrade(bloco: Bloco, medidas: Medidas): number {
  if (bloco.hora !== null) {
    const passos = Math.round(medidas.deltaY / PX_POR_PASSO);
    return limitar(minutosDe(bloco.hora) + passos * PASSO_ARRASTE_MINUTOS);
  }
  const passos = Math.floor((medidas.ponteiroY - medidas.topoAlvo) / PX_POR_PASSO);
  return limitar(passos * PASSO_ARRASTE_MINUTOS);
}

export function soltar(bloco: Bloco, alvo: Alvo, medidas: Medidas): Bloco {
  switch (alvo.tipo) {
    case "faixa":
      return { ...bloco, data: alvo.data, hora: null };
    case "mes":
      return { ...bloco, data: alvo.data };
    case "grade":
      return {
        ...bloco,
        data: alvo.data,
        hora: horaDe(minutosNaGrade(bloco, medidas)),
      };
  }
}

export function rotulo(bloco: Bloco): string {
  return bloco.hora === null
    ? `${bloco.titulo}, ${bloco.data}`
    : `${bloco.titulo}, ${bloco.data} ${bloco.hora}`;
}

export const BLOCOS_INICIAIS: Bloco[] = [
  { id: "a", titulo: "Tarefa A", data: "2026-10-06", hora: "10:00" },
  { id: "b", titulo: "Tarefa B", data: "2026-10-07", hora: "09:00" },
  { id: "c", titulo: "Tarefa C", data: "2026-10-05", hora: null },
  { id: "d", titulo: "Tarefa D", data: "2026-10-08", hora: "13:30" },
  { id: "e", titulo: "Tarefa E", data: "2026-10-15", hora: "08:30" },
  { id: "f", titulo: "Tarefa F", data: "2026-10-15", hora: null },
];
