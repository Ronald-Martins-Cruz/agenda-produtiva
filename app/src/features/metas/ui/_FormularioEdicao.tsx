import { useState } from "react";

import { AmostraCor } from "@/entities/categoria";
import { cadastroDeMetasService, type MetaComProgresso } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";

import { mudancasDaEdicao, rascunhoDaEdicao, type RascunhoEdicao } from "../model";
import { BotoesDaJanela } from "./_BotoesDaJanela";
import { CamposDoPeriodo } from "./_CamposDoPeriodo";
import { CampoValor } from "./_CampoValor";
import { JanelaDaMeta } from "./_JanelaDaMeta";
import { RecusaDaApi } from "./_RecusaDaApi";
import { NOME_DA_MEDIDA, NOME_DO_PERIODO, TEXTOS } from "./_textos";
import { useAlvoDaMeta } from "./_useAlvoDaMeta";
import { useExecutar } from "./_useExecutar";

type PropsFormularioEdicao = {
  meta: MetaComProgresso;
  hoje: DataCivil;
  recarregar: () => Promise<void>;
  fechar: () => void;
};

/**
 * "Editar meta" (escopo v3.2 §3.3 e §3.4): o mesmo formulário, só com o que
 * se edita. Na semanal, o valor, que vale a partir desta semana (as semanas
 * passadas ficam com o de antes); na fixa, o valor e as datas, que valem para
 * a meta inteira. O alvo, a medida e o período aparecem como texto. "Salvar"
 * só se habilita com uma mudança que vale.
 */
export function FormularioEdicao({ meta, hoje, recarregar, fechar }: PropsFormularioEdicao) {
  const [rascunho, setRascunho] = useState<RascunhoEdicao>(() => rascunhoDaEdicao(meta));
  const { executando, erro, executar } = useExecutar(recarregar);
  const alvo = useAlvoDaMeta(meta.categoriaId);
  const mudancas = mudancasDaEdicao(meta, rascunho);

  return (
    <JanelaDaMeta titulo={TEXTOS.editarMeta} aoFechar={fechar}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (mudancas === null || executando) {
            return;
          }
          void executar(() => cadastroDeMetasService.editar(meta.id, hoje, mudancas)).then(
            (foi) => {
              if (foi) {
                fechar();
              }
            },
          );
        }}
      >
        <dl className="grid grid-cols-[5rem_1fr] items-center gap-x-2 gap-y-3 text-sm">
          <dt>{TEXTOS.categoria}</dt>
          <dd className="flex min-w-0 items-center gap-2">
            {alvo.cor === null ? null : <AmostraCor cor={alvo.cor} />}
            <span className="truncate">{alvo.texto}</span>
          </dd>
          <dt>{TEXTOS.medida}</dt>
          <dd>{NOME_DA_MEDIDA[meta.medida]}</dd>
          <dt>{TEXTOS.periodo}</dt>
          <dd>{NOME_DO_PERIODO[meta.periodo]}</dd>
        </dl>
        <div className="flex flex-col gap-1">
          <CampoValor
            medida={meta.medida}
            valor={rascunho.valor}
            aoMudar={(valor) => {
              setRascunho((anterior) => ({ ...anterior, valor }));
            }}
          />
          {meta.periodo === "semanal" ? (
            <p className="text-sm text-muted-foreground">{TEXTOS.valeDestaSemana}</p>
          ) : null}
        </div>
        {meta.periodo === "fixo" ? (
          <CamposDoPeriodo
            de={rascunho.de}
            ate={rascunho.ate}
            hoje={hoje}
            aoMudar={(campos) => {
              setRascunho((anterior) => ({ ...anterior, ...campos }));
            }}
          />
        ) : null}
        <RecusaDaApi erro={erro} />
        <BotoesDaJanela
          confirmar={TEXTOS.salvar}
          podeConfirmar={mudancas !== null && !executando}
          aoCancelar={fechar}
        />
      </form>
    </JanelaDaMeta>
  );
}
