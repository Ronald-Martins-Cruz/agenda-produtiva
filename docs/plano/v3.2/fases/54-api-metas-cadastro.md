# Fase 54 — API: as metas, modelo e cadastro

- **Depende de:** — (roda ao lado da 53, numa vaga paralela)
- **Orçamento:** ~160k · **Modelo:** opus
- **Migração:** `013`
- **Entrega:** a migração `013` cria `meta` e `meta_valor`. O módulo
  `api/src/modulos/meta/` cria, lista, edita (o valor da semanal com vigência;
  o valor e as datas da de período fixo), encerra e exclui metas. Excluir uma
  categoria com metas passa a ser recusado.

## Objetivo

Uma meta combina um alvo (todas as tarefas, uma categoria ou uma
subcategoria), uma medida (produtividade, vezes ou horas) e um período (toda
semana ou um período fixo) (escopo §3). Esta fase guarda as metas e as regras
de cadastro. O progresso, o veredito e o histórico, que dependem do tempo
realizado, são da fase 57.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v3.2/escopo.md` §3 (todo), §4.1 (o que a tela vai pedir) e §9
  (decisões 7, 11, 14, 23, 24 e 25); `docs/plano/v3.2/decisoes.md` (as duas
  tabelas, o `hoje` nas rotas, a semanal desta semana, as constantes)
- `docs/plano/v3.1/handoffs/46-api-backlog.md` (o molde de um módulo novo:
  migração, entidade, repositório, gestor, controlador, rotas, a recusa na
  exclusão de categoria)
- `docs/design.md` §4.2, §5.10, §8.1, §8.2, §8.3, §8.4 e §9
- O código: `api/src/modulos/backlog/**` (o molde), `api/src/modulos/categoria/**`,
  `api/src/modulos/data-civil/DataCivil.ts`, `api/src/config/constantes.ts`,
  `api/src/instanciador/Instanciador.ts`, `api/src/rotas/registrarRotas.ts`,
  `api/sql/teste/001-limpar-tabelas.sql`, `api/docs/openapi.yaml`

## Você possui

- `api/sql/migracoes/013-metas.sql` (novo)
- `api/src/modulos/meta/**` (novo: `Meta.ts`, `RepositorioMeta.ts`,
  `RepositorioMetaEmBDR.ts`, `GestorMeta.ts`, `MetaControlador.ts`,
  `ValidadorMeta.ts`, `MetaDto.ts`)
- `api/spec/modulos/meta/**` (novo)
- `api/src/modulos/categoria/GestorCategoria.ts` e `RepositorioCategoriaEmBDR.ts`
  (a recusa na exclusão) e os testes deles
- `api/src/config/constantes.ts` (`META_VEZES_MAXIMA`, `META_HORAS_MAXIMAS`)
- `api/src/instanciador/Instanciador.ts`, `api/src/rotas/registrarRotas.ts`
- `api/sql/teste/001-limpar-tabelas.sql` (as tabelas novas)
- `api/docs/openapi.yaml` (sobe para `0.16.0`, ou para a seguinte à da `main`
  se a 53 chegar antes)
- `docs/design.md` §8.3, §8.4 e §9 (as tabelas, as rotas e as constantes)
- `docs/plano/v3.2/handoffs/54-api-metas-cadastro.md`

## A regra

1. **Migração `013-metas.sql`:**
   - `meta`: `id bigserial`, `usuario_id` (`on delete cascade`),
     `categoria_id` nula (nula = todas as tarefas; `references categoria(id)
     on delete restrict`), `medida text` (check em `produtividade`, `vezes`,
     `horas`), `periodo text` (check em `semanal`, `fixo`), `de date not
     null`, `ate date` (nula só na semanal em andamento; `ate >= de`),
     `criado_em`, `atualizado_em`. Na semanal, `de` é um domingo e `ate`, se
     houver, um sábado.
   - `meta_valor`: `meta_id` (`on delete cascade`), `desde date`, `valor
     integer` (> 0), chave `(meta_id, desde)`.
   - Índices para `(usuario_id)` e `(categoria_id)`. Só acrescenta.
2. **O valor** é inteiro, na unidade da medida: percentual de 1 a 100; vezes
   de 1 a `META_VEZES_MAXIMA` (999); horas em minutos, de 1 a
   `META_HORAS_MAXIMAS` (999) × 60. Fora disso, 422.
3. **`POST /metas?hoje`** cria, com `{ categoriaId: number | null, medida,
   periodo, valor, de?, ate? }`:
   - **semanal:** `de` é o domingo da semana de `hoje`, `ate` nulo, e o valor
     vale desde esse domingo. Mandar `de` ou `ate` é 422;
   - **fixo:** `de` e `ate` obrigatórios, `de <= ate`, no máximo
     `PERIODO_MAXIMO_DIAS` entre eles (como o Personalizado da Análise); pode
     começar antes de hoje. O valor vale desde `de`;
   - a categoria tem de ser do usuário e **ativa** (a arquivada é recusada,
     como na tarefa); de outro usuário ou inexistente, 422.
4. **`GET /metas`** lista as metas do usuário com a definição inteira (o
   alvo, com o `categoriaId`; a medida; o período; `de` e `ate`) e as
   vigências do valor (`valores: [{ desde, valor }]`, em ordem). O progresso
   entra na fase 57: deixe o DTO pronto para crescer.
5. **`PATCH /metas/:id?hoje`:**
   - **semanal:** só `{ valor }`. O valor novo vale desde o domingo da semana
     de `hoje`: grava a vigência (`upsert` em `(meta_id, desde)`), e as
     anteriores ficam. A encerrada não se edita (409);
   - **fixo:** `{ valor?, de?, ate? }`, com as regras do item 3, e o valor
     troca a vigência única;
   - alvo, medida e período não se editam: mandá-los é 422.
6. **`POST /metas/:id/encerrar?hoje`:** só a semanal em andamento. `ate`
   passa a ser o sábado da semana anterior à de `hoje`. A que começou na
   semana de `hoje` (`de` igual ao domingo dela) é recusada com 409, porque
   ficaria sem semana nenhuma (`decisoes.md`). A de período fixo e a já
   encerrada também (409).
7. **`DELETE /metas/:id`:** apaga a meta e as vigências, sem desfazer.
8. **Categorias:** `DELETE /categorias/:id` passa a recusar (409) a categoria,
   ou uma subcategoria dela, que seja alvo de alguma meta, encerrada ou não:
   "Não é possível excluir uma categoria com metas.". Arquivar não muda nada
   nas metas.
9. Nenhuma rota de meta grava no diário `alteracao` nem responde
   `alteracaoId`. Meta de outro usuário responde 404.

## Cenários mínimos de teste (Vitest)

1. Criar uma semanal: `de` no domingo da semana de `hoje`, `ate` nulo, uma
   vigência.
2. Criar uma fixa com e sem `de`/`ate`, com `de` depois de `ate` e com mais
   de `PERIODO_MAXIMO_DIAS`.
3. Os valores fora da faixa de cada medida (422); categoria arquivada, de
   outro usuário e inexistente (422); `categoriaId: null` vale.
4. Mudar o valor da semanal em duas semanas diferentes: duas vigências; duas
   vezes na mesma semana: uma.
5. Editar valor e datas da fixa; mandar alvo ou medida (422).
6. Encerrar uma semanal antiga (`ate` no sábado da semana anterior); encerrar
   a desta semana, uma fixa e uma já encerrada (409); editar a encerrada
   (409).
7. Excluir uma meta; meta de outro usuário (404).
8. Excluir uma categoria alvo de uma meta, e a categoria cuja subcategoria é
   alvo (409); excluir depois de excluir a meta (sucesso).

## Não faça

- Não calcule progresso, veredito nem histórico (é da 57).
- Não leia o relógio: a semana vem do `hoje`.
- Não mexa no app (é da 59 e da 60).
