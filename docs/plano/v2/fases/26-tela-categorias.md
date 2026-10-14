# Fase 26 — Tela de Categorias

- **Depende de:** 20 (as rotas), 23 (a gaveta e a rota `/categorias`)
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** a tela Categorias mostra a árvore com a cor de cada categoria
  e faz todas as ações dela. O app ganha a entidade de categorias, com a
  paleta nos dois temas, que as fases 27, 28, 30 e 31 usam.

## Objetivo

É onde a lista inicial se ajusta pelo uso (escopo §1 e §6). E é aqui que nasce
o que o resto da v2 usa da categoria no app: o serviço, o carregamento uma vez
por sessão, a busca por id com o caminho ("Saúde › Sono") e a cor. Esta fase
faz isso bem uma vez, para as outras não refazerem.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `shadcn/SKILL.md`,
  `tailwind-design-system/SKILL.md`
- `docs/plano/v2/escopo.md` §1 e §6; `docs/plano/v2/decisoes.md` (decisões
  21 e 22; paleta, nome, arquivar, mover)
- `docs/plano/v2/handoffs/20-categorias-api.md` e `23-gaveta.md`
- `docs/design.md` §5.2, §6 e §8.4
- O código: `app/src/entities/produtividade/**` (o molde de entidade com
  provedor), `app/src/features/casca/**` e a rota `/categorias` da fase 23

## Você possui

`app/src/entities/categoria/**` (novo), `app/src/features/categorias/**`
(novo), a rota `/categorias` em `app/src/routes/**`, `app/src/app/**` (o
provedor), `app/src/index.css` (os tokens da paleta),
`app/src/shared/config/constantes.ts`, `app/spec/e2e/**`, e no
`docs/design.md` uma seção nova da tela (§5.10) e o §6 (a paleta).

## Tarefas

1. **`entities/categoria`:**
   - o modelo (a árvore como a API devolve) e o serviço das quatro rotas;
   - um provedor, sob a sessão e acima das rotas, que carrega o
     `GET /categorias` uma vez e recarrega depois de cada ação; e um hook que
     dá a árvore, a lista das ativas para um seletor e a busca por id com
     `{ nome, caminho, cor, arquivada }` (a subcategoria com a cor do pai);
   - a **paleta**: para cada uma das dez cores (decisões da montagem), um
     token CSS por tema em `index.css`, no padrão dos tokens do shadcn, e o
     nome em pt-BR ("Verde"). Contraste de pelo menos 4,5:1 entre o texto do
     bloco e o fundo, nos dois temas. A cor nunca é a única pista: o nome dela
     vai no nome acessível do seletor;
   - o README da entidade, como o das outras.
2. **A tela** (`/categorias`), com o título "Categorias" no cabeçalho, sem
   período e sem indicador (decisões da montagem):
   - a árvore das ativas, na ordem da API: cada categoria com a cor e as
     subcategorias recuadas embaixo;
   - **+ Categoria** (nome e cor, com a primeira cor da paleta que nenhuma
     categoria ativa usa já escolhida) e **+ Subcategoria** em cada
     categoria;
   - em cada linha, as ações que valem para ela: renomear, trocar a cor (só a
     categoria), mover para outra categoria (só a subcategoria, para as
     categorias ativas), arquivar, desarquivar e excluir;
   - **excluir pede confirmação** num diálogo (decisão 22), que diz quantas
     subcategorias saem junto; a recusa da API (409, "Sono tem tarefas")
     aparece na tela como veio;
   - as arquivadas numa seção própria, recolhida ("Arquivadas (N)"), com as
     mesmas linhas e o desarquivar;
   - nenhum aviso de desfazer.
3. **Erros:** nome vazio ou longo não salva (o limite é o da API,
   `NOME_CATEGORIA_MAXIMO`); a recusa da API (nome repetido, pai arquivado)
   aparece junto do campo ou da linha.
4. **E2E** (`categorias.spec.ts`, com page object): a lista inicial da massa;
   criar uma categoria com cor e uma subcategoria; renomear; nome repetido
   recusado; trocar a cor; mover uma subcategoria; arquivar uma categoria leva
   as subcategorias para a seção das arquivadas, e desarquivar as devolve;
   excluir com confirmação, e cancelar não exclui; excluir uma categoria com
   tarefa é recusado com a mensagem (use uma tarefa da massa); a cor nos dois
   temas, como o `tema.spec.ts` confere. Os E2E que já existem continuam
   passando.
5. **Design:** uma seção §5.10 "Categorias" com a tela e as ações, e no §6 a
   paleta (os dez nomes, os tokens nos dois temas e o contraste).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- Nenhuma regra da árvore no app: ele mostra e pede, e a API recusa o que não
  vale. A sugestão da cor livre é apresentação.

## Fora de escopo

- O campo da categoria na tarefa (fase 27) e a cor na agenda (fase 28).
- Desfazer as ações desta tela (decisão 22).

## Handoff — registre

- A API da entidade: o provedor, o hook, a busca por id, o caminho e a cor.
- Os tokens da paleta e como uma tela pinta com eles (classe, variável ou
  estilo).
- O page object da tela e os cenários.
