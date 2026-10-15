# Fase 37 — Preferências: a visão inicial

- **Depende de:** — (a v2 está na `main`; roda ao lado da 33 e da 35)
- **Orçamento:** ~160k · **Modelo:** opus
- **Migração:** `009`
- **Entrega:** o menu do avatar abre as Preferências, onde se escolhe a visão
  em que a agenda abre (Dia, Semana ou Mês). A escolha fica guardada na API
  e vale na raiz `/`.

## Objetivo

A agenda abre sempre na semana (design §5.2). O usuário quer escolher a
visão (escopo §3). É a primeira preferência, e o diálogo é o lugar das
próximas do backlog. A fase vai da tabela ao diálogo: a API guarda, e a tela
pede e usa.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `shadcn/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v2.1/escopo.md` §3; `docs/plano/v2.1/decisoes.md` (a tabela, as
  rotas, a constante, a carga por sessão)
- `docs/plano/v2/handoffs/20-categorias-api.md` (um módulo novo da API, como
  modelo) e `26-tela-categorias.md` (a carga uma vez por sessão, acima das
  rotas)
- `docs/plano/v1/handoffs/08-login-casca.md` (a sessão, o menu e a volta do
  login)
- `docs/design.md` §1, §5.1, §5.2, §8.3, §8.4, §9, §11 e §12
- O código: `api/src/modulos/categoria/**` (o modelo de módulo),
  `api/sql/teste/001-limpar-tabelas.sql`;
  `app/src/features/sessao/ui/MenuUsuario.tsx`,
  `app/src/routes/agenda/RotaRaiz.tsx`,
  `app/src/features/editar-tarefa/model/saida.ts`,
  `app/src/entities/visao/model/Visao.ts` e quem carrega as categorias acima
  das rotas

## Você possui

`api/src/modulos/preferencia/**` (novo), `api/spec/modulos/preferencia/**`
(novo), `api/sql/migracoes/009-preferencia.sql` (novo),
`api/sql/teste/001-limpar-tabelas.sql`, `api/src/rotas/registrarRotas.ts`,
`api/src/instanciador/Instanciador.ts`, `api/src/config/constantes.ts`,
`api/docs/openapi.yaml`. No app: `app/src/entities/preferencias/**` (novo),
`app/src/features/preferencias/**` (novo), `app/src/features/sessao/**`,
`app/src/entities/visao/**`, `app/src/routes/**` (a raiz e a montagem do
provedor), `app/src/app/**`, `app/src/features/editar-tarefa/model/saida.ts`,
`app/src/shared/config/constantes.ts`, `app/spec/e2e/**`. No
`docs/design.md`, os §1, §5.2, §8.3, §8.4, §9, §11 (uma nota na decisão 13
da v1) e §12, e uma seção nova §5.12.

## Tarefas

### API

1. **Migração `009-preferencia.sql`:** a tabela `preferencia`, com
   `usuario_id` como chave e `on delete cascade`, `visao_inicial` (`dia`,
   `semana` ou `mes`, garantido pelo banco) e `atualizado_em`. Ela não cria
   linha para ninguém. A limpeza da massa (`001-limpar-tabelas.sql`) passa a
   limpar a tabela nova.
2. **O módulo `preferencia`**, como os outros (controlador, gestor,
   repositório com a interface e o BDR, validador):
   - `GET /preferencias`: as preferências inteiras do usuário da sessão, com
     os padrões quando não há linha (`{ visaoInicial: "semana" }`);
   - `PATCH /preferencias`: só os campos que mudam; cria a linha se não
     existe; responde as preferências inteiras. Valor fora da lista ou campo
     desconhecido é 422, como nos outros validadores;
   - as duas exigem sessão e valem sempre para o usuário dela; não têm
     `alteracaoId`.
3. **A constante** `VISAO_INICIAL_PADRAO` = `semana`.
4. **Testes (Vitest):** sem linha, o padrão; o `PATCH` grava e o `GET`
   devolve; o `PATCH` de novo atualiza; valor inválido é 422; sem sessão é
   401; dois usuários não se misturam; apagar o usuário apaga as preferências.
5. **OpenAPI** das duas rotas.

### App

6. **As preferências da sessão** (`entities/preferencias`): carregadas uma vez
   por sessão, acima das rotas, como as categorias; recarregadas depois de
   salvar; descartadas ao sair.
7. **O menu do avatar** ganha "Preferências", com um ícone de engrenagem,
   acima de "Sair". Ele abre o diálogo. Se o `MenuUsuario` não puder importar
   a feature do diálogo (uma feature não importa outra), a casca compõe os
   dois.
8. **O diálogo** (`features/preferencias`), com o `Dialog` e o `RadioGroup`
   do shadcn:
   - título "Preferências" e o campo "Abrir a agenda em", com Dia, Semana e
     Mês, já marcado com o que está gravado;
   - "Cancelar" fecha sem gravar;
   - "Salvar" grava, fecha e não muda a tela aberta;
   - se falha, o diálogo continua aberto, com "Não foi possível salvar as
     preferências.".
9. **A visão inicial:** a raiz `/` abre a visão das preferências na data de
   hoje. Ela espera as preferências, para não abrir a semana e pular para o
   mês, e abre a Semana se a carga falha. A página de edição aberta pelo
   endereço, ao sair sem origem, volta à visão das preferências
   (`saida.ts`). "Hoje", ‹ › e o seletor de visão não mudam. O
   `VISAO_INICIAL` de `entities/visao` dá lugar ao `VISAO_INICIAL_PADRAO`
   onde ele é o padrão.
10. **E2E:**
    - sem preferência gravada, `/` abre a semana de hoje;
    - escolher Mês e salvar não muda a tela; ir a `/` abre o mês de hoje;
    - voltar para Semana; "Cancelar" não grava;
    - a escolha sobrevive a sair e entrar;
    - a volta do login sem tela guardada abre a visão escolhida;
    - a falha ao salvar (`page.route`) mostra o erro no diálogo.

### Design

11. No §1, as preferências saem de "fica de fora" (a tela de configurações
    continua fora, e só existe o diálogo). No §5.2, o menu do usuário com
    "Preferências" e "Sair", e a raiz `/` abrindo a visão inicial. Uma
    seção nova §5.12 Preferências. No §8.3, a tabela; no §8.4, as rotas; no
    §9, a constante. No §11, a decisão 13 da v1 ganha a nota *(v2.1: o menu
    do usuário abre as Preferências, com a visão inicial)*. No §12, o item
    "Tela de configurações" vira as preferências que faltam no diálogo:
    primeiro dia da semana, ocultar concluídas e tema manual.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada, na API e no app.
- Os cinco comandos da verificação passam.
- `pnpm -C api db:recriar:teste` aplica a `009` com a massa. Nenhum usuário da
  massa tem preferência gravada, e os E2E que já existem não mudam.

## Fora de escopo

- As outras preferências do backlog.
- A pendência "'Sair' com a rede fora" (fase 08), que continua nas
  pendências.

## Handoff — registre

- As rotas, os corpos, as respostas e os erros.
- Onde as preferências moram no app, quem as carrega e como a raiz espera
  por elas.
- Como uma preferência nova entra: a coluna, o validador, o campo do diálogo.
