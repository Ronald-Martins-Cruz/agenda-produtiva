import { useEffect, useState } from "react";

import { metasDaSemanaService, type MetaDaSemana } from "@/entities/meta";
import { useOcorrencias } from "@/entities/ocorrencia";
import { inicioDaSemana, type DataCivil } from "@/shared/lib/data-civil";

/** O resultado de uma carga, com a chave da semana e do `hoje` que a pediram. */
type Carga = { chave: string; metas: readonly MetaDaSemana[] | null };

/** O que o painel recebe. */
type MetasCarregadas = {
  /** As metas da semana, como a API as deu; `null` enquanto carrega e na falha. */
  metas: readonly MetaDaSemana[] | null;
  /** A última carga desta semana falhou. */
  falhou: boolean;
};

/**
 * Carrega `GET /metas/semana` da semana que contém `data` (pelo domingo
 * dela: no Dia, andar dentro da mesma semana não pede de novo), com o `hoje`
 * do navegador. Pendura-se no ponto único de recarregar, como a
 * produtividade: a `versao` do `useOcorrencias` muda a cada `recarregar`
 * (criar, concluir, corrigir o tempo, editar, mover, excluir, desfazer), e as
 * metas são pedidas de novo; a virada do dia muda o `hoje` e também. Trocar
 * de semana descarta a anterior na hora (nada de outra semana aparece, nem
 * na falha); na recarga da mesma semana, as metas de antes ficam até as
 * novas chegarem. Uma carga nova cancela a anterior.
 */
export function useMetasDaSemana(data: DataCivil, hoje: DataCivil): MetasCarregadas {
  const { versao } = useOcorrencias();
  const domingo = inicioDaSemana(data);
  const chave = `${domingo}/${hoje}`;
  const [carga, setCarga] = useState<Carga | null>(null);

  useEffect(() => {
    const controle = new AbortController();
    void metasDaSemanaService.daSemana(domingo, hoje, controle.signal).then(
      (metas) => {
        if (!controle.signal.aborted) {
          setCarga({ chave, metas });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setCarga({ chave, metas: null });
        }
      },
    );
    return () => {
      controle.abort();
    };
  }, [domingo, hoje, versao, chave]);

  const atual = carga?.chave === chave ? carga : null;
  return {
    metas: atual?.metas ?? null,
    falhou: atual !== null && atual.metas === null,
  };
}
