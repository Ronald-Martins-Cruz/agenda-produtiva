-- Massa das tarefas avulsas (fase 02), ancorada em outubro de 2026. "Hoje" nos
-- testes e terca, 06/10/2026. Ids explicitos; os specs dependem deles.
--
-- Toda tarefa com hora termina 30 min depois (`hora_fim`, fase 21): a altura
-- fixa do bloco na grade de antes da fase 24, para os E2E nao mudarem de
-- sentido quando a grade desenhar a duracao real.
--
-- Bloco 1 (ids 1 a 6): o exemplo do design 4.1, semana de 04 a 10/10/2026
-- (domingo a sabado). Concluidas: A, C e E (5 + 8 + 5 = 18 de 23 -> 78%).
-- Sem hora, de proposito, exceto D (14:00): na terca, C (sem hora) vem antes.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, concluida_em)
values
  (1, 1, 'A', 'dom 04, concluida', '2026-10-04', null, null, 5, '2026-10-04 12:00:00+00'),
  (2, 1, 'B', 'seg 05, pendente (atrasada)', '2026-10-05', null, null, 3, null),
  (3, 1, 'C', 'ter 06, concluida', '2026-10-06', null, null, 8, '2026-10-06 12:00:00+00'),
  (4, 1, 'D', 'ter 06, pendente', '2026-10-06', '14:00', '14:30', 2, null),
  (5, 1, 'E', 'qua 07, concluida (adiantada)', '2026-10-07', null, null, 5, '2026-10-06 13:00:00+00'),
  (6, 1, 'F', 'qui 08, pendente (futura, nao conta)', '2026-10-08', null, null, 10, null);

-- Bloco 2 (ids 7, 8, 14, 15): tarefas espalhadas pelo mes, fora da semana acima.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, concluida_em)
values
  (7, 1, 'Pagar a conta de luz', '', '2026-10-01', null, null, 4, '2026-10-01 15:00:00+00'),
  (8, 1, 'Reuniao com a equipe', 'Pauta: planejamento do trimestre', '2026-10-02', '10:00', '10:30', 6, null),
  (14, 1, 'Entregar o relatorio', '', '2026-10-20', '15:00', '15:30', 9, '2026-10-06 14:00:00+00'),
  (15, 1, 'Fechar o mes', '', '2026-10-31', null, null, 3, null);

-- Bloco 3 (ids 9 a 13): o dia 12/10 exercita a ordenacao. Esperado: Zeta (sem
-- hora vem primeiro), Alfa 08:00, Beta 08:00 (desempate por titulo), depois
-- Repetido 08:30 id 12 e id 13 (mesmo titulo: desempate por id).
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso)
values
  (9, 1, 'Zeta', '', '2026-10-12', null, null, 5),
  (10, 1, 'Beta', '', '2026-10-12', '08:00', '08:30', 5),
  (11, 1, 'Alfa', '', '2026-10-12', '08:00', '08:30', 5),
  (12, 1, 'Repetido', '', '2026-10-12', '08:30', '09:00', 5),
  (13, 1, 'Repetido', '', '2026-10-12', '08:30', '09:00', 5);

-- Bloco 4 (ids 16 e 17): vizinhas do mes, fora de de=2026-10-01 ate=2026-10-31
-- (as bordas 01/10 e 31/10 sao as tarefas 7 e 15, que entram).
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso)
values
  (16, 1, 'Ultima de setembro', '', '2026-09-30', null, null, 5),
  (17, 1, 'Primeira de novembro', '', '2026-11-01', null, null, 5);

-- Bloco 5 (id 100): tarefa do usuario 2, para o teste de isolamento. O usuario 1
-- recebe 404 ao ler, editar, concluir ou excluir.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso)
values
  (100, 2, 'Tarefa do outro usuario', 'Nao pertence ao usuario 1', '2026-10-06', null, null, 5);

select setval(pg_get_serial_sequence('tarefa', 'id'), 100, true);
