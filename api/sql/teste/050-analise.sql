-- Massa da tela de Analise (fase 30, `app/spec/e2e/analise.spec.ts`), num
-- usuario so dela: o usuario 5, ativo, com a lista inicial de categorias.
-- Nenhum outro arquivo da massa cria tarefa para ele, e nenhum spec das
-- categorias mexe nas dele: os numeros abaixo valem do jeito que estao.
--
-- O hash e o mesmo do usuario 1 (`senha-correta`), publicado pelo seed em
-- `app.senha_hash_usuario_teste` (ver `005-usuarios-login.sql`).
insert into usuario (id, nome, email, senha_hash, ativo)
values
  (
    5,
    'Usuario Analise',
    'usuario.analise@example.com',
    -- Senha: senha-correta
    current_setting('app.senha_hash_usuario_teste'),
    true
  );

-- O id e explicito, entao a sequence nao avancou: sem este setval, o primeiro
-- usuario criado pela API colidiria com o id 5.
select setval(pg_get_serial_sequence('usuario', 'id'), 5, true);

-- A lista inicial (escopo v2 1), pela mesma funcao das outras massas: 12 ids
-- seguidos depois do 49 da 010 (Saude = 50 ... Trabalho = 61). Os seguintes,
-- 62 a 76, sao os do usuario 6 da 070, e 77 a 88, os do usuario 7 da 080; por
-- isso a primeira categoria criada pela API recebe o id 89. A massa acha as
-- categorias pelo usuario e pelo nome, nunca pelo id.
select criar_categorias_iniciais(5);

-- Arquivadas com tarefa no periodo (a Analise as mostra normalmente):
-- - Trabalho, sozinha, numa Carreira ativa;
-- - FAR inteira (com Aparencia e Habilidades sociais), no mesmo instante,
--   como a API arquiva.
update categoria
   set arquivada_em = '2026-09-01 12:00:00+00'
 where usuario_id = 5
   and nome = 'Trabalho';

update categoria
   set arquivada_em = '2026-09-02 12:00:00+00'
 where usuario_id = 5
   and (nome = 'FAR'
        or pai_id = (select id from categoria where usuario_id = 5 and nome = 'FAR'));

-- As tarefas. "Hoje" nos specs e terca, 06/10/2026; a semana de hoje vai de
-- 04 a 10/10 (domingo a sabado). Ids explicitos abaixo de 100 (a sequence
-- continua em 100: a primeira tarefa criada pela API ainda e a 101). Toda
-- tarefa tem categoria. Nenhuma e repetida.
--
-- Semana de 04 a 10/10 (o exemplo do escopo v2 2). Os numeros do concluido e
-- do contam abaixo sao os da regra de antes do ajuste de 11/11/2026 (contavam
-- as de ate hoje e as futuras fechadas); agora conta so o que ja terminou, e
-- os numeros das 10:00 de terca estao no GestorAnalise.spec.ts. O planejado
-- nao mudou:
--   Carreira      planejado 100, concluido 50, contam 80 -> 62%
--     (geral)       20, 10, 20 -> 50%   (a de dia inteiro: Atualizar o curriculo)
--     Concursos     30, 20, 20 -> 100%  (a de sexta e futura)
--     Faculdade     30, 10, 20 -> 50%   (a de quinta e futura)
--     Trabalho      20, 10, 20 -> 50%   (arquivada)
--   FAR (arquivada) 5, 0, 0 -> "—"      (so a de sabado, futura)
--     Aparencia     5, 0, 0 -> "—"
--   Saude           9, 9, 9 -> 100%
--     (geral)       2, 2, 2 -> 100%     (Exames: dia inteiro, quarta, concluida adiantada)
--     Atividade fisica 3, 3, 3 -> 100%
--     Sono          4, 4, 4 -> 100%
--   Total           114, 59, 89 -> 66%  (o painel da semana: 59 de 89 pontos)
--
-- Em minutos (so as com hora; 2 de dia inteiro fora):
--   Carreira 1350 (22 h 30), 690 (11 h 30), 1080 (18 h) -> 63%
--     (geral) 60, 60, 60; Concursos 360, 240, 240; Faculdade 450, 150, 300;
--     Trabalho 480, 240, 480
--   FAR 60 (1 h), 0, 0 -> "—"
--   Saude 135 (2 h 15), 135, 135 -> 100%; (geral) 0, 0, 0 -> "—";
--     Atividade fisica 45; Sono 90
--   Total 1545 (25 h 45), 825 (13 h 45), 1215 (20 h 15) -> 67%
--
-- Fora da semana:
--   Prova (20/10, Concursos, 8, futura): o mes de outubro tem 122 planejados
--     (Carreira 108), com os mesmos 59 de 89;
--   Matricula (10/03/2026, Faculdade, 6, concluida): o ano de 2026 tem 128
--     planejados, 65 de 95 (68%); Carreira 114, 56 de 86 (65%).
-- De 01 a 06/10: Carreira 80, 50 de 80 (62%); Saude 7 de 7; total 87, 57 de 87
-- (65%). De 11 a 17/10 e em 2025: nenhuma tarefa.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, concluida_em, categoria_id)
values
  (60, 5, 'Planejar a semana', '', '2026-10-04', '09:00', '10:00', 10, '2026-10-04 13:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Carreira')),
  (61, 5, 'Atualizar o curriculo', '', '2026-10-05', null, null, 10, null,
    (select id from categoria where usuario_id = 5 and nome = 'Carreira')),
  (62, 5, 'Aula de calculo', '', '2026-10-05', '19:00', '21:30', 10, '2026-10-05 23:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Faculdade')),
  (63, 5, 'Aula de fisica', '', '2026-10-06', '19:00', '21:30', 10, null,
    (select id from categoria where usuario_id = 5 and nome = 'Faculdade')),
  (64, 5, 'Aula de quimica', '', '2026-10-08', '19:00', '21:30', 10, null,
    (select id from categoria where usuario_id = 5 and nome = 'Faculdade')),
  (65, 5, 'Simulado', '', '2026-10-04', '14:00', '16:00', 10, '2026-10-04 19:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Concursos')),
  (66, 5, 'Revisar portugues', '', '2026-10-06', '14:00', '16:00', 10, '2026-10-06 12:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Concursos')),
  (67, 5, 'Revisar matematica', '', '2026-10-09', '14:00', '16:00', 10, null,
    (select id from categoria where usuario_id = 5 and nome = 'Concursos')),
  (68, 5, 'Fechar o projeto', '', '2026-10-05', '08:00', '12:00', 10, '2026-10-05 15:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Trabalho')),
  (69, 5, 'Reuniao de entrega', '', '2026-10-06', '08:00', '12:00', 10, null,
    (select id from categoria where usuario_id = 5 and nome = 'Trabalho')),
  (70, 5, 'Dormir cedo', '', '2026-10-04', '22:00', '23:30', 4, '2026-10-05 02:30:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Sono')),
  (71, 5, 'Caminhada', '', '2026-10-06', '07:00', '07:45', 3, '2026-10-06 10:45:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Atividade física')),
  (72, 5, 'Exames', '', '2026-10-07', null, null, 2, '2026-10-06 12:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Saúde')),
  (73, 5, 'Cortar o cabelo', '', '2026-10-10', '10:00', '11:00', 5, null,
    (select id from categoria where usuario_id = 5 and nome = 'Aparência')),
  (74, 5, 'Prova', '', '2026-10-20', '09:00', '12:00', 8, null,
    (select id from categoria where usuario_id = 5 and nome = 'Concursos')),
  (75, 5, 'Matricula', '', '2026-03-10', '10:00', '11:00', 6, '2026-03-10 14:00:00+00',
    (select id from categoria where usuario_id = 5 and nome = 'Faculdade'));
