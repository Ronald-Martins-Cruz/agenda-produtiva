-- Massa da grade de horarios (fase 09), na semana de 09 a 15/08/2026, longe de
-- outubro (as listagens da API) e de setembro, novembro e dezembro de 2026 (os
-- specs da API afirmam o conteudo desses meses).
--
-- Ter 11/08: quatro tarefas sem hora, mais do que cabem na faixa "dia inteiro"
-- recolhida (o "+N mais"). Ordem da API, pelo titulo: Comprar, Ligar, Renovar,
-- Separar. A ultima tem o titulo longo que a faixa corta com reticencias.
-- Qua 12/08: uma tarefa com hora e titulo longo, que o bloco corta. Ela termina
-- 30 min depois (`hora_fim`, fase 21), a altura fixa do bloco de antes da fase 24.
-- Todas em FAR (fase 22: toda tarefa tem categoria; FAR o E2E das categorias
-- nao exclui, ver a 010).
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
values
  (30, 1, 'Comprar pao', '', '2026-08-11', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'FAR')),
  (31, 1, 'Ligar para o banco', '', '2026-08-11', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'FAR')),
  (32, 1, 'Renovar a carteira de motorista', '', '2026-08-11', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'FAR')),
  (33, 1, 'Separar as roupas para doacao no fim de semana com a familia toda', '', '2026-08-11', null, null, 5,
    (select id from categoria where usuario_id = 1 and nome = 'FAR')),
  (34, 1, 'Revisar o contrato de aluguel com a imobiliaria antes da renovacao', '', '2026-08-12', '09:00', '09:30', 5,
    (select id from categoria where usuario_id = 1 and nome = 'FAR'));
