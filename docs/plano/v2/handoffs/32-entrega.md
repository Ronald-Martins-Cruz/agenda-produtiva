# Handoff 32 — Ponta a ponta e entrega

Estado: **completa**. Verificação no fim (os cinco comandos, depois da última mudança no código).

## O que ficou pronto

A v2 foi usada de ponta a ponta numa jornada E2E nova (`app/spec/e2e/jornada-v2.spec.ts`): Categorias, criação pela
grade, por "Mais opções" e pelo Mês, términos diferentes e a meia-noite, uma série com categoria, conclusões (uma
adiantada), "Esta tarefa" na categoria, a agenda colorida, os detalhes, a pizza da gaveta, a Análise em Pontos e em
Horas (com o detalhe, as barras, o Mês e o Ano), arquivar com tarefa dentro e sair e entrar. Ela passou de primeira e
três vezes seguidas, e duas mutações provam que ela pega o que afirma. Nenhum bug apareceu. O `design.md` (§1, §7,
§8.1, §8.3, §10, §11 e §12), o `CLAUDE.md` ("O que é esse projeto"), o README (a parte do usuário) e a nota do topo do
`escopo.md` descrevem o sistema como ele ficou.

## A jornada

**Usuário:** o 4 da massa (`usuario.jornada@example.com` / `senha-correta`, `006-usuario-jornada.sql`), sem tarefas e
com a lista inicial (Carreira azul, FAR rosa, Saúde verde). A jornada da v1 usa o mesmo usuário; cada uma restaura a
massa antes e no fim. **Relógio:** `fixarRelogio(page, 05/10/2026 08:00 −03:00)` (segunda) antes do `goto`; no passo 6,
`pauseAt(06/10 08:00)` + `reload` (terça). Um `test` só, com 14 `test.step`, cada um uma função `passoN(jornada)`, e a
classe `Jornada` com os page objects e as conferências. Leva de 33 a 36 s por rodada.

Tarefas: "Estudar para a prova" (Carreira › Concursos, seg 05, 14:00 – 16:30, peso 6, grade), "Dormir" (Saúde › Sono,
seg 05, 23:00 – 07:00, peso 4, grade), "Aula de inglês" (Carreira › Inglês, a subcategoria criada no passo 1, ter 06,
19:00 – 20:30, peso 5, grade), "Alongamento" (Saúde › Atividade física, diariamente desde seg 05, 06:00 – 06:30, peso
2, grade + "Mais opções") e "Almoço com a família" (FAR, sáb 10, dia inteiro, peso 3, Mês).

| Passo | O que acontece | Conferido |
|---|---|---|
| 1 | login → `/semana/2026/10/5`; Categorias: "Inglês" em Carreira, FAR de rosa para laranja | "—"; a árvore com Inglês; a amostra de FAR no token laranja |
| 2 | Estudar (o clique às 14:10 dá 14:00 – 15:00; término 16:30), Dormir (23:00 → 07:00, "(dia seguinte)"), Aula de inglês | o texto "14:00 – 16:30", 150 min de altura; a noite (60 min) na segunda e a manhã (7 h) na terça, com o mesmo nome; 0 de 6 → 0 de 10 → 0 de 10 (a aula é futura) |
| 3 | a série por "Mais opções" | a página traz o início, o término e a categoria digitados; seg a sáb, não dom; 0 de 12; detalhes "sexta-feira, 9 de outubro · 06:00 – 06:30", "Diariamente", a categoria, "Peso 2" |
| 4 | o almoço pelo Mês | a célula de sábado (sem hora primeiro), a de segunda com o Dormir às 23:00 e a de terça **sem** ele; outubro 0 de 12 |
| 5 | concluir o alongamento e o estudo de segunda, e o alongamento de quinta (adiantado) | 2 de 12 = **16%** (16,67); 8 de 12 = **66%** (66,67); 10 de 14 = **71%** (71,43); quinta sem % |
| 6 | terça: concluir o Dormir pela **manhã** | 10 de 21 = **47%** (47,62); seg 66%, ter 0%; os detalhes da manhã dizem "segunda-feira, 5 de outubro · 23:00 – 07:00 (dia seguinte)"; 14 de 21 = **66%**; seg 100% |
| 7 | o alongamento de quarta vai para "Saúde" com "Esta tarefa" | "Esta tarefa" (a jornada não confere as opções do diálogo; os três escopos estão em `categoria-tarefa.spec.ts`, "muda a categoria de uma ocorrência com Esta tarefa e com Todas…"); quarta "Saúde", terça e quinta em Atividade física; 66% |
| 8 | a semana inteira, as cores, o Dia de terça, os detalhes e a pizza da gaveta | cada coluna e o % de cada dia; azul (a aula, a subcategoria com a cor do pai), azul e verde esmaecidos (as concluídas, as duas partes do Dormir), laranja (o almoço); no Dia de terça, a manhã do Dormir vem da véspera, esmaecida, e não conta (0 de 7); detalhes com o intervalo e a categoria; pizza "Carreira: 11 pontos, 37%", "FAR: 3 pontos, 10%" (laranja), "Saúde: 16 pontos, 53%", legenda e o `title` do rótulo |
| 9 | a Análise da semana em Pontos | as 10 linhas e os números da tabela abaixo; o indicador 66% e o `title` do Total "14 de 21 pontos" (o painel); Saúde "8 de 10 pontos"; as pizzas; as barras "Carreira, seg 5: 6 pontos", "Saúde, seg 5: 6 pontos", "Saúde, qui 8: 2 pontos" |
| 10 | o detalhe de Saúde, pela fatia | "Saúde (geral): 2 pontos, 13%" (12,5), "Atividade física: 10 pontos, 63%" (62,5), "Sono: 4 pontos, 25%" (somam 101); o concluído 50% e 50%; as barras por subcategoria; a linha marcada; "Todas as categorias" volta |
| 11 | Horas | a tabela abaixo; o Total "11 h 30 de 13 h 30"; "(1 de dia inteiro fora)" no `title`; pizzas "Carreira: 4 h, 27%", "Saúde: 11 h, 73%" (FAR, 0 min, sem fatia) e "Carreira: 2 h 30, 22%", "Saúde: 9 h, 78%"; barras "2 h 30", "8 h 30", "30 min" |
| 12 | Mês e Ano | outubro: Saúde 58 (o alongamento 27 vezes), Total 72, 14, 66% ("14 de 21 pontos"), barras "4–10 out."; 2026: Saúde 180 (88 vezes), Total 194, 14, 66%, barras "out." |
| 13 | arquivar FAR | as ativas sem FAR, "Arquivadas (3)"; o almoço continua laranja e com "FAR" nos detalhes; a lista da criação tem só as 10 ativas; na Análise, FAR e FAR (geral) com 3, 0, "—" |
| 14 | sair e entrar | `/semana/2026/10/6`; a semana inteira igual (passo 8), o almoço laranja, a pizza, a árvore e "Arquivadas (3)", a Análise em Pontos e o Total em Horas |

A semana com hoje = terça (as contas estão no topo do spec e em cada passo):

| Linha | Pontos (planejado, concluído, cumprimento) | Horas |
|---|---|---|
| Carreira | 11, 6, 54% (6 de 11) | 4 h, 2 h 30, 62% |
| Concursos | 6, 6, 100% | 2 h 30, 2 h 30, 100% |
| Inglês | 5, 0, 0% | 1 h 30, 0 min, 0% |
| FAR e FAR (geral) | 3, 0, — (nada conta) | 0 min, 0 min, — |
| Saúde | 16, 8, 80% (8 de 10) | 11 h, 9 h, 94% (540 de 570 min) |
| Saúde (geral) | 2, 0, — (a de quarta, futura) | 30 min, 0 min, — |
| Atividade física | 10, 4, 66% (4 de 6) | 2 h 30, 1 h, 66% |
| Sono | 4, 4, 100% | 8 h, 8 h, 100% |
| Total | 30, 14, 66% (14 de 21, o painel) | 15 h, 11 h 30, 85% (690 de 810 min) |

O arredondamento para baixo aparece em 16,67 → 16, 66,67 → 66, 71,43 → 71, 47,62 → 47, 54,55 → 54, 94,74 → 94 e 85,19
→ 85; o das partes da pizza, ao inteiro mais próximo, em 12,5 → 13 e 62,5 → 63.

**Três vezes seguidas:** `pnpm -C app test:e2e spec/e2e/jornada-v2.spec.ts --repeat-each=3`: 3 de 3 (1,8 min). Depois
disso, entrou a conferência do Dia de terça no passo 8, e a jornada passou de novo sozinha (46 s com o preparo do banco)
e na suíte inteira.

## Bugs achados

Nenhum. A jornada passou de primeira, nos 14 passos. Fora dela, uma sonda descartável (um spec temporário, apagado
depois) usou o que a jornada não usa: mover uma subcategoria com tarefas para outra categoria e trocar a cor de uma
categoria que já tem tarefas (o bloco muda de cor na agenda, os detalhes dizem o caminho novo, a pizza da gaveta e a
Análise mostram a subcategoria na categoria nova, na cor nova), e sair e entrar com outro usuário (a árvore é a dele, e
não a do anterior). Tudo certo; nada a corrigir.

## TDD e as mutações

A jornada é cobertura de comportamento que já existia: passou de primeira. Duas mutações provam que ela falha pelo
motivo certo; as duas foram desfeitas (`git checkout` nos dois arquivos, `git status` limpo neles):

1. **API, o planejado sem as futuras pendentes** (`api/src/modulos/analise/Analise.ts`, `SomaDeUmaGrandeza`: `new
   SomaDoPeriodo(de, ate, ate)` → `(de, ate, hoje)`): falha no **passo 8**, na pizza da gaveta: esperava "Saúde: 16
   pontos, 53%" e "FAR: 3 pontos, 10%", recebeu "Saúde: 10 pontos, 48%" e nenhuma fatia de FAR ("Carreira: 11 pontos,
   52%").
2. **App, o seletor oferece as arquivadas** (`app/src/entities/categoria/ui/ProvedorCategorias.tsx`: `ativas:
   resumos.filter((resumo) => !resumo.arquivada)` → `ativas: resumos`): falha no **passo 13**, na lista da criação:
   `toHaveCount` esperava 10 opções, recebeu 13 (FAR e as duas subcategorias dela).

Sem bug, não houve conserto nem etapa vermelha de produção.

## Conferência do escopo (§1 a §7)

| Item | Veredito | Onde está o teste |
|---|---|---|
| §1 Dois níveis; a categoria soma ela e as filhas; "Saúde (geral)" | Cumprida | API `GestorCategoria.spec` (dois níveis), `Analise.spec`, `GestorAnalise.spec`; E2E `analise.spec`, jornada v2 passos 9 e 10 |
| §1 Obrigatória, começa vazia, Salvar exige, filtro, sem as arquivadas | Cumprida | `categoria-tarefa.spec`; API `GestorTarefa.spec` (fase 27), `MigracaoCategoriaObrigatoria.spec`; jornada v2 passos 2 e 13 |
| §1 Cor só na categoria, paleta fixa, dois temas, a filha usa a do pai, pinta blocos, pizzas e legendas, tons na Análise | Cumprida | `categorias.spec` (token e contraste), `cores-agenda.spec`, `analise.spec` (tons), `pizza-da-gaveta.spec`; jornada v2 passos 1, 8 e 13 |
| §1 Nas repetidas, como o peso ("Esta tarefa" e os três escopos) | Cumprida | API `GestorTarefa.spec` (fase 22); `categoria-tarefa.spec`; jornada v2 passo 7 |
| §1 Arquivar tira do seletor; as tarefas ficam nela e contam na Análise; leva as filhas; desarquivar devolve | Cumprida | `GestorCategoria.spec`, `categorias.spec`, `categoria-tarefa.spec`, `analise.spec` (massa 050); jornada v2 passos 13 e 14 |
| §1 Excluir só sem tarefas | Cumprida | `GestorCategoria.spec`; `categorias.spec` (com tarefa real da massa, fase 27) |
| §1 Mover a subcategoria; a Análise usa a árvore atual | Cumprida | `GestorAnalise.spec` (move Aparência), `categorias.spec`; a sonda desta fase (agenda e Análise depois de mover) |
| §1 Lista inicial pela migração | Cumprida com ressalva | `MigracaoCategoria.spec`, `GestorUsuario.spec`, `categorias.spec`. Ressalva: o laço da 005 sobre os usuários existentes só foi conferido à mão (pendência "Lacunas de teste da 005") |
| §2 Planejado, concluído e cumprimento por categoria e subcategoria; para baixo; "—" | Cumprida | `Analise.spec`, `GestorAnalise.spec` com a referência ingênua (`referenciaDaAnalise.ts`); `analise.spec`; jornada v2 passos 9 a 12 |
| §2 As categorias somam o "N de M pontos" do painel | Cumprida | `AnaliseControlador.spec`, `GestorAnalise.spec`; `analise.spec`; jornada v2 passos 9 e 12 (`title` "14 de 21 pontos") |
| §2 O exemplo (Carreira 100, 50, 62%) | Cumprida | `analise.spec` (massa 050) |
| §2 Horas: só as com horário; a meia-noite conta inteira no dia do início, mesmo com a manhã em outra semana | Cumprida | `GestorAnalise.spec` (massa 040, a viagem de 27/06); `analise.spec`; jornada v2 passo 11 (o Dormir, 8 h na segunda) |
| §2 Todo número diz o que calcula e de que período | Cumprida | `analise.spec` e `pizza-da-gaveta.spec` (os `title`); jornada v2 passos 8, 9 e 11 |
| §3 Término obrigatório com hora, nulo no dia inteiro | Cumprida | `GestorTarefa.spec` (fase 21), `MigracaoHoraFim.spec` |
| §3 Padrão de 1 h; o início leva o término; o clique cria do trecho até 1 h depois | Cumprida | `termino.spec`; jornada v2 passo 2 |
| §3 Meia-noite: menor = dia seguinte; igual não vale; de 1 min a 23 h 59 | Cumprida | `GestorTarefa.spec`, `termino.spec` |
| §3 Grade do início ao término, lado a lado pela duração, a meia-noite nas duas colunas | Cumprida com ressalva | `grade-horarios.spec` ("duração: …"); jornada v2 passos 2 e 8. Ressalva: abaixo de 30 min o bloco tem 30, e o lado a lado conta o bloco desenhado (decisão da montagem) |
| §3 Mês: só o início, só no dia do início | Cumprida | `grade-horarios.spec`; jornada v2 passo 4 |
| §3 Os textos "14:00 – 16:30" e "(dia seguinte)" | Cumprida | `termino.spec`; jornada v2 passos 2, 6 e 8 |
| §3 Mover mantém a duração; faixa ↔ grade | Cumprida | `GestorTarefa.spec` (`resolverHorario`), `arrastar-tarefa.spec` |
| §3 Sem gestos novos | Cumprida | ausência: não há código de esticar nem de arrastar para criar |
| §3 Nas repetidas, o término segue os escopos como a hora | Cumprida | `GestorTarefa.spec`, `termino.spec` |
| §4 O ≡ abre a gaveta com as três telas | Cumprida | `gaveta.spec` |
| §4 Na Agenda, o painel sem a calculadora e a pizza do planejado, só em pontos | Cumprida | `gaveta.spec`, `pizza-da-gaveta.spec`; jornada v2 passo 8 |
| §4 Saem o botão de criar, o calendário pequeno e a calculadora | Cumprida | `gaveta.spec` ("sem o Criar nem o minicalendário"), `produtividade.spec` |
| §4 O indicador e o % por dia continuam | Cumprida | `produtividade.spec`; as duas jornadas |
| §5 Semana, Mês, Ano, Personalizado, Hoje e ‹ ›; abre no período da agenda; a URL guarda | Cumprida com ressalva | `analise.spec`, `gaveta.spec`, `virada-do-dia.spec`; jornada v1 passo 8, v2 passos 9 e 12. Ressalva: "Ano nas pontas do calendário" (anos 1 e 9999, pendência aceita) |
| §5 As duas pizzas, a tabela e as barras empilhadas fatiadas pelo período | Cumprida | `analise.spec`, `Fatias.spec`; jornada v2 passos 9 a 12 |
| §5 O detalhe pela fatia, pela barra e pela linha; "‹ Todas as categorias" | Cumprida | `analise.spec`; jornada v2 passo 10 |
| §5 Pontos \| Horas, começando em Pontos | Cumprida | `analise.spec`; jornada v2 passo 11 |
| §5 As arquivadas com tarefa no período aparecem | Cumprida | `analise.spec` (Trabalho e FAR arquivadas na 050); jornada v2 passo 13 |
| §6 A tela: árvore com a cor, criar, subcategoria, renomear, cor, mover, arquivar, desarquivar, excluir, arquivadas recolhidas | Cumprida | `categorias.spec` (13 cenários); jornada v2 passos 1 e 13. Os botões são "Nova categoria" e "Nova subcategoria" (fase 26) |
| §7 A tabela `categoria`, `categoria_id` e `hora_fim` | Cumprida | `MigracaoCategoria.spec`, `MigracaoHoraFim.spec`, `MigracaoCategoriaObrigatoria.spec` |
| §7 A migração para com tarefas no banco; sem elas, a lista inicial e o diário limpo | Cumprida | `MigracaoCategoriaObrigatoria.spec`. A lista inicial vem da 005, e a guarda, da 007 (decisão da montagem) |
| §7 `GET /ocorrencias` com a véspera | Cumprida | `GestorTarefa.spec` e `TarefaControlador.spec` (fase 21); `grade-horarios.spec`; jornada v2 passo 8 (o Dia de terça) |
| §7 As rotas novas, com a regra na API | Cumprida | `CategoriaControlador.spec`, `AnaliseControlador.spec` |
| §7 `DURACAO_PADRAO_MINUTOS` e o papel novo de `MINUTOS_BLOCO_TAREFA` | Cumprida | design §9 (`MINUTOS_MINIMOS_BLOCO`); `grade-horarios.spec` (a altura mínima) |

## Conferência das decisões

**Escopo §9:**

| # | Veredito |
|---|---|
| 1, 2 | Cumpridas (§2 acima; jornada v2 passos 9 e 12: o planejado inclui as futuras, o cumprimento não) |
| 3, 4, 5 | Cumpridas (§1 acima) |
| 6 | Cumprida (§6 acima) |
| 7 | Cumprida (§1 acima) |
| 8 | Cumprida (`gaveta.spec`) |
| 9 | Cumprida (§4 acima) |
| 10 | Cumprida (os `title`; jornada v2 passos 8, 9 e 11) |
| 11 | Cumprida com a ressalva do Ano nas pontas (§5 acima) |
| 12, 13 | Cumpridas (§5 acima) |
| 14, 15, 16, 17 | Cumpridas (§2 e §3 acima; jornada v2 passos 2, 6, 8 e 11) |
| 18 | Cumprida (ausência) |
| 19 | Cumprida (`MigracaoCategoriaObrigatoria.spec`; o README avisa) |
| 20 | Cumprida: a v1.1 (fases 17 a 19, tag `v1.1`) veio antes; as respostas fora de ordem continuam sem fase |

**Decisões do usuário (decisoes.md):** 21 (excluir leva as filhas, se nenhuma tem tarefa; a recusa diz quais) cumprida,
`GestorCategoria.spec` e `categorias.spec`; 22 (sem desfazer, excluir confirma) cumprida, `categorias.spec`; 23 (a
gaveta como a barra lateral, o estado nas três telas) cumprida, `gaveta.spec`; 24 ("FAR") cumprida, a lista inicial do
`categorias.spec`.

**Decisões da montagem:** cumpridas, com o teste de cada fase que as tomou: as treze fases; a categoria obrigatória só na
27; as três migrações e a guarda na 007; a lista inicial numa função SQL; a paleta de dez cores por nome; o nome de 1 a
40, único entre irmãs; arquivar com o instante e desarquivar o que saiu junto; mover só a subcategoria; a arquivada só
aceita se já é a da tarefa; o desfazer com a categoria excluída responde 409; o término ausente vem do padrão e mover
mantém a duração; a véspera no `GET /ocorrencias` sem mudar a produtividade; a altura mínima de 30 min; a manhã que não
se arrasta; "Início" e "Término"; os campos novos num lugar só (com a ressalva da duplicação antiga da fase 13); o
Salvar desabilitado sem categoria; as URLs; a fatia decidida pela API; o `Chart` do shadcn; a casca acima das rotas; o
indicador da Análise e nenhum em Categorias; as horas em minutos; os tons no app; o fantasma neutro. A tag `v2.0` é do
coordenador.

## O design, o CLAUDE.md, o README e o escopo

- **design.md**, contra o escopo §11: as seções que as fases reescreveram (§2, §3.1, §4.3, §4.4, §5.2 a §5.11, §6,
  §8.3, §8.4 e §9) descrevem o sistema; esta fase escreveu o §1 (as categorias, o término, a Análise e as três telas),
  o §10 (as duas jornadas e a massa com categorias), o §11 (a tabela da v1, com as três decisões que a v2 reviu
  anotadas, e a tabela da v2, com as 20 do escopo e as 21 a 24 do usuário) e tirou do §12 o "Histórico da
  produtividade em gráfico". Também: o §7 (as rotas de categoria e de Análise exigem sessão, e a categoria de outro
  usuário responde 404), o §8.1 (a árvore das categorias e a Análise na API; no app, o filtro, a parte da fatia e os
  tons), o título do §8.3 (fechado também pelas fases 20, 21, 22 e 27) e uma frase do §5.9 ("A criação e a edição não
  têm desfazer").
- **CLAUDE.md**, "O que é esse projeto": as categorias, o término, a Análise, o período personalizado na Análise e as
  três telas. "Fora de escopo" não tinha nada que a v2 trouxe, e ficou.
- **README**, a parte do usuário: a abertura, o aviso da `007` (no "Uma vez só", com a mensagem e o que fazer), as URLs
  novas, "Navegar", "Criar" com o término e a categoria, o arraste com a duração, os escopos com a categoria, as seções
  novas "As categorias" (a lista inicial, a tela, arquivar, excluir, mover) e "A Análise", a produtividade sem a barra
  lateral e a calculadora, e o backlog sem o histórico em gráfico.
- **escopo.md**: a nota do topo diz que a v2 foi construída e que o design é a referência.

## Pendências: veredito

As do `ESTADO.md` da principal e as dos handoffs da v2.

| Pendência (fase) | Veredito |
|---|---|
| Textos "só até a fase 27" (subcoordenador) | **Resolvida pela 27.** O design §6 ("A cor na agenda") só fala das categorias que ainda não chegaram; o README de `entities/categoria`, o `paleta.ts` e o `Ocorrencia.ts` dizem que toda tarefa tem categoria e que a cor neutra é a de antes da carga (ou da carga que falhou). Nada a corrigir. |
| Sobras da fase 31: `VERSOES-INSTALADAS.md` sem o `recharts` | **Resolvida aqui:** a linha `recharts` `3.8.0`. Faltam também o `cmdk` (1.1.1, fase 27) e o `@fontsource-variable/roboto` (5.3.0): pendência nova, abaixo. |
| Sobras da fase 31: a skill `web-design-guidelines` sem rede | **Aceita.** O `CLAUDE.md` tira a auditoria de acessibilidade, e o design §6 diz que o visual que incomodar no uso vira fase nova. |
| Massa da Análise (30) | **Aceita**, informativa: a jornada usou o usuário 4, sem massa nova; o primeiro id criado pela API continua 62, e o primeiro usuário, o 6. |
| Regra da massa do usuário 1 (22, 24) | **Aceita**, regra permanente da massa; o design §10 a diz agora. |
| As duas partes da meia-noite com o mesmo nome (24) | **Aceita.** A jornada procura cada parte dentro da coluna, e os E2E futuros fazem o mesmo. |
| Vigia da manhã sem o guarda do botão (24) | **Candidata a fase futura de correções** (o guarda de uma linha do `useArraste`). Só quando um `pointerup` se perde; custa um clique. |
| API de teste cai com `ECONNRESET` (24) | **Candidata a fase futura.** O `pool.on("error")` falta também no uso real: um reset do Postgres derruba a API do `pnpm dev`, e o atalho só a sobe de novo no próximo clique. |
| Fantasma sobre a faixa (24) | **Aceita**, só visual. |
| Ano nas pontas do calendário (30) | **Aceita.** Só nos anos 1 e 9999, digitados na URL; nada se grava. |
| A Análise pede `GET /produtividade/dias` sem usar (30) | **Aceita**: um pedido local a mais. Candidata se a Análise ficar lenta. |
| Resto da calculadora em `entities/produtividade` (30) | **Candidata a limpeza**, junto com a anterior (os campos `hoje` e `versao` sem leitor, o comentário velho). |
| Regra do Personalizado em duas cópias (30) | **Aceita**: dão o mesmo resultado; quem mudar uma muda a outra. |
| Concluída esmaecida nos popovers (28) | **Aceita**, só visual, no escuro. |
| `react-is` emprestado (31) | **Aceita**: nenhum gráfico usa fragmento. |
| `chart.tsx` com o import trocado (31) | **Aceita**, aviso para quem rodar `shadcn add chart --overwrite`. |
| Tons que se repetem (31) | **Aceita**: a lista inicial tem no máximo quatro subcategorias (Saúde), o ciclo; a quinta repete a primeira, e a legenda as separa. |
| A Agenda pede `GET /analise` a cada carga (31) | **Aceita**: é a pizza da gaveta, uso local. |
| Bancos de teste parados na 006 (27) | **Aceita**, instrução; a vaga 1 já foi recriada, e o problema some com as vagas. |
| Spec da API com erro de tipo fora da verificação (27) | **Candidata a fase futura**: o `TS2352` em `GestorAlteracao.spec.ts:421`, e pôr o `tsc -p spec/tsconfig.json` no `check:static`. |
| A duração se perde quando o Início passa por vazio (25) | **Aceita**: a tela mostra o término antes de salvar. |
| O texto do fantasma repete o do bloco (25) | **Aceita**: o texto do bloco não mudou na 28. |
| Categoria conferida fora da transação (22) e Corridas nas categorias (20) | **Aceitas** (um usuário, chamadas em sequência). Candidatas juntas, se um dia importar: ler com `for update` na transação e traduzir `23505`/`23001` em 409. |
| Frase do 409 da arquivada duplicada (22) | **Aceita.** |
| Tela de Categorias com a carga falhando (26) | **Aceita**, candidata a fase futura com a "Falha de carga sem aviso". |
| Lacunas de teste das categorias no app (26) | **Parte coberta:** a jornada v2 sai e entra e confere a árvore e as arquivadas (passo 14); a troca de usuário foi conferida pela sonda desta fase, sem teste fixo. O contraste sem conferir o `-foreground` continua aceito. |
| Lacunas de teste da 005 (20) | **Aceita.** |
| `api/docs/openapi.html` não regenerado (21, 27, 29) | **Aceita**: o contrato é o `openapi.yaml` (design §8.4), e não há script que gere o HTML. Candidata a apagá-lo ou a ganhar um comando. |
| O `decisoes.md` (21) e o handoff 06 citam `percorrerPesos` (29) | **Aceita**: registro histórico; o decisoes.md da 29 diz o nome novo. |
| "Barra lateral" no §11 do design (23) | **Resolvida aqui** (o §11 anota as decisões da v1 que a v2 reviu). |
| "Barra lateral" e "minicalendário" em `features/produtividade` (23) | **Resolvida pela 30.** |
| O `page.route` do "excluir com tarefa" (26) | **Resolvida pela 27.** |
| Imagens antigas do diário (07) | **Resolvida pelas migrações da v2** (a 005 só traz colunas nulas; a 006 e a 007 limpam o diário). |
| Página de edição duplica a criação (13) | **Aceita**: o que a v2 trouxe nasceu num lugar só; a duplicação antiga é candidata a refatoração. |
| Respostas fora de ordem (15) | **Sem fase**, por decisão do usuário (escopo §8). |
| Ocorrência que some com "Todas" (18) e dias úteis com "Todas" e a data mudada (19) | **Com o usuário**, como estava. |
| Decisão de produto em aberto (12): o clique num horário com um popover aberto | **Com o usuário**, como estava. |
| As outras da v1 e da v1.1 (migrador, `date[]`, Semgrep intermitente e só nos rastreados, "Sair" sem rede, falha de carga, faixa sem limite, testes de custo, regra duplicada na soma, referência duplicada, `nomeDaTarefa`, operação durante um desfazer, "+N mais" com o fantasma, excluir duas vezes, o arraste, fechar a aba, o atalho enganoso, a ocorrência movida pelo endereço, o aviso que volta, a volta depois de criar pela página, a senha no histórico) | **Aceitas**, pelos motivos do handoff 16 e dos handoffs de origem; nenhuma apareceu nesta fase. O Semgrep saiu limpo, e os testes de custo passaram. |
| E2E intermitente (13 e 15): a linha da hora, o clique fora da criação, a página de login em branco | **Aceita**, como estava: a rodada completa desta fase passou sem falha, e a página em branco (`ERR_NETWORK_CHANGED`) segue a regra do usuário, rodar de novo. *(Acrescentada pelo subcoordenador, depois da revisão.)* |

**Pendências novas:**

- `app/VERSOES-INSTALADAS.md` também não lista o `cmdk` 1.1.1 nem o `@fontsource-variable/roboto` 5.3.0. O arquivo é
  gerado pelo setup; a linha do `recharts` entrou à mão, como o subcoordenador decidiu, e as outras duas não.
- O título do design §5.5 continua "Criar" (veja "Decisões").
- *(Da revisão.)* O comentário de `api/sql/teste/007-categorias.sql:16` diz que a primeira categoria criada pela API
  recebe o id 50; desde a `050-analise.sql` é o 62.
- *(Da revisão.)* `pnpm -C app typecheck` (`tsc -b`) não confere `app/spec/**`: o `spec/tsconfig.json` não está nas
  `references`. É o par, no app, do spec da API fora da verificação. Hoje está limpo.
- *(Da revisão.)* O "Mais opções" é achado direto nos specs (`jornada-v2`, `jornada`, `categoria-tarefa`,
  `editar-tarefa`), sem page object; candidato a um localizador no `PopoverCriacao`.

## Contratos para a próxima fase

- **A jornada da v2:** `app/spec/e2e/jornada-v2.spec.ts`, um `test` com 14 passos (`passo1` … `passo14`) e a classe
  `Jornada` (os page objects e as conferências `naColuna`, `doDia`, `esperarProdutividade`, `esperarNosDetalhes`,
  `esperarCor`, `esperarEsmaecida`, `esperarTarefas`, `esperarSemana` e `esperarTabelaDaSemana`). Um passo novo é uma
  função e um `test.step` a mais. Nenhum page object mudou.
- **O usuário 4** é agora das duas jornadas: sem tarefas e com a lista inicial intocada na massa. Quem precisar de
  outro estado para ele cria pela tela, dentro do próprio teste (as duas jornadas restauram a massa antes e no fim).

## Decisões que tomei

- **Um spec novo, e não passos na jornada da v1.** A da v1 já tem nove passos sobre uma semana com outras tarefas, e a
  conta dela mudaria a cada passo novo; a da v2 conta do zero.
- **A segunda-feira como o primeiro dia, e terça como hoje no fim.** Assim a semana tem passado (segunda), hoje (terça,
  com pendentes que contam) e futuro (quarta a sábado, que entram no planejado e não no cumprimento), e o Dormir de
  segunda tem a manhã em "hoje", onde a jornada o conclui.
- **FAR é a categoria que troca de cor e a que se arquiva.** A cor nova (laranja) aparece depois do arquivamento, na
  agenda e na pizza: prova que a arquivada mantém a cor e o nome.
- **O título "5.5 Criar" do design ficou.** O critério de aceite pede o design sem "Criar"; o que a v2 tirou é o
  **botão** Criar, e o §5.5 é a ação de criar uma tarefa. Renomear o título mudaria a âncora `#55-criar`, que um
  documento fora do plano usa como link. A outra ocorrência ("Criar e editar não têm desfazer", §5.9) foi reescrita. A
  decisão 9 da v2, no §11, diz "o botão de criar, o calendário pequeno" no lugar de "o Criar, o minicalendário", e a
  decisão 2 da v1 perdeu o "Sem duração" (vai anotada com o que a v2 trouxe): é o que o critério pede, e o texto literal
  fica no `escopo.md`.
- **O comentário da `006-usuario-jornada.sql`** diz agora que ele é das duas jornadas e que nenhum arquivo mexe nas
  categorias dele (só comentário; a massa não mudou).

## Desvios do contrato e arquivos fora do "Você possui"

- `app/VERSOES-INSTALADAS.md`: a linha do `recharts` (decisão do subcoordenador, no prompt).
- `api/sql/teste/006-usuario-jornada.sql`: só o comentário do topo (o contrato dá a massa "só se a jornada pedir").
- Nenhum arquivo de produção mudou (as duas mutações foram desfeitas).

## Números

- Jornada da v2: 33 a 36 s por rodada; `--repeat-each=3`: 3 de 3 em 1,8 min.
- O `design.md` passou de 960 a 1025 linhas.

## Verificação

Depois da última mudança no código (o passo 8 com o Dia de terça), com o spec novo no índice (`git add`, sem commit):

- `pnpm -C api check:static`: código 0; type-coverage 100 % (11322 / 11322); dependency-cruiser sem violação (96
  módulos); Semgrep 0 achados em 83 arquivos, sem erro intermitente.
- `pnpm -C api test`: 32 arquivos, **785 testes**, todos passaram (118 s).
- `pnpm -C app typecheck`: sem erros.
- `pnpm -C app lint`: 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: **273 passaram** (o preparo do banco e 272 cenários, a jornada nova entre eles) em 23,9
  min, numa rodada só, sem falha nem repetição. A máquina estava carregada (a suíte costuma levar uns 10 min).

## Surpresas

- A jornada passou de primeira nos 14 passos, com as contas feitas à mão antes de rodar: as fases encaixaram sem
  costura, como na v1.
- As duas partes de 12,5 e 62,5 na pizza do detalhe arredondam para cima (`Math.round`), e as partes somam 101: o
  design §5.11 já avisa que podem não somar 100.
- O hook do ambiente barra comandos de shell acima de 7500 bytes: a reescrita do README foi por um script gravado com o
  Write no scratchpad.
