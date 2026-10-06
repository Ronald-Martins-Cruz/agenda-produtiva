import { type ComponentType, type CSSProperties, type ReactNode } from "react";
import { Popover } from "radix-ui";

import {
  ALTURA_HORA_PX,
  HORAS,
  MES,
  SEMANA,
  minutosDe,
  rotulo,
  type Alvo,
  type Bloco,
} from "@/routes/__spike/arraste/modelo";

export type PropsZona = {
  alvo: Alvo;
  className: string;
  rotulo: string;
  children?: ReactNode;
};

export type PropsBloco = {
  bloco: Bloco;
  aoClicar: () => void;
};

export type Implementacao = {
  Zona: ComponentType<PropsZona>;
  Bloco: ComponentType<PropsBloco>;
};

type PropsVisao = {
  impl: Implementacao;
  blocos: Bloco[];
  selecionado: string | null;
  abrir: (id: string) => void;
  fechar: () => void;
};

type PropsComDetalhes = Omit<PropsVisao, "blocos"> & {
  bloco: Bloco;
  className: string;
  style?: CSSProperties;
};

function BlocoComDetalhes(props: PropsComDetalhes) {
  const { impl, bloco, selecionado, abrir, fechar } = props;
  return (
    <Popover.Root
      open={selecionado === bloco.id}
      onOpenChange={(aberto) => {
        if (!aberto) {
          fechar();
        }
      }}
    >
      <Popover.Anchor asChild>
        <div className={props.className} style={props.style}>
          <impl.Bloco bloco={bloco} aoClicar={() => abrir(bloco.id)} />
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          aria-label="Detalhes"
          side="right"
          className="z-50 rounded-lg border bg-white p-4 text-sm shadow-lg"
        >
          <p className="font-medium">{bloco.titulo}</p>
          <p>{rotulo(bloco)}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const COLUNAS = "grid grid-cols-[56px_repeat(7,1fr)]";

export function Semana(props: PropsVisao) {
  const { impl, blocos } = props;
  return (
    <div className="flex h-full flex-col">
      <div className={COLUNAS}>
        <div />
        {SEMANA.map((data) => (
          <div key={data} className="py-2 text-center text-xs">
            {data}
          </div>
        ))}
      </div>
      <div className={`${COLUNAS} border-b`}>
        <div className="text-[10px]">dia inteiro</div>
        {SEMANA.map((data) => (
          <impl.Zona
            key={data}
            alvo={{ tipo: "faixa", data }}
            rotulo={`Dia inteiro ${data}`}
            className="flex min-h-10 flex-col gap-0.5 border-l p-0.5"
          >
            {blocos
              .filter((b) => b.data === data && b.hora === null)
              .map((b) => (
                <BlocoComDetalhes key={b.id} {...props} bloco={b} className="h-6" />
              ))}
          </impl.Zona>
        ))}
      </div>
      <GradeHoras {...props} />
    </div>
  );
}

function GradeHoras(props: PropsVisao) {
  const { impl, blocos } = props;
  return (
    <div
      className="min-h-0 flex-1 overflow-y-auto"
      aria-label="Grade de horas"
      ref={(el) => {
        if (el !== null && el.dataset.rolado === undefined) {
          el.scrollTop = 7 * ALTURA_HORA_PX;
          el.dataset.rolado = "sim";
        }
      }}
    >
      <div className={COLUNAS} style={{ height: 24 * ALTURA_HORA_PX }}>
        <div className="relative">
          {HORAS.map((h) => (
            <span
              key={h}
              className="absolute right-2 text-[10px]"
              style={{ top: h * ALTURA_HORA_PX - 6 }}
            >
              {h === 0 ? "" : `${h}:00`}
            </span>
          ))}
        </div>
        {SEMANA.map((data) => (
          <impl.Zona
            key={data}
            alvo={{ tipo: "grade", data }}
            rotulo={`Coluna ${data}`}
            className="relative border-l bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_47px,#e5e7eb_47px,#e5e7eb_48px)]"
          >
            {blocos
              .filter((b) => b.data === data && b.hora !== null)
              .map((b) => (
                <BlocoComDetalhes
                  key={b.id}
                  {...props}
                  bloco={b}
                  className="absolute right-1 left-0"
                  style={{
                    top: (minutosDe(b.hora ?? "00:00") / 60) * ALTURA_HORA_PX,
                    height: ALTURA_HORA_PX - 2,
                  }}
                />
              ))}
          </impl.Zona>
        ))}
      </div>
    </div>
  );
}

function ordenar(a: Bloco, b: Bloco): number {
  return (a.hora ?? "").localeCompare(b.hora ?? "");
}

export function Mes(props: PropsVisao) {
  const { impl, blocos } = props;
  return (
    <div className="grid h-full grid-cols-7 grid-rows-6 border-t border-l">
      {MES.map((data) => (
        <impl.Zona
          key={data}
          alvo={{ tipo: "mes", data }}
          rotulo={`Dia ${data}`}
          className="flex flex-col gap-0.5 border-r border-b p-1"
        >
          <span className="text-center text-xs">{data.slice(8)}</span>
          {blocos
            .filter((b) => b.data === data)
            .sort(ordenar)
            .map((b) => (
              <BlocoComDetalhes key={b.id} {...props} bloco={b} className="h-6" />
            ))}
        </impl.Zona>
      ))}
    </div>
  );
}
