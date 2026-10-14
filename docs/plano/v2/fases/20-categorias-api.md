# Fase 20 — Categorias na API

- **Depende de:** — (a v1.1 está na `main`; roda ao lado da 21 e da 23)
- **Orçamento:** ~150k · **Modelo:** opus
- **Migração:** `005`
- **Entrega:** a API guarda as categorias de cada usuário em dois níveis, com
  a cor da paleta, e oferece as rotas da tela Categorias. Todo usuário tem a
  lista inicial. A tarefa ganha a coluna `categoria_id`, ainda nula e sem uso
  na API.

## Objetivo

A categoria é a base da v2: a Análise soma por ela, e a agenda se pinta com a
cor dela. Esta fase cria o módulo de categorias, com as regras da árvore, do
arquivamento e da exclusão. A tarefa só ganha a coluna, nula. Quem a usa é a
fase 22, e quem a torna obrigatória é a 27 (decisões da montagem, "A categoria
fica obrigatória só na fase 27").

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v2/escopo.md` §1, §6 e §7; `docs/plano/v2/decisoes.md` (as do
  usuário e as da montagem: migrações, lista inicial, paleta, nome, arquivar,
  mover)
- `docs/plano/v1/handoffs/02-tarefas-avulsas.md` (o molde de um módulo:
  validador, gestor, repositório em BDR, controlador, rotas e erros)
- `docs/design.md` §7, §8.3, §8.4, §8.5 e §9
- `api/sql/migracoes/002-tarefa.sql` e `003-ocorrencia.sql`;
  `api/sql/teste/README.md`, `001-limpar-tabelas.sql` e
  `005-usuarios-login.sql`; `api/scripts/criar-usuario.cjs`;
  `api/src/modulos/usuario/GestorUsuario.ts`

## Você possui

`api/src/modulos/categoria/**` (novo), `api/spec/modulos/categoria/**` (novo),
`api/sql/migracoes/005-categoria.sql` (novo), `api/sql/teste/001-limpar-tabelas.sql`
e um arquivo novo de massa (`007-categorias.sql`), `api/scripts/criar-usuario.cjs`,
`api/src/modulos/usuario/**` (só a chamada da lista inicial),
`api/src/rotas/registrarRotas.ts`, `api/src/instanciador/Instanciador.ts`,
`api/src/config/constantes.ts`, `api/docs/openapi.yaml`, e no
`docs/design.md` as partes de §8.3, §8.4 e §9 que falam de categoria.

## A regra

- **Dois níveis.** A categoria tem `pai_id` nulo e uma cor da paleta. A
  subcategoria tem o `pai_id` de uma categoria e não tem cor (a tela usa a do
  pai). Uma subcategoria não tem filhas.
- **Nome:** 1 a `NOME_CATEGORIA_MAXIMO` (40) caracteres, sem os espaços das
  pontas. Igual a uma irmã, sem diferença de maiúsculas e contando as
  arquivadas, é recusado. Em pais diferentes, vale.
- **Cor:** uma das dez da paleta (`PALETA_CATEGORIAS`): `vermelho`, `laranja`,
  `amarelo`, `verde`, `turquesa`, `azul`, `anil`, `roxo`, `rosa`, `cinza`.
  Obrigatória na categoria; recusada na subcategoria.
- **Arquivar** guarda o instante (`arquivada_em`). Arquivar uma categoria
  arquiva, com o mesmo instante, as subcategorias ativas dela. Desarquivar a
  categoria devolve ela e as subcategorias com esse instante. Desarquivar uma
  subcategoria cuja categoria está arquivada é recusado. Criar uma
  subcategoria numa categoria arquivada também.
- **Mover:** só a subcategoria, para outra categoria ativa (`paiId`). A
  subcategoria não vira categoria, nem a categoria vira subcategoria.
- **Excluir:** só sem tarefa. Uma categoria com subcategorias sai junto com
  elas, desde que nenhuma delas tenha tarefa; se alguma tiver, a resposta diz
  qual (decisão 21). "Ter tarefa" é existir uma linha de `tarefa` ou de
  `ocorrencia` com o `categoria_id` dela, de qualquer data. Excluir vale
  também para a arquivada.
- **Outro usuário:** a categoria de outro usuário responde 404, como a tarefa.
- **Erros:** entrada que não vale em estado nenhum (nome vazio, cor fora da
  paleta, cor numa subcategoria, `paiId` numa categoria) é **422**, como nas
  tarefas. O que esbarra no estado atual (nome repetido, pai arquivado, pai que
  é subcategoria, excluir com tarefa, desarquivar sob pai arquivado) é **409**,
  com uma mensagem em pt-BR que a tela mostra como veio.
- **Ordem:** alfabética, como se lê em pt-BR ("Alimentação" antes de
  "Atividade física", sem diferença de maiúsculas). As subcategorias vêm dentro
  da categoria.

## Tarefas

1. **Migração `005-categoria.sql`:**
   - a tabela `categoria` (`id`, `usuario_id`, `nome`, `cor`, `pai_id`,
     `arquivada_em`, `criado_em`, `atualizado_em`), com as regras que o banco
     consegue garantir sozinho: cor da paleta só e sempre na categoria, nome
     não vazio, nome único entre irmãs sem diferença de maiúsculas;
   - `categoria_id`, nula, em `tarefa` e em `ocorrencia`, com chave
     estrangeira que não deixa apagar uma categoria em uso, e uma restrição em
     `ocorrencia`: o `categoria_id` só existe na editada, como os outros
     campos dela;
   - índices para a pergunta "esta categoria tem tarefa?";
   - uma **função SQL da lista inicial** para um usuário (escopo §1, com
     "FAR" pela decisão 24): Saúde (verde) com Sono, Tratamento da dor,
     Atividade física e Alimentação; FAR (rosa) com Aparência e Habilidades
     sociais; Carreira (azul) com Faculdade, Concursos e Trabalho;
   - a chamada dessa função para cada usuário que já existe.

   Esta migração **não** tem a guarda do escopo §7 (ela fica na `007`): ela só
   cria coisas nulas, e não quebra nada que já esteja no banco.
2. **A lista inicial para o usuário novo:** o `criar-usuario.cjs` chama a
   função na mesma transação do insert, e o `POST /usuarios` também. Teste o do
   `POST /usuarios`. O do script, se o spec dele existir, também.
3. **Massa de teste:** `001-limpar-tabelas.sql` limpa `categoria` (e reinicia
   a sequência, se as outras reiniciam), e o `007-categorias.sql` novo dá a
   lista inicial aos usuários 1 a 4, em ordem de id. Os ids ficam
   determinísticos. Os specs e a massa das fases seguintes acham a categoria
   pelo usuário e pelo nome.
4. **Módulo `categoria`:** validador, gestor, repositório (interface e
   implementação em BDR, como a tarefa) e controlador.
5. **Rotas**, todas com o autenticador:
   - `GET /categorias`: as do usuário, ativas e arquivadas, em árvore e na
     ordem acima, cada uma com `id`, `nome`, `cor` (nula na subcategoria),
     `paiId`, `arquivada` e as `subcategorias`;
   - `POST /categorias` `{ nome, cor }` ou `{ nome, paiId }`;
   - `PATCH /categorias/:id` com qualquer combinação de `nome`, `cor`,
     `paiId` (mover) e `arquivada` (arquivar e desarquivar);
   - `DELETE /categorias/:id`.

   As respostas devolvem a categoria (ou a árvore) como o `GET` a mostra. Essas
   ações não têm desfazer (decisão 22) e não gravam no diário `alteracao`.
6. **Testes de exemplo** de cada regra acima, inclusive: a lista inicial de um
   usuário criado pela rota; nome repetido com outra caixa; o mesmo nome em
   pais diferentes; arquivar e desarquivar em cascata, com uma subcategoria
   arquivada antes que continua arquivada; mover para categoria arquivada;
   excluir uma categoria com subcategorias vazias; excluir recusado porque uma
   subcategoria tem uma tarefa e porque uma ocorrência editada aponta para
   ela (insira as tarefas por SQL com `categoria_id`, porque a API da tarefa
   ainda não o conhece); a categoria de outro usuário.
7. **Constantes** `NOME_CATEGORIA_MAXIMO` e `PALETA_CATEGORIAS` em
   `api/src/config/constantes.ts` e no design §9.
8. **OpenAPI** das quatro rotas.
9. **Design:** a tabela `categoria` e as colunas novas no §8.3, as rotas no
   §8.4 e as constantes no §9. O resto do design (a tarefa, as telas) é das
   fases seguintes.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  continuam passando sem mudar o app (a tarefa não mudou na API).
- `pnpm -C api db:recriar:teste` aplica a `005` num banco vazio, e a massa
  carrega.

## Fora de escopo

- A categoria na tarefa pela API: validar, gravar, devolver nas ocorrências
  (fase 22).
- A obrigatoriedade e a guarda do escopo §7 (fase 27).
- Qualquer tela (fases 23 e 26).

## Handoff — registre

- O formato do `GET /categorias` e das respostas, os erros com os códigos e as
  mensagens, e o nome da função da lista inicial.
- Como achar uma categoria da massa nos specs e no SQL (usuário e nome), e os
  ids que a massa gera.
- As restrições do banco e as que só a API garante.
- O que a fase 22 precisa para validar a categoria de uma tarefa (o método do
  repositório que diz se ela existe, se é do usuário e se está arquivada).
