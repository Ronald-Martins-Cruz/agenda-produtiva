-- Massa das tarefas avulsas (fase 02), ancorada em outubro de 2026. "Hoje" nos
-- testes e terca, 06/10/2026. Ids explicitos; os specs dependem deles.
--
-- Toda tarefa com hora termina 30 min depois (`hora_fim`, fase 21): a altura
-- fixa do bloco na grade de antes da fase 24, para os E2E nao mudarem de
-- sentido quando a grade desenhar a duracao real.
--
-- Toda tarefa tem categoria (fase 22), achada pelo usuario e pelo nome na
-- lista inicial (007-categorias.sql). As do usuario 1 ficam so em Saude e FAR
-- e nas subcategorias delas que nenhum spec exclui: o `categorias.spec.ts`
-- (E2E, fase 26) exclui Carreira (com Concursos, Faculdade e Trabalho) e Sono,
-- e a API recusa excluir categoria com tarefa. Ele so arquiva, renomeia ou
-- move as outras, o que a tarefa nao impede (como a 040, da fase 24).
--
-- Na semana do design 4.1: A em Tratamento da dor, B em Atividade física e E
-- direto em Saúde (Saúde: 13 pontos, 10 concluidos); C e D em Habilidades
-- sociais e F em Aparência (FAR: 20, 8 concluidos). As outras: Pagar a conta
-- de luz e Fechar o mes direto em FAR; Reuniao e Entregar o relatorio em
-- Habilidades sociais; as do dia 12/10 em Aparência; as vizinhas do mes em
-- Alimentação; a do usuario 2 numa categoria propria (bloco 5).
--
-- Bloco 1 (ids 1 a 6): o exemplo do design 4.1, semana de 04 a 10/10/2026
-- (domingo a sabado). Concluidas: A, C e E. Conta so o que ja terminou
-- (ajuste de 11/11/2026): as 10:00 de terca, A e B (5 de 8 -> 62%); as 14:30,
-- tambem a D (5 de 10 -> 50%); na quarta, a C (13 de 18 -> 72%); na quinta, a
-- E (18 de 23 -> 78%). A descricao da F ("nao conta") e de antes do ajuste.
-- Sem hora, de proposito, exceto D (14:00): na terca, C (sem hora) vem antes.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, concluida_em, categoria_id)
values
  (1, 1, 'A', 'dom 04, concluida', '2026-10-04', null, null, 5, '2026-10-04 12:00:00+00',
    (select id from categoria where usuario_id = 1 and nome = 'Tratamento da dor')),
  (2, 1, 'B', 'seg 05, pendente (atrasada)', '2026-10-05', null, null, 3, null,
    (select id from categoria where usuario_id = 1 and nome = 'Atividade física')),
  (3, 1, 'C', 'ter 06, concluida', '2026-10-06', null, null, 8, '2026-10-06 12:00:00+00',
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (4, 1, 'D', 'ter 06, pendente', '2026-10-06', '14:00', '14:30', 2, null,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (5, 1, 'E', 'qua 07, concluida (adiantada)', '2026-10-07', null, null, 5, '2026-10-06 13:00:00+00',
    (select id from categoria where usuario_id = 1 and nome = 'Saúde')),
  (6, 1, 'F', 'qui 08, pendente (futura, nao conta)', '2026-10-08', null, null, 10, null,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência'));

-- Bloco 2 (ids 7, 8, 14, 15): tarefas espalhadas pelo mes, fora da semana acima.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, concluida_em, categoria_id)
values
  (7, 1, 'Pagar a conta de luz', '', '2026-10-01', null, null, 4, '2026-10-01 15:00:00+00',
    (select id from categoria where usuario_id = 1 and nome = 'FAR')),
  (8, 1, 'Reuniao com a equipe', 'Pauta: planejamento do trimestre', '2026-10-02', '10:00', '10:30', 6, null,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (14, 1, 'Entregar o relatorio', '', '2026-10-20', '15:00', '15:30', 9, '2026-10-06 14:00:00+00',
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (15, 1, 'Fechar o mes', '', '2026-10-31', null, null, 3, null,
    (select id from categoria where usuario_id = 1 and nome = 'FAR'));

-- Bloco 3 (ids 9 a 13): o dia 12/10 exercita a ordenacao. Esperado: Zeta (sem
-- hora vem primeiro), Alfa 08:00, Beta 08:00 (desempate por titulo), depois
-- Repetido 08:30 id 12 e id 13 (mesmo titulo: desempate por id).
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
values
  (9, 1, 'Zeta', '', '2026-10-12', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência')),
  (10, 1, 'Beta', '', '2026-10-12', '08:00', '08:30', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência')),
  (11, 1, 'Alfa', '', '2026-10-12', '08:00', '08:30', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência')),
  (12, 1, 'Repetido', '', '2026-10-12', '08:30', '09:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência')),
  (13, 1, 'Repetido', '', '2026-10-12', '08:30', '09:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência'));

-- Bloco 4 (ids 16 e 17): vizinhas do mes, fora de de=2026-10-01 ate=2026-10-31
-- (as bordas 01/10 e 31/10 sao as tarefas 7 e 15, que entram).
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
values
  (16, 1, 'Ultima de setembro', '', '2026-09-30', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'Alimentação')),
  (17, 1, 'Primeira de novembro', '', '2026-11-01', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'Alimentação'));

-- Bloco 5 (id 100): tarefa do usuario 2, para o teste de isolamento. O usuario 1
-- recebe 404 ao ler, editar, concluir ou excluir. Ela fica numa categoria so
-- dela, "Isolamento" (id 49), e nao na lista inicial: o spec das categorias
-- exclui as categorias iniciais do usuario 2 contando que nao tem tarefa.
insert into categoria (usuario_id, nome, cor, criado_em, atualizado_em)
values (2, 'Isolamento', 'cinza', '2026-10-01 12:00:00+00', '2026-10-01 12:00:00+00');

insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
values
  (100, 2, 'Tarefa do outro usuario', 'Nao pertence ao usuario 1', '2026-10-06', null, null, 5,
    (select id from categoria where usuario_id = 2 and nome = 'Isolamento'));

select setval(pg_get_serial_sequence('tarefa', 'id'), 100, true);
