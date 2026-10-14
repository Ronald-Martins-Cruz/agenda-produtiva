-- Massa das tarefas repetidas (fase 04), do usuario 1, ancorada em outubro de
-- 2026. "Hoje" nos testes e terca, 06/10/2026. Ids explicitos entre os da
-- 010 (1 a 17) e o 100; os specs dependem deles.
--
-- Nenhuma ocorrencia cai na semana de 04 a 10/10: o exemplo do design 4.1
-- (ids 1 a 6, 18 de 23 -> 78%) continua exato. Nenhuma cai em 05/10 nem em
-- dezembro de 2026, e em 30/09 e 01/10 nenhuma aparece (a movida e a excluida).
--
-- A `regra` esta na forma canonica de `paraRrule(repeticao, data)`. Toda
-- serie e editada com hora termina 30 min depois (`hora_fim`, fase 21), a
-- altura fixa do bloco na grade de antes da fase 24.
--
-- Toda serie e toda editada tem categoria (fase 22), achada pelo usuario e
-- pelo nome na lista inicial (007-categorias.sql): Caminhada e a editada dela
-- em Atividade física, Água nas plantas em Saúde (direto na categoria) e
-- Revisar as financas em FAR (direto). Nenhuma em Carreira, nas
-- subcategorias dela ou em Sono, que o E2E das categorias exclui (ver a 010).
-- A linha nao editada nao tem categoria.

-- Serie 20 "Caminhada": diaria, 4 vezes, de qua 30/09 a sab 03/10, 07:00, peso 3.
--   30/09: editada, movida para 02/10 (mesma hora, descricao propria);
--   01/10: excluida;
--   02/10: concluida (em 02/10 10:30Z);
--   03/10: pendente, sem linha em `ocorrencia`.
-- Em 02/10 ficam duas ocorrencias dela as 07:00, desempatadas pela data
-- original (30/09 antes de 02/10).
--
-- Serie 21 "Água nas plantas": semanal seg/qua/sex, de seg 12/10 ate 30/10,
-- 08:00, peso 2 (12, 14, 16, 19, 21, 23, 26, 28 e 30/10). Em 12/10 ela fica
-- entre as tarefas das 08:00: com `Intl.Collator('pt-BR')` vem antes de "Alfa"
-- (o `<` do JS a poria depois de "Beta").
--
-- Serie 22 "Revisar as financas": mensal na ultima sexta, 2 vezes (sex 30/10 e
-- sex 27/11), dia inteiro, peso 7.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, regra, categoria_id)
values
  (20, 1, 'Caminhada', 'Volta no quarteirao', '2026-09-30', '07:00', '07:30', 3,
    'FREQ=DAILY;INTERVAL=1;COUNT=4;WKST=SU',
    (select id from categoria where usuario_id = 1 and nome = 'Atividade física')),
  (21, 1, 'Água nas plantas', '', '2026-10-12', '08:00', '08:30', 2,
    'FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,WE,FR;UNTIL=20261030;WKST=SU',
    (select id from categoria where usuario_id = 1 and nome = 'Saúde')),
  (22, 1, 'Revisar as financas', '', '2026-10-30', null, null, 7,
    'FREQ=MONTHLY;INTERVAL=1;BYDAY=-1FR;COUNT=2;WKST=SU',
    (select id from categoria where usuario_id = 1 and nome = 'FAR'));

insert into ocorrencia
  (tarefa_id, data_original, excluida, concluida_em, editada, titulo, descricao, data, hora, hora_fim, peso,
   categoria_id)
values
  (20, '2026-09-30', false, null, true, 'Caminhada', 'Movida de 30/09', '2026-10-02', '07:00', '07:30', 3,
    (select id from categoria where usuario_id = 1 and nome = 'Atividade física')),
  (20, '2026-10-01', true, null, false, null, null, null, null, null, null, null),
  (20, '2026-10-02', false, '2026-10-02 10:30:00+00', false, null, null, null, null, null, null, null);
