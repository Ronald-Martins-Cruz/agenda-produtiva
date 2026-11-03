import type { MetaComProgresso } from "@/entities/meta";

/** As duas seções da tela, cada uma na ordem de criação, como a API dá. */
export type SecoesDasMetas = {
  /** As em andamento e as que ainda não começaram (escopo v3.2 §4.1). */
  emAndamento: MetaComProgresso[];
  encerradas: MetaComProgresso[];
};

/** Reparte a lista pela situação que a API deu (a tela não a decide). */
export function secoesDasMetas(metas: readonly MetaComProgresso[]): SecoesDasMetas {
  return {
    emAndamento: metas.filter((meta) => meta.situacao !== "encerrada"),
    encerradas: metas.filter((meta) => meta.situacao === "encerrada"),
  };
}
