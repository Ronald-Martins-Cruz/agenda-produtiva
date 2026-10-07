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
fase que mexe no schema acrescenta uma migração, e o coordenador a aplica no
banco de desenvolvimento ao integrar a fase na `main`. *(Corrigido na fase
07: com as vagas, o subcoordenador não alcança esse banco.)*

**Portas de teste separadas (4001 e 4173).**
Para os testes rodarem com o seu `pnpm dev` aberto (4000 e 5173). O template
vinha com a API de teste na 4000.

**Sem marca do Google.**
O layout e o comportamento são copiados. O logo, o nome e a fonte
proprietária (Google Sans) não. A fonte é Roboto, de licença aberta.

**Prints do app fora do git.**
Os PNG do projeto `prints` (`app/prints/`) são descartáveis, não produto. Não
há regressão por pixel: cada fase de tela muda de propósito o que a anterior
desenhou, e manter snapshots obrigaria a "consertar o teste mudando o teste".
*(Revista durante a fase 01: nenhuma fase gera nem compara prints; ver lá.)*

**Sem checkpoints humanos, com uma parada prevista.**
Pedido do usuário, como no Nudge. A única parada prevista são os
pré-requisitos antes da fase 00. Nada aqui precisa de terminal elevado, então
não há fases 🔑. *(Revista durante a fase 01: havia uma segunda parada, para
os prints antes do bloco B, que saiu.)*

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

---

## Fase 01 — Riscos técnicos

**Sem prints de referência nem comparação visual.** *(Pedido do usuário, em
06/10/2026, com a fase em andamento.)*
A agenda deve lembrar o Google Agenda em layout, cores e comportamento, mas
não precisa ficar igual, e comparar prints custava caro para pouco ganho.
Saíram do plano: os prints de `docs/referencias/` (e a parada antes do bloco
B), a comparação nas fases 08 a 16, a conferência visual final da 16, o
revisor olhando prints e o procedimento C do handoff 01 (o `pixel.mjs` fica
em `spikes/prints/` só como registro). O que o procedimento tinha de teste de
verdade continua: a fase 08 prova por E2E que cada tema chega à página. O
projeto `pnpm prints` continua no repositório, mas nenhuma fase depende dele.
Atualizados: design §2, §3, §6, §10 e §11 (decisão 12), os contratos 01 e 08
a 16, os três agentes, o protocolo do coordenador, `ESTADO.md` e o README do
plano.

**Fases em paralelo, pela dependência.** *(Pedido do usuário, em 06/10/2026,
com a fase 01 em andamento.)*
Uma fase passa a começar assim que as fases de que depende estão integradas
na `main`, com até três ao mesmo tempo. Os blocos saíram: eram a unidade de
execução sequencial ("um bloco por vez"), e com eles a tela só começaria
depois da API inteira. O caminho mais longo cai de dezesseis fases em fila
para dez.
- **Isolamento por vaga.** Cada fase roda numa worktree do git fora do
  repositório, com branch `fase/NN-nome` e banco de testes e portas próprios
  no `api/.env.test` dela, sem `api/.env.development`. Sem isso, a
  verificação de uma fase pegaria o código pela metade da outra, e as suítes
  brigariam pelo banco e pelas portas.
- **Fase nova 01b.** As portas do E2E eram fixas no `playwright.config.ts`.
  A 01b as tira do `api/.env.test`, cria o `pnpm db:recriar:teste` e prova
  duas vagas testando ao mesmo tempo. Até ela, as fases rodam uma por vez.
- **Integração só pelo coordenador, uma fase por vez:** rebase sobre a
  `main`, verificação na vaga, `merge --ff-only`, push, migração do banco de
  desenvolvimento. O `ESTADO.md` passa a ser só dele, e entra no commit da
  fase por `amend`, para continuar havendo um commit por fase.
- **Dependências revistas pelo que cada fase usa, não pela ordem dos
  blocos:** a 03 depende da 01 (lê a seção D do handoff), a 08 só da 01 (a
  sessão vem do template), a 09 também da 04 (forma da ocorrência e massa), a
  12 também da 07 (o `alteracaoId`), a 14 da 12 e não da 13, e a 16 da 13 e
  da 15.

Atualizados: `CLAUDE.md` (plano, restrições 1 e 5, verificação, git), design
§8.5 e §8.6, os contratos 03, 06, 08, 09, 12, 14 e 16, o contrato novo 01b,
os três agentes, o protocolo do coordenador, `ESTADO.md` e o README do plano.

**Arraste com Pointer Events próprios, sem biblioteca.** *(Veredito A do
handoff 01.)*
O dnd-kit passou os mesmos testes, mas custa 13,9 kB gzip, e o `delta` dele
soma a rolagem da grade: a hora saía 7 h errada, e corrigir exigia rastrear o
ponteiro por conta própria. O que ele dá de graça (teclado, `aria-live`) o
design não pede. Limiar de clique × arraste de 5 px, medido (4 px é clique, 6
px é arraste), que vira a constante `LIMIAR_ARRASTE_PX` no design §9, só no
app. O contrato 14 deixa de ser dono do `app/package.json`.

**Hora de destino pelo topo do fantasma, com encaixe absoluto.** *(Decidido
pelo subcoordenador, depois da revisão da fase 01.)*
A fórmula do spike era relativa (`original + round(ΔY / passo) × 15`) e só
foi testada com horas alinhadas e sem rolagem. O revisor mostrou que ela erra
se a grade rolar durante o arraste e que leva 10:07 a 11:07. Vale o trecho de
15 min sob o topo do bloco arrastado, medido no `pointerup` contra a coluna de
destino: resiste à rolagem e põe a tarefa fora da grade nela (10:07 cai em
10:00 ou 10:15), como o Google faz. Soltar no mesmo dia e na mesma hora não
chama a API. Atualizados: design §5.8 e contrato 14.

**Relógio dos specs: `install` + `pauseAt` antes do `goto`, base terça,
06/10/2026, 10:00 (−03:00).** *(Veredito B do handoff 01.)*
`setFixedTime` não anda timer; `install` depois do `goto` não alcança o
"hoje" já calculado; `install` sem pausa não prova o "não antes" dos 8 s. A
consequência vale para todas as fases de tela: com o relógio pausado, timer
nenhum anda sem `runFor`, nem o das bibliotecas. O clique fora dos popovers do
Radix só fecha depois de um `runFor(1)` (achado da revisão). A fase 08 cria o
`fixarRelogio` e põe o viewport 1440 × 900 no projeto `chromium` (o `Desktop
Chrome` dá 1280 × 720, e o spike e o contrato 10 contam com 1440 × 900).
Emendados: contratos 08, 09, 10, 11, 12 e 16.

**`PERIODO_MAXIMO_DIAS` fica em 3660, com o motor sobre dias inteiros.**
*(Veredito D do handoff 01.)*
300 séries em 3660 dias: de 28 a 79 ms com o laço sobre inteiros, de 1,5 a
5,3 s com strings e `DataCivil` a cada dia. A aritmética de dia inteiro fica
dentro do `DataCivil`, que a fase 03 passa a poder estender, para que o `Date`
continue só nele. O teste de custo da 03 usa ~300 regras misturadas, porque
com uma regra só a versão lenta também passa (achado da revisão). A 06 mede o
handler com o banco, abaixo de 300 ms, e não serializa a lista. Emendados:
contratos 03 e 06; design §9.

**`GET /ocorrencias` continua aceitando até `PERIODO_MAXIMO_DIAS`.**
*(Decidido pelo subcoordenador, depois da revisão da fase 01.)*
Com 300 séries, a lista de 3660 dias tem 16 MB de JSON. Não ganha limite
menor: o app só pede a janela da visão (até 42 dias), o uso é de uma pessoa,
nesta máquina, e um segundo limite seria mais uma constante para manter. O
contrato 04 não muda.

**Hooks do React começam com `use`.** *(Achado do construtor da fase 01.)*
A regra `react-hooks/rules-of-hooks` do lint só reconhece um hook pelo
prefixo `use`, e `usarContexto` reprovou. Hooks levam `use` e o resto em
português (`useContextoPonteiro`). É a exceção à regra de identificadores em
português do `CLAUDE.md`.

---

## Fase 01b — Vagas

**O `db:recriar:teste` compara o `DB_NAME` também com o `.env.development`
da worktree principal.** *(Decidido pelo subcoordenador, depois da revisão
da fase 01b.)*
O contrato só pedia a comparação com o `api/.env.development` da própria
cópia, que nas vagas não existe. Só que o usuário do `.env.test` é
superusuário no mesmo servidor do banco de desenvolvimento, e o `drop` usa
`with (force)`. Um `DB_NAME` errado no `.env.test` de uma vaga apagaria os
dados reais, justamente onde o script mais roda. O script acha a principal
por `git rev-parse --git-common-dir` (o pai desse diretório) e compara com o
`api/.env.development` de lá também. Se o git falhar ou o arquivo não
existir, essa comparação é pulada.

**"Cita o identificador" quer dizer citar no SQL.** *(Mesma revisão.)*
O `drop` e o `create` usam `escapeIdentifier`, além da guarda
`[a-z0-9_]`. Sem isso, um nome válido pela guarda que começa com dígito, ou
que é palavra reservada, dava erro de sintaxe.

**A prova de duas vagas rodou num caminho curto, não no scratchpad.**
*(Achado do construtor da fase 01b.)*
O scratchpad tem uns 190 caracteres de base, e o Windows (sem
`LongPathsEnabled`) não alcança os módulos mais fundos do `node_modules` ali.
A prova rodou em `%TEMP%\vp`. A base das vagas reais (`../agenda-vagas/N`,
uns 79 caracteres) deixa o binário nativo mais fundo em ~226, abaixo de 260,
então dispensa o `core.longpaths`. Como a receita não rodou no caminho real,
os cinco comandos rodam na primeira vaga antes de ela receber uma fase.

---

## Fase 02 — Tarefas avulsas na API

**Validação de entrada responde 422 nas rotas da agenda.** *(Construtor da
fase 02, aceito na revisão.)*
O contrato pedia 422 para os casos inválidos, e a skill da API dizia 400.
`parsearEntrada` ganhou um 3º parâmetro opcional `status` (400 por padrão),
para que usuário e autenticação continuem em 400 sem mudança. Tarefas usam
422, e a produtividade (fase 06) também, por emenda. A skill da API foi
atualizada para dizer isso. Um `id` de rota inválido também dá 422, não 404.

**Formas das respostas.** *(Construtor da fase 02, aceito na revisão.)*
As rotas que alteram devolvem `{ tarefa, alteracaoId: null }`; o
`GET /tarefas/:id`, `{ tarefa }`; o `GET /ocorrencias`, um array puro; os
erros, `{ codigo, errors: string[] }`. O detalhe está no handoff 02.

**`DELETE` responde 204 até a fase 07, que o troca por 200 com
`{ alteracaoId }`.** *(Decidido pelo subcoordenador da fase 02.)*
O contrato da 02 mandava 204, e o design §8.4 diz que toda rota que altera
responde com o `alteracaoId`. Nada consome a exclusão antes da 07 (as fases
12 e 15 dependem dela), então o 204 fica como estado intermediário. O
contrato da 07 foi emendado para dizer isso com todas as letras.

**A ordem das ocorrências sai de um lugar só, em memória, a partir da fase
04.** *(Decidido pelo subcoordenador da fase 02, a partir da revisão.)*
Na 02, o `order by data, hora nulls first, titulo, id` do SQL dá a ordem, e
a do título depende da colação do banco (o de testes usa
`English_United States.1252`, que ordena por idioma; o `<` do JS não). A
fase 04 junta séries expandidas em memória, então ordena a lista inteira
com um comparador só: `data`, `hora` (nula primeiro), `titulo` por
`Intl.Collator('pt-BR')`, `tarefaId` e `dataOriginal` (nula primeiro).
Contrato da 04 emendado.

**O módulo `relogio` nasceu na fase 02.** *(Construtor da fase 02.)*
O contrato pressupunha o módulo, mas ele não existia. Fica em
`api/src/modulos/relogio/` (`Relogio`, `GestorRelogio`), ligado no
`Instanciador` (`getRelogio()`), e é a única exceção da regra do Semgrep.
Quem precisar do instante atual o injeta; ninguém o recria.

**O Semgrep escaneia também os arquivos novos.** *(Revisão da fase 02.)*
A saída diz "files tracked by git", mas o scan inclui os arquivos não
rastreados que não estão ignorados. O `check:static` antes do commit vale
para os arquivos novos da fase.

---

## Fase 03 — Motor de repetição

**`paraRrule(repeticao, inicio)`, com o início.** *(Construtor da fase 03,
aceito na revisão.)*
O contrato dizia `paraRrule(repeticao)`. A estrutura do design §8.3 não
guarda o dia do mês da mensal `diaDoMes` nem o dia da semana da mensal
ordinal: eles vêm do início, como o dia e o mês da anual. Sem o início, não
dá para escrever o `BYMONTHDAY` nem o `BYDAY` mensal. O `deRrule` confere só
a faixa desses dois valores e não os guarda. A consequência para as fases 04
e 05: toda mudança da `data` de uma série regrava a `regra`. Se não
regravar, o motor continua certo, mas o texto gravado mente para quem o lê
de fora (importar ou exportar). Contratos 04 e 05 emendados.

**`normalizarInicio` ignora o término.** *(Construtor da fase 03, aceito na
revisão.)*
Ele devolve a primeira data ≥ a pedida que casa com a regra, sem olhar o
`em`. Quem salva confere se sobrou alguma ocorrência: segunda e quarta até
06/10, salva na terça 06/10, vai para 07/10 e fica vazia. O contrato 04 foi
emendado para responder 422 nesse caso.

**`deslocar` segue o contrato, e por isso nem sempre é deslocamento
exato.** *(Construtor e revisor da fase 03.)*
Os dias da semana andam mod 7, a mensal e a anual tiram o dia do novo
início, como o contrato manda. Só a diária, a semanal de intervalo 1 e a
semanal de intervalo maior que não cruza o sábado ficam exatas. Nas outras,
a regra nova perde ou ganha datas em relação à original mais *d* (exemplos
medidos no handoff 03). O design §3.1 já cobre isso: as conclusões e
exclusões ficam só onde a data correspondente existe. O contrato 05 foi
emendado para dizer isso e para compor `restanteApos` com `deslocar` no
"esta e as seguintes" com deslocamento.

**Memo de conversões no `DataCivil`.** *(Construtor da fase 03, aceito na
revisão.)*
`dataDoDiaAbsoluto` guarda as strings que já montou num `Map` de módulo, com
teto de 100 mil entradas. É o único estado de módulo do `DataCivil`, e é
determinístico. A conversão para string era 85% do custo da expansão: com o
memo, 300 séries em 3660 dias levam de 12 a 23 ms; sem ele, cerca de 103 ms.

**`esquemaRepeticao` exportado.** *(Decidido pelo subcoordenador da fase 03,
a partir da revisão.)*
A skill de arquitetura da API pede os schemas encapsulados no validador. O
`esquemaRepeticao` sai exportado para que a fase 04 o componha no schema da
tarefa (`repeticao: esquemaRepeticao.nullable()`), sem duplicar as regras.
O `deRrule` também o usa.

---

## Fase 04 — Repetidas: criar, listar, concluir, excluir

**Série sem ocorrência visível é apagada.** *(Decidido pelo subcoordenador
da fase 04, a partir da revisão.)*
O revisor achou a série "zumbi": diária `COUNT=5`, excluir "esta" na 1ª e
depois "seguintes" na 2ª deixa a série só com a 1ª, excluída. Ela some da
tela, mas a linha fica para sempre, e nem "todas" a apaga, porque toda
exclusão exige uma `dataOriginal` visível (404 senão). O mesmo vale para
"esta" em todas as ocorrências de uma série finita. Regra: toda operação
que deixa uma série sem nenhuma ocorrência não excluída a apaga, na mesma
transação. A movida e a editada contam como visíveis. A série infinita
nunca fica vazia; na finita, a verificação para na primeira ocorrência não
excluída, sem expandir até o término. Atualizados: design §3.1 e, por
emenda, os contratos 05 (a série original truncada pelo "seguintes" e um
invariante novo) e 07 (desfazer a exclusão que apagou a série).

**`PATCH` numa repetida responde 422 até a fase 05.** *(Construtor da fase
04, aceito na revisão.)*
Sem isso, o caminho da avulsa mudaria a `data` da série sem normalizar, sem
regravar a `regra` e sem mexer nas exceções. A fase 05 troca o 422 pelo
escopo.

**`dataOriginal` em toda exclusão e conclusão de repetida, inclusive
"todas".** *(Construtor da fase 04, aceito na revisão.)*
Como o design §8.4 diz. Ela precisa ser uma ocorrência da série, e não
excluída, senão 404 `Ocorrencia nao encontrada`. Excluir "esta" de novo, ou
concluir uma excluída, dá 404.

**A conclusão de uma ocorrência responde com a série.** *(Construtor da fase
04.)*
`PUT /tarefas/:id/conclusao` numa repetida devolve `{ tarefa: <a série>,
alteracaoId }`, com `concluida: false`. O estado da ocorrência só sai em
`GET /ocorrencias`: o app recarrega depois de concluir, como já faz depois
de toda alteração (contratos 09 e 12). Desmarcar apaga a linha de
`ocorrencia` que ficou igual à série.

**A RRULE é escrita pelo repositório.** *(Construtor da fase 04.)*
`criar` e `atualizar` gravam sempre `regra = paraRrule(repeticao, data)`,
e o gestor só fala a `Repeticao` estruturada. Assim nenhuma escrita grava a
`data` de uma série sem regravar a `regra` (emenda da fase 03).

**Defesas na listagem e no início.** *(Construtor da fase 04.)*
Uma linha de `ocorrencia` órfã (data original que não é da série) é
ignorada em `GET /ocorrencias`, até a fase 05 garantir a invariante. Um
início que o `normalizarInicio` levaria além de 9999-12-31 responde 422,
com a mesma mensagem da série sem ocorrência, em vez de 500.

---

## Fase 05 — Repetidas: editar e mover com escopo

**A edição que deixaria a série sem ocorrência visível é recusada.**
*(Construtor da fase 05, aceito pelo subcoordenador e pelo revisor.)*
O design §3.1 dizia que toda operação que deixa a série sem ocorrência
visível a apaga. Para a série que **continua** depois de uma edição (a de
"Todas", ou a nova de "Esta e as seguintes"), a API responde 422
`repeticao: a serie ficaria sem nenhuma ocorrencia visivel` e não escreve
nada: editar não faz a tarefa sumir, e quem quer apagar exclui. Só acontece
com uma repetição nova finita cujas datas são todas exclusões migradas. A
série **original** truncada pelo "seguintes" continua sendo apagada (emenda
da 04). Design §3.1 atualizado.

**O deslocamento *d* é `data − dataOriginal`.** *(Construtor da fase 05.)*
A `data` do corpo é a nova data da ocorrência `dataOriginal`, mesmo que ela
já tenha sido movida com "esta" (as edições individuais são descartadas em
"seguintes" e "todas", então medir a partir da data mostrada faria a
ocorrência cair noutro dia). Consequência para o app: mandar `data` só
quando o usuário muda a data. Uma `repeticao` igual à da série conta como
não enviada ("esta" não dá 422, "seguintes" usa o `restanteApos`, "todas" o
`deslocar`), para um formulário que reenvia tudo não quebrar. Contratos 13 e
14 emendados.

**Com "Todas", a ocorrência movida nem sempre fica na data pedida.**
*(Revisor da fase 05; decisão da fase 03 confirmada.)*
A regra anda por `deslocar` a partir do **início** da série. Quando ele não
é exato (mensal, anual, semanal a cada *N* semanas que cruza o sábado) e a
ocorrência movida não é a primeira, ela pode não ficar no destino: mensal no
dia 15, arrastar 15/11 para 05/12 (+20) dá uma regra no dia 4, e a
ocorrência aparece em 04/12. Com repetição nova, o início é normalizado e
pode passar da `data`. O app recarrega depois do `PATCH` e não supõe onde a
ocorrência ficou. Design §3.1 e contrato 14 atualizados.

**"Todas" sem nenhum campo mudado ainda descarta as edições individuais.**
*(Construtor da fase 05.)* Design literal. O app não manda `PATCH` sem
mudança (contrato 13).

**"Esta" sobre uma ocorrência já editada parte da edição anterior.**
*(Construtor da fase 05.)* O contrato dizia "os campos da série mais as
mudanças", o que só vale para a ocorrência ainda sem edição. A linha sempre
fica `editada = true`, mesmo igual à série.

**Repetição nova vale como veio, sem `deslocar`.** *(Construtor da fase
05.)* O início é `normalizarInicio(nova, ·)` sobre a `data` pedida
("seguintes") ou sobre o início + *d* ("todas"), e a migração das exceções
usa o mesmo *d* da ocorrência.

**Migração das exceções.** *(Construtor da fase 05.)*
`migrarExcecoes` (pura) leva só as linhas com exclusão ou conclusão; a
linha só com edição some. Cada uma anda *d* e fica só se a data nova existe
na regra nova, sem supor `deslocar` exato. A conclusão migra com o instante
original, não com o "agora" da edição (vale também para as conversões). Um
deslocamento que leva o início ou o término para fora de 0001..9999 responde
422 `data: a serie sairia das datas suportadas`; uma linha cuja data
migrada cairia fora some.

**Tirar a repetição.** *(Construtor da fase 05.)*
"Todas" + `repeticao: null`: a série vira avulsa (mesmo id) no início + *d*,
concluída se a ocorrência do início estava concluída e não excluída; ela
existe mesmo se essa ocorrência estava excluída ("vira uma avulsa na data de
início", design literal). "Seguintes" + `null`: a avulsa nasce (id novo) em
`dataOriginal + d`, com o instante da conclusão da ocorrência. Nos dois
casos, as conclusões das outras ocorrências somem, porque a avulsa tem uma
data só.

**O teste de invariantes tem arquivo próprio.** *(Construtor da fase 05,
aceito na revisão.)* `GestorTarefa.invariantes.spec.ts`, com massa própria
e o usuário 3 limpo a cada sequência, para a semente reproduzir a
sequência. A skill pede um spec por classe; aqui a reprodutibilidade vale
mais.

---

## Fase 06 — Produtividade na API

**A produtividade soma sem montar a lista, e as regras das exceções moram
num lugar só.** *(Decidido pelo subcoordenador antes da construção; números
do construtor, conferidos na revisão.)*
O contrato pedia que o gestor reusasse o caminho do `GET /ocorrencias` e
chamasse `calcular`/`porDia` sobre a lista. Com 300 séries em 3660 dias
(256 mil ocorrências), montar e ordenar a lista e somar levou de 0,4 a 1,1 s,
acima dos 300 ms da emenda da fase 01. As regras de exceção (excluída,
editada, movida para dentro e para fora, órfã) saíram para uma função
privada `percorrer`, em `api/src/modulos/tarefa/MontagemOcorrencias.ts`, pela
qual passam `montarOcorrencias` (resultado igual, conferido byte a byte na
revisão) e a nova `percorrerPesos`. As ocorrências sem linha de `ocorrencia`
de cada série chegam à soma em bloco (`SomaDoPeriodo`/`SomaPorDia`), e
`calcular`/`porDia` são envoltórios das mesmas somas. Resultado: de 64 a
149 ms pela rota HTTP inteira, sem tocar no motor. **Quem acrescentar uma
regra de exceção na montagem a põe em `percorrer`**, para valer na lista e
na soma. A fase 05 não precisou: ela aplica os escopos na escrita, e a
leitura (`listarDoPeriodo` e a montagem) ficou como estava. A regra "o que conta no período" tem duas cópias
na mesma classe (`SomaDoPeriodo.somar` e `somarVarias`), presas por um teste
de equivalência e pelo teste de referência pela rota.

**Validação da produtividade é o schema de período do `GET /ocorrencias` mais
`hoje`.** *(Construtor da fase 06.)*
`z.intersection(ocorrenciasSchema, { hoje })`, com `ocorrenciasSchema`
exportado de `ValidadorTarefa.ts`. As mensagens do período são as mesmas, e
o erro de `hoje` sai junto com elas, no 422.

**O teste de custo mede a rota HTTP inteira, melhor de 5.** *(Construtor da
fase 06, aceito na revisão.)*
Com outras vagas rodando E2E, os tempos variaram de 3 a 5 vezes entre um
minuto e outro; a folga no caso com 2910 linhas de `ocorrencia` é de ~1,8
vezes. Se reprovar sob carga, rode de novo e registre; não afrouxe o limite.
O construtor viu o mesmo código puro rodar ~3 vezes mais devagar num
processo que montou o `Instanciador` e as rotas, sem achar a causa
(bissecção no handoff 06).

**O % por dia aparece também nas células dos meses vizinhos.** *(Decidido
pelo subcoordenador da fase 06.)*
O design §4.3 diz "em cada célula (Mês)", e o % de um dia não depende do
período. O app pede `/produtividade/dias` com o intervalo da grade e
`/produtividade` com o mês. Contrato 11 emendado.

---

## Fase 07 — Desfazer na API

**O diário guarda a tarefa inteira, lida crua pelo próprio registrador.**
*(Construtor da fase 07, aceito na revisão.)*
O contrato dizia que o registrador "recebe as linhas antes da mudança". Ele
recebe as chaves do que a operação vai tocar e lê as linhas com `to_jsonb`,
na mesma transação, depois da trava. Assim a restauração é exata coluna a
coluna (`criado_em`, microssegundos, a `regra` em texto), sem passar pelas
entidades. Toda operação que pode reescrever ou apagar a tarefa guarda a
tarefa inteira (a linha de `tarefa` e todas as de `ocorrencia`), inclusive a
exclusão "esta", que pode apagar a série. Só concluir, desmarcar e editar
"esta" guardam uma linha de `ocorrencia`. O formato do `antes` foi levado ao
design §8.3.

**Só a última alteração, e a desfeita continua contando.** *(Construtor da
fase 07, aceito na revisão.)*
"Última" é a de maior id do usuário, desfeita ou não. Com A1 e A2, depois de
desfazer A2, A1 responde 409: não há desfazer em vários níveis (design
§5.9). O 409 "já desfeita" vem antes do "não é a última"; inexistente,
podada ou de outro usuário dá 404. O desfazer responde `{ alteracaoId,
desfeitaEm }` e não devolve tarefa: o app recarrega.

**Criar e editar também gravam alteração.** *(Contrato 07; consequência para
a fase 15.)*
O aviso só aparece depois de excluir, mover, concluir e desmarcar (design
§5.9), mas a API grava toda alteração. Depois de criar ou editar, o
`alteracaoId` do aviso aberto deixa de ser o último e o desfazer dele
responderia 409. O contrato 15 foi emendado: criar e editar fecham o aviso
aberto.

**`alteracao.usuario_id` com `on delete cascade`.** *(Construtor da fase
07.)* O diário não segura o usuário: com a restrição padrão, quem já fez
qualquer coisa nunca mais poderia ser excluído. As tarefas continuam
segurando o usuário, como antes.

**`criada_em` e `desfeita_em` vêm do `Relogio` injetado**, não do `now()` do
banco. *(Construtor da fase 07.)* É o padrão desde a fase 02 e deixa os
testes determinísticos. `criada_em` é o mesmo instante do `atualizado_em`
da operação.

**Limites conhecidos do desfazer.** *(Revisor da fase 07; o subcoordenador
decidiu não consertar agora.)*
A restauração apaga e reinsere a linha de `tarefa` com o mesmo id. Uma
operação sobre essa tarefa que chegue **durante** o desfazer, esperando a
trava, responde 404 para uma tarefa que existe (em READ COMMITTED ela não
enxerga a linha reinserida). Usuário único e janela de milissegundos; o
conserto mexeria na restauração genérica. E o `jsonb_populate_recordset`
preenche com `NULL` a coluna que não existia quando a imagem foi gravada:
quem acrescentar coluna `not null` em `tarefa` ou `ocorrencia` precisa
tratar as imagens antigas (ou podar o diário na migração), e quem criar
tabela filha de `tarefa` precisa estender `capturar` e `restaurar`.

---

## Fase 08 — Login e casca

**A rota guardada vai em `?volta=`, e só o 401 de sessão inválida derruba a
sessão.** *(Decisão do construtor.)*
O design §5.1 só diz que o app "retorna à tela em que estava". A rota vai na
query do `/login`, para sobreviver a um reload, e só aceita caminho interno
(começa com `/`, sem `//`, `\` nem `/login`). O 401 em uso é reconhecido pelo
`codigo` `SessaoInvalidaException`, num ponto único (`RequisicaoService`),
porque o login recusado e o `GET /sessao` também respondem 401 e não podem
derrubar nada. Uma rota protegida nova não precisa fazer nada além de passar
pelo `requisicaoService`.

**O E2E permanente do 401 em uso fica para a fase 09.** *(Decidido pelo
subcoordenador, depois da revisão.)*
Nenhuma tela da 08 chama rota protegida. O caminho foi provado com um spec
avulso (chamando `POST /usuarios` pelo serviço do app), visto falhar sem o
aviso e apagado: deixá-lo, importando módulo interno do Vite num spec, seria
pior. O contrato 09 ganhou o cenário como obrigatório, com a receita do
handoff 08.

**A data da URL só vale de 0001-02-01 a 9999-11-30.** *(Decidido pelo
subcoordenador, depois da revisão.)*
O `DataCivil` vai de 0001 a 9999, mas a tela de uma data também usa o mês
anterior e o seguinte (a semana que cruza o mês, as seis semanas do
minicalendário). Com `/dia/1/1/1`, a grade lançava `RangeError` no render e
aparecia a tela de erro do React Router. O primeiro e o último mês do
intervalo ficam de fora (`ehDataExibivel`, em `@/entities/visao`): data fora
da faixa conta como inválida e vai para hoje na mesma visão, e as setas do
minicalendário param ali. O ‹ › do cabeçalho na ponta leva a hoje, em vez de
ficar parado; só acontece em datas absurdas, então ficou assim.

**Duas constantes só do app no design §9.** `SEMANAS_MINIMAS_MES = 5` (a
grade do mês do §5.4) e `SEMANAS_MINICALENDARIO = 6` (o minicalendário tem
sempre seis linhas, para não mudar de altura, como no Google). Atualizado: design §9.

**Animação CSS com o relógio pausado não trava.** *(Medido pelo
construtor; fecha a pendência da fase 01.)*
Os menus do Radix animam (`enter`/`exit`, 0,1 s) e desmontam sozinhos em
~280 ms reais sem `runFor`: a animação CSS não passa pelo relógio falso. O
clique fora continua precisando de `page.clock.runFor(1)`; Esc e escolher um
item fecham sem ele.

**`shadcn add` exige corrigir o import do `cn`.** *(Achado do construtor.)*
O CLI 4.21 ignora o alias `utils` do `components.json`: instala o pacote npm
`cn` e importa dele. Depois de cada `shadcn add`, os imports voltam para
`@/shared/lib/tailwind` e o pacote sai. Os componentes vendorizados podem
precisar de ajuste para o TS estrito (`exactOptionalPropertyTypes`) e para o
`eqeqeq`.

**Emendado:** contrato 09 (cenário do 401 em uso).

---

## Fase 09 — Visões Dia e Semana

**O bloco de tarefa vale 30 min, na altura e na sobreposição.** *(Decisão
do construtor.)*
A tarefa não tem duração, e o Google a mostra num bloco curto. O mesmo
intervalo `[hora, hora + 30 min)` decide o lado a lado: 08:00 e 08:15 dividem
a largura, 08:00 e 08:30 não (encostar não sobrepõe). Atualizados: design
§5.3 e §9 (`MINUTOS_BLOCO_TAREFA`).

**"+N mais" expande a faixa inteira, sem popover.** *(Decisão do
construtor.)*
Como na Semana do Google: a faixa cresce até três linhas; num dia com mais,
mostra duas tarefas e "+N mais" (o texto do Mês, §5.4, e não só "+N"), que
expande a faixa de todos os dias, e um botão na calha a recolhe. A faixa
expandida não tem limite de altura (ver as pendências da fase). Atualizados:
design §5.3 e §9 (`LINHAS_FAIXA_RECOLHIDA`).

**O `recarregar` busca o período visível na hora da chamada.** *(Decidido
pelo subcoordenador, a partir da revisão.)*
Na primeira versão, a função fechava sobre o período do render em que foi
criada. Chamada depois de navegar (o "Desfazer" da fase 15 vive 8 s; a
conclusão da 12 pode terminar depois de um ›), ela abortava a carga da
semana exibida, buscava a antiga e deixava a grade vazia. Agora o período
vem de um ref, e a função é estável: pode ser guardada num callback. Nenhuma
tela chama o `recarregar` ainda, então a correção ficou sem E2E; o contrato
15 ganhou o cenário "desfazer depois de navegar".

**A rolagem inicial roda só ao montar a grade.** *(Decisão do construtor.)*
Navegar entre semanas preserva a rolagem do usuário, como no Google. Trocar
de visão remonta a grade e rola de novo, deixando a hora atual uma hora
abaixo do topo. Atualizados: design §5.3 e §9 (`MINUTOS_ACIMA_NA_ROLAGEM`).

**A linha da hora atual lê o próprio relógio.** *(Decisão do construtor.)*
O `agora()` do `DataCivil` do app (o único `new Date()` dele; `hoje()` passou
a ser `agora().data`) é relido a cada 60 s, e a linha passa para a coluna do
dia seguinte à meia-noite sem esperar um render da rota. O destaque de hoje
no cabeçalho e no minicalendário ainda espera esse render (pendência).

**A tarefa já é `<button>`, sem ação.** *(Decisão do construtor.)*
A fase 12 só liga o clique, sem reestruturar a grade.

**Massa nova em agosto de 2026.** *(Construtor.)*
`api/sql/teste/030-grade-horarios.sql`: ids 30 a 34 do usuário 1, cinco
tarefas pendentes de peso 5 em 11 e 12/08/2026 (a faixa que transborda e os
títulos longos). Nenhum spec da API afirma um valor exato em agosto, e a
sequence não muda. Uma conta exata de produtividade que cubra agosto de 2026
tem de contar com esses 25 pontos pendentes.

## Fase 10 — Visão Mês

**Outubro de 2026 tem 5 semanas, de 27/09 a 31/10.** *(Correção do
contrato, pelo construtor.)*
O contrato dizia "5 semanas (27/09 a 07/11)", mas 27/09 a 07/11 são seis
semanas: outubro de 2026 acaba num sábado. O spec confere 27/09 a 31/10, e os
vizinhos dos dois lados ficam no cenário de agosto de 2026 (6 semanas, 26/07
a 05/09). O contrato 11 repetia o exemplo errado na emenda da fase 06 e foi
corrigido, com uma emenda depois da fase 10.

**No Mês, o provedor carrega a grade; o mês continua sendo o mês.**
*(Decisão do construtor.)*
A rota passa ao `ProvedorOcorrencias` o `periodoDaGrade(data)` (exportado
por `@/features/grade-mensal`), com os dias vizinhos. O `periodoDaVisao`
(fase 08) não mudou e segue devolvendo do dia 1 ao último: é dele que o
minicalendário e a produtividade do mês (fase 11) dependem. Como uma feature
não importa outra, a 11 recebe o intervalo da grade pela rota.

**O N do "+N mais" vem da altura medida da lista.** *(Decisão do
construtor.)*
Cada célula mede a própria lista (a área abaixo do número) com um
`ResizeObserver`. Cabem `floor((altura + 2) / 24)` linhas (linha de 22 px,
espaço de 2 px); se não cabem todas, mostra uma a menos e "+N mais". As
medidas da linha ficam em px, em JS, aplicadas por `style`, para a conta e
a tela não se desencontrarem; são medidas de layout, e não números de
comportamento do §9. Com 1440 × 900 e 5 semanas, a lista tem 122,3 px e
cabem 5 linhas: o 12/10/2026 da massa, com 6 tarefas, mostra "+2 mais".

**O popover do dia cobre a célula e tem Fechar.** *(Decisão do construtor.)*
Como no Google, ele se ancora no topo da célula. Fecha com Esc, com clique
fora e com o botão Fechar; o número do dia, dentro dele, também abre o Dia.
O `popover.tsx` do shadcn entrou em `shared/shadcn`, com o import de volta
para `@/shared/lib/tailwind` e sem o pacote `cn`.

**Lugar para o % do dia (fase 11).** *(Decidido pelo subcoordenador, a
pedido do coordenador.)*
A célula é `relative`, e o esmaecido dos vizinhos é só a cor do número, sem
opacidade nem `pointer-events` na célula. O % entra em `absolute` no canto
da faixa do número, sem mudar a altura da lista nem o N. Ficou escrito no
contrato 11.

**`nomeDaTarefa` duplicada.** *(Construtor.)*
A grade mensal repete o nome acessível da tarefa da fase 09
("título[, hora][, concluída]") numa cópia própria, porque uma feature não
importa outra. Se uma terceira precisar dela, desça-a para
`entities/ocorrencia`.

## Fase 11 — Produtividade na tela

**O `recarregar` continua sendo o ponto único e agora também muda uma
`versao`.** *(Decisão do construtor, conferida na revisão.)*
O `ValorOcorrencias` ganhou `versao: number`. O `recarregar()` da fase 09
manteve a assinatura e o comportamento: é estável, lê o período exibido na
hora da chamada e nunca rejeita. Agora ele também incrementa a `versao`, e a
produtividade (período, dias e calculadora) refaz as chamadas quando ela
muda. A navegação usa uma função interna, `carregar`, que não mexe na
`versao`: a produtividade já recarrega sozinha quando o período muda, e assim
navegar não duplica requisições. **As fases 12 a 15 chamam só
`recarregar()`**, e o % se atualiza junto. Nenhuma tela chama o `recarregar`
ainda, então a ligação foi conferida por um spec descartável; o cenário
"concluir e a produtividade sobe" já está no contrato 12.

**A produtividade é uma entidade, e a ponte com as ocorrências fica na
rota.** *(Decisão do construtor, aceita na revisão.)*
`entities/produtividade` tem o serviço, o `ProvedorProdutividade`, o
`useProdutividade` e o `PercentualDoDia`, porque a casca e a grade mensal
desenham o % do dia e uma feature não importa outra. A feature
`features/produtividade` tem o indicador do cabeçalho e o painel. Como uma
entidade não importa outra, a `versao` passa do `useOcorrencias` ao provedor
pela rota (`routes/agenda/_ProvedorProdutividadeDaRota.tsx`). A `Casca` e a
`GradeMensal` agora exigem o `ProvedorProdutividade` acima delas, e os
READMEs delas dizem isso. A rota passa dois períodos: `periodoDaVisao` para
`/produtividade` (no Mês, do dia 1 ao último) e o mesmo período do
`ProvedorOcorrencias` para `/produtividade/dias` (no Mês, a grade inteira).
O `periodoDaGrade` não precisou descer para `entities/visao`.

**A calculadora aceita a data digitada ou escolhida.** *(Decisão do
construtor; os limites, do subcoordenador, a partir da revisão.)*
"De" e "Até" são um campo de texto dd/mm/aaaa (dia e mês com um ou dois
dígitos) e um botão que abre um seletor no estilo do minicalendário. O texto
deixa o E2E provar o limite de `PERIODO_MAXIMO_DIAS` sem passar 10 anos de
meses. Antes de chamar a API, o app reprova em texto: formato inválido, data
fora do intervalo exibível (01/02/0001 a 30/11/9999, que antes derrubava a
tela ao abrir o seletor), `de > até` e mais de `PERIODO_MAXIMO_DIAS` entre as
datas. A contagem é a da API (a diferença entre as datas: 3660 passa, 3661
não). Atualizado: design §4.3.

**Sem número, nada; na falha, "—".** *(Decisão do construtor.)*
Enquanto a produtividade do período carrega, o indicador e o painel ficam
vazios, porque "—" diria que nada conta, e a barra fica sem
`aria-valuenow`. Na falha, os dois mostram "—", com a dica "Não foi possível
carregar a produtividade", e nenhum dia mostra %. Um número de outro período
nunca aparece: cada carga aborta a anterior, e o estado guarda a chave
`de/ate/hoje` de quem pediu. O aviso geral de falha de carga continua
pendente desde a fase 09.

**O % do dia fica fora do fluxo nas três visões.** *(Construtor.)*
No Dia e na Semana, em `absolute` no canto superior direito do cabeçalho da
coluna; no Mês, no canto da faixa do número, como a fase 10 deixou escrito.
O N do "+N mais" não mudou. O `title` do % do dia traz os pontos ("8 de 10
pontos"), e um total de 1 fica no singular ("1 de 1 ponto"). Os vizinhos
ficam esmaecidos.

**O painel segue "Os meus calendários".** *(Construtor.)*
A seção é recolhível, com a seta para cima quando aberta e para baixo quando
recolhida, como no Google. A barra lateral da fase 08 não tinha outra seção
recolhível para servir de convenção.

## Fase 12 — Criar, ver, concluir e excluir

**Retomada a partir dos specs.** *(Decisão do subcoordenador.)*
A primeira sessão da fase caiu depois de escrever os specs, os page objects
e os shadcn, sem handoff e sem código de feature. Os specs estavam bons e
cobriam a tarefa 5 inteira; rodados sem implementação, os 21 cenários
falharam pelo comportamento ausente. Um construtor novo partiu deles, em
vez de recomeçar.

**Duas expectativas do spec herdado estavam erradas.** *(Construtor,
conferido na revisão.)*
Concluir D dá 20 de 23 (86,96%) e excluir D dá 18 de 21 (85,71%). O spec
esperava "87%" e "86%", mas o design §4.1 arredonda para baixo: "86%" e
"85%".

**Um diálogo modal esconde a página dos seletores por papel.**
*(Construtor; vale para as fases 13 e 14.)*
O Radix Dialog põe `aria-hidden` em tudo fora dele, também durante a
animação de saída, que não anda com o relógio falso. Um `toHaveCount(0)` na
grade logo depois de confirmar o escopo passava sem a tarefa ter saído. O
`DialogoEscopo.escolher` do suporte espera o diálogo sumir. Spec que afirma
ausência depois de fechar um modal tem de esperar o modal sumir antes.

**Duas entidades novas.** *(Construtor, aceito na revisão.)*
O contrato só pedia o `descreverRepeticao` em `entities/tarefa`. Entraram
também, ali, o `tarefaService` (criar, buscar, concluir/desmarcar, excluir;
a 13 acrescenta o `editar` e a 14 o `mover`) e o `DialogoEscopo`, porque as
fases 13 e 14 são features e uma feature não importa outra. O ponto único do
`alteracaoId` é a entidade nova `entities/alteracao` (`useAlteracoes()` →
`ultima` e `registrar(id, acao)`), com o provedor em `App.tsx`, acima do
roteador, para sobreviver à ida à página de edição. A fase 15 lê dali.

**A granularidade do clique é de 30 minutos.** *(Construtor.)*
O clique num horário vazio cria no começo do trecho de
`MINUTOS_TRECHO_CLIQUE` (30) clicado: 15:40 → 15:30, como o Google na grade
de uma hora. O "Criar" usa o próximo horário cheio de hoje. A faixa "dia
inteiro" também abre a criação, sem hora. Atualizado: design §5.5 e §9.

**O que o contrato não fechava no popover rápido.** *(Construtor.)*
- Abrir sem hora (Mês, faixa) já deixa no campo a hora do próximo horário
  cheio, para desmarcar "Dia inteiro" sem digitar.
- Salvar fica desabilitado também com data ou hora inválidas, e o fantasma
  some enquanto estão inválidas.
- Criar espera o `recarregar` antes de fechar, para o fantasma sumir junto
  com a tarefa de verdade aparecendo. Concluir e excluir fecham assim que a
  API aceita e recarregam depois.
- O "Criar" ancora o popover no próprio botão (o Google abre no meio da
  tela). Os popovers se ancoram num retângulo capturado no clique
  (`shared/ui/AncoraFixa`), para não pularem quando o elemento clicado some.
- Um clique noutro horário com a criação (ou os detalhes) aberta fecha e
  abre a criação no lugar novo; o Google só fecha. Ficou assim por ser
  barato de mudar, se incomodar.

**Uma operação que termina só fecha o próprio popover.** *(Subcoordenador,
a partir da revisão.)*
Salvar, concluir ou excluir com a resposta pendente e, no meio, abrir outro
popover: o fim da primeira operação fechava o novo, perdendo o que já tinha
sido digitado. Agora cada abertura tem um número (`abertura`) e o popover
fecha só a si mesmo (`fecharAbertura`); o `fechar()` geral fica na rota,
para abrir um popover fechar o outro. A operação velha ainda registra o
`alteracaoId` e recarrega, mas não mexe no popover novo. Se ela falhar
nesse caso, não há aviso: o erro era do popover velho, que já sumiu. Dois
cenários E2E prendem a resposta (`suporte/rede.ts`, `segurarResposta`).

**A repetição em texto vem de `GET /tarefas/:id`.** *(Construtor.)*
A ocorrência de `GET /ocorrencias` não traz a regra, então os detalhes de
uma repetida pedem a tarefa ao abrir; até a resposta, a linha não aparece.
No detalhe, o ano da data só aparece quando difere do de hoje, como no
Google.

**Rota provisória de edição.** *(Construtor, pelo contrato.)*
`/tarefas/:id/editar` (com `?data=` numa ocorrência de série) existe em
`routes/tarefa/RotaEditarTarefa.tsx`, com um aviso. A fase 13 troca o
componente e mantém o caminho.

**`nomeDaTarefa` continua duplicada.** *(Construtor.)*
Nenhuma feature desta fase precisou dela; o fantasma tem o nome próprio
(`nomeDoFantasma`, em `entities/tarefa`). A pendência da fase 10 segue.

**A cobertura de `descreverRepeticao` fica com a fase 13.**
*(Subcoordenador, a partir da revisão.)*
O E2E desta fase só passa por três textos (diária com "4 vezes", semanal
com "até", mensal na última sexta), os que a massa tem. Os outros (anual,
"A cada N …", dias úteis, ordinal no masculino, "no dia N", "1 vez") pedem
séries que só a tela da 13 cria. O contrato 13 ganhou a linha, com uma
emenda depois da fase 12.

## Fase 13 — Página de edição e repetição

**"Esta tarefa" some só quando o usuário muda a repetição.** *(Decisão do
subcoordenador, contra a leitura literal do contrato.)*
O contrato dizia "sem 'Esta tarefa' quando a repetição ou a data de início
mudou", e a primeira versão tirava o escopo também ao mudar a data, o que
impedia mover uma ocorrência sozinha pela página. Vale o design §3.1: só a
repetição tira "Esta tarefa". Mudar a data, a hora ou o título oferece os
três escopos. A repetição que mudou só porque o atalho acompanhou a data não
conta como mudança do usuário ("o usuário mudou" = a mostrada difere da que
a página mostraria nesta data sem ninguém tocar no seletor). Com "Esta
tarefa", o `PATCH` não leva `repeticao` (a API daria 422). Atualizado:
design §5.7.

**O atalho escolhido acompanha a data.** *(Construtor; refeito na revisão.)*
Como no Google: "Semanal: cada terça-feira" com a data numa quinta vira
"cada quinta-feira", e com "Esta e as seguintes" ou "Todas" essa regra vai
no `PATCH`, para a regra salva ser a que a tela mostra. A primeira versão
reescrevia a regra a cada data digitada, e um vaivém mudava a regra salva
("Mensal na última terça-feira" levada a 20/10 e trazida de volta a 27/10
voltava "na quarta terça-feira"). O formulário guarda a escolha do seletor,
e a regra mostrada sai só da escolha e da data atual:
- um atalho acompanha a data;
- uma regra do Personalizar tem o texto (e o que a regra não carrega, como o
  dia do mês) tirado da data atual, porque é assim que a API lê a série: a
  "Mensal no dia 6" levada a 08/10 é "Mensal no dia 8" (na segunda rodada,
  ela ficava presa à data em que foi escolhida e a tela mentia);
- a regra com que a página abriu, quando não é atalho, fica parada, com o
  texto da data de que ela parte.

Concluir o Personalizar sem mexer em nada não muda a escolha. Na quinta
ocorrência do dia da semana no mês, o atalho mensal é só "na última".
Atualizado: design §3 e §5.7.

**Numa ocorrência movida, a regra da série não vira atalho da data
mostrada.** *(Subcoordenador, a partir da revisão.)*
A ocorrência de "Mensal na primeira terça-feira" movida para uma sexta
abria com "Mensal na primeira sexta-feira" selecionado. Agora a regra só é
tratada como atalho se significar o mesmo na data original e na mostrada;
senão, aparece com o texto da série e não acompanha a data.

**A ocorrência vem dos detalhes pelo estado da navegação.** *(Construtor.)*
A API não tem rota para uma ocorrência pela data original, e uma ocorrência
movida com "esta" está noutro dia. O "Editar" dos detalhes manda `{ voltar,
ocorrencia }`. Aberta pelo endereço, a página procura a ocorrência em
`GET /ocorrencias` no dia da data original; se ela foi movida, mostra a
série nessa data (salvar continua certo, porque só vai o que mudou).

**Salvar sem mudança só sai, e salvar troca a página no histórico.**
*(Construtor.)*
Sem mudança, nada vai à API (emenda da 05). Depois de salvar e no "×", a
página se troca (`replace`) pela visão de onde veio, para o voltar do
navegador não cair numa edição velha (depois de um "seguintes", o id nem é
mais o da série).

**Sair sem salvar pelo bloqueio do roteador.** *(Construtor.)*
O "×" e o voltar/avançar do navegador perguntam "Descartar alterações não
salvas?" (`useBlocker`). Fechar a aba ou recarregar não pergunta: não há
`beforeunload`, por falta de um cenário confiável no Playwright.

**O `tarefaService.editar` nasceu aqui.** *(Construtor.)*
O handoff 12 dizia que a 13 o acrescentaria. Ficou logo depois de `criar`,
com `MudancasTarefa`, `DadosNovaTarefa.repeticao?` e `Repeticao.toJSON()`
(a repetição no formato que o esquema estrito da API aceita), sem reescrever
o que existia. O `DialogoEscopo` não mudou.

**Detalhes do Personalizar que o design não fixa.** *(Construtor.)*
"Após *N* ocorrências" começa vazio (o Google sugere 13, número sem casa no
§9); "Termina em" começa na data da tarefa e não aceita antes dela. Os
limites são `INTERVALO_REPETICAO_MAXIMO` e `OCORRENCIAS_MAXIMAS`.

**Duplicação com a criação.** *(Construtor.)*
`PESOS`, o campo de peso, os campos de data e hora e o início padrão da
tarefa nova repetem os de `features/criar-tarefa`, porque uma feature não
importa outra. A página usa `input type="date"`, como o popover, então a
pendência do seletor de data (fase 11) não se aplicou.

## Fase 14 — Arrastar e soltar

**O topo do bloco vai para o passo de 15 min mais próximo.**
*(Subcoordenador, a partir da revisão.)*
O design dizia "o trecho de 15 min sob o topo", o que sugere truncar, mas a
fórmula da fase 01 e do contrato arredonda: com o topo em 10:08, a tarefa
vai para 10:15. Fica o arredondamento, porque o bloco que anda mostra a hora
de destino e o usuário solta vendo o resultado. Da faixa para a grade
continua o trecho sob o ponteiro (trunca). Atualizado: design §5.8, que
também passou a dizer que Esc e soltar fora de um alvo cancelam.

**O alvo sai de `document.elementsFromPoint`, não de `elementFromPoint`.**
*(Construtor, aceito na revisão.)*
Fechado no começo do arraste, o popover "+N mais" ainda fica uns 100 ms na
tela, saindo, e cobriria a célula de destino. A primeira zona de soltar da
pilha inteira do ponto resolve, e o princípio da fase 01 (alvo achado no
`pointerup`) continua. Efeito: soltar sobre algo fixo que cubra uma zona (o
aviso de falha desta fase, o de desfazer da 15) cai na zona de baixo.

**O que o contrato não fechava no arraste.** *(Construtor, aceito na
revisão.)*
- A atualização otimista vale também com o diálogo de escopo aberto, como no
  Google; "Cancelar" a tira, e o bloco volta.
- Enquanto um movimento espera (escopo ou API), outro arraste não começa.
- O Esc só cancela depois do limiar; antes dele não há arraste.
- O bloco que anda segue o ponteiro solto, sem encaixar nos passos; só a
  hora que ele mostra encaixa.
- Na falha, um `alert` no canto inferior esquerdo, "Não foi possível mover a
  tarefa.", com "Fechar". A fase 15 põe o aviso de desfazer no mesmo canto;
  o contrato 15 ganhou uma emenda para os dois não se empilharem.
- Sem rolagem automática perto da borda (opcional no contrato); a roda do
  mouse funciona durante o arraste.
- No toque, sem `touch-action: none`: o dedo rola a grade, e o arraste
  cancela.

**Sem o `pointerup`, o arraste cancela.** *(Subcoordenador, a partir da
revisão.)*
Se o navegador não entregar o `pointerup` (Alt+Tab ou uma notificação no
meio do arraste), o bloco ficava preso ao ponteiro e o clique seguinte o
soltava ali. Um `pointermove` sem o botão principal pressionado ou um `blur`
da janela cancela como o Esc.

**`tarefaService.mover` sem mexer no que existia.** *(Construtor.)*
O método entrou entre `definirConclusao` e `excluir`, com um
`import type { InicioTarefa }` em linha própria, para o rebase com a fase 13
(que acrescenta o `editar` no mesmo arquivo) não conflitar. Dá para juntar
os imports depois.

**Skill de testes do app corrigida.** *(Construtor.)*
`pnpm test:e2e -- spec/e2e/<arquivo>` rodava a suíte inteira, porque o `--`
chega ao Playwright e o filtro não pega. A skill passou a dizer
`pnpm test:e2e spec/e2e/<arquivo>`.

## Fase 15 — Desfazer na tela

**Um aviso só no canto inferior esquerdo, com o estado em
`entities/alteracao`.** *(Subcoordenador; construtor escolheu o lugar.)*
O aviso de desfazer e as falhas (do desfazer e do mover) ocupam o mesmo
lugar, e o mais novo substitui o anterior; nunca há dois `role="alert"` no
canto. O estado mora no provedor de `entities/alteracao`, porque uma
feature não importa outra e o `registrar` já era o ponto único:
`useAlteracoes()` ganhou `aviso`, `avisarFalha(mensagem)` e
`fecharAviso(aviso)`, e a entidade ganhou `alteracaoService.desfazer(id)`. O
componente (`features/desfazer-tarefa`, `AvisoDoCanto`) fica na rota da
agenda, dentro dos provedores, e recomeça os 8 s a cada aviso novo (`key` =
a chave do aviso). Atualizado: design §5.9.

**Criar e editar fecham o aviso pelo `registrar`.** *(Subcoordenador.)*
`registrar(id, "criar" | "editar")` fecha o aviso aberto, sem mostrar
desfazer. Assim o editar da fase 13 fica coberto sem mexer no código dela,
desde que a página chame `registrar` (criar pela página nova também). O E2E
do "editar fecha o aviso" ficou para a fase 16, que ganhou a emenda no passo
6 da jornada: a página de edição ainda era provisória quando a 15 rodou.

**A falha do mover mudou de comportamento.** *(Construtor, aceito na
revisão.)*
Na fase 14 ela ficava até "Fechar" ou até soltar outra tarefa. Agora some em
8 s, como os outros avisos do canto, e soltar outra tarefa não a fecha: ela
sai pelo tempo, pelo "×" ou quando outra alteração a substitui.

**Desfazer que falha não apaga um aviso mais novo.** *(Subcoordenador, a
partir da revisão.)*
Qualquer recusa do desfazer (409, 404, rede) mostra "Não foi possível
desfazer" no lugar do aviso, mas só se o aviso no canto ainda for aquele
cujo "Desfazer" foi clicado (`avisarFalhaSe(aviso, mensagem)`, que compara a
chave). Se o usuário já fez outra ação no meio, o aviso dela fica, porque
ainda pode ser desfeito; se o aviso expirou durante o pedido, a falha não
aparece. Do mesmo jeito, o desfazer que termina só fecha o próprio aviso.

**O relógio falso é instalado 1 s antes do "agora" do spec.** *(Coordenador,
na integração; construtor corrigiu.)*
O `fixarRelogio` fazia `install({ time: quando })` e logo `pauseAt(quando)`.
Depois do `install` o relógio falso anda junto com o real, e sob carga 1 ms
entre os dois passos bastava para o `pauseAt` lançar "Cannot fast-forward to
the past" (`produtividade.spec.ts:95` caiu assim na integração). Agora o
`install` usa `quando - MARGEM_INSTALACAO_MS` (1000) e o `pauseAt(quando)`
continua. Como toda chamada vem antes do `goto`, a página nunca vê o segundo
anterior. O vermelho foi provado com um spec temporário que esperava 50 ms
entre os dois passos (com uma página carregada no meio, porque sem página o
relógio falso não andou).

**Página em branco por troca de rede: aceita, sem correção.** *(Usuário,
na integração.)*
Na integração, 1 de 160 E2E caiu porque o login abriu com o `#root` vazio.
Causa, reproduzida 1 vez em mais de 1.000 entradas pelo login: o Windows
avisou troca de rede durante o carregamento, e o Chromium abortou com
`net::ERR_NETWORK_CHANGED` os módulos do Vite em andamento, até os de
`localhost`; o React não montou. O usuário confirmou que a rede trocou
porque ele se deslocou, que isso é raro e que a página em branco depois de
uma troca é aceitável (recarregar resolve). Nada muda no app nem na
infraestrutura de testes. Na integração, falha com essa assinatura ganha uma
nova rodada.

## Fase 16 — Ponta a ponta e entrega

**O aviso de desfazer é descartado quando a sessão muda.** *(Construtor,
bug achado pela jornada; aceito na revisão.)*
O provedor de `entities/alteracao` fica acima do roteador e não conhecia a
sessão: sair com um aviso na tela e entrar de novo o mostrava outra vez, com
mais 8 s (pendência da fase 15). Agora o `ProvedorAlteracoes` recebe o
`usuarioId` da sessão e, quando ele muda (sair, a sessão cair com 401, outro
usuário entrar), zera `ultima` e `aviso` no próprio render, sem efeito, para
o aviso velho não piscar. Não é `key` no provedor, que remontaria o roteador
a cada login. Consequência aceita: depois de a sessão cair e voltar, o
desfazer da última alteração some da tela, embora a API ainda o aceitasse.
Continua de pé a outra metade da pendência: voltar da edição sem salvar
mostra o aviso de novo, com mais 8 s, e o desfazer dele ainda vale.
Atualizado: design §5.9.

**Sessão de 30 dias pede as duas variáveis.** *(Construtor; subcoordenador
completou o design.)*
O modelo `api/.env.development.example` vinha com `JWT_EXPIRACAO=15m` e
`COOKIE_MAX_AGE_MS=86400000`, e a sessão dura o mais curto dos dois. O design
§7 só citava o `JWT_EXPIRACAO`. O modelo passou a `30d` e `2592000000`, e o
§7 cita as duas. O `.env.development` real não foi lido por nenhum agente:
fica com o coordenador conferir, sem exibir o arquivo.

**Passo 9 da jornada sai com um aviso aberto.** *(Construtor, desvio aceito
pelo subcoordenador.)*
O contrato pedia "sair e entrar: tudo continua igual". Antes de sair, a
jornada conclui os Exercícios de terça, adiantados: isso deixa o aviso na
tela na hora de sair (o uso que achou o bug acima) e prova que o peso novo
da edição do passo 6 conta (20 de 28). "Igual" é o estado logo antes de
sair.
