-- Massa do quadro do Backlog (fase 48, `app/spec/e2e/backlog-quadro.spec.ts`),
-- num usuario so dela: o usuario 6, ativo, com a lista inicial de categorias e
-- mais tres raizes. Nenhum outro arquivo da massa cria tarefa nem item do
-- backlog para ele, e nenhum spec das categorias mexe nas dele.
--
-- O hash e o mesmo do usuario 1 (`senha-correta`), publicado pelo seed em
-- `app.senha_hash_usuario_teste` (ver `005-usuarios-login.sql`).
insert into usuario (id, nome, email, senha_hash, ativo)
values
  (
    6,
    'Usuario Backlog',
    'usuario.backlog@example.com',
    -- Senha: senha-correta
    current_setting('app.senha_hash_usuario_teste'),
    true
  );

-- O id e explicito, entao a sequence nao avancou: sem este setval, o primeiro
-- usuario criado pela API colidiria com o id 6.
select setval(pg_get_serial_sequence('usuario', 'id'), 6, true);

-- A lista inicial (Saude, FAR e Carreira, com as subcategorias), pela mesma
-- funcao das outras massas: 12 ids seguidos depois dos da 050 (62 a 73). Mais
-- tres raizes: Casa e Lazer, ativas, e Antigos, arquivada (74 a 76). Os
-- seguintes, 77 a 88, sao os do usuario 7 da 080, e por isso a primeira
-- categoria criada pela API recebe o id 89. A massa acha as categorias pelo
-- usuario e pelo nome, nunca pelo id.
--
-- Com cinco raizes ativas, as listas do quadro nao cabem lado a lado na
-- janela de 1440 px dos specs, e o quadro rola na horizontal.
select criar_categorias_iniciais(6);

insert into categoria (usuario_id, nome, cor, arquivada_em)
values
  (6, 'Casa', 'laranja', null),
  (6, 'Lazer', 'roxo', null),
  (6, 'Antigos', 'cinza', '2026-09-01 12:00:00+00');

-- Os itens. "Hoje" nos specs e terca, 06/10/2026, em Sao Paulo (-03:00); a
-- entrada (`criado_em`) e um instante, e o cartao conta os dias pelo dia civil
-- local dela. Em cada lista, a `ordem` segue a do quadro.
--
-- Carreira: 2 itens, 11 pts
--   0 Estudar direito administrativo  Concursos  7  06/07/2026 -> ha 3 meses (92 dias)
--   1 Atualizar o curriculo           -          4  01/08/2024 -> ha 2 anos (796 dias)
-- Casa: vazia (0 itens, 0 pts)
-- FAR: 1 item, 1 pt
--   0 Puxar assunto no cafe   Habilidades sociais  1  06/10/2025 -> ha 1 ano (365 dias)
-- Lazer: 3 itens, 11 pts
--   0 Ver a serie nova    -  2  07/09/2026 -> ha 29 dias
--   1 Visitar o museu     -  3  06/09/2026 -> ha 1 mes (30 dias)
--   2 Aprender violao     -  6  07/10/2025 -> ha 12 meses (364 dias)
-- Saude: 3 itens, 16 pts; 2 concluidos e 1 descartado
--   0 Marcar o dentista          -            8  24/09/2026 -> ha 12 dias
--   1 Trocar o travesseiro       Sono         3  05/10/2026 23:00 -> ha 1 dia
--     (em UTC ja e 06/10: o dia que conta e o local)
--   2 Montar a dieta da semana   Alimentacao  5  06/10/2026 -> hoje
--   concluidos, o mais recente primeiro: Fazer o checkup (02/10),
--     Comprar o tenis de corrida (Atividade fisica, 20/09)
--   descartado: Nadar as 6h (Atividade fisica, 30/09)
-- Antigos (arquivada): 1 item, fora do quadro com a lista.
insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem, situacao, concluido_em, descartado_em, criado_em, atualizado_em)
values
  (6, 'Estudar direito administrativo', 7,
    (select id from categoria where usuario_id = 6 and nome = 'Concursos'),
    0, 'quadro', null, null, '2026-07-06 12:00:00-03', '2026-07-06 12:00:00-03'),
  (6, 'Atualizar o currículo', 4,
    (select id from categoria where usuario_id = 6 and nome = 'Carreira'),
    1, 'quadro', null, null, '2024-08-01 12:00:00-03', '2024-08-01 12:00:00-03'),
  (6, 'Puxar assunto no café', 1,
    (select id from categoria where usuario_id = 6 and nome = 'Habilidades sociais'),
    0, 'quadro', null, null, '2025-10-06 12:00:00-03', '2025-10-06 12:00:00-03'),
  (6, 'Ver a série nova', 2,
    (select id from categoria where usuario_id = 6 and nome = 'Lazer'),
    0, 'quadro', null, null, '2026-09-07 12:00:00-03', '2026-09-07 12:00:00-03'),
  (6, 'Visitar o museu', 3,
    (select id from categoria where usuario_id = 6 and nome = 'Lazer'),
    1, 'quadro', null, null, '2026-09-06 12:00:00-03', '2026-09-06 12:00:00-03'),
  (6, 'Aprender violão', 6,
    (select id from categoria where usuario_id = 6 and nome = 'Lazer'),
    2, 'quadro', null, null, '2025-10-07 12:00:00-03', '2025-10-07 12:00:00-03'),
  (6, 'Marcar o dentista', 8,
    (select id from categoria where usuario_id = 6 and nome = 'Saúde'),
    0, 'quadro', null, null, '2026-09-24 12:00:00-03', '2026-09-24 12:00:00-03'),
  (6, 'Trocar o travesseiro', 3,
    (select id from categoria where usuario_id = 6 and nome = 'Sono'),
    1, 'quadro', null, null, '2026-10-05 23:00:00-03', '2026-10-05 23:00:00-03'),
  (6, 'Montar a dieta da semana', 5,
    (select id from categoria where usuario_id = 6 and nome = 'Alimentação'),
    2, 'quadro', null, null, '2026-10-06 09:00:00-03', '2026-10-06 09:00:00-03'),
  (6, 'Fazer o checkup', 6,
    (select id from categoria where usuario_id = 6 and nome = 'Saúde'),
    3, 'concluido', '2026-10-02 18:00:00-03', null, '2026-08-01 12:00:00-03', '2026-10-02 18:00:00-03'),
  (6, 'Comprar o tênis de corrida', 2,
    (select id from categoria where usuario_id = 6 and nome = 'Atividade física'),
    4, 'concluido', '2026-09-20 18:00:00-03', null, '2026-09-01 12:00:00-03', '2026-09-20 18:00:00-03'),
  (6, 'Nadar às 6h', 4,
    (select id from categoria where usuario_id = 6 and nome = 'Atividade física'),
    5, 'descartado', null, '2026-09-30 18:00:00-03', '2026-09-01 12:00:00-03', '2026-09-30 18:00:00-03'),
  (6, 'Item da categoria arquivada', 5,
    (select id from categoria where usuario_id = 6 and nome = 'Antigos'),
    0, 'quadro', null, null, '2026-08-01 12:00:00-03', '2026-08-01 12:00:00-03');
