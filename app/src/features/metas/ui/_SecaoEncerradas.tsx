import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { useId, useState } from "react";

import type { MetaComProgresso } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";

import type { AcaoDaMeta } from "../model";
import { CartaoMeta } from "./_CartaoMeta";
import { rotuloDasEncerradas, TEXTOS } from "./_textos";

type PropsSecaoEncerradas = {
  metas: readonly MetaComProgresso[];
  hoje: DataCivil;
  aoEscolher: (acao: AcaoDaMeta, meta: MetaComProgresso) => void;
};

/**
 * As encerradas, abaixo das em andamento, numa seção que começa recolhida
 * (como as arquivadas de Categorias): "Encerradas (N)" mostra e esconde os
 * cartões. Quem a monta só a desenha com alguma encerrada.
 */
export function SecaoEncerradas({ metas, hoje, aoEscolher }: PropsSecaoEncerradas) {
  const [aberta, setAberta] = useState(false);
  const id = useId();
  const Seta = aberta ? ChevronDownIcon : ChevronRightIcon;

  return (
    <section className="flex flex-col gap-2">
      <Button
        type="button"
        variant="ghost"
        className="-ml-3 self-start rounded-full"
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => {
          setAberta((anterior) => !anterior);
        }}
      >
        <Seta data-icon="inline-start" />
        {rotuloDasEncerradas(metas.length)}
      </Button>
      <ul id={id} aria-label={TEXTOS.listaEncerradas} hidden={!aberta} className="flex flex-col gap-3">
        {metas.map((meta) => (
          <CartaoMeta key={meta.id} meta={meta} hoje={hoje} aoEscolher={aoEscolher} />
        ))}
      </ul>
    </section>
  );
}
