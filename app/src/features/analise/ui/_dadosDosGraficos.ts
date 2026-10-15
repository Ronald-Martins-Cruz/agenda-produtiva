import type {
  Analise,
  CategoriaDaAnalise,
  FatiasDaAnalise,
  NumerosDaAnalise,
  SubcategoriaDaAnalise,
} from "@/entities/analise";
import {
  ehCorDaPaleta,
  tokensDaCor,
  tomDaCor,
  type CorCategoria,
  type ResumoCategoria,
} from "@/entities/categoria";
import type {
  ColunaDoGrafico,
  FatiaDoGrafico,
  ItemDaLegenda,
  SerieDoGrafico,
} from "@/shared/ui/graficos";

import { numerosNa, type Unidade } from "../model";
import { MINUTOS_NA_HORA, textoDoValor } from "./_textosDaAnalise";
import {
  rotuloDaColuna,
  rotuloDaFatia,
  rotuloDoSegmento,
  vazioDaPizza,
} from "./_textosDosGraficos";

/** Os números de uma linha nas duas unidades. */
type ComNumeros = { pontos: NumerosDaAnalise; minutos: NumerosDaAnalise };

/** Uma linha dos gráficos: uma categoria, ou, no detalhe, uma subcategoria. */
export type LinhaDoNivel = ComNumeros & {
  id: number;
  nome: string;
  /** A cor da marca, como valor CSS (o token da categoria, ou o tom). */
  cor: string;
};

/**
 * O que os gráficos mostram: as categorias do período (`categoria` nula),
 * ou as subcategorias da categoria aberta, com a "geral". O `total` é o da
 * pizza: o da Análise nas categorias, o da própria categoria no detalhe.
 */
export type NivelDosGraficos = {
  categoria: CategoriaDaAnalise | null;
  linhas: readonly LinhaDoNivel[];
  total: ComNumeros & { diaInteiro: number };
};

/** A API sempre manda uma cor da paleta; esta só cobre o tipo. */
const COR_SEM_PALETA: CorCategoria = "cinza";

export function corDaCategoria(categoria: CategoriaDaAnalise): CorCategoria {
  return ehCorDaPaleta(categoria.cor) ? categoria.cor : COR_SEM_PALETA;
}

/** "Saúde (geral)" para o que está direto na categoria; o nome, nas outras. */
export function nomeDaSubcategoria(
  categoria: CategoriaDaAnalise,
  subcategoria: SubcategoriaDaAnalise,
): string {
  return subcategoria.geral ? `${categoria.nome} (geral)` : subcategoria.nome;
}

/**
 * As linhas do nível. No detalhe, a "geral" tem a cor cheia da categoria, e
 * cada subcategoria o tom da posição dela entre as irmãs na árvore da sessão
 * (`buscar`), para o tom acompanhar a subcategoria quando o período muda. Se
 * a árvore ainda não chegou, vale a posição na resposta.
 */
export function nivelDosGraficos(
  analise: Analise,
  aberta: number | null,
  buscar: (id: number) => ResumoCategoria | null,
): NivelDosGraficos {
  const categoria = analise.categorias.find((uma) => uma.id === aberta);
  if (categoria === undefined) {
    return {
      categoria: null,
      linhas: analise.categorias.map((uma) => ({
        id: uma.id,
        nome: uma.nome,
        cor: tokensDaCor(corDaCategoria(uma)).fundo,
        pontos: uma.pontos,
        minutos: uma.minutos,
      })),
      total: analise.total,
    };
  }
  const cor = corDaCategoria(categoria);
  const irmas = categoria.subcategorias.filter((uma) => !uma.geral);
  return {
    categoria,
    linhas: categoria.subcategorias.map((subcategoria) => ({
      id: subcategoria.id,
      nome: nomeDaSubcategoria(categoria, subcategoria),
      cor: tomDaCor(
        cor,
        subcategoria.geral
          ? null
          : (buscar(subcategoria.id)?.posicao ?? irmas.indexOf(subcategoria)),
      ),
      pontos: subcategoria.pontos,
      minutos: subcategoria.minutos,
    })),
    total: categoria,
  };
}

/** Uma pizza pronta: as fatias, a legenda e o texto de quando ela não tem nada. */
export type DadosDaPizza = {
  fatias: FatiaDoGrafico[];
  legenda: ItemDaLegenda[];
  vazio: string | null;
};

/** A pizza do planejado ou do concluído de um nível, na unidade. */
export function pizzaDoNivel(
  nivel: NivelDosGraficos,
  coluna: "planejado" | "concluido",
  unidade: Unidade,
): DadosDaPizza {
  const total = numerosNa(unidade, nivel.total)[coluna];
  const fatias = nivel.linhas.map((linha) => {
    const valor = numerosNa(unidade, linha)[coluna];
    return {
      chave: String(linha.id),
      nome: linha.nome,
      cor: linha.cor,
      valor,
      rotulo: rotuloDaFatia(linha.nome, valor, total, unidade),
    };
  });
  return {
    fatias,
    legenda: fatias
      .filter((fatia) => fatia.valor > 0)
      .map(({ chave, nome, cor, valor }) => ({
        chave,
        nome,
        cor,
        valor: textoDoValor(valor, unidade),
      })),
    vazio: total === 0 ? vazioDaPizza(coluna, unidade) : null,
  };
}

/** As barras prontas: as séries (e a legenda), as colunas e o texto sem nada. */
export type DadosDasBarras = {
  series: SerieDoGrafico[];
  colunas: ColunaDoGrafico[];
  vazio: string | null;
};

/**
 * As barras do concluído de um nível: uma série por linha que concluiu algo
 * na unidade, e uma coluna por fatia, com os segmentos juntados às linhas
 * pelo id. Em horas, a altura vai em horas (os minutos da API sobre 60), para
 * as marcas do eixo caírem em horas cheias; o nome do segmento leva a
 * duração de verdade.
 */
export function barrasDoNivel(
  nivel: NivelDosGraficos,
  fatias: FatiasDaAnalise,
  unidade: Unidade,
  variosAnos: boolean,
): DadosDasBarras {
  const porId = new Map(nivel.linhas.map((linha) => [linha.id, linha]));
  const colunas = fatias.fatias.map((fatia) => {
    const rotulo = rotuloDaColuna(fatia, fatias.tipo, variosAnos);
    return {
      chave: fatia.de,
      rotulo,
      segmentos: fatia.concluido.flatMap((concluido) => {
        const linha = porId.get(concluido.id);
        const valor = numerosNa(unidade, concluido);
        return linha === undefined
          ? []
          : [
              {
                serie: String(concluido.id),
                valor: unidade === "horas" ? valor / MINUTOS_NA_HORA : valor,
                rotulo: rotuloDoSegmento(linha.nome, rotulo, valor, unidade),
              },
            ];
      }),
    };
  });
  return {
    series: nivel.linhas
      .filter((linha) => numerosNa(unidade, linha).concluido > 0)
      .map(({ id, nome, cor }) => ({ chave: String(id), nome, cor })),
    colunas,
    vazio:
      numerosNa(unidade, nivel.total).concluido === 0
        ? vazioDaPizza("concluido", unidade)
        : null,
  };
}
