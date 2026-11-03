import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { DialogoEscopo } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";
import { PopoverOuFolha } from "@/shared/ui/PopoverOuFolha";

import { caminhoDaEdicao } from "../model";
import { BarraDetalhes } from "./_BarraDetalhes";
import { ConteudoDetalhes } from "./_ConteudoDetalhes";
import type { AlvoDetalhes } from "./ControleDetalhes";
import { useAcoesTarefa } from "./_useAcoesTarefa";

type PropsDetalhesAbertos = {
  alvo: AlvoDetalhes;
  hoje: DataCivil;
  fechar: () => void;
};

/**
 * Onde está o fluxo dos detalhes abertos: o popover; e, ao excluir uma
 * ocorrência de série, o diálogo de escopo no lugar dele ("cancelado" fecha
 * tudo sem excluir). Enquanto a exclusão com escopo espera a API, nenhum dos
 * dois aparece; se a API recusar, o popover volta com o erro.
 */
export function DetalhesAbertos({ alvo, hoje, fechar }: PropsDetalhesAbertos) {
  const { ocorrencia, ancora } = alvo;
  const [etapa, setEtapa] = useState<"detalhes" | "escopo" | "excluindo">(
    "detalhes",
  );
  const acoes = useAcoesTarefa(ocorrencia, fechar);
  const navegar = useNavigate();
  const { pathname } = useLocation();

  return (
    <>
      <PopoverOuFolha
        aberto={etapa === "detalhes"}
        aoMudarAberto={(aberto) => {
          if (!aberto) {
            fechar();
          }
        }}
        ancora={ancora}
        rotulo="Detalhes da tarefa"
        largura="w-100"
      >
        <BarraDetalhes
          ocupado={acoes.ocupado}
          aoEditar={() => {
            fechar();
            // A página de edição (fase 13) volta para esta agenda e abre
            // com a ocorrência como ela está aqui (mesmo movida).
            void navegar(caminhoDaEdicao(ocorrencia), {
              state: { voltar: pathname, ocorrencia },
            });
          }}
          aoExcluir={() => {
            if (ocorrencia.repetida) {
              setEtapa("escopo");
            } else {
              void acoes.excluir(null);
            }
          }}
          aoFechar={fechar}
        />
        <ConteudoDetalhes
          ocorrencia={ocorrencia}
          hoje={hoje}
          ocupado={acoes.ocupado}
          erro={acoes.erro}
          aoAlternarConclusao={() => {
            void acoes.alternarConclusao();
          }}
          aoAlternarNaoFeita={() => {
            void acoes.alternarNaoFeita();
          }}
          aoCorrigirTempo={(minutos) => {
            void acoes.corrigirTempo(minutos);
          }}
        />
      </PopoverOuFolha>
      <DialogoEscopo
        aberto={etapa === "escopo"}
        titulo="Excluir tarefa recorrente"
        aoResponder={(resposta) => {
          if (resposta === "cancelado") {
            fechar();
            return;
          }
          setEtapa("excluindo");
          void acoes.excluir(resposta).then((excluiu) => {
            if (!excluiu) {
              setEtapa("detalhes");
            }
          });
        }}
      />
    </>
  );
}
