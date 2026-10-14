import { categoriaService, type Categoria } from "@/entities/categoria";

import { corSugerida, destinosDoMover, type AcaoAberta } from "../model";
import { DialogoCor } from "./_DialogoCor";
import { DialogoExcluir } from "./_DialogoExcluir";
import { DialogoMover } from "./_DialogoMover";
import { DialogoNome } from "./_DialogoNome";
import { TEXTOS, TITULO } from "./_textos";

type PropsDialogoDaAcao = {
  acao: AcaoAberta;
  /** A árvore de agora: a cor sugerida e os destinos do mover saem dela. */
  arvore: readonly Categoria[];
  fechar: () => void;
};

/** O diálogo da ação aberta na tela. */
export function DialogoDaAcao({ acao, arvore, fechar }: PropsDialogoDaAcao) {
  switch (acao.tipo) {
    case "nova-categoria":
      return (
        <DialogoNome
          titulo={TEXTOS.novaCategoria}
          nomeInicial=""
          corInicial={corSugerida(arvore)}
          salvar={(nome, cor) =>
            categoriaService.criar({ nome, cor: cor ?? corSugerida(arvore) })
          }
          fechar={fechar}
        />
      );
    case "nova-subcategoria":
      return (
        <DialogoNome
          titulo={TITULO.novaSubcategoria(acao.pai.nome)}
          nomeInicial=""
          corInicial={null}
          salvar={(nome) => categoriaService.criar({ nome, paiId: acao.pai.id })}
          fechar={fechar}
        />
      );
    case "renomear":
      return (
        <DialogoNome
          titulo={TITULO.renomear(acao.categoria.nome)}
          nomeInicial={acao.categoria.nome}
          corInicial={null}
          salvar={(nome) => categoriaService.editar(acao.categoria.id, { nome })}
          fechar={fechar}
        />
      );
    case "cor":
      return (
        <DialogoCor
          categoria={acao.categoria}
          corAtual={acao.categoria.cor ?? corSugerida(arvore)}
          fechar={fechar}
        />
      );
    case "mover":
      return (
        <DialogoMover
          subcategoria={acao.categoria}
          destinos={destinosDoMover(arvore, acao.categoria)}
          fechar={fechar}
        />
      );
    case "excluir":
      return <DialogoExcluir categoria={acao.categoria} fechar={fechar} />;
  }
}
