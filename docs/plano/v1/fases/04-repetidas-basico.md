# Fase 04 — Repetidas: criar, listar, concluir, excluir

- **Depende de:** 02, 03
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** a API cria tarefas repetidas, devolve as ocorrências delas em
  qualquer intervalo, conclui cada ocorrência sozinha e exclui com os três
  escopos

## Objetivo

Ligar o motor da fase 03 ao banco. A série é uma linha de `tarefa` com
`regra`, e as ocorrências são **virtuais**: só vira linha de `ocorrencia` o
que difere da série (concluída, excluída, editada). A parte delicada é a
consulta por intervalo, que tem de enxergar a ocorrência **movida** para
dentro dele vinda de fora, e esconder a movida para fora.

Editar e mover com escopo ficam para a fase 05.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `api/.agents/skills/atualizar-contrato-openapi/SKILL.md`
- `docs/plano/v1/handoffs/02-tarefas-avulsas.md`
- `docs/plano/v1/handoffs/03-motor-repeticao.md`
- `docs/design.md` seções **3** e **8.3** a **8.4**

## Você possui

`api/sql/migracoes/003-ocorrencia.sql`, `api/src/modulos/tarefa/**`,
`api/spec/modulos/tarefa/**`, `api/sql/teste/` (séries e exceções),
`api/docs/openapi.yaml`

## Tarefas

1. **Migração 003:** tabela `ocorrencia` do design §8.3, com chave
   `(tarefa_id, data_original)`, `on delete cascade` e check de que os campos
   editados só existem com `editada = true`.
2. **Criar repetida:** `POST /tarefas` aceita `repeticao` (substitui o 422 da
   fase 02). Normaliza o início pelo motor e grava a `regra` em RRULE. O
   `GET /tarefas/:id` devolve a `repeticao` estruturada.
   - *(Emenda depois da fase 03.)* O `normalizarInicio` ignora o término.
     Se a série fica sem nenhuma ocorrência depois de normalizar (um `em`
     anterior ao início normalizado; por exemplo, segunda e quarta até
     06/10, salva na terça 06/10, que vai para 07/10), responde 422.
   - *(Emenda depois da fase 03.)* A RRULE se escreve com
     `paraRrule(repeticao, inicio)`, sobre o início **normalizado**: o
     `BYMONTHDAY` e o dia da semana do `BYDAY` mensal vêm do início, e o
     `deRrule` não os guarda. Toda escrita que muda a `data` ou a regra de
     uma série (inclusive o `truncarAntes` do item 5) regrava a `regra`
     com o início dela.
3. **`GET /ocorrencias`:**
   - expande as séries do usuário que podem tocar o intervalo;
   - aplica as exceções: a excluída some; a editada usa os próprios campos,
     inclusive data e hora;
   - traz também as ocorrências editadas cuja **data nova** cai no intervalo,
     mesmo com a série fora dele;
   - esconde as que foram movidas para fora;
   - cada ocorrência de série sai com `dataOriginal` preenchida e
     `repetida: true`, na mesma ordem da fase 02.
   - *(Emenda depois da fase 02.)* A ordem sai de **um lugar só**, em
     memória, sobre avulsas e ocorrências de série juntas: `data`, `hora`
     (nula primeiro), `titulo` por `new Intl.Collator('pt-BR').compare`,
     `tarefaId` e, por fim, `dataOriginal` (nula primeiro). Na fase 02 o
     `order by ... titulo` do SQL dependia da colação do banco (o de testes
     usa `English_United States.1252`), que o `<` do JS não reproduz; com a
     junção em memória, avulsa e série com acento ou maiúscula sairiam em
     ordens diferentes. Ajuste os testes de ordem da 02 se o comparador
     mudar algum caso.
4. **Concluir ocorrência:** `PUT /tarefas/:id/conclusao` com `dataOriginal`
   (obrigatória na repetida e proibida na avulsa, senão 422). *(Emenda depois
   da fase 02: hoje o schema da conclusão descarta chaves desconhecidas em
   silêncio, então uma `dataOriginal` numa avulsa passa sem erro; troque por
   422.)* Ela cria ou
   atualiza a linha de `ocorrencia`. Uma `dataOriginal` que não existe na
   série, ou que foi excluída, responde 404.
5. **Excluir com escopo:** `DELETE /tarefas/:id?escopo=esta|seguintes|todas&dataOriginal=…`.
   - **esta:** `excluida = true`.
   - **seguintes:** `truncarAntes` na regra e apaga as linhas de
     `ocorrencia` com `data_original ≥` a data. Na primeira ocorrência,
     equivale a "todas".
   - **todas:** apaga a tarefa (as ocorrências vão em cascata).
   - O escopo é obrigatório na repetida e proibido na avulsa (422).
6. **Tudo na mesma transação** por operação. A fase 07 vai gravar o diário
   nelas.
7. **Massa:** acrescente uma diária (com uma ocorrência concluída, uma
   excluída e uma movida para outro dia), uma semanal de seg/qua/sex e uma
   mensal "última sexta", em outubro de 2026. Não mexa no exemplo do §4.1.
8. **OpenAPI.**

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static` e `pnpm -C api test` passam.
- Uma ocorrência movida de 30/09 para 02/10 aparece em `GET /ocorrencias` de
  01/10 a 31/10, e não aparece em setembro.
- Excluir "seguintes" numa série com `COUNT=10` a partir da 4ª ocorrência
  deixa exatamente 3.
- Concluir a ocorrência de 06/10 não conclui a de 07/10.
- O isolamento por usuário vale para séries e ocorrências (404).
- O subcoordenador aplica a 003 no banco de desenvolvimento.

## Fora de escopo

Editar e mover com escopo (fase 05), produtividade (fase 06) e o diário do
desfazer (fase 07).

## Handoff — registre

A consulta usada para o intervalo (e por que ela não perde a ocorrência
movida), os erros novos, a massa acrescentada (ids, datas, regras) e o custo
de um `GET /ocorrencias` de um mês e de 3660 dias com a massa.
