import { useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";

import {
  LIMIAR_ARRASTE_PX,
  alvoDoId,
  idDoAlvo,
  rotulo,
  type Alvo,
  type Bloco,
  type Medidas,
} from "@/routes/__spike/arraste/modelo";
import {
  type Implementacao,
  type PropsBloco,
  type PropsZona,
} from "@/routes/__spike/arraste/Visoes";

type AoSoltar = (id: string, alvo: Alvo, medidas: Medidas) => void;

function ZonaDnd({ alvo, className, rotulo: nome, children }: PropsZona) {
  const id = idDoAlvo(alvo);
  const { setNodeRef } = useDroppable({ id });
  return (
    <div ref={setNodeRef} data-alvo={id} aria-label={nome} className={className}>
      {children}
    </div>
  );
}

function BlocoDnd({ bloco, aoClicar }: PropsBloco) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: bloco.id,
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      aria-label={rotulo(bloco)}
      onClick={aoClicar}
      className="h-full cursor-pointer touch-none truncate rounded bg-emerald-600 px-1 text-xs text-white select-none"
      style={{ opacity: isDragging ? 0.4 : 1 }}
    >
      {bloco.titulo} {bloco.hora ?? ""}
    </div>
  );
}

export const implDnd: Implementacao = { Zona: ZonaDnd, Bloco: BlocoDnd };

// O `delta` do dnd-kit soma o deslocamento de rolagem dos ancestrais; para
// saber onde o ponteiro esta de fato, guardamos o ultimo pointermove.
const ultimoPonteiro = { y: 0 };
window.addEventListener("pointermove", (ev) => {
  ultimoPonteiro.y = ev.clientY;
});

function medir(e: DragEndEvent): Medidas {
  const y0 = e.activatorEvent instanceof PointerEvent ? e.activatorEvent.clientY : 0;
  const el = document.querySelector(`[data-alvo="${String(e.over?.id)}"]`);
  document.body.dataset.diagnostico = JSON.stringify({
    deltaDnd: e.delta.y,
    deltaReal: ultimoPonteiro.y - y0,
  });
  return {
    deltaY: ultimoPonteiro.y - y0,
    ponteiroY: ultimoPonteiro.y,
    topoAlvo: el?.getBoundingClientRect().top ?? 0,
  };
}

export function ProvedorDnd(props: {
  blocos: Bloco[];
  aoSoltar: AoSoltar;
  children: ReactNode;
}) {
  const sensores = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: LIMIAR_ARRASTE_PX },
    }),
  );
  const [ativo, setAtivo] = useState<Bloco | null>(null);

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={pointerWithin}
      autoScroll={false}
      onDragStart={(e) => {
        setAtivo(props.blocos.find((b) => b.id === e.active.id) ?? null);
      }}
      onDragCancel={() => setAtivo(null)}
      onDragEnd={(e) => {
        setAtivo(null);
        const alvo = e.over ? alvoDoId(String(e.over.id)) : null;
        if (alvo !== null) {
          props.aoSoltar(String(e.active.id), alvo, medir(e));
        }
      }}
    >
      {props.children}
      <DragOverlay dropAnimation={null}>
        {ativo ? (
          <div className="h-full truncate rounded bg-emerald-700 px-1 text-xs text-white shadow-lg">
            {ativo.titulo}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
