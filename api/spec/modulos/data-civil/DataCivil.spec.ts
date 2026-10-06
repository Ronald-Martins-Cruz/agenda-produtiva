import { describe, expect, it } from "vitest";
import {
  type DataCivil,
  comparar,
  dataCivil,
  diaDaSemana,
  diasEntre,
  ehBissexto,
  ehDataCivil,
  ehHoraValida,
  ehUltimaNoMes,
  inicioDaSemana,
  ordinalNoMes,
  primeiroDoMes,
  somarDias,
  ultimoDoMes,
} from "../../../src/modulos/data-civil/DataCivil.js";

const d = (texto: string): DataCivil => dataCivil(texto);

describe("validacao", () => {
  it.each(["2026-10-06", "2024-02-29", "2000-02-29", "0001-01-01", "9999-12-31"])(
    "aceita %s",
    (texto) => {
      expect(ehDataCivil(texto)).toBe(true);
    },
  );

  it.each([
    "2026-02-30",
    "2026-13-01",
    "2026-00-10",
    "2026-10-00",
    "2026-04-31",
    "2025-02-29",
    "1900-02-29",
    "2026-1-06",
    "26-10-06",
    "2026-10-06T00:00",
    " 2026-10-06",
    "",
    "0000-01-01",
  ])("rejeita %j", (texto) => {
    expect(ehDataCivil(texto)).toBe(false);
    expect(() => dataCivil(texto)).toThrow(RangeError);
  });

  it.each(["00:00", "23:59", "09:05", "12:30"])("hora %s valida", (h) => {
    expect(ehHoraValida(h)).toBe(true);
  });

  it.each(["24:00", "23:60", "9:05", "12:3", "12:30:00", "", "ab:cd"])(
    "hora %j invalida",
    (h) => {
      expect(ehHoraValida(h)).toBe(false);
    },
  );
});

describe("somarDias e diasEntre", () => {
  it("vira o mes", () => {
    expect(somarDias(d("2026-01-31"), 1)).toBe("2026-02-01");
    expect(somarDias(d("2026-03-01"), -1)).toBe("2026-02-28");
  });

  it("vira o ano", () => {
    expect(somarDias(d("2026-12-31"), 1)).toBe("2027-01-01");
    expect(somarDias(d("2027-01-01"), -1)).toBe("2026-12-31");
  });

  it("passa por 29/02", () => {
    expect(somarDias(d("2024-02-28"), 1)).toBe("2024-02-29");
    expect(somarDias(d("2024-02-28"), 2)).toBe("2024-03-01");
    expect(somarDias(d("2025-02-28"), 1)).toBe("2025-03-01");
  });

  it("soma zero e muitos dias", () => {
    expect(somarDias(d("2026-10-06"), 0)).toBe("2026-10-06");
    expect(somarDias(d("2026-10-06"), 365)).toBe("2027-10-06");
  });

  it("diasEntre tem sinal", () => {
    expect(diasEntre(d("2026-10-06"), d("2026-10-06"))).toBe(0);
    expect(diasEntre(d("2026-10-06"), d("2026-10-09"))).toBe(3);
    expect(diasEntre(d("2026-10-09"), d("2026-10-06"))).toBe(-3);
    expect(diasEntre(d("2024-01-01"), d("2025-01-01"))).toBe(366);
  });

  it("nao depende do fuso (virada do horario de verao de 2018)", () => {
    expect(diasEntre(d("2018-11-03"), d("2018-11-05"))).toBe(2);
    expect(somarDias(d("2018-11-03"), 1)).toBe("2018-11-04");
    expect(somarDias(d("2018-11-04"), 1)).toBe("2018-11-05");
  });
});

describe("comparar", () => {
  it("ordena", () => {
    expect(comparar(d("2026-10-05"), d("2026-10-06"))).toBe(-1);
    expect(comparar(d("2026-10-06"), d("2026-10-06"))).toBe(0);
    expect(comparar(d("2027-01-01"), d("2026-12-31"))).toBe(1);
  });
});

describe("semana", () => {
  it("diaDaSemana: 0 = domingo", () => {
    expect(diaDaSemana(d("2026-10-04"))).toBe(0);
    expect(diaDaSemana(d("2026-10-05"))).toBe(1);
    expect(diaDaSemana(d("2026-10-10"))).toBe(6);
    expect(diaDaSemana(d("2000-01-01"))).toBe(6);
  });

  it("inicioDaSemana e o domingo", () => {
    expect(inicioDaSemana(d("2026-10-04"))).toBe("2026-10-04");
    expect(inicioDaSemana(d("2026-10-06"))).toBe("2026-10-04");
    expect(inicioDaSemana(d("2026-10-10"))).toBe("2026-10-04");
    expect(inicioDaSemana(d("2026-01-01"))).toBe("2025-12-28");
  });
});

describe("mes", () => {
  it("primeiroDoMes e ultimoDoMes", () => {
    expect(primeiroDoMes(d("2026-10-06"))).toBe("2026-10-01");
    expect(ultimoDoMes(d("2026-10-06"))).toBe("2026-10-31");
    expect(ultimoDoMes(d("2026-11-06"))).toBe("2026-11-30");
    expect(ultimoDoMes(d("2024-02-10"))).toBe("2024-02-29");
    expect(ultimoDoMes(d("2025-02-10"))).toBe("2025-02-28");
    expect(ultimoDoMes(d("2026-12-31"))).toBe("2026-12-31");
  });

  it("ehBissexto", () => {
    expect(ehBissexto(2024)).toBe(true);
    expect(ehBissexto(2000)).toBe(true);
    expect(ehBissexto(1900)).toBe(false);
    expect(ehBissexto(2026)).toBe(false);
  });

  it("ordinalNoMes vai de 1 a 5", () => {
    expect(ordinalNoMes(d("2026-10-01"))).toBe(1);
    expect(ordinalNoMes(d("2026-10-07"))).toBe(1);
    expect(ordinalNoMes(d("2026-10-08"))).toBe(2);
    expect(ordinalNoMes(d("2026-10-22"))).toBe(4);
    expect(ordinalNoMes(d("2026-10-29"))).toBe(5);
    expect(ordinalNoMes(d("2026-10-31"))).toBe(5);
  });

  it("ehUltimaNoMes: ultima ocorrencia daquele dia da semana", () => {
    expect(ehUltimaNoMes(d("2026-10-31"))).toBe(true);
    expect(ehUltimaNoMes(d("2026-10-25"))).toBe(true);
    expect(ehUltimaNoMes(d("2026-10-24"))).toBe(false);
    expect(ehUltimaNoMes(d("2026-10-29"))).toBe(true);
    expect(ehUltimaNoMes(d("2026-10-22"))).toBe(false);
    expect(ehUltimaNoMes(d("2024-02-29"))).toBe(true);
    expect(ehUltimaNoMes(d("2026-12-24"))).toBe(false);
    expect(ehUltimaNoMes(d("2026-12-31"))).toBe(true);
  });
});

// Referencia ingenua: anda um dia por vez com um calendario escrito aqui,
// sem Date, e compara com a implementacao real em 2000 pares aleatorios.
function criarPrng(semente: number): () => number {
  let estado = semente >>> 0;
  return () => {
    // mulberry32
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Triplo = { a: number; m: number; d: number };

function bissextoIngenuo(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

function diasNoMesIngenuo(ano: number, mes: number): number {
  const tabela = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mes === 2 && bissextoIngenuo(ano) ? 29 : (tabela[mes - 1] ?? 0);
}

function amanhaIngenuo(t: Triplo): Triplo {
  if (t.d < diasNoMesIngenuo(t.a, t.m)) return { ...t, d: t.d + 1 };
  if (t.m < 12) return { a: t.a, m: t.m + 1, d: 1 };
  return { a: t.a + 1, m: 1, d: 1 };
}

function texto(t: Triplo): string {
  const p = (n: number, w: number) => String(n).padStart(w, "0");
  return `${p(t.a, 4)}-${p(t.m, 2)}-${p(t.d, 2)}`;
}

describe("referencia ingenua, dia a dia (semente fixa)", () => {
  it("diasEntre, somarDias, diaDaSemana, ordinal e ultima conferem em 2000 pares", () => {
    const sorteio = criarPrng(20261006);
    const total = 365 * 60;
    // 01/01/1990 foi segunda-feira (1).
    const diaInicial = 1;

    const sequencia: {
      t: string;
      semana: number;
      ordinal: number;
      ultima: boolean;
    }[] = [];
    let atual: Triplo = { a: 1990, m: 1, d: 1 };
    for (let i = 0; i < total; i++) {
      sequencia.push({
        t: texto(atual),
        semana: (diaInicial + i) % 7,
        ordinal: Math.floor((atual.d - 1) / 7) + 1,
        ultima: atual.d + 7 > diasNoMesIngenuo(atual.a, atual.m),
      });
      atual = amanhaIngenuo(atual);
    }

    for (let i = 0; i < 2000; i++) {
      const x = Math.floor(sorteio() * total);
      const y = Math.floor(sorteio() * total);
      const ex = sequencia[x];
      const ey = sequencia[y];
      if (!ex || !ey) throw new Error("indice fora da sequencia");

      expect(diasEntre(d(ex.t), d(ey.t))).toBe(y - x);
      expect(somarDias(d(ex.t), y - x)).toBe(ey.t);
      expect(comparar(d(ex.t), d(ey.t))).toBe(Math.sign(x - y));
      expect(diaDaSemana(d(ex.t))).toBe(ex.semana);
      expect(ordinalNoMes(d(ex.t))).toBe(ex.ordinal);
      expect(ehUltimaNoMes(d(ex.t))).toBe(ex.ultima);
    }
  });
});
