-- Os tres usuarios cobrem os desfechos do login: credencial valida, usuario
-- desativado e usuario sem senha configurada. Os dois ultimos sao recusados
-- com a mesma mensagem do primeiro caso invalido, e e isso que os specs
-- verificam.
--
-- O hash nao esta escrito aqui: `scripts/popular-dados-teste.cjs` o gera com o
-- PEPPER e o BCRYPT_ROUNDS de `.env.test` e o publica no parametro
-- `app.senha_hash_usuario_teste`, valido apenas dentro da transacao do seed.
-- Colar um hash no arquivo o prenderia a uma pimenta especifica e quebraria a
-- massa assim que alguem trocasse o PEPPER.
insert into usuario (id, nome, email, senha_hash, ativo)
values
  (
    1,
    'Usuario Ativo',
    'usuario.ativo@example.com',
    -- Senha: senha-correta
    current_setting('app.senha_hash_usuario_teste'),
    true
  ),
  (
    2,
    'Usuario Inativo',
    'usuario.inativo@example.com',
    -- Senha: senha-correta (o login e recusado pelo `ativo = false`)
    current_setting('app.senha_hash_usuario_teste'),
    false
  ),
  (
    3,
    'Usuario Sem Senha',
    'usuario.sem.senha@example.com',
    -- Sem senha configurada: nenhuma senha autentica este usuario.
    null,
    true
  );

-- Os ids acima sao explicitos, entao a sequence nao avancou. Sem este setval, o
-- primeiro insert feito pela API colidiria com o id 1.
select setval(pg_get_serial_sequence('usuario', 'id'), 3, true);
