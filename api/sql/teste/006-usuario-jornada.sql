-- O usuario da jornada de ponta a ponta (fase 16,
-- `app/spec/e2e/jornada.spec.ts`): ativo e sem nenhuma tarefa, para a jornada
-- comecar da agenda vazia, como a de quem acabou de rodar `pnpm usuario:criar`.
-- Nenhum outro arquivo da massa cria tarefa para ele.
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
