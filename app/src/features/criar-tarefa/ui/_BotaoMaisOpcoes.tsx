import { useLocation, useNavigate } from "react-router-dom";

import { Button } from "@/shared/shadcn/button";

import { repeticaoDoFormulario, type FormularioCriacao } from "../model";

/** A página completa de uma tarefa nova (fase 13). */
const CAMINHO_NOVA_TAREFA = "/tarefas/nova";

type PropsBotaoMaisOpcoes = { formulario: FormularioCriacao };

/**
 * "Mais opções" (design §5.5): leva à página completa com o que já foi
 * digitado (inclusive a repetição escolhida). A página recebe, no estado da
 * navegação, `digitado` (os campos como estão) e `voltar` (esta agenda, para
 * onde ela volta).
 */
export function BotaoMaisOpcoes({ formulario }: PropsBotaoMaisOpcoes) {
  const navegar = useNavigate();
  const { pathname } = useLocation();
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-9 rounded-full px-4 text-primary"
      onClick={() => {
        void navegar(CAMINHO_NOVA_TAREFA, {
          state: {
            voltar: pathname,
            digitado: {
              ...formulario,
              repeticao: repeticaoDoFormulario(formulario),
            },
          },
        });
      }}
    >
      Mais opções
    </Button>
  );
}
