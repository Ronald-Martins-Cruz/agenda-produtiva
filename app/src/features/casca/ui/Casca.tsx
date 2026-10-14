import { useMemo, useState, type ReactNode } from "react";

import { LARGURA_MINIMA_PX } from "@/shared/config/constantes";
import { cn } from "@/shared/lib/tailwind";

import type { DestinosDaGaveta, Tela } from "../model";
import { Cabecalho } from "./_Cabecalho";
import { ContextoEspacos } from "./_contextoEspacos";
import { Gaveta } from "./_Gaveta";

type PropsCasca = {
  /** A tela aberta: o link dela fica marcado na gaveta. */
  telaAtual: Tela;
  /** Para onde o link de cada tela leva. */
  destinos: DestinosDaGaveta;
  /** O avatar com o menu do usuário (vem da feature de sessão, pela rota). */
  menuUsuario: ReactNode;
  /** O conteúdo da tela, no painel branco (a rota de layout passa o `Outlet`). */
  children?: ReactNode;
};

/**
 * A moldura comum da Agenda, da Análise e de Categorias: cabeçalho, gaveta de
 * navegação e o painel principal, sobre o fundo `--superficie`. O ≡ recolhe e
 * mostra a gaveta; o estado dura enquanto a casca estiver montada (trocar de
 * tela, de visão ou de data não o perde; recarregar a página a mostra de
 * novo). A tela aberta põe no cabeçalho e na gaveta o que é dela, com o
 * `NoCabecalho` e o `NaGaveta`.
 */
export function Casca({ telaAtual, destinos, menuUsuario, children }: PropsCasca) {
  const [gavetaAberta, setGavetaAberta] = useState(true);
  const [espacoCabecalho, setEspacoCabecalho] = useState<HTMLElement | null>(
    null,
  );
  const [espacoGaveta, setEspacoGaveta] = useState<HTMLElement | null>(null);
  const espacos = useMemo(
    () => ({ cabecalho: espacoCabecalho, gaveta: espacoGaveta }),
    [espacoCabecalho, espacoGaveta],
  );

  return (
    <ContextoEspacos.Provider value={espacos}>
      <div
        data-testid="casca"
        className="flex h-svh flex-col bg-superficie text-foreground"
        style={{ minWidth: LARGURA_MINIMA_PX }}
      >
        <Cabecalho
          gavetaAberta={gavetaAberta}
          aoAlternarGaveta={() => {
            setGavetaAberta((aberta) => !aberta);
          }}
          menuUsuario={menuUsuario}
          refEspaco={setEspacoCabecalho}
        />
        <div className="flex min-h-0 flex-1">
          <Gaveta
            aberta={gavetaAberta}
            telaAtual={telaAtual}
            destinos={destinos}
            refEspaco={setEspacoGaveta}
          />
          <main
            className={cn(
              "mr-4 mb-4 flex min-w-0 flex-1 flex-col overflow-hidden rounded-painel bg-background",
              !gavetaAberta && "ml-4",
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </ContextoEspacos.Provider>
  );
}
