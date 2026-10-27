# Fase 45 — Jornada no celular e entrega

- **Depende de:** 40, 43 e 44 (todas as outras vêm junto)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** a v3 usada de ponta a ponta numa jornada E2E no celular, o
  `design.md`, o `CLAUDE.md` e o README descrevendo o sistema como ele ficou,
  e o veredito das pendências.

## Objetivo

Como a 16 fez com a v1 e a 32 com a v2: usar o sistema como o usuário vai
usar, agora no celular, achar o que as fases não pegaram sozinhas e conferir
o resultado contra o que a v3 pediu. Depois desta fase, o coordenador fecha a
versão e o usuário segue o README para usar a agenda no celular.

Se a fase 44 tiver ficado ⛔, esta fase roda sem ela: a jornada não arrasta
no toque, e a conferência registra o item 6 do escopo como não cumprido.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/testes-automatizados-frontend/SKILL.md` e
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v3/escopo.md` inteiro e `docs/plano/v3/decisoes.md`
- Os handoffs da v3 (38 a 44), pelas seções de contrato e de pendências
- `docs/plano/v2/handoffs/32-entrega.md` (o molde da jornada e da
  conferência)
- `docs/design.md` inteiro; `README.md`; `docs/seguranca.md`
- `app/spec/e2e/jornada-v2.spec.ts`, `app/spec/e2e/suporte/celular.ts`,
  `toque.ts`, `app/spec/prints/inicio.prints.ts`, `app/VERSOES-INSTALADAS.md`

## Você possui

`app/spec/e2e/**`, `app/spec/prints/**`, `api/sql/teste/**` (só se a jornada
pedir), `docs/design.md`, `CLAUDE.md` (a seção "O que é esse projeto" e a
frase do mouse em "Acessibilidade"), `README.md`, `app/VERSOES-INSTALADAS.md`,
`docs/plano/v3/escopo.md` (só a nota do topo), e o conserto mínimo de um bug
que a jornada achar, em qualquer arquivo, com o teste que o pega.

## Tarefas

1. **A jornada no celular**, `jornada-celular.spec.ts`, com
   `test.use(CELULAR)`, o usuário da jornada (sem tarefas, com a lista
   inicial) e o relógio andando de segunda para terça, como a `jornada-v2`:
   - entrar pelo login; a semana de hoje no compacto; abrir o Dia pelo
     número;
   - pela gaveta, Categorias: criar uma subcategoria; voltar à Agenda;
   - criar tarefas pelo toque na grade do Dia e pela faixa, com categorias
     diferentes, uma que atravessa a meia-noite e uma série pela página de
     edição ("Mais opções");
   - concluir pelo ícone no Dia e pela folha dos detalhes; marcar uma "Não
     fiz"; desfazer uma pelo aviso na base;
   - arrastar uma tarefa com o toque longo para outra hora (se a 44 chegou);
   - a Semana compacta com os pontos da carga nos dias futuros e o % no dia
     que passou; o painel e a pizza na gaveta;
   - a Análise da semana em Pontos e em Horas, com os números escritos à mão
     nos comentários do spec e o Total igual ao painel; o Mês da Análise;
   - as Preferências: abrir em Dia; sair e entrar: a raiz abre o Dia;
   - sem rolagem horizontal em cada tela por onde a jornada passa.

   Rode três vezes seguidas (`--repeat-each=3`). Cada bug achado é corrigido
   com o teste que o pega, ou registrado com o motivo para não corrigir.
2. **Conferência do escopo:** cada item do escopo §1 a §8 e cada decisão do
   §12 e do `decisoes.md`, com o veredito (cumprida, cumprida com ressalva,
   não cumprida) e onde está o teste.
3. **O design.md**, contra a tabela do escopo §11: cada seção que a v3 muda
   tem de descrever o sistema como ele está. As fases já reescreveram as
   suas; aqui se confere, se completa o que faltou e se escreve o §1 (Dia e
   Semana; nesta máquina e no celular, pela tailnet; "celular" sai do que
   fica de fora), o §11 (uma subseção "v3 (montagem de 27/10/2026)" com a
   tabela do escopo §12 e o link para o `decisoes.md`) e o §12 (sai "Celular
   e layout responsivo"; entra "o detalhe do hover ao toque" e "uma visão de
   lista para o celular").
4. **O `CLAUDE.md`:** em "O que é esse projeto", o uso nesta máquina e no
   celular, pela tailnet, e "Dia ou Semana" (se a 38 não o fez); em
   "Acessibilidade", "usa o mouse" vira "usa o mouse no PC e o toque no
   celular", sem mudar o resto da regra. A seção do plano não é desta fase
   (é do coordenador, ao fechar a versão).
5. **O README**, na parte do usuário: "O que fica de fora" sem o celular e
   sem a largura mínima; o backlog; a seção "No celular" da fase 40
   conferida de ponta a ponta contra o que a jornada e o design dizem; o
   que o Dia e a Semana fazem no celular, em poucas linhas.
6. **Prints:** o projeto `prints` ganha as telas no Pixel 7 (o Dia, a
   Semana, a Análise, Categorias), nos dois temas, com o mesmo molde do
   `inicio.prints.ts`. Ferramenta avulsa, fora da suíte.
7. **`app/VERSOES-INSTALADAS.md`:** o que a v3 instalou (o `sheet` do
   shadcn não é dependência; confira), e a pendência da fase 32 (o `cmdk` e
   o `@fontsource-variable/roboto` que faltavam).
8. **O escopo.md:** a nota do topo passa a dizer que a v3 foi construída e
   que o design.md é a referência; o resto fica como registro.
9. **Pendências:** um veredito para cada pendência aberta no `ESTADO.md` e
   nos handoffs da v3 (aceita, com o motivo; ou candidata a uma fase
   futura).

## Critério de aceite

- Fluxo TDD seguido nos bugs corrigidos, com a etapa vermelha registrada; a
  jornada prova, por mutação, que pega o que afirma (registre duas mutações
  e desfaça).
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- A jornada passa três vezes seguidas.
- Nenhuma seção do design contradiz o sistema; nenhum "1280", "Desktop
  apenas", "Mês" como visão da agenda, `VITE_API_URL`, `LARGURA_MINIMA_PX`
  ou `SEMANAS_MINIMAS_MES` no design, no `CLAUDE.md` e no README.

## Fora de escopo

- Funcionalidade nova. O que faltar e não for bug vira pendência ou fase
  futura.
- A tag e a remoção das vagas (coordenador).

## Handoff — registre

- A jornada: o usuário, o relógio, os passos e os números conferidos.
- Os bugs achados e o veredito de cada um.
- A conferência do escopo e das decisões.
- O veredito das pendências.
