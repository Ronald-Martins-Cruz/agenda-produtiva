-- O usuario das jornadas de ponta a ponta (fase 16,
-- `app/spec/e2e/jornada.spec.ts`; fase 32, `jornada-v2.spec.ts`; fase 45,
-- `jornada-celular.spec.ts`; e fase 61, `jornada-metas.spec.ts`): ativo, sem
-- nenhuma tarefa e sem nenhuma meta, para a jornada comecar da agenda vazia,
-- como a de quem acabou de rodar `pnpm usuario:criar`, com a lista inicial de
-- categorias (`007-categorias.sql`). Nenhum outro arquivo da massa cria tarefa
-- ou meta para ele nem mexe nas categorias dele.
--
-- O hash e o mesmo do usuario 1 (`senha-correta`), publicado pelo seed em
-- `app.senha_hash_usuario_teste` (ver `005-usuarios-login.sql`).
insert into usuario (id, nome, email, senha_hash, ativo)
values
  (
    4,
    'Usuario Jornada',
    'usuario.jornada@example.com',
    -- Senha: senha-correta
    current_setting('app.senha_hash_usuario_teste'),
    true
  );

-- O id e explicito, entao a sequence nao avancou: sem este setval, o primeiro
-- usuario criado pela API colidiria com o id 4.
select setval(pg_get_serial_sequence('usuario', 'id'), 4, true);
