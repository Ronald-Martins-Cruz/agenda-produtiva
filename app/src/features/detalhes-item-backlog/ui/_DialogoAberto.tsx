import { useState } from "react";
import { useNavigate } from "react-router-dom";

import type { ItemBacklog } from "@/entities/backlog";
import { usePreferencias } from "@/entities/preferencias";
import { caminhoDaVisao } from "@/entities/visao";

import { ConfirmarExclusao } from "./_ConfirmarExclusao";
import { EtapaDetalhes } from "./_EtapaDetalhes";
import { FormularioAgendar } from "./_FormularioAgendar";
import { JanelaDoItem } from "./_JanelaDoItem";
import { TEXTOS } from "./_textos";
import { useAcoesItem } from "./_useAcoesItem";

type Etapa = "detalhes" | "agendar" | "reagendar" | "excluir";

type PropsDialogoAberto = { item: ItemBacklog; aoFechar: () => void };

/**
 * A janela aberta e a etapa em que ela está: os detalhes; o formulário do
 * Agendar ou do "Não fiz e agendar de novo"; ou a confirmação de "Excluir".
 * A janela se chama como a etapa ("Detalhes do item", "Agendar", "Excluir
 * item?"). Esc e o clique fora fecham tudo. No largo, um diálogo; no
 * compacto, uma folha pela base (`JanelaDoItem`).
 */
export function DialogoAberto({ item, aoFechar }: PropsDialogoAberto) {
  const [etapa, setEtapa] = useState<Etapa>("detalhes");
  const acoes = useAcoesItem(item, aoFechar);
  const navegar = useNavigate();
  const { visaoInicial } = usePreferencias().preferencias;
  const irPara = (proxima: Etapa): void => {
    acoes.limparErro();
    setEtapa(proxima);
  };

  return (
    <JanelaDoItem
      rotulo={etapa === "detalhes" ? TEXTOS.detalhes : undefined}
      aoFechar={aoFechar}
    >
      {etapa === "detalhes" ? (
        <EtapaDetalhes
          item={item}
          acoes={acoes}
          aoAgendar={() => {
            irPara("agendar");
          }}
          aoReagendar={() => {
            irPara("reagendar");
          }}
          aoExcluir={() => {
            irPara("excluir");
          }}
          aoVerNaAgenda={() => {
            if (item.tarefaAgendada !== null) {
              aoFechar();
              void navegar(caminhoDaVisao(visaoInicial, item.tarefaAgendada.data));
            }
          }}
          aoFechar={aoFechar}
        />
      ) : null}
      {etapa === "agendar" || etapa === "reagendar" ? (
        <FormularioAgendar
          titulo={etapa === "agendar" ? TEXTOS.agendar : TEXTOS.reagendar}
          ocupado={acoes.ocupado}
          erro={acoes.erro}
          aoSalvar={(dados) => {
            void (etapa === "agendar" ? acoes.agendar(dados) : acoes.reagendar(dados));
          }}
          aoCancelar={() => {
            irPara("detalhes");
          }}
        />
      ) : null}
      {etapa === "excluir" ? (
        <ConfirmarExclusao
          titulo={item.titulo}
          ocupado={acoes.ocupado}
          erro={acoes.erro}
          aoConfirmar={() => {
            void acoes.excluir();
          }}
          aoCancelar={() => {
            irPara("detalhes");
          }}
        />
      ) : null}
    </JanelaDoItem>
  );
}
