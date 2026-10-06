import { useEffect, useRef, useState } from "react";

// Spike da fase 01: "hoje", linha da hora atual e aviso de 8 s sob page.clock.
const DURACAO_AVISO_MS = 8000;
const INTERVALO_LINHA_MS = 60_000;

function dois(n: number): string {
  return String(n).padStart(2, "0");
}

function hojeLocal(agora: Date): string {
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

function minutosLocais(agora: Date): number {
  return agora.getHours() * 60 + agora.getMinutes();
}

export function PaginaRelogio() {
  const [agora, setAgora] = useState(() => new Date());
  const [aviso, setAviso] = useState(false);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setInterval(() => setAgora(new Date()), INTERVALO_LINHA_MS);
    return () => window.clearInterval(id);
  }, []);

  const minutos = minutosLocais(agora);

  return (
    <main className="flex flex-col gap-2 p-4">
      <h1 className="text-lg">Spike relogio</h1>
      <p>Hoje: {hojeLocal(agora)}</p>
      <p>Minutos: {minutos}</p>
      <p>Fuso: {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
      <div className="relative h-24 border">
        <div
          aria-label="Hora atual"
          data-minutos={minutos}
          className="absolute right-0 left-0 h-0.5 bg-red-600"
          style={{ top: (minutos / 1440) * 96 }}
        />
      </div>
      <button
        type="button"
        className="w-fit rounded border px-3 py-1"
        onClick={() => {
          setAviso(true);
          window.clearTimeout(temporizador.current);
          temporizador.current = window.setTimeout(
            () => setAviso(false),
            DURACAO_AVISO_MS,
          );
        }}
      >
        Excluir
      </button>
      {aviso && <div role="status">Tarefa excluída · Desfazer</div>}
    </main>
  );
}
