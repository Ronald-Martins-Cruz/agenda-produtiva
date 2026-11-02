# Como este plano funciona

A Agenda é construída por agentes, fase a fase, com até três fases ao mesmo
tempo quando uma não depende da outra. Você não orquestra nada: diz
**"continue com o plano"** (ou `/continuar`) e o coordenador segue sozinho.

```
você: "continue com o plano"
   │
   ▼
COORDENADOR  (a sessão principal — o Claude com quem você fala)
   │  lê ESTADO.md: o que está pronto para começar, o que está rodando,
   │  quais vagas estão livres; confere o que depende de você
   │
   ├─▶ para cada fase pronta (dependências ✅) e vaga livre, até três:
   │      prepara a vaga e spawna, em segundo plano, um SUBCOORDENADOR
   │         │
   │         ├─▶ CONSTRUTOR  ── implementa a fase com TDD, roda os
   │         │                  testes, escreve o handoff
   │         ├─▶ REVISOR     ── lê o diff com contexto limpo e caça bug
   │         ├─◀ se o revisor achou algo grave: devolve ao construtor
   │         ├─ roda análise estática + testes e commita no branch da fase
   │         └─ devolve um relatório curto
   │
   ├─ quando um subcoordenador volta, INTEGRA a fase, uma por vez:
   │  rebase sobre a main, verificação, main avança, push, migração do
   │  banco de desenvolvimento, ESTADO.md
   │
   └─ a integração libera a vaga e pode deixar outras fases prontas: lança
      essas e espera a próxima. Para quando o plano acaba, falta algo seu
      (um pré-requisito) ou nada mais pode andar por causa de uma fase
      travada — aí te conta em poucas linhas onde parou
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

## Por que subcoordenadores

Conduzir uma fase também gasta contexto: ler o relatório do construtor e o do
revisor, decidir, devolver, revalidar. Se o coordenador fizesse isso nas 18
fases, o contexto dele cresceria com cada uma.

Então cada fase tem o seu **subcoordenador**, que absorve esse vai e volta e
devolve só um relatório curto. O coordenador escolhe o que pode rodar,
integra o que volta e segue.

## Fases em paralelo

Uma fase começa assim que **todas as fases de que ela depende estão
integradas na `main`**, sem esperar as outras. As dependências estão na
coluna "Depende de" do `ESTADO.md` e no cabeçalho de cada contrato. Elas
seguem o que a fase usa: se o contrato manda ler o handoff da 04, a 04 é
dependência.

Com isso, a API e a tela andam juntas. Enquanto a 02 e a 03 constroem as
tarefas e o motor de repetição, a 08 monta a casca do app. Depois da 04, a
05, a 06 e a 09 rodam lado a lado. Depois da 12, a 13 roda ao lado da 14 e
da 15. O caminho mais longo é 01b → 03 → 04 → 09 → 10 → 11 → 12 → 14 → 15 →
16: dez fases em fila, em vez das dezesseis que faltavam.

São no máximo **três fases ao mesmo tempo**. O grafo quase nunca deixa mais
de três prontas, e cada uma a mais é outra suíte E2E disputando a máquina.

### Vagas: o que é compartilhado e como cada fase fica isolada

Duas fases no mesmo diretório não funcionariam: a verificação de uma pegaria
o código pela metade da outra, e as suítes de testes brigariam pelo mesmo
banco e pelas mesmas portas. Então cada fase roda numa **vaga**:

| Recurso | Como fica separado |
|---|---|
| Código e git | Uma worktree do git por vaga, fora do repositório (`../agenda-vagas/N`), com o branch `fase/NN-nome` |
| Banco de testes | Um por vaga (`agenda_teste_N`), no `api/.env.test` da vaga |
| Portas de teste | Um par por vaga (API e app), no mesmo `api/.env.test` |
| `main`, push, `ESTADO.md` e banco de desenvolvimento | Só o coordenador mexe, na worktree principal |

A vaga não tem `api/.env.development`. Por isso nada que rode dentro dela
alcança o seu banco de uso real: `pnpm db:migrar` e `pnpm dev` falham lá,
de propósito.

As vagas estão na tabela **Vagas** do `ESTADO.md`. Quem as tornou possíveis
foi a fase 01b, porque as portas do E2E eram fixas no código; até ela, as
fases da v1 rodaram uma por vez, na worktree principal. As vagas são
removidas no fim de cada versão e montadas de novo no começo da próxima.

### Integrar: uma fase por vez

A fase pronta é um commit no branch dela, na vaga. O coordenador a leva para
a `main`, uma fase por vez:

1. põe o branch em cima da `main` atual (`git rebase main`), porque outra
   fase pode ter sido integrada nesse meio-tempo;
2. se o rebase mudou o código (a `main` andou depois que a fase começou),
   roda a verificação da fase na vaga, sobre o resultado; se não mudou, vale
   a que o construtor rodou no fim da fase;
3. avança a `main` até o commit da fase (`git merge --ff-only`), dá push e
   aplica as migrações novas no banco de desenvolvimento;
4. fecha a fase no `ESTADO.md` e libera a vaga.

Assim a `main` só recebe código que passou na verificação já em cima dela,
e o histórico continua com um commit por fase, em fila.

A verificação de cada fase são os quatro comandos baratos (`check:static`,
os testes da API, `typecheck` e `lint`) e os specs de E2E da mudança: os que
a fase criou ou alterou, os que usam um page object que ela mudou e os da
tela ou do fluxo que ela mexeu (`CLAUDE.md`, "Verificação"). Roda quem mexeu
no código por último. Quem vem depois confia no relatório, e o coordenador
só roda de novo quando o rebase trouxe código novo.

A suíte completa de E2E roda uma vez por versão, na fase de entrega, e nas
fases que mudam a massa compartilhada que outros specs veem ou o setup do
E2E. Nesses casos, roda depois da revisão, sobre o código final: pelo
construtor, se ele voltou para corrigir o que o revisor apontou, ou pelo
subcoordenador, se não voltou. Até a v3 ela rodava em toda fase. Da fase 00
à 45, isso somou mais de 16 horas de suíte, e nenhuma rodada pegou
regressão. As falhas foram de infraestrutura, e os bugs foram achados pelo
revisor (avaliação de 30/10/2026). O `test:e2e` repete uma vez o teste que
falhou (`flaky` no relatório), e isso se registra em vez de virar rodada
nova.

Conflito no rebase volta para o subcoordenador da fase, que tem o contexto
para resolvê-lo. Os arquivos que mais colidem são os que várias fases tocam:
`api/docs/openapi.yaml`, `registrarRotas.ts`, `Instanciador.ts`, a massa de
`api/sql/teste/`, os page objects do E2E, os `pnpm-lock.yaml` e o
`decisoes.md`. O número de cada migração nova já vem do contrato, para duas
fases simultâneas não escolherem o mesmo.

## Os arquivos

Cada versão tem o seu plano numa pasta, `docs/plano/vN/`, e o `CLAUDE.md` diz
qual é a atual. Um arquivo, depois de criado, não muda de pasta: quando a
versão acaba, a pasta fica como registro. A numeração das fases continua de
uma versão para a outra (a v1 foi de 00 a 16, a v1.1 de 17 a 19, a v2 de 20
a 32, a v2.1 de 33 a 37, a v3 de 38 a 45, a v3.1 de 46 a 52, e a v3.2 vai de
53 a 61), então "handoff 05" só
existe num lugar.

| Arquivo, em `docs/plano/vN/` | Para quê | Quem escreve |
|---|---|---|
| `escopo.md` | O que a versão pede e por quê. A v1 não tem: o pedido dela foi o próprio `design.md`, guardado na tag `v1.0`. | o usuário, com quem montar o plano |
| `ESTADO.md` | Onde o plano da versão está agora: fases, dependências, vagas, pendências. Ponto de entrada de toda sessão. | só o coordenador, na worktree principal |
| `fases/NN-nome.md` | Contrato de uma fase: objetivo, dependências, o que ler, o que escrever, critério de aceite. | fixo (muda por decisão sua, ou quando uma fase anterior prova que ele está errado) |
| `handoffs/NN-nome.md` | O que a fase realmente fez, o que ficou pendente, o que a próxima precisa saber. | construtor |
| `decisoes.md` | Decisões tomadas durante a construção que o design não previa. | subcoordenador, no commit da fase |

Uma versão termina com as vagas removidas e uma tag na `main`: o nome da
pasta, com `.0` quando ele não tem ponto (`v1.0`, `v1.1`, `v2.0`). As
pendências da versão anterior que ainda valem são copiadas para o
`ESTADO.md` da nova quando o plano dela é montado.

## O que depende de você

Só os pré-requisitos listados no topo do `ESTADO.md`, antes da primeira fase
da versão (na v1, os bancos e os `.env`). O coordenador os confere e para,
avisando, se faltarem.
Os bancos de teste das vagas ele mesmo cria, porque são descartáveis.

## Sem checkpoints humanos

Nenhuma fase pede para você testar, aprovar ou avaliar. O comportamento é
verificado por teste automático: Vitest na API e Playwright no app. O visual
não é conferido por print: a tela segue o Google Agenda de forma geral, sem
exigir fidelidade de pixel.

O preço: ninguém olha o app com olho humano durante a construção. Se algo
visual incomodar no uso, vira fase nova no fim da fila.

## O banco de desenvolvimento é seu

O `pnpm dev` usa o banco de desenvolvimento, e é nele que ficam as suas
tarefas de verdade. Os agentes **só** rodam `pnpm db:migrar` nele, e só o
coordenador, depois de integrar uma fase, para que o schema acompanhe o
código da `main`. Testes, seed e qualquer SQL destrutivo rodam apenas nos
bancos de teste. As portas de teste (4001 e 4173 na worktree principal, e um
par por vaga) são diferentes das de desenvolvimento (4711 e 4710), então
você pode usar a agenda enquanto o plano roda.

## Se o contexto de um construtor estourar

O construtor é instruído a parar quando perceber que está acabando o
contexto. Ele deixa a análise estática e os testes passando, escreve o
handoff com o estado parcial, marca a fase como `parcial` e devolve. O
subcoordenador spawna uma continuação com contexto limpo. Nada se perde,
porque o estado real está no disco e no git.

## Se uma fase descobrir que o plano estava errado

A fase 01 existe para isso: valida os pontos técnicos incertos (arrastar e
soltar no Playwright, relógio fixo, custo da expansão) antes do
código de produto. Se um experimento falhar, o subcoordenador ajusta os
contratos das fases afetadas e o `design.md`, e registra em `decisoes.md`,
sem esperar você. O mesmo vale para qualquer fase que prove que um contrato
futuro está errado.

Como uma fase só começa depois que as dependências dela foram integradas, a
correção chega antes de ela começar. Se a fase do contrato errado já estiver
rodando noutra vaga, o subcoordenador não emenda: avisa o coordenador, que
repassa ao subcoordenador dela.

## Se você quiser mudar o plano

Edite o contrato da fase antes que ela rode, ou fale comigo. Fases já
concluídas não voltam atrás. Se algo precisa mudar depois, vira uma fase nova
no fim da fila, com as dependências dela.
