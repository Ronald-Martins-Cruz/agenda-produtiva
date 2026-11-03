-- A lista inicial de categorias (escopo v2 1) para os usuarios 1 a 4, pela
-- mesma funcao que a migracao 005, o `POST /usuarios` e o
-- `pnpm usuario:criar` usam. Um usuario por vez, em ordem de id, para os ids
-- ficarem deterministicos: cada usuario recebe 12 ids seguidos, nesta ordem.
--
--   Saude (verde)   +0   Sono +1, Tratamento da dor +2, Atividade fisica +3,
--                        Alimentacao +4
--   FAR (rosa)      +5   Aparencia +6, Habilidades sociais +7
--   Carreira (azul) +8   Faculdade +9, Concursos +10, Trabalho +11
--
-- Usuario 1: ids 1 a 12 (Saude = 1, Sono = 2, FAR = 6, Carreira = 9).
-- Usuario 2: ids 13 a 24 (Saude = 13, Sono = 14).
-- Usuario 3: ids 25 a 36.
-- Usuario 4: ids 37 a 48.
-- A 010-tarefas.sql cria mais uma para o usuario 2 (id 49, fase 22), e a 050,
-- a 070 e a 080 dao as dos usuarios 5, 6 e 7 (50 a 88): a primeira categoria
-- criada pela API recebe o id 89.
--
-- Os specs e a massa das fases seguintes acham a categoria pelo usuario e pelo
-- nome, e nao pelo id:
--   (select id from categoria where usuario_id = 1 and nome = 'Sono')
select criar_categorias_iniciais(1);
select criar_categorias_iniciais(2);
select criar_categorias_iniciais(3);
select criar_categorias_iniciais(4);
