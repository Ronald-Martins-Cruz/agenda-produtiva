import { cadastroDeMetasService, type MetaComProgresso } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";

import { BotoesDaJanela } from "./_BotoesDaJanela";
import { JanelaDaMeta } from "./_JanelaDaMeta";
import { RecusaDaApi } from "./_RecusaDaApi";
import { TEXTOS } from "./_textos";
import { useExecutar } from "./_useExecutar";

type PropsConfirmacaoMeta = {
  acao: "encerrar" | "excluir";
  meta: MetaComProgresso;
  hoje: DataCivil;
  recarregar: () => Promise<void>;
  fechar: () => void;
};

/**
 * A confirmação de encerrar e a de excluir (escopo v3.2 §3.3 e §3.5): sem
 * desfazer nem aviso no canto. A recusa da API aparece aqui, como veio, e a
 * janela continua aberta.
 */
export function ConfirmacaoMeta({ acao, meta, hoje, recarregar, fechar }: PropsConfirmacaoMeta) {
  const { executando, erro, executar } = useExecutar(recarregar);
  const encerrar = acao === "encerrar";

  return (
    <JanelaDaMeta titulo={encerrar ? TEXTOS.encerrarMeta : TEXTOS.excluirMeta} aoFechar={fechar}>
      <form
        className="flex flex-col gap-6"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (executando) {
            return;
          }
          void executar(() =>
            encerrar
              ? cadastroDeMetasService.encerrar(meta.id, hoje)
              : cadastroDeMetasService.excluir(meta.id),
          ).then((foi) => {
            if (foi) {
              fechar();
            }
          });
        }}
      >
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <p>{encerrar ? TEXTOS.textoDoEncerrar : TEXTOS.textoDoExcluir}</p>
          <RecusaDaApi erro={erro} />
        </div>
        <BotoesDaJanela
          confirmar={encerrar ? TEXTOS.encerrar : TEXTOS.excluir}
          podeConfirmar={!executando}
          destrutivo
          aoCancelar={fechar}
        />
      </form>
    </JanelaDaMeta>
  );
}
