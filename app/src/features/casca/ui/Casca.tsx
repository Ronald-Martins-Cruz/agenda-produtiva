import { useMemo, useState, type ReactNode } from "react";

import { useLayoutCompacto } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";

import type { DestinosDaGaveta, Tela } from "../model";
import { Cabecalho } from "./_Cabecalho";
import { ContextoEspacos } from "./_contextoEspacos";
import { Gaveta } from "./_Gaveta";
import { GavetaCompacta } from "./_GavetaCompacta";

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
 * A moldura comum da Agenda, do Backlog, da Análise e de Categorias:
 * cabeçalho, gaveta de navegação e o painel principal, sobre o fundo
 * `--superficie`. O ≡ recolhe e mostra a gaveta; o estado dura enquanto a
 * casca estiver montada (trocar de tela, de visão ou de data não o perde;
 * recarregar a página a mostra de novo). A tela aberta põe no cabeçalho e na
 * gaveta o que é dela, com o `NoCabecalho` e o `NaGaveta`.
 *
 * No compacto (abaixo de `LARGURA_LAYOUT_LARGO_PX`), o cabeçalho tem duas
 * linhas, a gaveta é uma folha sobre o conteúdo, fechada por padrão, e o
 * painel ocupa a largura toda, sem margens nem cantos. A gaveta do largo e a
 * folha têm cada uma o seu estado: cruzar a largura não leva um para o outro
 * (e sair do compacto fecha a folha).
 */
export function Casca({ telaAtual, destinos, menuUsuario, children }: PropsCasca) {
  const compacto = useLayoutCompacto();
  const [abertaNoLargo, setAbertaNoLargo] = useState(true);
  const [abertaNoCompacto, setAbertaNoCompacto] = useState(false);
  const [compactoAntes, setCompactoAntes] = useState(compacto);
  if (compacto !== compactoAntes) {
    setCompactoAntes(compacto);
    setAbertaNoCompacto(false);
  }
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
      >
        <Cabecalho
          gavetaAberta={compacto ? abertaNoCompacto : abertaNoLargo}
          aoAlternarGaveta={() => {
            if (compacto) {
              setAbertaNoCompacto((aberta) => !aberta);
            } else {
              setAbertaNoLargo((aberta) => !aberta);
            }
          }}
          menuUsuario={menuUsuario}
          refEspaco={setEspacoCabecalho}
        />
        <div className="flex min-h-0 flex-1">
          {compacto ? (
            <GavetaCompacta
              aberta={abertaNoCompacto}
              aoMudar={setAbertaNoCompacto}
              telaAtual={telaAtual}
              destinos={destinos}
              refEspaco={setEspacoGaveta}
            />
          ) : (
            <Gaveta
              aberta={abertaNoLargo}
              telaAtual={telaAtual}
              destinos={destinos}
              refEspaco={setEspacoGaveta}
            />
          )}
          <main
            className={cn(
              "flex min-w-0 flex-1 flex-col overflow-hidden bg-background largo:mr-4 largo:mb-4 largo:rounded-painel",
              !abertaNoLargo && "largo:ml-4",
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </ContextoEspacos.Provider>
  );
}
