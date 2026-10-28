import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import {
  categoriaService,
  useCategorias,
  type Categoria,
} from "@/entities/categoria";
import { Button } from "@/shared/shadcn/button";

import { secoesDaTela, type AcaoAberta, type AcaoDaLinha } from "../model";
import { DialogoDaAcao } from "./_DialogoDaAcao";
import { ListaAtivas } from "./_ListaAtivas";
import { SecaoArquivadas } from "./_SecaoArquivadas";
import { TEXTOS } from "./_textos";
import type { ErroDaLinha } from "./_tipos";
import { useExecutar } from "./_useExecutar";

/**
 * O conteúdo da tela Categorias (escopo v2 §6): "Nova categoria", a árvore
 * das ativas, na ordem da API, e a seção recolhida das arquivadas. Mostra e
 * pede: cada ação vai à API, que recusa o que não vale, e a tela recarrega a
 * árvore depois (`useCategorias().recarregar`). Arquivar e desarquivar valem
 * na hora, e a recusa aparece na linha; o resto abre um diálogo. Sem desfazer
 * (decisão 22).
 *
 * No compacto, a margem lateral é a do celular (a mesma da Análise), e os
 * diálogos já cabem na largura da tela (o do shadcn deixa 1 rem de cada lado).
 */
export function TelaCategorias() {
  const { arvore, carregando, falhou } = useCategorias();
  const secoes = useMemo(() => secoesDaTela(arvore), [arvore]);
  const [acao, setAcao] = useState<AcaoAberta | null>(null);
  const daLinha = useExecutar();
  const [idDaLinha, setIdDaLinha] = useState<number | null>(null);
  const erro: ErroDaLinha | null =
    daLinha.erro === null || idDaLinha === null
      ? null
      : { id: idDaLinha, mensagem: daLinha.erro };

  const abrir = (aberta: AcaoAberta): void => {
    daLinha.limparErro();
    setAcao(aberta);
  };

  const aoEscolher = (escolhida: AcaoDaLinha, categoria: Categoria): void => {
    if (escolhida === "arquivar" || escolhida === "desarquivar") {
      setIdDaLinha(categoria.id);
      void daLinha.executar(() =>
        categoriaService.editar(categoria.id, {
          arquivada: escolhida === "arquivar",
        }),
      );
      return;
    }
    abrir({ tipo: escolhida, categoria });
  };

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-6 max-largo:px-4 max-largo:py-4">
        <Button
          type="button"
          variant="outline"
          className="self-start rounded-full"
          onClick={() => {
            abrir({ tipo: "nova-categoria" });
          }}
        >
          <PlusIcon data-icon="inline-start" />
          {TEXTOS.novaCategoria}
        </Button>
        {falhou && arvore.length === 0 ? (
          <p role="alert" className="text-sm text-destructive">
            {TEXTOS.falhaCarga}
          </p>
        ) : null}
        {carregando ? null : (
          <ListaAtivas
            linhas={secoes.ativas}
            erro={erro}
            aoEscolher={aoEscolher}
            aoCriarSubcategoria={(pai) => {
              abrir({ tipo: "nova-subcategoria", pai });
            }}
          />
        )}
        {secoes.totalArquivadas === 0 ? null : (
          <SecaoArquivadas
            linhas={secoes.arquivadas}
            total={secoes.totalArquivadas}
            erro={erro}
            aoEscolher={aoEscolher}
          />
        )}
      </div>
      {acao === null ? null : (
        <DialogoDaAcao
          acao={acao}
          arvore={arvore}
          fechar={() => {
            setAcao(null);
          }}
        />
      )}
    </div>
  );
}
