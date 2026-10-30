import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  alteracaoService,
  useAlteracoes,
  type AvisoDoCanto as Aviso,
} from "@/entities/alteracao";
import { DURACAO_AVISO_DESFAZER_MS } from "@/shared/config/constantes";
import { usePorCimaDasFolhas } from "@/shared/ui/porCimaDasFolhas";

import { FALHA_AO_DESFAZER, textoDoAviso } from "./_textos";

type PropsAvisoAberto = {
  aviso: Aviso;
  /** O que a tela recarrega depois do "Desfazer" (a grade, o quadro). */
  recarregar: () => Promise<void>;
};

/**
 * O aviso aberto: o texto, "Desfazer" (com `aviso` de desfazer) e o "×".
 * Some em `DURACAO_AVISO_DESFAZER_MS`; "Desfazer" chama a API e `recarregar`.
 */
export function AvisoAberto({ aviso, recarregar }: PropsAvisoAberto) {
  const { avisarFalhaSe, fecharAviso } = useAlteracoes();
  const [ocupado, setOcupado] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  usePorCimaDasFolhas(caixa);

  useEffect(() => {
    const espera = setTimeout(() => {
      fecharAviso(aviso);
    }, DURACAO_AVISO_DESFAZER_MS);
    return () => {
      clearTimeout(espera);
    };
  }, [aviso, fecharAviso]);

  const desfazer = async (): Promise<void> => {
    if (aviso.tipo !== "desfazer") {
      return;
    }
    setOcupado(true);
    try {
      await alteracaoService.desfazer(aviso.alteracao.id);
    } catch {
      avisarFalhaSe(aviso, FALHA_AO_DESFAZER);
      return;
    }
    await recarregar();
    fecharAviso(aviso);
  };

  return createPortal(
    <div
      ref={caixa}
      role="alert"
      className="fixed bottom-6 left-6 z-50 flex items-center gap-3 rounded-md bg-foreground py-2 pr-2 pl-4 text-sm text-background shadow-popover max-largo:pointer-events-auto max-largo:right-4 max-largo:bottom-4 max-largo:left-4 max-largo:z-60 max-largo:[&>button:first-of-type]:ml-auto"
    >
      {aviso.tipo === "desfazer"
        ? textoDoAviso(aviso.alteracao.acao)
        : aviso.mensagem}
      {aviso.tipo === "desfazer" ? (
        <button
          type="button"
          disabled={ocupado}
          onClick={() => {
            void desfazer();
          }}
          className="rounded px-2 py-1 font-medium hover:bg-background/15 disabled:opacity-60"
        >
          Desfazer
        </button>
      ) : null}
      <button
        type="button"
        aria-label="Fechar"
        onClick={() => {
          fecharAviso(aviso);
        }}
        className="flex size-7 items-center justify-center rounded-full hover:bg-background/15"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>,
    document.body,
  );
}
