-- Massa do bloco agrupado (ajuste da v2.1, `app/spec/e2e/bloco-agrupado.spec.ts`):
-- as tarefas curtas da mesma categoria que so se cruzam na grade pela altura
-- minima do bloco viram um bloco so. Usuario 1, semana de 17 a 23/05/2026
-- (domingo a sabado), longe de setembro a dezembro de 2026 (as listagens e as
-- contas dos specs da API), de junho (a 040) e de agosto (a 030). Todas
-- pendentes: o "aceita o periodo de 3660 dias" da produtividade, que comeca
-- em 01/01/2026, so afirma os pontos concluidos. Nenhuma e repetida.
--
-- Ter 19/05: a rotina da manha, tres curtas de Saude que nao coincidem no
--   horario, cada uma numa parte da categoria (Alongar 06:00 - 06:10 em
--   Atividade fisica, Vitaminas 06:15 - 06:20 em Alimentacao e Meditar
--   06:25 - 06:40 direto em Saude), desenhadas de 06:00 a 06:55; e Ler as
--   noticias, 06:30 - 06:40, de FAR, que fica ao lado do bloco agrupado.
-- Qua 20/05: duas de FAR que coincidem no horario (Faxina, 09:00 - 12:00, e
--   Ligar para a mae, 10:00 - 10:10), que continuam lado a lado.
--
-- Ids explicitos de 80 a 85, abaixo de 100 e longe dos da 050 (a sequence
-- continua em 100: a primeira tarefa criada pela API ainda e a 101). A
-- categoria e achada pelo nome (007), e so vale Saude, FAR ou uma
-- subcategoria delas que nenhum spec exclui (ver a 040).
insert into tarefa (id, usuario_id, titulo, descricao, data, hora, hora_fim, peso, categoria_id)
values
  (80, 1, 'Alongar', '', '2026-05-19', '06:00', '06:10', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Atividade física')),
  (81, 1, 'Vitaminas', '', '2026-05-19', '06:15', '06:20', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Alimentação')),
  (82, 1, 'Meditar', '', '2026-05-19', '06:25', '06:40', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Saúde')),
  (83, 1, 'Ler as noticias', '', '2026-05-19', '06:30', '06:40', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais')),
  (84, 1, 'Faxina', '', '2026-05-20', '09:00', '12:00', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Aparência')),
  (85, 1, 'Ligar para a mae', '', '2026-05-20', '10:00', '10:10', 5,
    (select id from categoria where usuario_id = 1 and nome = 'Habilidades sociais'));
