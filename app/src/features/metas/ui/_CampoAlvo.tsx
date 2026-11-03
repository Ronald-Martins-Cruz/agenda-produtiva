import { CampoCategoria } from "@/entities/tarefa";

import type { AlvoEscolhido } from "../model";
import { TEXTOS } from "./_textos";

type PropsCampoAlvo = {
  alvo: AlvoEscolhido | null;
  aoMudar: (alvo: AlvoEscolhido) => void;
};

/**
 * O alvo da meta nova: o campo de categoria da tarefa (design §5.5, só as
 * ativas, com o filtro), com "Todas as tarefas" no topo. Começa vazio, como
 * na tarefa, e quem usa não salva sem ele.
 */
export function CampoAlvo({ alvo, aoMudar }: PropsCampoAlvo) {
  return (
    <CampoCategoria
      categoriaId={alvo?.tipo === "categoria" ? alvo.id : null}
      aoMudar={(id) => {
        aoMudar({ tipo: "categoria", id });
      }}
      semCategoria={{
        texto: TEXTOS.todas,
        escolhida: alvo?.tipo === "todas",
        aoEscolher: () => {
          aoMudar({ tipo: "todas" });
        },
      }}
    />
  );
}
