import { TextAlignStart } from "lucide-react";

import { DESCRICAO_MAXIMA } from "@/shared/config/constantes";
import { Textarea } from "@/shared/shadcn/textarea";

type PropsCampoDescricao = {
  descricao: string;
  aoMudar: (descricao: string) => void;
};

/** A descrição do popover rápido, com o ícone do Google ao lado. */
export function CampoDescricao({ descricao, aoMudar }: PropsCampoDescricao) {
  return (
    <div className="flex items-start gap-4">
      <TextAlignStart aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
      <Textarea
        aria-label="Descrição"
        placeholder="Adicionar descrição"
        maxLength={DESCRICAO_MAXIMA}
        value={descricao}
        onChange={(evento) => {
          aoMudar(evento.target.value);
        }}
        className="max-h-40 min-h-10"
      />
    </div>
  );
}
