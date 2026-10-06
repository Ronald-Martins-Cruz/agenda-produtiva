import { useSearchParams } from "react-router-dom";

// Spike da fase 01: cartao de teste cego para medir o que o agente enxerga num
// print. A verdade vai num atributo; o spec a grava em JSON ao lado do PNG.

function gerador(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralhar<T>(itens: T[], aleatorio: () => number): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(aleatorio() * (i + 1));
    const a = copia[i] as T;
    copia[i] = copia[j] as T;
    copia[j] = a;
  }
  return copia;
}

function hex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function montar(semente: number) {
  const aleatorio = gerador(semente);
  const canal = () => Math.floor(aleatorio() * 256);
  const cores = Array.from({ length: 6 }, () => hex(canal(), canal(), canal()));
  const pares = embaralhar([0, 2, 4, 8, 16], aleatorio).map((d) => {
    const base = 60 + Math.floor(aleatorio() * 120);
    return { d, a: hex(base, base, base), b: hex(base + d, base + d, base + d) };
  });
  const vaos = embaralhar([8, 9, 10, 12, 16], aleatorio);
  const alturas = embaralhar([40, 41, 42, 44, 48], aleatorio);
  const fontes = embaralhar([12, 13, 14, 16, 20], aleatorio);
  return { cores, pares, vaos, alturas, fontes };
}

export function PaginaVisual() {
  const [params] = useSearchParams();
  const v = montar(Number(params.get("semente") ?? "1"));
  return (
    <main
      className="flex min-h-svh flex-col gap-6 bg-white p-6 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
      data-verdade={JSON.stringify(v)}
    >
      <h1 className="text-lg">Cartao de teste</h1>
      <section className="flex gap-4">
        {v.cores.map((c, i) => (
          <div key={c + String(i)} className="flex flex-col items-center gap-1">
            <div className="h-16 w-24" style={{ background: c }} />
            <span className="text-xs">C{i + 1}</span>
          </div>
        ))}
      </section>
      <section className="flex gap-6">
        {v.pares.map((p, i) => (
          <div key={p.a + String(i)} className="flex flex-col items-center gap-1">
            <div className="flex">
              <div className="h-16 w-16" style={{ background: p.a }} />
              <div className="h-16 w-16" style={{ background: p.b }} />
            </div>
            <span className="text-xs">P{i + 1}</span>
          </div>
        ))}
      </section>
      <section className="flex flex-col gap-3">
        {v.vaos.map((g, i) => (
          <div key={`v${String(i)}`} className="flex items-center gap-3">
            <span className="w-8 text-xs">V{i + 1}</span>
            <div className="flex" style={{ gap: g }}>
              <div className="h-6 w-24 bg-sky-600" />
              <div className="h-6 w-24 bg-sky-600" />
            </div>
          </div>
        ))}
      </section>
      <section className="flex items-end gap-4">
        {v.alturas.map((h, i) => (
          <div key={`a${String(i)}`} className="flex flex-col items-center gap-1">
            <div className="w-10 bg-amber-500" style={{ height: h }} />
            <span className="text-xs">A{i + 1}</span>
          </div>
        ))}
      </section>
      <section className="flex flex-col gap-2">
        {v.fontes.map((f, i) => (
          <p key={`f${String(i)}`} style={{ fontSize: f }}>
            F{i + 1}: Reunião de planejamento 10:00
          </p>
        ))}
      </section>
    </main>
  );
}
