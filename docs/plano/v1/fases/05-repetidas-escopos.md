# Fase 05 — Repetidas: editar e mover com escopo

- **Depende de:** 04
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** editar e mover uma ocorrência com "esta", "esta e as
  seguintes" ou "todas" faz exatamente o que o design §3.1 diz, e nenhuma
  conclusão antiga se perde

## Objetivo

A fase mais traiçoeira da API. Cada escopo mexe em linhas diferentes, e o
erro típico não aparece na ocorrência editada: aparece **em outra**. Pode ser
uma conclusão do passado que some, uma série que ganha uma ocorrência
duplicada na divisão, ou uma exceção que fica órfã. Por isso, além dos
exemplos, a fase tem testes de **invariantes** sobre operações aleatórias.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `docs/plano/v1/handoffs/03-motor-repeticao.md` (`truncarAntes`,
  `restanteApos`, `deslocar`)
- `docs/plano/v1/handoffs/04-repetidas-basico.md`
- `docs/design.md` seção **3** (inteira)

## Você possui

`api/src/modulos/tarefa/**`, `api/spec/modulos/tarefa/**`,
`api/docs/openapi.yaml`

## Tarefas

1. **`PATCH /tarefas/:id` com escopo** numa repetida (`escopo` e
   `dataOriginal` no corpo; obrigatórios na repetida e proibidos na avulsa):
   - **esta:** a linha de `ocorrencia` passa a `editada = true`, com os campos
     da série mais as mudanças. Mudar `repeticao` com "esta" responde 422.
   - **seguintes:** a série original passa por `truncarAntes`. Nasce uma série
     nova, com início na data da ocorrência mais o deslocamento pedido, os
     valores novos e a regra `restanteApos` (ou a nova, se a repetição mudou).
     *(Emenda depois da fase 03.)* O `restanteApos` recebe a data original
     da ocorrência (tem de ser uma ocorrência da série) e não desloca nada:
     com deslocamento *d*, a regra da série nova é o `deslocar` do restante
     a partir dessa data, por *d* dias, e o início vem do `deslocar`.
     As conclusões e exclusões com `data_original ≥` a data migram com o
     mesmo deslocamento, se a data correspondente existir na série nova. As
     edições individuais são descartadas. Na primeira ocorrência, equivale a
     "todas".
     *(Emenda depois da fase 04.)* Vale o design §3.1: uma série sem
     nenhuma ocorrência visível é apagada. Se todas as ocorrências da série
     original antes da data estão excluídas, o `truncarAntes` a deixa só
     com excluídas, e ela é apagada na mesma transação (a série nova nasce
     normalmente). A fase 04 já aplica a regra no `DELETE` ("esta" e
     "seguintes"); reuse a mesma verificação (handoff 04).
   - **todas:** atualiza a série. Se o início andou *d* dias, a regra passa
     por `deslocar`. As edições individuais são descartadas. As conclusões e
     exclusões andam *d* e ficam só onde a data continua existindo na regra.
   - *(Emenda depois da fase 03.)* O `deslocar` só é deslocamento exato na
     diária, na semanal de intervalo 1 e na semanal de intervalo maior cujos
     dias não cruzam o sábado. Na semanal com intervalo
     maior que 1 que cruza o sábado, na mensal (no dia do mês ou ordinal)
     que cruza o fim do mês e na anual (29/02 + 1 vira todo 01/03), a regra
     nova perde ou ganha datas em relação à original mais *d*. Os casos
     medidos estão no handoff 03 ("Cuidado, fase 05"). Vale o design: a
     conclusão ou exclusão cuja data deslocada não existe na regra nova
     some, e os testes de invariantes não podem supor que o `deslocar` é
     exato. Toda mudança da `data` de uma série regrava a `regra` com
     `paraRrule(repeticao, inicio)` (handoff 03).
2. **Mover** é o mesmo `PATCH`, só com `data` e/ou `hora` (inclusive
   `hora: null`, para "dia inteiro"). Não há rota separada.
3. **Converter:**
   - avulsa + `repeticao` → vira série. Uma conclusão da avulsa vira a
     conclusão da primeira ocorrência.
   - repetida + `repeticao: null`: com "seguintes", a série trunca e a
     ocorrência vira avulsa (concluída, se estava); com "todas", vira avulsa
     na data de início da série; com "esta", 422.
4. **Tudo numa transação** por operação.
5. **Testes de exemplo,** um por regra do design §3.1. Entre eles:
   - editar o título "seguintes" a partir de 20/09 numa diária com conclusões
     em 20, 21 e 25/09 → a série nova tem as três conclusões;
   - mover "seguintes" +1 dia → as conclusões andam +1;
   - mover "todas" uma semanal (seg, qua) de seg para ter → vira (ter, qui);
   - mudar a regra "todas" de diária para dias úteis → as conclusões de sábado
     e domingo somem e as outras ficam;
   - "seguintes" numa `COUNT=10` a partir da 4ª → 3 + 7.
6. **Testes de invariantes:** com semente fixa, gere séries e sequências de
   20 operações aleatórias (escopo, campo, deslocamento). Depois de cada
   operação, confira:
   - **esta** muda exatamente uma ocorrência, e as outras ficam idênticas;
   - **seguintes** não muda nenhuma ocorrência antes da data;
   - nenhuma data original aparece duas vezes na mesma série;
   - o total de conclusões de antes da data nunca cai em "seguintes";
   - nenhuma linha de `ocorrencia` aponta para uma data que não existe na
     regra da sua série;
   - *(Emenda depois da fase 04.)* nenhuma série fica sem ocorrência
     visível (não excluída).

   Na falha, imprima a semente e a sequência.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam, incluindo os de
  invariantes.
- Um teste de invariante pega um erro plantado (por exemplo, "seguintes" que
  não migra as conclusões). Teste isso e desfaça.

## Fora de escopo

Produtividade (fase 06) e o diário do desfazer (fase 07).

## Handoff — registre

O corpo exato do `PATCH` em cada caso, os erros, cada regra de migração de
conclusões e exclusões tal como implementada, e os casos de borda em que você
precisou decidir algo que o design não fecha (registre também em
`decisoes.md` pelo subcoordenador).
