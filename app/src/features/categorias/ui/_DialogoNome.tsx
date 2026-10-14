import { useState } from "react";

import type { CorCategoria } from "@/entities/categoria";

import { problemaDoNome } from "../model";
import { CampoNome } from "./_CampoNome";
import { DialogoAcao } from "./_DialogoAcao";
import { SeletorCor } from "./_SeletorCor";
import { TEXTOS } from "./_textos";
import { useExecutar } from "./_useExecutar";

type PropsDialogoNome = {
  titulo: string;
  /** O nome que o campo traz (vazio ao criar; o atual ao renomear). */
  nomeInicial: string;
  /** A cor que já vem marcada; sem ela (subcategoria, renomear), não há seletor de cor. */
  corInicial: CorCategoria | null;
  /** O pedido à API, com o nome como foi digitado (a API tira os espaços das pontas). */
  salvar: (nome: string, cor: CorCategoria | null) => Promise<unknown>;
  fechar: () => void;
};

/**
 * Criar uma categoria (nome e cor), criar uma subcategoria e renomear. Salvar
 * fica desabilitado com o nome vazio ou longo demais. A recusa da API (nome
 * repetido, pai arquivado) aparece junto do campo, e o diálogo continua
 * aberto; mudar o nome a apaga.
 */
export function DialogoNome({
  titulo,
  nomeInicial,
  corInicial,
  salvar,
  fechar,
}: PropsDialogoNome) {
  const [nome, setNome] = useState(nomeInicial);
  const [cor, setCor] = useState(corInicial);
  const { executando, erro, executar, limparErro } = useExecutar();

  return (
    <DialogoAcao
      titulo={titulo}
      confirmar={TEXTOS.salvar}
      podeConfirmar={problemaDoNome(nome) === null}
      executando={executando}
      aoCancelar={fechar}
      aoConfirmar={() => {
        void executar(() => salvar(nome, cor)).then((salvou) => {
          if (salvou) {
            fechar();
          }
        });
      }}
    >
      <CampoNome
        valor={nome}
        erroDaApi={erro}
        aoMudar={(valor) => {
          setNome(valor);
          limparErro();
        }}
      />
      {cor === null ? null : <SeletorCor cor={cor} aoMudar={setCor} />}
    </DialogoAcao>
  );
}
