# Como este plano funciona

A Agenda é construída por agentes, uma fase por vez. Você não orquestra nada:
diz **"continue com o plano"** (ou `/continuar`) e o coordenador segue
sozinho, bloco após bloco.

```
você: "continue com o plano"
   │
   ▼
COORDENADOR  (a sessão principal — o Claude com quem você fala)
   │  lê ESTADO.md, descobre o bloco e a fase atuais
   │  confere o que depende de você (pré-requisitos, prints)
   │
   ├─▶ spawna SUBCOORDENADOR do bloco (ex.: B, fases 08 a 11)
   │      │
   │      │  para cada fase do bloco:
   │      ├─▶ spawna CONSTRUTOR  ── implementa a fase com TDD, roda os
   │      │                         testes, escreve o handoff
   │      ├─▶ spawna REVISOR     ── lê o diff com contexto limpo, caça bug,
   │      │                         compara os prints nas fases de tela
   │      ├─◀ se o revisor achou algo grave: devolve ao construtor
   │      ├─ roda análise estática + testes, commita, dá push,
   │      │  migra o banco de desenvolvimento, atualiza ESTADO.md
   │      │
   │      └─ devolve um relatório curto quando o bloco acaba
   │
   ├─ confere o bloco: ESTADO.md, git, testes, banco de desenvolvimento
   │
   └─ segue para o próximo bloco, até o plano acabar, faltar algo seu
      (pré-requisito ou prints) ou uma fase travar — aí te conta em poucas
      linhas onde parou
```

## Por que fases e não uma sessão só

Cada agente tem uma janela de contexto. Se um único agente construísse o
sistema inteiro, passaria a maior parte do tempo relendo o que já escreveu e
esqueceria as decisões do começo.

Então cada fase é uma tarefa fechada, dimensionada para caber em **menos de
200k tokens** de contexto. A maioria fica entre 90k e 170k. O contrato da
fase diz exatamente o que ler, o que escrever e como saber que terminou. O
construtor não precisa explorar o repositório, e é a exploração que gasta
contexto.

O que atravessa as fases não é contexto, é **disco**: `CLAUDE.md`,
`docs/design.md`, os handoffs, `decisoes.md`, `ESTADO.md` e o git.

## Por que blocos e subcoordenadores

Conduzir uma fase também gasta contexto: ler o relatório do construtor e o do
revisor, decidir, devolver, atualizar documentos. Se o coordenador fizesse
isso nas 17 fases, o contexto dele cresceria com cada uma.

Então as fases estão agrupadas em **blocos** (tabela em `ESTADO.md`), com os
limites nos marcos. Cada bloco tem um **subcoordenador**, que conduz as fases
dele e devolve só um relatório curto. O coordenador escolhe o bloco, confere o
resultado e segue. É um bloco por vez, porque as fases dependem umas das
outras e mexem no mesmo git e nos mesmos bancos.

## Os arquivos

| Arquivo | Para quê | Quem escreve |
|---|---|---|
| `ESTADO.md` | Onde o plano está agora. Ponto de entrada de toda sessão. | coordenador (blocos) e subcoordenador (fases e pendências) |
| `fases/NN-nome.md` | Contrato de uma fase: objetivo, o que ler, o que escrever, critério de aceite. | fixo (muda por decisão sua, ou quando uma fase anterior prova que ele está errado) |
| `handoffs/NN-nome.md` | O que a fase realmente fez, o que ficou pendente, o que a próxima precisa saber. | construtor |
| `decisoes.md` | Decisões tomadas durante a construção que o design não previa. | subcoordenador (ou o coordenador, quando a decisão é dele) |
| `../referencias/` | Prints do Google Agenda que as fases de tela copiam. | você |

## O que depende de você

São só duas coisas. O coordenador confere as duas e para, avisando, se
faltarem:

1. **Antes da fase 00:** os pré-requisitos listados no topo do `ESTADO.md`:
   os bancos e os `.env`.
2. **Antes do bloco B (fase 08):** os prints de
   [docs/referencias/](../referencias/README.md). As fases marcadas com 🖼️
   comparam o app com eles.

## Sem checkpoints humanos

Nenhuma fase pede para você testar, aprovar ou avaliar. O comportamento é
verificado por teste automático: Vitest na API e Playwright no app. O visual
é verificado pelo agente, comparando os prints do app com os seus.

O preço: ninguém olha o app com olho humano durante a construção. Se algo
visual incomodar no uso, vira fase nova no fim da fila.

## O banco de desenvolvimento é seu

O `pnpm dev` usa o banco de desenvolvimento, e é nele que ficam as suas
tarefas de verdade. Os agentes **só** rodam `pnpm db:migrar` nele, para que o
schema acompanhe o código. Testes, seed e qualquer SQL destrutivo rodam
apenas no banco de `.env.test`. As portas de teste (4001 e 4173) são
diferentes das de desenvolvimento (4000 e 5173), então você pode usar a agenda
enquanto o plano roda.

## Se o contexto de um construtor estourar

O construtor é instruído a parar quando perceber que está acabando o
contexto. Ele deixa a análise estática e os testes passando, escreve o
handoff com o estado parcial, marca a fase como `parcial` e devolve. O
subcoordenador spawna uma continuação com contexto limpo. Nada se perde,
porque o estado real está no disco e no git.

## Se uma fase descobrir que o plano estava errado

A fase 01 existe para isso: valida os pontos técnicos incertos (arrastar e
soltar no Playwright, relógio fixo, prints, custo da expansão) antes do
código de produto. Se um experimento falhar, o subcoordenador ajusta os
contratos das fases afetadas e o `design.md`, e registra em `decisoes.md`,
sem esperar você. O mesmo vale para qualquer fase que prove que um contrato
futuro está errado.

## Se você quiser mudar o plano

Edite o contrato da fase antes que ela rode, ou fale comigo. Fases já
concluídas não voltam atrás. Se algo precisa mudar depois, vira uma fase nova
no fim da fila.
