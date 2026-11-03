import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useListaDeMetas, type MetaComProgresso } from "@/entities/meta";
import { useHoje } from "@/shared/hooks";
import { Button } from "@/shared/shadcn/button";

import { secoesDasMetas, type AcaoDaMeta } from "../model";
import { CartaoMeta } from "./_CartaoMeta";
import { ConfirmacaoMeta } from "./_ConfirmacaoMeta";
import { FormularioEdicao } from "./_FormularioEdicao";
import { FormularioNovaMeta } from "./_FormularioNovaMeta";
import { SecaoEncerradas } from "./_SecaoEncerradas";
import { TEXTOS } from "./_textos";
import type { JanelaAberta } from "./_tipos";

/**
 * O conteúdo da tela Metas (escopo v3.2 §4.1): "Nova meta" no topo, as metas
 * em andamento (e as que ainda não começaram), cada uma num cartão com o
 * progresso, e abaixo as encerradas, recolhidas. O cálculo é todo da API
 * (`GET /metas?hoje`, fase 57): a tela mostra, formata e pede, e relê a lista
 * depois de cada ação. Sem desfazer.
 *
 * No compacto, a margem lateral é de 16 px (24 no largo), e o formulário e as
 * confirmações abrem numa folha pela base.
 */
export function TelaMetas() {
  const hoje = useHoje();
  const { metas, carregando, falhou, recarregar } = useListaDeMetas();
  const secoes = useMemo(() => secoesDasMetas(metas), [metas]);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);

  const fechar = (): void => {
    setJanela(null);
  };
  const aoEscolher = (acao: AcaoDaMeta, meta: MetaComProgresso): void => {
    setJanela({ tipo: acao, meta });
  };

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-6 max-largo:px-4 max-largo:py-4">
        <Button
          type="button"
          variant="outline"
          className="self-start rounded-full"
          onClick={() => {
            setJanela({ tipo: "nova" });
          }}
        >
          <PlusIcon data-icon="inline-start" />
          {TEXTOS.novaMeta}
        </Button>
        {falhou ? (
          <p role="alert" className="text-sm text-destructive">
            {TEXTOS.falhaCarga}
          </p>
        ) : null}
        {carregando ? null : metas.length === 0 ? (
          falhou ? null : (
            <p className="text-sm text-muted-foreground">{TEXTOS.vazio}</p>
          )
        ) : (
          <>
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-medium">{TEXTOS.emAndamento}</h2>
              {secoes.emAndamento.length === 0 ? (
                <p className="text-sm text-muted-foreground">{TEXTOS.nenhumaEmAndamento}</p>
              ) : null}
              <ul aria-label={TEXTOS.listaEmAndamento} className="flex flex-col gap-3">
                {secoes.emAndamento.map((meta) => (
                  <CartaoMeta key={meta.id} meta={meta} hoje={hoje} aoEscolher={aoEscolher} />
                ))}
              </ul>
            </section>
            {secoes.encerradas.length === 0 ? null : (
              <SecaoEncerradas metas={secoes.encerradas} hoje={hoje} aoEscolher={aoEscolher} />
            )}
          </>
        )}
      </div>
      {janela === null ? null : janela.tipo === "nova" ? (
        <FormularioNovaMeta hoje={hoje} recarregar={recarregar} fechar={fechar} />
      ) : janela.tipo === "editar" ? (
        <FormularioEdicao
          meta={janela.meta}
          hoje={hoje}
          recarregar={recarregar}
          fechar={fechar}
        />
      ) : (
        <ConfirmacaoMeta
          acao={janela.tipo}
          meta={janela.meta}
          hoje={hoje}
          recarregar={recarregar}
          fechar={fechar}
        />
      )}
    </div>
  );
}
