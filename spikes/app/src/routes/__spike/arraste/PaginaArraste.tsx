import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { ProvedorDnd, implDnd } from "@/routes/__spike/arraste/DndKit";
import {
  BLOCOS_INICIAIS,
  soltar,
  type Alvo,
  type Medidas,
} from "@/routes/__spike/arraste/modelo";
import { ProvedorPonteiro, implPonteiro } from "@/routes/__spike/arraste/Ponteiro";
import { Mes, Semana, type Implementacao } from "@/routes/__spike/arraste/Visoes";

export function PaginaArraste() {
  const [params] = useSearchParams();
  const modo = params.get("modo") === "dndkit" ? "dndkit" : "ponteiro";
  const visao = params.get("visao") === "mes" ? "mes" : "semana";
  const [blocos, setBlocos] = useState(BLOCOS_INICIAIS);
  const [selecionado, setSelecionado] = useState<string | null>(null);

  const aoSoltar = useCallback((id: string, alvo: Alvo, medidas: Medidas) => {
    setBlocos((atuais) =>
      atuais.map((b) => (b.id === id ? soltar(b, alvo, medidas) : b)),
    );
  }, []);

  const visaoCom = (impl: Implementacao) => {
    const props = {
      impl,
      blocos,
      selecionado,
      abrir: setSelecionado,
      fechar: () => setSelecionado(null),
    };
    return visao === "mes" ? <Mes {...props} /> : <Semana {...props} />;
  };

  return (
    <main className="flex h-svh flex-col p-4">
      <h1 className="text-lg">
        Spike arraste ({modo}, {visao})
      </h1>
      <div className="min-h-0 flex-1">
        {modo === "dndkit" ? (
          <ProvedorDnd blocos={blocos} aoSoltar={aoSoltar}>
            {visaoCom(implDnd)}
          </ProvedorDnd>
        ) : (
          <ProvedorPonteiro aoSoltar={aoSoltar}>
            {visaoCom(implPonteiro)}
          </ProvedorPonteiro>
        )}
      </div>
    </main>
  );
}
