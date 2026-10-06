# Decisões tomadas durante a construção

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê.

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 00 — decisões da montagem do plano

As decisões do usuário estão no design §11. Estas são as técnicas, tomadas ao
detalhar as fases, sem pergunta. Todas já estão refletidas no `design.md`.

**Toda regra com borda difícil mora na API.**
O `CLAUDE.md` só permite Vitest na API e Playwright E2E no app. Um teste E2E
não consegue cobrir as bordas da repetição (dia 31, 29/02, escopos) nem fazer
o teste de referência aleatório da produtividade. Por isso a expansão, os
escopos, a produtividade e o desfazer ficam na API. O app só mostra e pede
(design §8.1).

**"Hoje" vem do navegador, como parâmetro.**
Com isso a API vira função pura dos dados, sem relógio, fácil de testar. E o
Playwright controla "hoje" só fixando o relógio do navegador (`page.clock`),
sem mexer no relógio da API. Uma regra do Semgrep reprova `new Date()` sem
argumento e `Date.now()` em `api/src/modulos/**`, exceto no módulo do relógio
que carimba instantes.

**Data civil como string de ponta a ponta.**
`AAAA-MM-DD` no JSON, na query e no SQL, com parser de `date` no `pg`.
`Date` do JS para data civil é a fonte clássica do bug do "um dia a menos" em
UTC−3.

**A regra é gravada como RRULE e viaja estruturada.**
RRULE é padrão, legível no banco e o formato que o Google usa, o que facilita
a importação do backlog. Na fronteira HTTP vai um objeto estruturado, que o
zod valida e o formulário de Personalizar monta sem parsear texto. O motor é
próprio, sem biblioteca: o subconjunto do Google é pequeno, e o teste de
referência protege. A fase 01 mede o custo.

**A data inicial se ajusta à regra.**
O RFC 5545 deixa indefinido o caso de a data de início não casar com a regra.
Para não herdar essa ambiguidade, ao salvar, a data passa a ser a primeira
data que casa (design §3).

**"Esta e as seguintes" preserva as conclusões.**
O Google descarta as mudanças individuais das ocorrências seguintes. Aqui,
editar uma tarefa diária a partir de uma data passada apagaria o histórico da
produtividade. As conclusões e as exclusões passam para a série nova (design
§3.1).

**Percentual arredondado para baixo.**
Para que 100% só apareça com tudo o que conta concluído. Com arredondamento
normal, 99,6% viraria 100% com uma tarefa pendente.

**Desfazer por diário de imagens anteriores.**
Cada alteração grava, na mesma transação, como estavam as linhas que tocou.
Um mecanismo só cobre todas as operações, inclusive a divisão de série do
"esta e as seguintes", em que desfazer por operação inversa seria frágil. Só a
última alteração do usuário pode ser desfeita.

**Schema por migrações numeradas.**
O banco de desenvolvimento passa a ter as suas tarefas reais assim que você
começa a usar a agenda. Daí em diante, recriar o schema não é opção. Cada
fase que mexe no schema acrescenta uma migração, e o subcoordenador a aplica
no banco de desenvolvimento depois do commit.

**Portas de teste separadas (4001 e 4173).**
Para os testes rodarem com o seu `pnpm dev` aberto (4000 e 5173). O template
vinha com a API de teste na 4000.

**Sem marca do Google.**
O layout e o comportamento são copiados. O logo, o nome e a fonte
proprietária (Google Sans) não. A fonte é Roboto, de licença aberta.

**Prints do app fora do git.**
Os prints que as fases geram (`app/prints/`) são evidência de trabalho, não
produto. O revisor os gera de novo para comparar. Não há regressão por pixel:
cada fase de tela muda de propósito o que a anterior desenhou, e manter
snapshots obrigaria a "consertar o teste mudando o teste".

**Sem checkpoints humanos, com duas paradas previstas.**
Pedido do usuário, como no Nudge. As únicas paradas previstas são os
pré-requisitos antes da fase 00 e os prints antes do bloco B. Nada aqui
precisa de terminal elevado, então não há fases 🔑.

**Commit por fase na `main`, com push.**
Pedido do usuário. O remote é `origin`
(`github.com/Ronald-Martins-Cruz/agenda-produtiva`).

---

## Fase 00 — Fundação

**O hash das migrações ignora o fim de linha.**
Nesta máquina o git tem `core.autocrlf=true` e o repositório não tem
`.gitattributes`, então um clone, `git restore` ou checkout reescreve as
migrações em CRLF. O migrador calcula o sha256 sobre o texto sem BOM e com
CRLF trocado por LF (e executa esse mesmo texto). Um arquivo em LF tem o
mesmo hash de antes. Sem isso, o `pnpm db:migrar` do banco real passaria a
reprovar uma migração intacta. Achado do revisor; o migrador ganhou spec
Vitest (`api/spec/scripts/migrar.spec.ts`) contra o banco de testes, num
schema isolado.

**`date[]` também volta como string.**
Além do OID 1082 (`date`), o pool registra o parser do OID 1182 (`date[]`),
que devolve `(string | null)[]` em `AAAA-MM-DD`. Sem ele, um `array_agg` de
datas voltaria como `Date[]`, contra o design §8.2. O parser é do `Pool`
(opção `types`), não global: o seed e o migrador usam `Client` próprio e não
o recebem.

**`constantes.ts` fora do `no-unused-modules`.**
`api/src/config/constantes.ts` entrou no `ignoreExports` do ESLint, porque
o arquivo tem constantes que nenhum módulo importa ainda (e algumas, de
tela, que a API nunca importará). Consequência: uma constante sem uso nesse
arquivo não é apontada pela análise estática.
