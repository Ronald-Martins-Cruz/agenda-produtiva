import { useState } from "react";

import { cadastroDeMetasService, MEDIDAS_META, PERIODOS_META } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";

import { pedidoDaNovaMeta, RASCUNHO_INICIAL, VALOR_VAZIO, type RascunhoNovaMeta } from "../model";
import { Alternativas } from "./_Alternativas";
import { BotoesDaJanela } from "./_BotoesDaJanela";
import { CampoAlvo } from "./_CampoAlvo";
import { CamposDoPeriodo } from "./_CamposDoPeriodo";
import { CampoValor } from "./_CampoValor";
import { JanelaDaMeta } from "./_JanelaDaMeta";
import { RecusaDaApi } from "./_RecusaDaApi";
import { NOME_DA_MEDIDA, NOME_DO_PERIODO, TEXTOS } from "./_textos";
import { useExecutar } from "./_useExecutar";

type PropsFormularioNovaMeta = {
  hoje: DataCivil;
  recarregar: () => Promise<void>;
  fechar: () => void;
};

/**
 * "Nova meta" (escopo v3.2 §4.1): o alvo (o campo de categoria da tarefa, só
 * as ativas, com "Todas as tarefas" no topo), a medida, o valor e o período
 * (toda semana, ou o fixo com De e Até). "Salvar" fica desabilitado até tudo
 * valer e manda `POST /metas?hoje`; a recusa da API aparece aqui, e a janela
 * continua aberta com o que foi preenchido.
 */
export function FormularioNovaMeta({ hoje, recarregar, fechar }: PropsFormularioNovaMeta) {
  const [rascunho, setRascunho] = useState<RascunhoNovaMeta>(RASCUNHO_INICIAL);
  const { executando, erro, executar } = useExecutar(recarregar);
  const pedido = pedidoDaNovaMeta(rascunho);
  const mudar = (mudancas: Partial<RascunhoNovaMeta>): void => {
    setRascunho((anterior) => ({ ...anterior, ...mudancas }));
  };

  return (
    <JanelaDaMeta titulo={TEXTOS.novaMeta} aoFechar={fechar}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (pedido === null || executando) {
            return;
          }
          void executar(() => cadastroDeMetasService.criar(hoje, pedido)).then((foi) => {
            if (foi) {
              fechar();
            }
          });
        }}
      >
        <CampoAlvo
          alvo={rascunho.alvo}
          aoMudar={(alvo) => {
            mudar({ alvo });
          }}
        />
        <Alternativas
          rotulo={TEXTOS.medida}
          opcoes={MEDIDAS_META}
          nomes={NOME_DA_MEDIDA}
          valor={rascunho.medida}
          aoMudar={(medida) => {
            if (medida !== rascunho.medida) {
              mudar({ medida, valor: VALOR_VAZIO });
            }
          }}
        />
        <CampoValor
          medida={rascunho.medida}
          valor={rascunho.valor}
          aoMudar={(valor) => {
            mudar({ valor });
          }}
        />
        <div className="flex flex-col gap-3">
          <Alternativas
            rotulo={TEXTOS.periodo}
            opcoes={PERIODOS_META}
            nomes={NOME_DO_PERIODO}
            valor={rascunho.periodo}
            aoMudar={(periodo) => {
              mudar({ periodo });
            }}
          />
          {rascunho.periodo === "fixo" ? (
            <CamposDoPeriodo
              de={rascunho.de}
              ate={rascunho.ate}
              hoje={hoje}
              aoMudar={(campos) => {
                mudar(campos);
              }}
            />
          ) : null}
        </div>
        <RecusaDaApi erro={erro} />
        <BotoesDaJanela
          confirmar={TEXTOS.salvar}
          podeConfirmar={pedido !== null && !executando}
          aoCancelar={fechar}
        />
      </form>
    </JanelaDaMeta>
  );
}
