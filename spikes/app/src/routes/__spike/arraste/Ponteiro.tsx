import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type PointerEvent as EventoPonteiroReact,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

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

type Inicio = {
  x0: number;
  y0: number;
  offsetX: number;
  offsetY: number;
  largura: number;
  altura: number;
};

type Arraste = Inicio & { bloco: Bloco; x: number; y: number };

type Contexto = {
  iniciar: (e: EventoPonteiroReact<HTMLElement>, bloco: Bloco) => void;
  arrastandoId: string | null;
  arrastouRef: RefObject<boolean>;
};

const ContextoPonteiro = createContext<Contexto | null>(null);

function useContextoPonteiro(): Contexto {
  const ctx = useContext(ContextoPonteiro);
  if (ctx === null) {
    throw new Error("ProvedorPonteiro ausente");
  }
  return ctx;
}

function ZonaPonteiro({ alvo, className, rotulo: nome, children }: PropsZona) {
  return (
    <div data-alvo={idDoAlvo(alvo)} aria-label={nome} className={className}>
      {children}
    </div>
  );
}

function BlocoPonteiro({ bloco, aoClicar }: PropsBloco) {
  const { iniciar, arrastandoId, arrastouRef } = useContextoPonteiro();
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={rotulo(bloco)}
      onPointerDown={(e) => iniciar(e, bloco)}
      onClick={() => {
        if (arrastouRef.current) {
          arrastouRef.current = false;
          return;
        }
        aoClicar();
      }}
      className="h-full cursor-pointer touch-none truncate rounded bg-sky-600 px-1 text-xs text-white select-none"
      style={{ opacity: arrastandoId === bloco.id ? 0.4 : 1 }}
    >
      {bloco.titulo} {bloco.hora ?? ""}
    </div>
  );
}

export const implPonteiro: Implementacao = {
  Zona: ZonaPonteiro,
  Bloco: BlocoPonteiro,
};

function alvoSob(x: number, y: number): { alvo: Alvo; topo: number } | null {
  const el = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>("[data-alvo]");
  const alvo = el ? alvoDoId(el.dataset.alvo ?? "") : null;
  if (!el || alvo === null) {
    return null;
  }
  return { alvo, topo: el.getBoundingClientRect().top };
}

function lerInicio(e: EventoPonteiroReact<HTMLElement>): Inicio {
  const caixa = e.currentTarget.getBoundingClientRect();
  return {
    x0: e.clientX,
    y0: e.clientY,
    offsetX: e.clientX - caixa.left,
    offsetY: e.clientY - caixa.top,
    largura: caixa.width,
    altura: caixa.height,
  };
}

export function ProvedorPonteiro(props: {
  aoSoltar: AoSoltar;
  children: ReactNode;
}) {
  const { aoSoltar } = props;
  const [arraste, setArraste] = useState<Arraste | null>(null);
  const arrastouRef = useRef(false);

  const iniciar = useCallback(
    (e: EventoPonteiroReact<HTMLElement>, bloco: Bloco) => {
      if (e.button !== 0) {
        return;
      }
      arrastouRef.current = false;
      const inicio = lerInicio(e);
      let ativo = false;
      const mover = (ev: PointerEvent) => {
        const distancia = Math.hypot(ev.clientX - inicio.x0, ev.clientY - inicio.y0);
        if (!ativo && distancia < LIMIAR_ARRASTE_PX) {
          return;
        }
        ativo = true;
        setArraste({ ...inicio, bloco, x: ev.clientX, y: ev.clientY });
      };
      const terminar = (ev: PointerEvent) => {
        window.removeEventListener("pointermove", mover);
        window.removeEventListener("pointerup", terminar);
        setArraste(null);
        if (!ativo) {
          return;
        }
        arrastouRef.current = true;
        const sob = alvoSob(ev.clientX, ev.clientY);
        if (sob !== null) {
          aoSoltar(bloco.id, sob.alvo, {
            deltaY: ev.clientY - inicio.y0,
            ponteiroY: ev.clientY,
            topoAlvo: sob.topo,
          });
        }
      };
      window.addEventListener("pointermove", mover);
      window.addEventListener("pointerup", terminar);
    },
    [aoSoltar],
  );

  return (
    <ContextoPonteiro
      value={{ iniciar, arrastandoId: arraste?.bloco.id ?? null, arrastouRef }}
    >
      {props.children}
      {arraste !== null &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 truncate rounded bg-sky-700 px-1 text-xs text-white shadow-lg"
            style={{
              left: arraste.x - arraste.offsetX,
              top: arraste.y - arraste.offsetY,
              width: arraste.largura,
              height: arraste.altura,
            }}
          >
            {arraste.bloco.titulo}
          </div>,
          document.body,
        )}
    </ContextoPonteiro>
  );
}
