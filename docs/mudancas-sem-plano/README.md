# Mudanças sem plano

Mudanças e ideias que ficam fora do plano de fases
([docs/plano/](../plano/README.md)). Cada arquivo traz uma delas: o que muda,
por quê, o que está em aberto e quanto custa.

**A lista está ordenada por prioridade.** O número no começo do nome do
arquivo é a prioridade, e `01` é a mais alta. Para mudar a ordem, renomeie os
arquivos e corrija os links entre eles e a tabela abaixo. As mudanças já
feitas vão para a pasta [concluidas/](concluidas/), na tabela abaixo, com a
versão em que entraram. A pasta [a-ordenar/](a-ordenar/) é a entrada: a ideia
ou a anotação nova fica lá, sem número, até ser posta na ordem.

| # | Mudança | Situação |
|---|---|---|
| 01 | [Backup do banco de desenvolvimento](01-backup-do-banco.md) | ideia |
| 02 | [E2E: entrar uma vez e reaproveitar a sessão](02-e2e-sessao-reaproveitada.md) | intenção |
| 03 | [Lista de atrasadas na gaveta](03-lista-de-atrasadas.md) | ideia |
| 05 | [Desempenho da série nos detalhes](05-desempenho-da-serie.md) | ideia |
| 06 | [Comparação com o período anterior](06-comparacao-periodo-anterior.md) | ideia |
| 07 | [Duplicar tarefa](07-duplicar-tarefa.md) | ideia |
| 08 | [Atalhos de teclado nos detalhes](08-atalhos-de-teclado.md) | ideia |
| 09 | [Anotações por categoria](09-anotacoes-por-categoria.md) | ideia |
| 12 | [Insights gerados por IA](12-insights-por-ia.md) | ideia, sem desenho |

## Concluídas

| # | Mudança | Situação |
|---|---|---|
| 04 | [Backlog por categoria](concluidas/04-backlog-por-categoria.md) | feita na [v3.1](../plano/v3.1/escopo.md), com outro modelo |
| 10 | [Metas por categoria](concluidas/10-metas-por-categoria.md) | feita na [v3.2](../plano/v3.2/escopo.md), com outro desenho |
| 11 | [Tempo real por tarefa](concluidas/11-tempo-real-por-tarefa.md) | feita na [v3.2](../plano/v3.2/escopo.md), com outro desenho |
| 13 | Um terceiro estado: "Não fiz" | feita na [v2.1](../plano/v2.1/escopo.md) |
| 14 | Carga planejada nos dias futuros | feita na [v2.1](../plano/v2.1/escopo.md) |
| 15 | [Peso decimal e sem limite superior](concluidas/15-peso-decimal-sem-limite.md) | feita (ajuste pós-v3.2) |
| 16 | [Descrição da tarefa em Markdown](concluidas/16-descricao-em-markdown.md) | feita (ajuste pós-v3.2) |
| 17 | [Periodicidade direta no modal de criação](concluidas/17-periodicidade-no-modal-de-criacao.md) | feita (ajuste pós-v3.2) |
| 18 | [Coluna "Até agora" na tabela da Análise](concluidas/18-coluna-ate-agora-na-analise.md) | feita (ajuste pós-v3.2) |

**Ideia** ainda não foi decidida. **Intenção** já foi decidida e ainda não foi
feita. **Na vN** foi decidida e virou fase no plano daquela versão. **Feita
na vN** já está no sistema.

## A ordem de 27/10/2026

Primeiro o que protege o que existe antes de a v3 começar: o backup, porque
a fase 38 roda uma migração no banco de uso real, e a sessão reaproveitada
no E2E, porque a v3 acrescenta os specs do celular à suíte. Depois o que
serve ao centro da Agenda, medir e montar a semana: as atrasadas e o
backlog. Em seguida os retoques pequenos no que já existe (05 a 09). Por fim
as que criam uma tabela ou um terceiro número em tudo (10 e 11), e a IA por
último.
