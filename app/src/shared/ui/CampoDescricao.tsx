import { TextAlignStart } from "lucide-react";
import { useState } from "react";

import { DESCRICAO_MAXIMA } from "@/shared/config/constantes";
import { cn } from "@/shared/lib/tailwind";
import { Textarea } from "@/shared/shadcn/textarea";
import { TextoMarkdown } from "@/shared/ui/TextoMarkdown";

type PropsCampoDescricao = {
  descricao: string;
  aoMudar: (descricao: string) => void;
  /** Classe de altura do textarea (ex.: `"max-h-40 min-h-10"` ou `"min-h-32"`). */
  altura?: string;
};

/**
 * Campo de descrição em Markdown com alternância entre "Escrever" e
 * "Visualizar", compartilhado entre criação, edição e backlog.
 */
export function CampoDescricao({
  descricao,
  aoMudar,
  altura = "max-h-40 min-h-10",
}: PropsCampoDescricao) {
  const [visualizando, setVisualizando] = useState(false);
  return (
    <div className="flex items-start gap-4">
      <TextAlignStart aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-linha bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setVisualizando(false);
              }}
              className={cn(
                "rounded px-2 py-0.5 transition-colors",
                !visualizando
                  ? "bg-background font-medium text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Escrever
            </button>
            <button
              type="button"
              onClick={() => {
                setVisualizando(true);
              }}
              className={cn(
                "rounded px-2 py-0.5 transition-colors",
                visualizando
                  ? "bg-background font-medium text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Visualizar
            </button>
          </div>
          <span className="text-xs text-muted-foreground">Markdown</span>
        </div>
        {visualizando ? (
          <div
            className={cn(
              "overflow-y-auto rounded-md border border-input bg-transparent px-3 py-2",
              altura,
            )}
          >
            {descricao.trim() === "" ? (
              <p className="text-sm text-muted-foreground">Sem descrição.</p>
            ) : (
              <TextoMarkdown texto={descricao} />
            )}
          </div>
        ) : (
          <Textarea
            aria-label="Descrição"
            placeholder="Adicionar descrição"
            maxLength={DESCRICAO_MAXIMA}
            value={descricao}
            onChange={(evento) => {
              aoMudar(evento.target.value);
            }}
            className={altura}
          />
        )}
      </div>
    </div>
  );
}
