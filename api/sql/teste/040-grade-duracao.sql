-- Massa da duracao na grade (fase 24): o bloco do inicio ao termino, a altura
-- minima, o lado a lado pela duracao e a meia-noite. Usuario 1, semana de 21 a
-- 27/06/2026 (domingo a sabado), longe de setembro a dezembro de 2026 (as
-- listagens e as contas dos specs da API) e de agosto (a massa 030). Todas
-- pendentes: o "aceita o periodo de 3660 dias" da produtividade, que comeca em
-- 01/01/2026, so afirma os pontos concluidos. Nenhuma e repetida.
--
-- Seg 22/06: a longa, sozinha (14:00 - 16:30).
-- Ter 23/06: duas sobrepostas pela duracao (14:00 - 16:00 e 15:00 - 15:30),
--   lado a lado.
-- Qua 24/06: duas que so encostam (14:00 - 15:00 e 15:00 - 16:00), cada uma
--   com a largura toda; e a que atravessa a meia-noite dentro da semana
--   (23:00 - 07:00), com a manha na quinta.
-- Qui 25/06: a curta de 10 min (14:00 - 14:10), desenhada ate 14:30, e a das
--   14:15, lado a lado com ela; e uma das 06:00, lado a lado com a manha da
--   que comecou na quarta.
-- Sex 26/06: a das 22:00 a 01:00, que o arraste leva para as 23:00 (e entao
--   vai ate as 02:00).
-- Sab 27/06: a que atravessa para a semana seguinte (23:00 - 07:00): a manha
--   fica no domingo 28/06, que a API traz como vespera na semana de 28/06 a
--   04/07 e no Mes de julho (cuja grade comeca em 28/06).
-- Dom 28/06: uma sem hora, que mostra que a lista do Mes de julho ja chegou
--   quando o spec confere que a vespera nao aparece.
--
-- Ids explicitos abaixo de 100 (a sequence continua em 100; a primeira tarefa
-- criada pela API ainda e a 101). A categoria e achada pelo nome (007), e so
-- vale uma subcategoria de Saude ou de FAR que nenhum spec exclui (a API recusa
-- excluir categoria com tarefa): Alimentacao, Atividade fisica, Tratamento da
-- dor, Aparencia e Habilidades sociais. O `categorias.spec.ts` (fase 26) exclui
-- Carreira (com Concursos, Faculdade e Trabalho) e Sono, e so arquiva FAR e
-- Saude e move Concursos, o que a tarefa nao impede.
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
values
  (40, 1, 'Escrever o relatorio', '', '2026-06-22', '14:00', '16:30', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (41, 1, 'Aula de ingles', '', '2026-06-23', '14:00', '16:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (42, 1, 'Cafe com a Ana', '', '2026-06-23', '15:00', '15:30', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Alimentação')),
  (43, 1, 'Consulta', '', '2026-06-24', '14:00', '15:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Tratamento da dor')),
  (44, 1, 'Academia', '', '2026-06-24', '15:00', '16:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Atividade física')),
  (45, 1, 'Plantao', '', '2026-06-24', '23:00', '07:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Tratamento da dor')),
  (46, 1, 'Tomar o remedio', '', '2026-06-25', '14:00', '14:10', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Tratamento da dor')),
  (47, 1, 'Leitura', '', '2026-06-25', '14:15', '15:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (48, 1, 'Alongamento', '', '2026-06-25', '06:00', '06:30', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Atividade física')),
  (49, 1, 'Revisar as provas', '', '2026-06-26', '22:00', '01:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (50, 1, 'Viagem de onibus', '', '2026-06-27', '23:00', '07:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência')),
  (51, 1, 'Desfazer a mala', '', '2026-06-28', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência'));
