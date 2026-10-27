# Um terceiro estado: "Não fiz"

> **Ideia, ainda não decidida** (14/10/2026). Mexe na regra da
> produtividade: é decisão de produto, sua.
>
> *(15/10/2026: decidida e posta na [v2.1](../plano/v2.1/escopo.md), §1,
> fases 33 e 34. Sem a variante "Adiar": mover é adiar, e uma cópia faria a
> tarefa pesar duas vezes. A futura marcada conta já; mover e excluir a
> atrasada ficam como estão; a Análise só mostra o efeito no cumprimento; a
> aparência é em contorno.)*
>
> *(16/10/2026: feita, nas fases 33 e 34.)*

## A brecha

Uma tarefa atrasada sai da frente de três jeitos, e dois deles apagam o
fracasso da medida:

- **concluir:** só vale se foi feita;
- **mover** ([design §5.8](../design.md#58-arrastar-e-soltar)): a data
  efetiva muda, e a tarefa sai do período passado
  ([design §4.1](../design.md#41-a-regra), item 1);
- **excluir:** as excluídas não contam (o mesmo item 1).

No exemplo do design §4.1 (semana de 04 a 10/10, 78%), excluir a B (peso 3,
pendente de segunda) ou movê-la para quinta leva a semana a 18 ÷ 20 =
**90%**, sem nada feito. A agenda existe para medir, e a medida cede sem
querer.

## Como seria

- Ao lado de concluir, a ação **"Não fiz"** nos detalhes
  ([design §5.6](../design.md#56-detalhes)). A tarefa continua no dia dela e
  conta como não concluída, como a pendente de hoje. A diferença é que ela
  fica **fechada** e aparece diferente da pendente e da concluída na grade.
- **Variante "Adiar":** numa ação só, marca "Não fiz" no dia original e cria
  uma cópia avulsa na data nova. Fica o registro e fica a tarefa.
- Nos dados, `nao_feita_em timestamptz` em `tarefa` (avulsa) e em
  `ocorrencia`, exclusiva com `concluida_em`, numa migração nova. Na
  repetida, vale por ocorrência, como a conclusão, sem escopo. O desfazer
  cobre a ação.

## Em aberto

- **Futura marcada "Não fiz"** (você já sabe que não vai fazer quinta):
  passa a contar, como a futura concluída? O mais coerente é que sim, porque
  a tarefa já se resolveu.
- **A aparência** da tarefa "Não fiz", diferente do riscado da concluída.
- **A Análise:** um número de "não fiz" por categoria, ou só o efeito no
  cumprimento.
- **Excluir e mover a atrasada:** continuam como estão (excluir serve para a
  tarefa criada por engano) ou passam a avisar.

## Custo

Médio: migração, regra e desfazer na API, ações e aparência no app. Muda o
design §2, §4.1, §5.6 e §8.3.
