import { type Pool } from "pg";
import { type DataCivil, somarDias } from "../../../src/modulos/data-civil/DataCivil.js";
import { normalizarInicio } from "../../../src/modulos/repeticao/MotorRepeticao.js";
import { paraRrule } from "../../../src/modulos/repeticao/Rrule.js";
import { type Repeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";

/**
 * Massa gerada pelos specs da produtividade e gravada direto no banco de
 * testes: as 300 series do custo e os cenarios aleatorios do teste de
 * referencia. As linhas de `ocorrencia` editadas (movidas) entram por SQL,
 * porque mover uma ocorrencia pela API so chega na fase 05. Toda hora gravada
 * aqui vem com o termino 30 min depois (`hora_fim`, fase 21), como na massa SQL.
 * Toda tarefa e toda editada ficam na categoria `CATEGORIA_GERADA` do dono
 * (fase 22), da lista inicial que o usuario gerado ganha como qualquer outro.
 * Os cenarios da Analise (fase 29) dao o termino e a categoria (pelo nome) de
 * cada uma, nos campos opcionais `horaFim` e `categoria`. O "Nao fiz" (fase 33)
 * e o campo opcional `naoFeita`, nunca junto com `concluida`. O tempo realizado
 * (fase 55) e o campo opcional `minutosRealizados`, so na concluida.
 */

const CATEGORIA_GERADA = "Trabalho";

/** mulberry32, o mesmo gerador do spec do motor (fase 03). */
export function criarPrng(semente: number): () => number {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type TarefaGerada = {
  id: number;
  usuarioId: number;
  titulo: string;
  data: DataCivil;
  hora: string | null;
  peso: number;
  repeticao: Repeticao | null;
  /** So a avulsa: a conclusao da serie e por ocorrencia. */
  concluida: boolean;
  /** Fase 33: so a avulsa, e nunca junto com `concluida`. */
  naoFeita?: boolean;
  /** Fase 29: o termino e a categoria (pelo nome); sem eles, os padroes acima. */
  horaFim?: string | null;
  categoria?: string;
  /** Fase 55: so na avulsa concluida. */
  minutosRealizados?: number | null;
  /** Fase 53: a duracao da de dia inteiro (a Analise a grava em `gravarDuracoes`). */
  duracaoMinutos?: number | null;
};

type EdicaoGerada = {
  titulo: string;
  data: DataCivil;
  hora: string | null;
  peso: number;
  horaFim?: string | null;
  categoria?: string;
  /** Fase 53: como na tarefa. */
  duracaoMinutos?: number | null;
};

export type ExcecaoGerada = {
  tarefaId: number;
  dataOriginal: DataCivil;
  excluida: boolean;
  concluida: boolean;
  /** Fase 33: nunca junto com `concluida`. */
  naoFeita?: boolean;
  /** Fase 55: so na concluida. */
  minutosRealizados?: number | null;
  edicao: EdicaoGerada | null;
};

/** Um instante qualquer: a regra so olha se ha conclusao, nao quando. */
const CONCLUIDA_EM = "2026-10-06T12:00:00.000Z";
/** Fase 33: o mesmo para o "Nao fiz". */
const NAO_FEITA_EM = "2026-10-06T12:30:00.000Z";

export async function gravarUsuarios(pool: Pool, ids: number[]): Promise<void> {
  await pool.query(
    `
      insert into usuario (id, nome, email, senha_hash, ativo)
      select id, 'Gerado ' || id, 'gerado.' || id || '@example.com', null, true
      from unnest($1::bigint[]) as id
    `,
    [ids],
  );
  // A lista inicial, como o `pnpm usuario:criar` da.
  await pool.query(
    "select criar_categorias_iniciais(id) from unnest($1::bigint[]) as id order by id",
    [ids],
  );
}

export async function gravarTarefas(pool: Pool, tarefas: TarefaGerada[]): Promise<void> {
  await pool.query(
    `
      insert into tarefa
        (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, regra, concluida_em,
         categoria_id, nao_feita_em, minutos_realizados)
      select id, usuario_id, titulo, descricao, data, hora,
             coalesce(hora_fim, hora + interval '30 minutes'),
             peso, regra, concluida_em,
             (select c.id from categoria c
              where c.usuario_id = u.usuario_id and c.nome = coalesce(u.categoria, $10)),
             nao_feita_em, minutos_realizados
      from unnest(
        $1::bigint[], $2::bigint[], $3::text[], $4::text[], $5::date[],
        $6::time[], $7::smallint[], $8::text[], $9::timestamptz[], $11::time[], $12::text[],
        $13::timestamptz[], $14::smallint[]
      ) as u(id, usuario_id, titulo, descricao, data, hora, peso, regra, concluida_em,
             hora_fim, categoria, nao_feita_em, minutos_realizados)
    `,
    [
      tarefas.map((t) => t.id),
      tarefas.map((t) => t.usuarioId),
      tarefas.map((t) => t.titulo),
      tarefas.map(() => ""),
      tarefas.map((t) => t.data),
      tarefas.map((t) => t.hora),
      tarefas.map((t) => t.peso),
      tarefas.map((t) => (t.repeticao ? paraRrule(t.repeticao, t.data) : null)),
      tarefas.map((t) => (t.repeticao === null && t.concluida ? CONCLUIDA_EM : null)),
      CATEGORIA_GERADA,
      tarefas.map((t) => t.horaFim ?? null),
      tarefas.map((t) => t.categoria ?? null),
      tarefas.map((t) => (t.repeticao === null && t.naoFeita ? NAO_FEITA_EM : null)),
      tarefas.map((t) => t.minutosRealizados ?? null),
    ],
  );
}

/**
 * Respeita os checks das migracoes 003, 005 e 006: a editada leva todos os
 * campos, inclusive a categoria, e a hora vem com o termino (30 min depois,
 * como na massa SQL).
 */
export async function gravarExcecoes(pool: Pool, excecoes: ExcecaoGerada[]): Promise<void> {
  await pool.query(
    `
      insert into ocorrencia
        (tarefa_id, data_original, excluida, concluida_em, editada,
         titulo, descricao, data, hora, hora_fim, peso, categoria_id, nao_feita_em,
         minutos_realizados)
      select tarefa_id, data_original, excluida, concluida_em, editada,
             titulo, descricao, data, hora, coalesce(hora_fim, hora + interval '30 minutes'), peso,
             case when editada then (
               select c.id from categoria c join tarefa t on t.usuario_id = c.usuario_id
               where t.id = u.tarefa_id and c.nome = coalesce(u.categoria, $11)
             ) end,
             nao_feita_em, minutos_realizados
      from unnest(
        $1::bigint[], $2::date[], $3::boolean[], $4::timestamptz[], $5::boolean[],
        $6::text[], $7::text[], $8::date[], $9::time[], $10::smallint[], $12::time[], $13::text[],
        $14::timestamptz[], $15::smallint[]
      ) as u(tarefa_id, data_original, excluida, concluida_em, editada,
             titulo, descricao, data, hora, peso, hora_fim, categoria, nao_feita_em,
             minutos_realizados)
    `,
    [
      excecoes.map((e) => e.tarefaId),
      excecoes.map((e) => e.dataOriginal),
      excecoes.map((e) => e.excluida),
      excecoes.map((e) => (e.concluida ? CONCLUIDA_EM : null)),
      excecoes.map((e) => e.edicao !== null),
      excecoes.map((e) => e.edicao?.titulo ?? null),
      excecoes.map((e) => (e.edicao ? "" : null)),
      excecoes.map((e) => e.edicao?.data ?? null),
      excecoes.map((e) => e.edicao?.hora ?? null),
      excecoes.map((e) => e.edicao?.peso ?? null),
      CATEGORIA_GERADA,
      excecoes.map((e) => e.edicao?.horaFim ?? null),
      excecoes.map((e) => e.edicao?.categoria ?? null),
      excecoes.map((e) => (e.naoFeita ? NAO_FEITA_EM : null)),
      excecoes.map((e) => e.minutosRealizados ?? null),
    ],
  );
}

type SerieDeCusto = { repeticao: Repeticao; inicio: DataCivil };

/**
 * As 300 series misturadas do custo do motor (fase 03, tarefa 11), com a
 * mesma semente: 100 diarias, 100 semanais e 100 mensais, com inicio ate 365
 * dias antes de `primeiroDia`; terminos 60 % nunca, 20 % em data, 20 % apos N.
 */
export function criarSeriesDeCusto(primeiroDia: DataCivil): SerieDeCusto[] {
  const sorteio = criarPrng(20261006);
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const series: SerieDeCusto[] = [];
  for (let i = 0; i < 300; i++) {
    const inicio = somarDias(primeiroDia, -inteiro(0, 365));
    const s = sorteio();
    const termino: Repeticao["termino"] =
      s < 0.6
        ? { tipo: "nunca" }
        : s < 0.8
          ? { tipo: "em", data: somarDias(inicio, inteiro(30, 4000)) }
          : { tipo: "apos", ocorrencias: inteiro(10, 999) };
    const tipo = i % 3;
    let repeticao: Repeticao;
    if (tipo === 0) {
      repeticao = { frequencia: "diaria", intervalo: inteiro(1, 3), termino };
    } else if (tipo === 1) {
      const dias = [...new Set(Array.from({ length: inteiro(1, 5) }, () => inteiro(0, 6)))];
      repeticao = { frequencia: "semanal", intervalo: inteiro(1, 2), diasSemana: dias, termino };
    } else {
      const ordinais = [1, 2, 3, 4, -1] as const;
      const mensal =
        i % 2 === 0
          ? ({ tipo: "diaDoMes" } as const)
          : ({ tipo: "diaDaSemana", ordinal: ordinais[i % 5] ?? 1 } as const);
      repeticao = { frequencia: "mensal", intervalo: inteiro(1, 2), mensal, termino };
    }
    series.push({ repeticao, inicio: normalizarInicio(repeticao, inicio) });
  }
  return series;
}
