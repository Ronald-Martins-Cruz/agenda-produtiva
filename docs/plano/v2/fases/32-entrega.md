# Fase 32 — Ponta a ponta e entrega

- **Depende de:** 27, 28 e 31 (todas as outras vêm junto)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** a v2 usada de ponta a ponta numa jornada E2E, o `design.md` e
  o `CLAUDE.md` descrevendo o sistema como ele ficou, e o README com o que o
  usuário precisa saber para começar a usar.

## Objetivo

Como a fase 16 fez com a v1: usar o sistema como o usuário vai usar, achar o
que as fases não pegaram sozinhas e conferir o resultado contra o que a v2
pediu. Depois desta fase, o usuário começa a usar a agenda de verdade, com as
categorias prontas (escopo §7).

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v2/escopo.md` inteiro e `docs/plano/v2/decisoes.md`
- Os handoffs da v2 (20 a 31), pelas seções de contrato e de pendências
- `docs/plano/v1/handoffs/16-entrega.md` (o molde da jornada e da conferência)
- `docs/design.md` inteiro
- `app/spec/e2e/jornada.spec.ts`

## Você possui

`app/spec/e2e/**`, `api/sql/teste/**` (só se a jornada pedir), `docs/design.md`,
`CLAUDE.md` (a seção "O que é esse projeto"), `README.md`,
`docs/plano/v2/escopo.md` (só a nota do topo), e o conserto mínimo de um bug
que a jornada achar, em qualquer arquivo, com o teste que o pega.

## Tarefas

1. **A jornada da v2**, um spec novo (ou passos novos na jornada da v1, se
   couber sem passar do limite de função do lint), com o usuário 4 da massa
   (sem tarefas, com a lista inicial) e o relógio andando:
   - na tela Categorias, criar uma subcategoria e trocar uma cor;
   - criar tarefas em categorias e subcategorias diferentes, pela grade e pelo
     Mês, com términos diferentes e uma que atravessa a meia-noite; uma série
     com categoria;
   - concluir algumas, uma adiantada; mudar a categoria de uma ocorrência com
     "Esta tarefa";
   - a agenda colorida e os detalhes com a categoria e o intervalo;
   - a pizza do planejado na gaveta;
   - a Análise da semana, em Pontos e em Horas, com os números escritos à mão
     nos comentários do spec, o Total igual ao painel, o detalhe de uma
     categoria e as barras; o Mês e o Ano;
   - arquivar uma categoria com tarefas: elas continuam nela, na agenda e na
     Análise, e ela sai do seletor;
   - sair e entrar de novo: tudo igual.

   Rode três vezes seguidas (`--repeat-each=3`). Cada bug achado é corrigido
   com o teste que o pega, ou registrado com o motivo para não corrigir.
2. **Conferência do escopo:** cada item do escopo §1 a §7 e cada decisão do
   §9 e do `decisoes.md` (21 a 24 e as da montagem), com o veredito (cumprida,
   cumprida com ressalva, não cumprida) e onde está o teste.
3. **O design.md**, contra a tabela do escopo §11: cada seção que a v2 muda
   tem de descrever o sistema como ele está. As fases já reescreveram as suas;
   aqui se confere, se completa o que faltou e se escreve o §1 (o que o sistema
   é, com as categorias, o término e a Análise), o §10 (a massa com
   categorias) e o registro de decisões da v2 no §11 (uma tabela como a da
   v1, com as decisões do escopo §9 e as do usuário no `decisoes.md`). O
   backlog (§12) perde o "Histórico da produtividade em gráfico", que a
   Análise cobre.
4. **O `CLAUDE.md`**, seção "O que é esse projeto": as categorias, o término e
   a Análise, e "fora de escopo" sem o que a v2 trouxe. A seção do plano não é
   desta fase (é do coordenador, ao fechar a versão).
5. **O README**, na parte do usuário: as categorias (a lista inicial, a tela),
   o término e a Análise, e o aviso de que a migração `007` exige a agenda sem
   tarefas.
6. **O escopo.md:** a nota do topo passa a dizer que a v2 foi construída e
   que o design.md é a referência; o resto fica como registro.
7. **Pendências:** um veredito para cada pendência aberta no `ESTADO.md` e nos
   handoffs da v2 (aceita, com o motivo; ou candidata a uma fase futura).

## Critério de aceite

- Fluxo TDD seguido nos bugs corrigidos, com a etapa vermelha registrada; a
  jornada prova, por mutação, que pega o que afirma (registre duas mutações e
  desfaça).
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- A jornada passa três vezes seguidas.
- Nenhuma seção do design contradiz o sistema; nenhum "Sem duração",
  "Criar", "minicalendário" ou `MINUTOS_BLOCO_TAREFA` no design.

## Fora de escopo

- Funcionalidade nova. O que faltar e não for bug vira pendência ou fase
  futura.
- A tag e a remoção das vagas (coordenador).

## Handoff — registre

- A jornada: o usuário, o relógio, os passos e os números conferidos.
- Os bugs achados e o veredito de cada um.
- A conferência do escopo e das decisões.
- O veredito das pendências.
