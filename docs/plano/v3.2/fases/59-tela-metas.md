# Fase 59 — App: a tela Metas

- **Depende de:** 57 (roda ao lado da 60)
- **Orçamento:** ~180k · **Modelo:** opus
- **Massa:** cria `api/sql/teste/080-metas.sql` (usuário 7): roda a **suíte
  completa** de E2E
- **Entrega:** a quinta tela da casca, `/metas`, com o link na gaveta entre
  Backlog e Análise. As metas em andamento com o progresso, o histórico das
  semanais, as encerradas recolhidas, e criar, editar, encerrar e excluir. No
  largo e no compacto.

## Objetivo

Dar às metas o lugar onde se criam e se acompanham (escopo §4.1). O cálculo é
todo da API (fase 57); a tela mostra, formata e pede.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md` e `shadcn/SKILL.md`
- `docs/plano/v3.2/escopo.md` §3, §4.1, §5 e §9 (decisões 7 a 14, 23 a 25);
  `docs/plano/v3.2/decisoes.md` (a semanal desta semana, o ícone, a massa)
- `docs/plano/v3.2/handoffs/54-api-metas-cadastro.md` e
  `57-api-progresso-metas.md` (as rotas e as respostas)
- `docs/plano/v3.1/handoffs/48-casca-e-quadro.md` (o molde de uma tela nova:
  rota, link na gaveta, cabeçalho só com o título, seções recolhidas, a massa
  com um usuário próprio); `docs/plano/v2/handoffs/26-tela-categorias.md` (o
  ⋮ por linha, os diálogos, os erros da API)
- `docs/design.md` §5 (abertura), §5.2, §5.5 (o campo de categoria), §5.10,
  §5.13, §9 e §10
- O código: `app/src/app/router.tsx`, `app/src/routes/casca/**`,
  `app/src/routes/backlog/**`, `app/src/features/casca/**`,
  `app/src/features/categorias/**`, `app/src/entities/categoria/**`,
  `app/src/shared/config/constantes.ts`, `api/sql/teste/**` (sobretudo
  `050-analise.sql` e `070-backlog.sql`), `app/spec/e2e/suporte/Gaveta.ts`,
  `Casca.ts`, `CampoCategoria.ts` e `PaginaCategorias.ts`

## Você possui

- `app/src/app/router.tsx` (a rota `metas`)
- `app/src/routes/casca/_destinosDaGaveta.ts` e o que a gaveta precisar para o
  link novo
- `app/src/routes/metas/**` (nova)
- `app/src/entities/meta/**` (nova: tipos, serviço, hooks)
- `app/src/features/metas/**` (nova: a lista, o cartão da meta, o histórico,
  o formulário, as confirmações)
- `app/src/shared/config/constantes.ts` (`META_VEZES_MAXIMA`,
  `META_HORAS_MAXIMAS`)
- `api/sql/teste/080-metas.sql` (novo) e os ajustes que ele pede em specs e
  comentários (a primeira categoria criada pela API, a contagem de usuários
  do `MigracaoPreferencia.spec.ts`)
- `app/spec/e2e/metas.spec.ts` e `metas-celular.spec.ts` (novos),
  `app/spec/e2e/suporte/Metas.ts` (novo page object), `Gaveta.ts`
- `docs/design.md` §5 (abertura), §5.2, §5.14 (nova: Metas), §9 e §10
- `docs/plano/v3.2/handoffs/59-tela-metas.md`

## A regra

1. **A tela e a gaveta:** a rota `/metas`, filha da casca. O link "Metas", com
   o ícone `Target` do lucide, fica entre Backlog e Análise (Agenda, Backlog,
   Metas, Análise, Categorias). No cabeçalho, só o título "Metas", sem
   período e sem indicador, como no Backlog. A gaveta, nas Metas, só tem os
   links. A Análise aberta das Metas vai para a semana da última agenda, ou a
   de hoje, como do Backlog (§5.2).
2. **Em andamento**, a lista principal: as metas com situação `em_andamento`
   ou `futura` (`GET /metas?hoje`). Cada uma é um cartão com:
   - o alvo: o círculo na cor da categoria e o caminho ("Saúde › Atividade
     física"), ou "Todas as tarefas", sem cor;
   - o que ela pede: "3 vezes por semana", "80% de produtividade por semana",
     "10 h por semana", "80% · de 01/11 a 31/12";
   - o progresso do período atual, com uma barra e o número: "2 de 3 vezes",
     "72% de 80%", "6 h 30 de 10 h" (horas no formato do
     `shared/lib/duracao.ts`); o veredito como a API dá (✓ "Atingida", ✗ "Não
     atingida", "Sem tarefas" na neutra, nada em andamento); a futura com
     "Começa em 01/12";
   - o ⋮ com Editar, Encerrar (só a semanal) e Excluir.
3. **O histórico da semanal,** recolhido em cada cartão ("Histórico (6
   semanas)"): uma linha por semana, como a API dá, "4–10 out. · 3 de 3", com
   ✓, ✗ ou neutra. Sem semana passada, sem o botão.
4. **Encerradas,** abaixo, recolhidas ("Encerradas (N)"), com os mesmos
   cartões, esmaecidos, sem Editar nem Encerrar: a fixa com o resultado
   final, a semanal com o último período e o histórico.
5. **"Nova meta"**, no topo, abre um diálogo (no compacto, uma folha pela
   base): o **alvo** (o campo de categoria da tarefa, §5.5, só as ativas,
   com "Todas as tarefas" no topo), a **medida** (Produtividade, Vezes,
   Horas), o **valor** (em %, em vezes ou em horas e minutos, com os limites
   das constantes) e o **período** (Toda semana, ou Período fixo com De e
   Até, os campos de data do Personalizado da Análise). Salvar fica
   desabilitado até tudo valer. Manda `POST /metas?hoje`.
6. **Editar** abre o mesmo diálogo só com o que se edita: o valor, na
   semanal, com a frase "Vale a partir desta semana."; o valor e as datas, na
   fixa. Alvo e medida aparecem como texto.
7. **Encerrar** pede confirmação ("A meta fica nas encerradas, com o
   histórico. Não dá para reabrir."). Na semanal que começou nesta semana, o
   item fica desabilitado, com "Uma meta desta semana se exclui."
   (`decisoes.md`). **Excluir** pede confirmação ("A meta e o histórico dela
   saem."). Nenhum dos dois tem desfazer nem aviso no canto.
8. **Erros:** a carga que falha mostra "Não foi possível carregar as
   metas.", acima da lista; a recusa da API aparece no diálogo, que continua
   aberto, como em Categorias.
9. **Vazio:** sem nenhuma meta, "Nenhuma meta ainda." e o "Nova meta".
10. **No compacto:** 16 px de margem dos lados, sem rolar na horizontal, os
    diálogos e as confirmações como folha pela base, o ⋮ com 40 px, como em
    Categorias (§5.10).
11. **A massa** `080-metas.sql`: o usuário 7, com a lista inicial (pela
    função da migração 005, como os outros), tarefas com hora, de dia inteiro
    com duração, com tempo realizado e "Não fiz" em outubro de 2026, e metas
    das três medidas e dos dois períodos (uma semanal com o valor mudado,
    uma encerrada, uma fixa futura). Acrescente o usuário ao que os specs que
    contam usuários e categorias esperam, e rode a suíte completa.

## Cenários mínimos de teste (Playwright E2E)

1. A gaveta tem "Metas" entre Backlog e Análise, e o link abre `/metas` com o
   título.
2. Os cartões da massa: o alvo, o que pede, o progresso e o veredito de cada
   medida; a futura com "Começa em".
3. O histórico de uma semanal, com o valor antigo nas semanas antigas.
4. Criar uma semanal de vezes numa subcategoria, e uma fixa de produtividade
   em "Todas as tarefas".
5. Editar o valor de uma semanal ("Vale a partir desta semana.").
6. Encerrar uma semanal (vai para as Encerradas); o Encerrar desabilitado na
   desta semana; excluir com confirmação.
7. A recusa da API no diálogo.
8. Celular: a tela, o diálogo como folha, sem rolagem horizontal.

## Não faça

- Não calcule progresso, veredito nem semanas: tudo vem da API.
- Não ponha o histórico fora desta tela, nem o painel da gaveta (é da 60).
- Não esqueça a suíte completa: a massa nova é vista por outros specs.
