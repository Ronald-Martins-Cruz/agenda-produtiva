# Fase 55 — API: o tempo realizado

- **Depende de:** 53 (a duração da de dia inteiro; roda ao lado da 56)
- **Orçamento:** ~180k · **Modelo:** opus
- **Migração:** `014`
- **Entrega:** a tarefa concluída com duração guarda o tempo realizado, por
  ocorrência, com desfazer. Os pontos concluídos passam a ser proporcionais a
  ele, com teto no peso, na produtividade, no % do dia, na Análise e nas
  fatias; as horas concluídas passam a ser o realizado, sem teto.

## Objetivo

A tarefa de 5 h com peso 5 feita em 4 h vale 4 de 5 (escopo §2). Concluir
continua registrando o planejado; o tempo diferente se corrige depois. Esta
fase põe na API o campo, a rota de corrigir, o caminho do tempo nos escopos e
a conta nova. A tela é da fase 58.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md`,
  `testes-automatizados-backend/SKILL.md` e `atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v3.2/escopo.md` §2 (todo) e §9 (decisões 3 a 6, 20 a 22);
  `docs/plano/v3.2/decisoes.md` (a migração `014`, a rota, os milésimos, as
  horas sem teto)
- `docs/plano/v3.2/handoffs/53-api-duracao-dia-inteiro.md` (a duração da de
  dia inteiro, o `minutosDe`)
- `docs/plano/v2.1/handoffs/33-nao-fiz-api.md` (o molde: um estado por
  ocorrência, a rota, os escopos, o desfazer);
  `docs/plano/v1/handoffs/06-produtividade-api.md` (a soma e o teste de
  referência)
- `docs/design.md` §2, §3.1, §4.1, §4.3, §4.4, §5.9, §8.3, §8.4 e §10
- O código: `api/src/modulos/tarefa/**`, `api/src/modulos/produtividade/**`,
  `api/src/modulos/analise/**`, `api/src/modulos/alteracao/**`,
  `api/sql/migracoes/008-nao-feita.sql`, `api/docs/openapi.yaml`

## Você possui

- `api/sql/migracoes/014-tempo-realizado.sql` (novo)
- `api/src/modulos/tarefa/**`, `api/src/modulos/produtividade/**`,
  `api/src/modulos/analise/**`
- `api/src/modulos/alteracao/**` (só se o desfazer precisar)
- `api/spec/modulos/tarefa/**`, `api/spec/modulos/produtividade/**`,
  `api/spec/modulos/analise/**`, `api/spec/modulos/alteracao/**`
- `api/docs/openapi.yaml` (sobe a versão: `0.17.0`, ou a seguinte à da `main`)
- `docs/design.md` §2, §3.1, §4.1, §4.4, §8.3, §8.4 (a parte da API)
- `docs/plano/v3.2/handoffs/55-api-tempo-realizado.md`

## A regra

1. **Migração `014-tempo-realizado.sql`:** `minutos_realizados smallint`,
   nula, em `tarefa` e em `ocorrencia`, de 1 a 1439, só com `concluida_em`
   (restrições com nome, como as do `nao_feita_em` na 008); na `tarefa`, só
   na avulsa. Só acrescenta, sem guarda.
2. **A ocorrência** traz `minutosRealizados` (nulo = o planejado), em
   `GET /ocorrencias` e nas respostas que a trazem. A série sem linha da
   ocorrência tem nulo.
3. **`PUT /tarefas/:id/tempo-realizado`**, com `{ minutos: number | null,
   dataOriginal? }` (`dataOriginal` obrigatória na repetida), no molde do
   `PUT /tarefas/:id/nao-feita`: vale por ocorrência, sem escopo, grava no
   diário e responde o `alteracaoId`. `null` volta ao planejado. Recusa (422)
   a tarefa sem duração (sem hora e sem `duracaoMinutos`), a não concluída e
   os minutos fora de 1 a 1439.
   *(Emenda depois da fase 53.)* O 1439 é o `DURACAO_MAXIMA_MINUTOS` de
   `api/src/config/constantes.ts` (design §9), que a 53 criou para a duração:
   use-o no validador, sem uma cópia local.
4. **O que apaga o tempo, na mesma alteração:** desmarcar a conclusão,
   marcar "Não fiz" numa concluída e uma edição que deixa a tarefa (ou a
   ocorrência) sem duração. Mudar a duração planejada mantém o tempo, e a
   proporção muda (escopo §2).
5. **Nos escopos** (design §3.1), o tempo anda com a conclusão, como o "Não
   fiz": "Esta e as seguintes" o passa para a série nova, "Todas" o anda *d*
   dias e ele fica onde a data continua existindo, mover leva junto, pôr
   repetição numa avulsa concluída faz a primeira ocorrência nascer com ele,
   e tirar a repetição faz a avulsa nascer com o da ocorrência de onde vem.
   Excluir com "Esta tarefa" guarda o tempo na linha, como guarda a
   conclusão.
6. **Os pontos, em milésimos inteiros** (`decisoes.md`): o concluído de uma
   ocorrência concluída é `floor(1000 × peso × min(r, p) ÷ p)`, com `r` o
   realizado e `p` o planejado em minutos; sem tempo informado, ou sem
   duração, `1000 × peso`. O total que conta é `1000 × peso`. As somas
   (`SomaDoPeriodo`, `SomaPorDia`, `SomaDaAnalise` e as fatias) somam
   milésimos, e o percentual sai deles, para baixo. As respostas
   (`/produtividade`, `/produtividade/dias`, `/analise`, `/analise/fatias`)
   trazem os pontos concluídos em pontos (milésimos ÷ 1000, até três casas);
   os planejados e os que contam continuam inteiros. O `somarVarias` das
   séries continua valendo para as ocorrências sem linha (todas com o tempo
   planejado).
7. **Os minutos:** o concluído em minutos (a Análise e as fatias) soma o
   realizado de cada concluída com duração, **sem teto**, ou o planejado
   quando ele é nulo. O planejado e o que conta em minutos não mudam. Por
   isso o cumprimento em minutos pode passar de 100.
8. **Desfazer** devolve o tempo junto (a coluna volta pela imagem da linha).
9. **Testes de referência** (design §10): os da produtividade e da Análise
   passam a sortear o tempo realizado, menor e maior que o planejado.

## Cenários mínimos de teste (Vitest)

1. Peso 5, 5 h, concluída sem tempo: 5 de 5 (100%). Com 4 h: 4 de 5 (80%).
   Com 6 h: 5 de 5, e 360 min concluídos contra 300 planejados.
2. Peso 5, 60 min, feita em 50: `4.166` pontos concluídos; numa semana com
   outras inteiras, o percentual certo, para baixo.
3. Tudo concluído inteiro, com pesos variados: exatamente 100%.
4. A rota: corrigir, voltar ao planejado (`null`), recusar sem duração, na
   pendente, na "Não fiz" e fora da faixa; o desfazer da correção.
5. Desmarcar a conclusão e marcar "Não fiz" apagam o tempo; desfazê-los o
   devolve.
6. Numa repetida: o tempo numa ocorrência; "Esta e as seguintes" e "Todas" com
   a data andando; mover a ocorrência; tirar a repetição.
7. A de dia inteiro com duração (fase 53) aceita o tempo; a sem duração, não;
   a edição que tira a duração apaga o tempo.
8. Análise e fatias: pontos concluídos proporcionais, minutos concluídos sem
   teto, a igualdade com o painel (§4.4) mantida.

## Não faça

- Não mexa na tela (é da 58): o app continua funcionando, e os números
  inteiros de hoje continuam saindo iguais quando nenhum tempo é informado.
- Não crie situação nova: a tarefa feita em menos tempo é uma concluída.
- Não ponha teto nas horas, nem tire o teto dos pontos.
