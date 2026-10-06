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
