import { useState } from "react";

import { textoDoPercentual, textoDosPontos } from "@/entities/produtividade";

import { validarPeriodo } from "../model";
import { CampoData } from "./_CampoData";
import { useResultadoPersonalizado } from "./_useResultadoPersonalizado";

/**
 * A calculadora do período personalizado: "De" e "Até" (digitados em
 * dd/mm/aaaa ou escolhidos num seletor) e o resultado com a mesma regra da
 * API. Data inválida, `de > até` e período acima do máximo mostram um erro em
 * texto, sem chamar a API.
 */
export function Calculadora() {
  const [textoDe, setTextoDe] = useState("");
  const [textoAte, setTextoAte] = useState("");
  const entrada = validarPeriodo(textoDe, textoAte);
  const resultado = useResultadoPersonalizado(entrada);

  return (
    <div
      role="group"
      aria-label="Período personalizado"
      className="flex flex-col gap-2"
    >
      <p className="text-xs font-medium text-muted-foreground">
        Período personalizado
      </p>
      <CampoData rotulo="De" valor={textoDe} aoMudar={setTextoDe} />
      <CampoData rotulo="Até" valor={textoAte} aoMudar={setTextoAte} />
      {entrada.tipo === "erro" ? (
        <p role="alert" className="text-xs text-destructive">
          {entrada.mensagem}
        </p>
      ) : null}
      {entrada.tipo === "valida" && resultado !== undefined ? (
        <div className="flex flex-col gap-0.5">
          <p
            role="status"
            aria-label="Resultado do período personalizado"
            className="text-2xl leading-8"
          >
            {textoDoPercentual(resultado?.percentual ?? null)}
          </p>
          {resultado !== null && resultado.percentual !== null ? (
            <p className="text-xs text-muted-foreground">
              {textoDosPontos(resultado)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
