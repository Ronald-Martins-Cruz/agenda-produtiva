import { Timer } from "lucide-react";

import { CampoDuracao } from "@/shared/ui/CampoDuracao";

import { comFeitoEm, type FormularioEdicao } from "../model";

type PropsCampoFeitoEm = {
  formulario: FormularioEdicao;
  alterar: (campos: Partial<FormularioEdicao>) => void;
};

/**
 * O tempo realizado na página de edição (fase 58): na tarefa que abriu
 * concluída com duração, o campo "Feito em" (`CampoDuracao`, o mesmo dos
 * detalhes), aberto com o tempo feito. O vazio não vale. Some quando a
 * tarefa fica sem duração (`comFeitoEm`).
 */
export function CampoFeitoEm({ formulario, alterar }: PropsCampoFeitoEm) {
  const { feitoEm } = formulario;
  if (feitoEm === null || !comFeitoEm(formulario)) {
    return null;
  }
  return (
    <div className="flex items-start gap-4">
      <Timer aria-hidden className="mt-2 size-5 shrink-0 text-muted-foreground" />
      <CampoDuracao
        rotulo="Feito em"
        valor={feitoEm}
        aoMudar={(valor) => {
          alterar({ feitoEm: valor });
        }}
        vazioValido={false}
      />
    </div>
  );
}
