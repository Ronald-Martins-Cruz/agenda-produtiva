import { AmostraCor } from "@/entities/categoria";
import type { MetaComProgresso } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { acoesDaMeta, type AcaoDaMeta } from "../model";
import { BarraDaMeta } from "./_BarraDaMeta";
import { corDoVeredito } from "./_corDoVeredito";
import { HistoricoDaMeta } from "./_HistoricoDaMeta";
import { MenuDaMeta } from "./_MenuDaMeta";
import {
  nomeDoCartao,
  textoDoPedido,
  textoDoProgresso,
  textoDoVeredito,
} from "./_textos";
import { useAlvoDaMeta } from "./_useAlvoDaMeta";

type PropsCartaoMeta = {
  meta: MetaComProgresso;
  hoje: DataCivil;
  aoEscolher: (acao: AcaoDaMeta, meta: MetaComProgresso) => void;
};

/**
 * Uma meta (escopo v3.2 §4.1): o alvo, com o círculo na cor da categoria (ou
 * "Todas as tarefas", sem cor), o que ela pede, o progresso do período atual
 * com a barra e o número, o veredito como a API dá e, na semanal, o
 * histórico. A encerrada fica esmaecida, com o último período (a fixa, o
 * resultado final) e só o "Excluir" no ⋮.
 */
export function CartaoMeta({ meta, hoje, aoEscolher }: PropsCartaoMeta) {
  const alvo = useAlvoDaMeta(meta.categoriaId);
  const pedido = textoDoPedido(meta, hoje);
  const veredito = textoDoVeredito(meta.periodoAtual, hoje);
  const encerrada = meta.situacao === "encerrada";

  return (
    <li
      aria-label={nomeDoCartao(alvo.texto, pedido)}
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-linha bg-card py-3 pr-2 pl-4",
        encerrada && "bg-transparent text-muted-foreground",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1">
          <p
            data-testid="alvo-da-meta"
            className="flex min-w-0 items-center gap-2 text-sm font-medium"
          >
            {alvo.cor === null ? null : <AmostraCor cor={alvo.cor} />}
            <span className="truncate" title={alvo.texto}>
              {alvo.texto}
            </span>
          </p>
          <p data-testid="pedido-da-meta" className="text-sm text-muted-foreground">
            {pedido}
          </p>
        </div>
        <MenuDaMeta
          acoes={acoesDaMeta(meta, hoje)}
          aoEscolher={(acao) => {
            aoEscolher(acao, meta);
          }}
        />
      </div>
      <div className="flex flex-col gap-1 pr-2">
        <BarraDaMeta progresso={meta.periodoAtual} cor={alvo.cor} apagada={encerrada} />
        <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
          <span data-testid="progresso-da-meta" className="tabular-nums">
            {textoDoProgresso(meta.medida, meta.periodoAtual)}
          </span>
          {veredito === null ? null : (
            <span
              data-testid="veredito-da-meta"
              className={corDoVeredito(meta.periodoAtual.veredito, encerrada)}
            >
              {veredito}
            </span>
          )}
        </div>
      </div>
      <HistoricoDaMeta
        medida={meta.medida}
        semanas={meta.historico}
        hoje={hoje}
        apagada={encerrada}
      />
    </li>
  );
}
