import { type Pool } from "pg";

/**
 * O id da categoria `nome` do usuario, na lista inicial que a massa da a todo
 * usuario (api/sql/teste/007-categorias.sql). Sem nome, a categoria em que os
 * specs criam as tarefas que nao testam a categoria.
 */
export type CategoriaDe = (usuarioId: number, nome?: string) => number;

/**
 * Onde os specs poem as tarefas que criam (fase 22): toda tarefa tem
 * categoria, para a fase 27 so torna-la obrigatoria.
 */
const CATEGORIA_DOS_SPECS = "Trabalho";

/** O valor de antes do `beforeAll`: ler sem ter lido e erro do spec. */
export const categoriasNaoLidas: CategoriaDe = () => {
  throw new Error("As categorias da massa ainda nao foram lidas");
};

/**
 * Le as categorias do banco de testes, depois do seed, e as acha pelo usuario
 * e pelo nome, como o handoff 20 pede (nunca pelo id). Uma categoria que nao
 * existe e erro do spec, e nao `undefined`.
 */
export async function lerCategorias(pool: Pool): Promise<CategoriaDe> {
  const { rows } = await pool.query<{ id: string; usuario_id: string; nome: string }>(
    "select id, usuario_id, nome from categoria",
  );
  const porUsuarioENome = new Map(
    rows.map((linha) => [`${linha.usuario_id}|${linha.nome}`, Number(linha.id)]),
  );

  return (usuarioId, nome = CATEGORIA_DOS_SPECS) => {
    const id = porUsuarioENome.get(`${String(usuarioId)}|${nome}`);
    if (id === undefined) {
      throw new Error(`O usuario ${String(usuarioId)} nao tem a categoria "${nome}" na massa`);
    }

    return id;
  };
}
