-- Massa da tela Metas (fase 59, `app/spec/e2e/metas.spec.ts` e
-- `metas-celular.spec.ts`), num usuario so dela: o usuario 7, ativo, com a
-- lista inicial de categorias. Nenhum outro arquivo da massa cria tarefa nem
-- meta para ele, e nenhum spec das categorias mexe nas dele: os numeros
-- abaixo valem do jeito que estao. O progresso das metas e da API (fase 57),
-- calculado das tarefas com o agora do navegador (o dia e a hora: conta so o
-- que ja terminou, ajuste de 11/11/2026); aqui so ha a definicao.
--
-- O hash e o mesmo do usuario 1 (`senha-correta`), publicado pelo seed em
-- `app.senha_hash_usuario_teste` (ver `005-usuarios-login.sql`).
insert into usuario (id, nome, email, senha_hash, ativo)
values
  (
    7,
    'Usuario Metas',
    'usuario.metas@example.com',
    -- Senha: senha-correta
    current_setting('app.senha_hash_usuario_teste'),
    true
  );

-- O id e explicito, entao a sequence nao avancou: sem este setval, o primeiro
-- usuario criado pela API colidiria com o id 7.
select setval(pg_get_serial_sequence('usuario', 'id'), 7, true);

-- A lista inicial (escopo v2 1), pela mesma funcao das outras massas: 12 ids
-- seguidos depois dos do usuario 6 da 070 (Saude = 77 ... Trabalho = 88). Por
-- isso a primeira categoria criada pela API recebe o id 89. A massa acha as
-- categorias pelo usuario e pelo nome, nunca pelo id.
select criar_categorias_iniciais(7);

-- As tarefas. "Hoje" nos specs e terca, 06/10/2026, em Sao Paulo; a semana de
-- hoje vai de 04 a 10/10 (domingo a sabado). Ids explicitos de 86 a 99, abaixo
-- de 100 e longe dos das outras massas (a sequence continua em 100: a
-- primeira tarefa criada pela API ainda e a 101). Nenhuma e repetida. AF e
-- Atividade fisica (subcategoria de Saude).
--
--   13 a 19/09  86 Corrida        AF        15/09 07:00-07:40  3  concluida
--   20 a 26/09  87 Corrida        AF        22/09 07:00-07:40  3  concluida
--               88 Natacao        AF        24/09 07:00-08:00  4  concluida
--               89 Dormir cedo    Sono      21/09 22:00-23:30  4  concluida
--   27/09-03/10 90 Corrida        AF        29/09 07:00-07:40  3  concluida
--               91 Musculacao     AF        01/10 18:00-19:00  5  "Nao fiz"
--               92 Natacao        AF        02/10 07:00-08:00  4  concluida
--               93 Ler o edital   Concursos 30/09 dia inteiro  2  pendente (atrasada)
--   04 a 10/10  94 Simulado       Concursos 04/10 14:00-17:00  6  concluida (180 min)
--               95 Estudar a lei  Concursos 05/10 dia inteiro, 2 h, 5, concluida
--                                 em 3 h 30 (tempo realizado: 210 min)
--               96 Corrida        AF        05/10 07:00-07:40  3  concluida em 20 min
--               97 Alongamento    AF        05/10 dia inteiro, 30 min, 2, concluida
--               98 Musculacao     AF        08/10 18:00-19:00  5  pendente (futura)
--               99 Revisar portugues Concursos 06/10 dia inteiro, 1 h, 4, "Nao fiz"
--
-- As semanas de "Todas as tarefas" (produtividade, os pontos proporcionais ao
-- tempo realizado, design 4.1):
--   27/09-03/10: 90 e 92, 3 + 4 = 7 de 14 (90, 91, 92 e 93) -> 50%
--   04 a 10/10, as 10:00 de 06/10: 94, 95, 96 (1,5: 20 de 40 min) e 97,
--     6 + 5 + 1,5 + 2 = 14,5 de 16 -> 90%; a 99 ("Nao fiz", sem hora, de
--     06/10) so conta quando o dia dela acaba (14,5 de 20 -> 72%, na quarta),
--     e a 98 e futura
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, concluida_em, nao_feita_em, duracao_minutos, minutos_realizados, categoria_id)
values
  (86, 7, 'Corrida', '', '2026-09-15', '07:00', '07:40', 3, '2026-09-15 10:40:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (87, 7, 'Corrida', '', '2026-09-22', '07:00', '07:40', 3, '2026-09-22 10:40:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (88, 7, 'Natação', '', '2026-09-24', '07:00', '08:00', 4, '2026-09-24 11:00:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (89, 7, 'Dormir cedo', '', '2026-09-21', '22:00', '23:30', 4, '2026-09-22 02:30:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Sono')),
  (90, 7, 'Corrida', '', '2026-09-29', '07:00', '07:40', 3, '2026-09-29 10:40:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (91, 7, 'Musculação', '', '2026-10-01', '18:00', '19:00', 5, null, '2026-10-01 23:00:00+00', null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (92, 7, 'Natação', '', '2026-10-02', '07:00', '08:00', 4, '2026-10-02 11:00:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (93, 7, 'Ler o edital', '', '2026-09-30', null, null, 2, null, null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Concursos')),
  (94, 7, 'Simulado', '', '2026-10-04', '14:00', '17:00', 6, '2026-10-04 20:00:00+00', null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Concursos')),
  (95, 7, 'Estudar a lei 8.112', '', '2026-10-05', null, null, 5, '2026-10-05 22:00:00+00', null, 120, 210,
    (select id from categoria where usuario_id = 7 and nome = 'Concursos')),
  (96, 7, 'Corrida', '', '2026-10-05', '07:00', '07:40', 3, '2026-10-05 10:40:00+00', null, null, 20,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (97, 7, 'Alongamento', '', '2026-10-05', null, null, 2, '2026-10-05 12:00:00+00', null, 30, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (98, 7, 'Musculação', '', '2026-10-08', '18:00', '19:00', 5, null, null, null, null,
    (select id from categoria where usuario_id = 7 and nome = 'Atividade física')),
  (99, 7, 'Revisar português', '', '2026-10-06', null, null, 4, null, '2026-10-06 12:00:00+00', 60, null,
    (select id from categoria where usuario_id = 7 and nome = 'Concursos'));

-- As metas, em ordem de criacao (a da tela). Ids explicitos de 1 a 8; o
-- setval abaixo faz a primeira meta criada pela API receber o 9. O valor esta
-- na unidade gravada (percentual, vezes ou minutos). Com o agora em 06/10, as
-- 10:00:
--
-- Em andamento
--   1 Atividade fisica, vezes, toda semana, desde 13/09; 2 vezes ate 26/09 e
--     3 desde 27/09 (o valor mudado). Esta semana: 96 e 97, 2 de 3. Historico,
--     do mais recente: 27/09-03/10 2 de 3 (x; a 91 e "Nao fiz"), 20-26/09
--     2 de 2 (v, com o valor antigo), 13-19/09 1 de 2 (x).
--   2 Todas as tarefas, produtividade, 80%, toda semana, desde 27/09. Esta
--     semana: 90% de 80%, em andamento. Historico: 27/09-03/10 50% (x).
--   3 Concursos, horas, 10 h (600), toda semana, desde 04/10 (esta semana:
--     nao se encerra). 94 e 95: 180 + 210 = 390 min, 6 h 30 de 10 h.
--   5 Atividade fisica, horas, 1 h (60), de 01 a 31/10: 92, 96 e 97, 60 + 20 +
--     30 = 110 min, 1 h 50 de 1 h, ja atingida.
--   6 Tratamento da dor, produtividade, 80%, de 01/10 a 31/12: nada conta,
--     neutra ("sem tarefas").
--   7 FAR, vezes, 4, de 01/12 a 31/12: futura ("comeca em 01/12"), 0 de 4.
-- Encerradas
--   4 Sono, vezes, 5, toda semana, de 13/09, encerrada em 26/09. A ultima
--     semana, 20-26/09: 89, 1 de 5 (x); historico: 13-19/09 0 de 5 (x).
--   8 Saude (com as filhas), horas, 2 h (120), de 01 a 30/09: 86, 87, 88, 89
--     e 90, 40 + 40 + 60 + 90 + 40 = 270 min, 4 h 30 de 2 h (v).
insert into meta (id, usuario_id, categoria_id, medida, periodo, de, ate)
values
  (1, 7, (select id from categoria where usuario_id = 7 and nome = 'Atividade física'),
    'vezes', 'semanal', '2026-09-13', null),
  (2, 7, null, 'produtividade', 'semanal', '2026-09-27', null),
  (3, 7, (select id from categoria where usuario_id = 7 and nome = 'Concursos'),
    'horas', 'semanal', '2026-10-04', null),
  (4, 7, (select id from categoria where usuario_id = 7 and nome = 'Sono'),
    'vezes', 'semanal', '2026-09-13', '2026-09-26'),
  (5, 7, (select id from categoria where usuario_id = 7 and nome = 'Atividade física'),
    'horas', 'fixo', '2026-10-01', '2026-10-31'),
  (6, 7, (select id from categoria where usuario_id = 7 and nome = 'Tratamento da dor'),
    'produtividade', 'fixo', '2026-10-01', '2026-12-31'),
  (7, 7, (select id from categoria where usuario_id = 7 and nome = 'FAR'),
    'vezes', 'fixo', '2026-12-01', '2026-12-31'),
  (8, 7, (select id from categoria where usuario_id = 7 and nome = 'Saúde'),
    'horas', 'fixo', '2026-09-01', '2026-09-30');

select setval(pg_get_serial_sequence('meta', 'id'), 8, true);

insert into meta_valor (meta_id, desde, valor)
values
  (1, '2026-09-13', 2),
  (1, '2026-09-27', 3),
  (2, '2026-09-27', 80),
  (3, '2026-10-04', 600),
  (4, '2026-09-13', 5),
  (5, '2026-10-01', 60),
  (6, '2026-10-01', 80),
  (7, '2026-12-01', 4),
  (8, '2026-09-01', 120);
