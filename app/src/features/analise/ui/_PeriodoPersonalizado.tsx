import { useState } from "react";

import {
  CampoData,
  camposDoPeriodo,
  validarPeriodo,
  type CamposDoPeriodo,
} from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { camposDizem, periodoEscolhido } from "../model";

type PropsPeriodoPersonalizado = {
  /** O período da URL, o que a tela mostra. */
  de: DataCivil;
  ate: DataCivil;
  hoje: DataCivil;
  /** Um período válido e diferente nos campos: a tela vai para ele. */
  aoEscolher: (de: DataCivil, ate: DataCivil) => void;
};

/**
 * O Personalizado: "De" e "Até", que se digitam (dd/mm/aaaa) ou se escolhem
 * no seletor, com as validações e os erros em texto da calculadora que saiu
 * do painel (design §4.3). Período válido → a URL dele; com erro ou ainda
 * incompleto, nada é consultado e a tela fica no último período válido.
 *
 * Os campos guardam o que foi escrito. Quando a URL muda por outro caminho
 * (o voltar do navegador), eles passam a mostrar o período dela.
 *
 * No compacto, os dois campos ocupam uma linha só, a primeira do painel,
 * logo abaixo do cabeçalho, e dividem a largura da tela (os campos de texto
 * encolhem); o alternador desce para a linha seguinte.
 */
export function PeriodoPersonalizado({
  de,
  ate,
  hoje,
  aoEscolher,
}: PropsPeriodoPersonalizado) {
  const [campos, setCampos] = useState<CamposDoPeriodo>(() =>
    camposDoPeriodo(de, ate),
  );
  const [mostrado, setMostrado] = useState({ de, ate });
  // Guardar o que veio do render anterior: o React desenha de novo na hora,
  // sem passar por um efeito.
  if (mostrado.de !== de || mostrado.ate !== ate) {
    setMostrado({ de, ate });
    if (!camposDizem(campos, de, ate)) {
      setCampos(camposDoPeriodo(de, ate));
    }
  }
  const entrada = validarPeriodo(campos.de, campos.ate);

  const mudar = (novos: CamposDoPeriodo) => {
    setCampos(novos);
    const escolhido = periodoEscolhido(novos, de, ate);
    if (escolhido !== null) {
      aoEscolher(escolhido.de, escolhido.ate);
    }
  };

  return (
    <div
      role="group"
      aria-label="Período personalizado"
      className="flex flex-col gap-1 max-largo:w-full"
    >
      <div className="flex items-center gap-4">
        <CampoData
          rotulo="De"
          valor={campos.de}
          hoje={hoje}
          aoMudar={(texto) => {
            mudar({ ...campos, de: texto });
          }}
        />
        <CampoData
          rotulo="Até"
          valor={campos.ate}
          hoje={hoje}
          aoMudar={(texto) => {
            mudar({ ...campos, ate: texto });
          }}
        />
      </div>
      {entrada.tipo === "erro" ? (
        <p role="alert" className="text-xs text-destructive">
          {entrada.mensagem}
        </p>
      ) : null}
    </div>
  );
}
