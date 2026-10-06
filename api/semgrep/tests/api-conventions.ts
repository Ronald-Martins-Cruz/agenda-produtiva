// ruleid: api.conventions.repositorio-linha-sql-usa-type
interface LinhaUsuario {
  id: number;
  nome: string;
}

// ok: api.conventions.repositorio-linha-sql-usa-type
type LinhaConta = {
  id: number;
  ativa: boolean;
};

interface UsuarioDto {
  id: number;
  nome: string;
}

// ruleid: api.conventions.sem-relogio-em-modulo
const agora = new Date();

// ruleid: api.conventions.sem-relogio-em-modulo
const instante = Date.now();

// ok: api.conventions.sem-relogio-em-modulo
const fixa = new Date(1_700_000_000_000);

// ok: api.conventions.sem-relogio-em-modulo
const utc = new Date(Date.UTC(2026, 9, 6));

export { agora, fixa, instante, utc };
