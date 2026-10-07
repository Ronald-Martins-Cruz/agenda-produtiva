import { useState, type ReactNode } from "react";

import type { Visao } from "@/entities/visao";
import { LARGURA_MINIMA_PX } from "@/shared/config/constantes";
import type { DataCivil } from "@/shared/lib/data-civil";

import { AreaPrincipal } from "./_AreaPrincipal";
import { BarraLateral } from "./_BarraLateral";
import { Cabecalho } from "./_Cabecalho";

type PropsCasca = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
  /** O avatar com o menu do usuário (vem da feature de sessão, pela rota). */
  menuUsuario: ReactNode;
  /** O indicador de produtividade do cabeçalho (fase 11). */
  produtividade?: ReactNode;
  /** O painel Produtividade da barra lateral (fase 11). */
  painelProdutividade?: ReactNode;
  /**
   * A ação do botão Criar (fase 12), com o retângulo do botão na tela (onde
   * o popover se ancora); sem ela, o botão não faz nada.
   */
  aoCriar?: (ancora: DOMRect) => void;
  /** O corpo da visão (as grades das fases 09 e 10). */
  children?: ReactNode;
};

/**
 * A moldura de todas as telas da agenda: cabeçalho, barra lateral e área
 * principal, sobre o fundo `--superficie`. O ≡ recolhe e mostra a barra; o
 * estado dura enquanto a casca estiver montada (troca de data e de visão
 * não o perdem).
 */
export function Casca({
  visao,
  data,
  hoje,
  menuUsuario,
  produtividade,
  painelProdutividade,
  aoCriar,
  children,
}: PropsCasca) {
  const [barraAberta, setBarraAberta] = useState(true);

  return (
    <div
      data-testid="casca"
      className="flex h-svh flex-col bg-superficie text-foreground"
      style={{ minWidth: LARGURA_MINIMA_PX }}
    >
      <Cabecalho
        visao={visao}
        data={data}
        hoje={hoje}
        barraAberta={barraAberta}
        aoAlternarBarra={() => {
          setBarraAberta((aberta) => !aberta);
        }}
        menuUsuario={menuUsuario}
        produtividade={produtividade}
      />
      <div className="flex min-h-0 flex-1">
        <BarraLateral
          aberta={barraAberta}
          visao={visao}
          data={data}
          hoje={hoje}
          aoCriar={aoCriar}
          painelProdutividade={painelProdutividade}
        />
        <AreaPrincipal
          visao={visao}
          data={data}
          hoje={hoje}
          barraAberta={barraAberta}
        >
          {children}
        </AreaPrincipal>
      </div>
    </div>
  );
}
