# Handoff: Fase 61 — Jornada de ponta a ponta e entrega

Estado: **completa**, revista (nada bloqueou) e com a suíte completa de E2E verde sobre o código final
(**472 passaram em 19,6 min, nenhum `flaky`**; ver "Depois da revisão", no fim). A tag `v3.2` é do coordenador.

## O que ficou pronto

A jornada da v3.2 (`jornada-metas.spec.ts`) leva o usuário sem tarefas do criar as metas ao cumpri-las, no
computador (os oito passos da regra 1) e no celular (a tela Metas, o "Feito em" na folha dos detalhes e o painel
na folha da gaveta). Nenhum código de produção mudou: a jornada passou com o que as fases 53 a 60 fizeram. O
`design.md`, o `README.md` e o `CLAUDE.md` passaram a descrever as cinco telas, a duração da de dia inteiro, o
tempo realizado e as metas, e as mudanças sem plano 10 e 11 ficaram "feita na v3.2".

## Contratos para a próxima fase

Não há rota, forma nem page object novos. O que fica:

- **`app/spec/e2e/jornada-metas.spec.ts`**, com o usuário 4 (`006-usuario-jornada.sql`, o das outras jornadas),
  restaurando a massa antes de cada cenário e no fim do arquivo:
  - `no computador, do planejar ao cumprir uma meta: …` (1440 × 900), oito `test.step`, um por item da regra 1,
    cada um numa função `passoN…(j)`;
  - `no celular › a meta pela folha da tela Metas, o "Feito em" na folha dos detalhes e o painel na folha da
    gaveta`, num `test.describe` com o Pixel 7 de `suporte/celular.ts` campo a campo, sem o
    `defaultBrowserType`, como a `jornada-backlog`;
  - a classe local `Jornada` junta os page objects (`Casca`, `PaginaMetas`, `MetasDaSemana`, `GradeHorarios`,
    `PopoverCriacao`, `PopoverDetalhes`, `AvisoDesfazer`, `Produtividade`, `PaginaAnalise`) e os ajudantes
    `criarComHora`, `corrigirTempo`, `conferirNosDetalhes`, `conferirProdutividade` e `conferirPainel`.
- **A semana seguinte sem disparar uma semana de timers:** `page.clock.setSystemTime(TERCA_13)` e a tela aberta de
  novo (`metas.abrir()`). O `pauseAt` com a página aberta andaria sete dias de `CADENCIA_RELOGIO_MS`.
- **O design** tem a seção `### v3.2 (conversa de 30/10 a 02/11/2026)` no §11 e duas linhas novas no §12 ("No
  tempo realizado" e "Nas metas"). As mudanças sem plano 10 e 11 apontam para `../design.md#45-as-metas-v32`,
  `#2-a-tarefa` e `#12-para-depois`.

## TDD

- `jornada-metas.spec.ts`: **os dois cenários passaram de primeira**, como se esperava de uma jornada sobre o
  que já existia. Uma quebra simples por cenário, por uma cópia no scratchpad, rodado só aquele cenário (`-g`), e
  desfeita pela cópia, com o md5 conferido antes e depois e o `git status` limpo:
  - computador: em `_useMetasDaSemana.ts`, o efeito sem a `versao` nas dependências (o painel não relê depois de
    concluir nem de corrigir o tempo). Falhou no passo 3, na primeira conferência do painel depois de concluir
    pelo ícone ("1 de 3 vezes": `element(s) not found`);
  - celular: em `CampoDuracao.tsx`, o grupo com `min-w-[480px]`. Falhou no segundo passo, no campo "Feito em"
    dentro da folha dos detalhes: `Expected: <= 412`, `Received: 532`.
- A conferência de que a gaveta da tela Metas só tem os links (passo 5, escrita depois do resto, para fechar a
  pendência da 59) teve a quebra dela: `RotaMetas.tsx` pondo na gaveta uma `section` "Metas da semana". Falhou
  em `expect(painel.secao).toHaveCount(0)`: `Expected: 0`, `Received: 1`.

## Decisões que tomei

- **O usuário 4, e não o 7 das metas:** o contrato pede "o usuário da massa sem tarefa nenhuma, como as outras
  jornadas". As metas se criam pela tela, e as tarefas pela grade.
- **As contas da jornada** (no topo do spec):
  - quatro tarefas de Saúde: Corrida (seg 05, 07:00 – 08:00, peso 5), Musculação (ter 06, 18:00 – 19:00, 5) e
    Natação (qui 08, 07:00 – 08:00, 4), em Atividade física, e Fisioterapia (qua 07, dia inteiro com 2 h, 6), em
    Tratamento da dor;
  - a meta de horas é de **4 h na categoria Saúde**, para não chegar ao ✓ junto com as 3 vezes (3 h de 4 h) e
    chegar com a Fisioterapia feita em 2 h 30 (5 h 30 de 4 h, sem teto);
  - a Corrida feita em **40 min** dá 5 × 40 ÷ 60 = 3,333…, "3,3 de 10 pontos" e 33%, com "Produtividade do dia:
    66%" e "3,3 de 5 pontos" no hover da segunda. No celular, 45 min dão "3,7 de 5 pontos" e 75%. As duas contas
    cortam a segunda casa, que é o "para baixo";
  - a Fisioterapia em 2 h 30 prova o teto (20 de 20 pontos, 100%) e, na Análise em Horas, o concluído com o
    realizado: Saúde 5 h, 5 h 30, 110%; Tratamento da dor 2 h, 2 h 30, 125%.
- **O painel conferido nas duas pontas da correção,** como o subcoordenador pediu: depois de corrigir, "40 min
  de 4 h" e "1 de 3 vezes"; depois do Desfazer, "1 h de 4 h". Também depois de cada conclusão e da segunda
  correção.
- **Mudar o valor e depois encerrar a mesma semanal** (passos 7 e 8): na terça 13/10, a semanal passa de 3 a 4,
  o histórico mostra "✓ 4–10 out. · 3 de 3" (o valor antigo); encerrar a fecha em 10/10, e a vigência de 11/10
  sai (decisão da 54), então a encerrada volta a "3 vezes por semana · até 10/10", "3 de 3 vezes", "✓
  Atingida". "Encerrar e excluir uma meta" ficou a mesma meta: excluída das Encerradas, o botão "Encerradas"
  some. Na gaveta, a semana de 13/10 e a de 04/10 ficam só com a de horas.
- **No celular, só o caminho curto:** criar a meta pela folha, criar e concluir pelo toque no Dia, corrigir o
  tempo na folha dos detalhes (o campo dentro dela, sem rolar) e o painel na folha da gaveta, com o
  `semRolagemHorizontalDentro`.
- **A gaveta da tela Metas sem as seções da Agenda** (passo 5): fecha a pendência "Sem spec" da 59.
- **O design**, sem renumerar. Mudou:
  - cabeçalho (conferido ao fim da v3.2);
  - §1: a duração da de dia inteiro e o tempo realizado no parágrafo das categorias, um parágrafo das metas e
    "São cinco telas";
  - §5.10: a recusa "Não é possível excluir uma categoria com metas." e a regra (também a encerrada; arquivar não
    mexe nas metas);
  - §7: o backlog e as metas entre as rotas que exigem sessão;
  - §8.1: no app, a barra das metas, as horas do valor em minutos e os pontos que a tela só arredonda;
  - §8.3: o título com a fase 55, e o parágrafo da migração 013 levado para antes do da 014 (estava depois do
    desfazer), com "o progresso não se guarda";
  - §10: cinco jornadas, com a da v3.2, e as jornadas do backlog e das metas pondo o aparelho num `describe`;
  - §11: a tabela da v3.2 (as 27 do escopo §9, sem as marcas de *proposta*), as propostas mantidas e as duas
    bordas que a construção acrescentou; as decisões 14 e 23 da v2 e a 13 da v3.1 ganharam a marca *(v3.2)*;
  - §12: "No tempo realizado" e "Nas metas", com o escopo §7, e, no backlog, a duração da tarefa agendada no
    cartão e no histórico (pendência da 53).
  - §2, §3.1, §4.1, §4.3, §4.4, §4.5, §5.2, §5.3, §5.5 a §5.7, §5.9, §5.11, §5.13, §5.14, §8.4 e §9 já estavam
    certas (conferidas contra os handoffs, as migrações 012 a 014 e o que a jornada viu); não mudaram.
- **README:** a abertura com a duração, o tempo realizado e as Metas; `/metas` nos endereços; as cinco telas (na
  gaveta e no celular) e um item das Metas em "Como fica no celular"; a Duração no Criar, o "Feito em" e o ícone
  no Ver e concluir, a duração no Arrastar, o "Não fiz" e corrigir o tempo no Desfazer; uma seção "As metas";
  em "As categorias", o Excluir sem metas; na Análise, as horas com a de dia inteiro com duração e o realizado;
  na produtividade, o concluído proporcional e uma linha do "Não fiz" (o README não falava dele); no "Para
  depois", o tempo realizado e as metas.
- **`CLAUDE.md`:** o tempo realizado e as Metas no resumo, "As cinco telas (Agenda, Backlog, Metas, Analise e
  Categorias)" e "**Versao atual: v3.2, concluida, tag `v3.2`**", como o contrato pede. No fim da v3.1 a linha
  continuava "Versao atual: v3.1 … que termina com a tag `v3.1`"; segui o texto do contrato.
- **As mudanças sem plano:** a 10 e a 11 ficaram "feita na v3.2, com outro desenho", na tabela e num parágrafo
  novo no topo de cada uma, com o que ficou para depois. Elas **não foram para o fim da lista**, como o README da
  pasta manda fazer com as feitas: isso pede renomear os arquivos, e o escopo e os handoffs da v3.2 apontam para
  eles pelo nome. A linha da 04 ainda dizia "intenção, no escopo da v3.1"; passou a "feita na v3.1, com outro
  modelo" (o arquivo é desta fase, e a v3.1 está entregue).

## Veredito das pendências da v3.2

As da seção "Da v3.2" do `ESTADO.md` da principal.

| Pendência (fase) | Veredito |
|---|---|
| O `tarefaAgendada` e o histórico do item não trazem a duração (53) | **Aceita**: nem o escopo nem a 56 a mostram no backlog. Registrada no design §12 (linha do backlog), para o uso pedir. |
| A soma das categorias da Análise só fecha em milésimos (55, para a 58) | **Aceita, como aviso permanente.** A 58 fechou o lado da tela: nada soma pontos no app, e quem somar soma `Math.round(v × 1000)` (design §8.1 diz que a tela só arredonda). |
| O scratchpad é o mesmo em todas as vagas (55) | **Aceita, instrução.** Esta fase pôs `fase61` em todo arquivo que gravou lá. |
| Desmarcar e remarcar "Dia inteiro" na edição dá 1 h à que não tinha duração (56, revisor) | **Candidata a uma próxima mudança** (pequena: remarcar devolve a Duração vazia). A jornada não passa pela edição. |
| Os textos vazios dos gráficos em Horas dizem "com horário" (56) | **Aceita**: continuam verdadeiros (só aparecem quando nada tem duração), e o design §5.11 diz o mesmo que o código. Candidata a limpeza de texto ("com duração") junto com outra mudança na Análise. |
| O fantasma da criação na faixa e o bloco que anda não mostram a duração (56) | **Aceita**: o contrato não pedia; a faixa gravada e o otimista do arraste a mostram. |
| O rótulo do `CampoDuracao` sempre aparece (56) | **Fechada pela 58**: o "Feito em" usa o rótulo como o texto da linha, sem prop nova. |
| Dois lugares decidem as categorias do alvo (57) | **Aceita, aviso permanente**: o teste de referência da 57 acusa se o `idsDoAlvo` e o `ramosDe` divergirem. |
| O `hoje` não tem teto nas metas (57, aceito) | **Aceita** (usuário único; o histórico não é cortado). |
| O `api/docs/openapi.html` não foi regenerado (57) | **Fechada aqui, por leitura: não há o que regenerar.** O arquivo é o Swagger UI do template, que carrega `./openapi.yaml` ao abrir (`SwaggerUIBundle({ url: "./openapi.yaml" })`), então mostra sempre o contrato da versão atual (0.19.0). A frase "não foi regenerado" dos handoffs, desde a fase 02, não aponta defeito. |
| O "Feito em" da edição fica com o planejado antigo (58, revisor) | **Candidata a uma próxima mudança**: o gravado está certo (escopo §2), mas a página mostra "5 h 0" depois de o término passar a 4 h. Junto com a do "Dia inteiro" (56), uma mudança pequena na edição. |
| O "Feito em" da edição não foi conferido no compacto, nem o sumiço com "Dia inteiro" e a Duração vazia (58) | **Aceita.** A jornada cobre o "Feito em" na folha dos detalhes, que é onde ele se usa no celular; a edição continua sem cenário. Candidata a cenário na mesma mudança da linha de cima. |
| Flaky de rede, `categoria-tarefa.spec.ts:199` (58) | **Aceita**, ambiente (`ERR_NO_BUFFER_SPACE` no `page.goto`). A suíte completa depois da revisão diz se volta. |
| Painel "Metas da semana" sem E2E de editar, mover, excluir e virada do dia (60) | **Em parte resolvida aqui.** A jornada confere o painel depois de concluir (passos 3, 5 e 6), de corrigir o tempo (3 e 6), de desfazer a correção (4) e, ao voltar à Agenda, depois de editar, encerrar e excluir uma meta (8). Editar, mover e excluir uma **tarefa** e a virada do dia com a página aberta continuam **aceitas**: passam pelo mesmo gatilho (`versao`) e pela mesma chave (`hoje`). |
| A 59 e a 60 duplicam partes das metas; a barrinha da gaveta arredonda (`Math.round`) e a da tela corta (`Math.floor`) | **Candidata a uma próxima mudança**, como o subcoordenador pediu (sem código nesta fase): unificar o tipo do progresso, a barra e a formatação em `entities/meta`, com o `floor`. Hoje, com 597 de 600 min, a barrinha da gaveta fica cheia sem o ✓, e o design §4.3 diz "cheia no valor"; o design ficou como está, porque descreve o certo e a diferença só aparece no último meio por cento. |
| "Quatro telas" no design §1, no `CLAUDE.md`, em `RotaAgenda.tsx:36` e em `entities/categoria/README.md:18` (59) | **Resolvida aqui.** Também o `README.md` (duas vezes) e a decisão 23 da v2 no design (*(v3.2: são cinco)*). |
| Sem spec que confira que "Metas da semana" não aparece em `/metas` (59) | **Resolvida aqui** (passo 5 da jornada: a seção e a Produtividade com 0, depois de o link Metas ficar marcado), com a quebra em "TDD". |
| Massa de teste nova, `080-metas.sql`, usuário 7 (59) | **Aceita, registro**: o design §10 diz a massa e a primeira categoria da API (89). A jornada não a usa. |
| Flaky `preferencias.spec.ts:131`, na suíte completa (59) | **Aceita**; a suíte completa depois da revisão diz se volta. |

## Conferência do `escopo.md` da v3.2

| Item | Veredito |
|---|---|
| §1 A duração opcional na de dia inteiro, vazia ao criar, de 1 min a 23 h 59 | Feito (53, 56); jornada passo 2 |
| §1 Na faixa, "Estudar · 2 h" | Feito (56); jornada passo 2 ("Fisioterapia · 2 h") |
| §1 Conta nas horas e na carga; o "fora" só as sem duração | Feito (53, 56); jornada passos 2 (a carga "6 pts · 2 h") e 6 (a Análise) |
| §1 A duração segue a tarefa entre a faixa e a grade; os escopos; o Agendar | Feito (53, 56); `arrastar-tarefa`, `duracao-dia-inteiro`, `termino` |
| §2 Concluir igual; o "Feito em" nos detalhes e na edição; de 1 min a 23 h 59 | Feito (55, 58); jornada passos 3 e 6 e o celular |
| §2 Corrigir tem desfazer ("Tempo alterado") | Feito (58); jornada passo 4 |
| §2 Desmarcar e "Não fiz" apagam o tempo; na repetida, por ocorrência | Feito (55, 58); `tempo-realizado` |
| §2 Mudar a duração depois mantém o tempo | Feito com ressalva: o gravado está certo, e o campo da edição mostra o planejado antigo (pendência da 58) |
| §2.1 Pontos proporcionais com teto; horas sem teto; uma casa, para baixo; a igualdade com o painel | Feito (55, 58); jornada passos 3, 6 e o celular |
| §3 Alvo, medida e período, em qualquer combinação | Feito (54, 57) |
| §3.1 As medidas (a vez da feita em menos tempo, as horas realizadas) | Feito (57); jornada passos 3 a 6 |
| §3.2 O veredito (✓ ao chegar, produtividade só no fim, a neutra) | Feito (57, 59, 60); jornada passos 5, 6 e 8 |
| §3.3 A semanal: começa nesta semana, o valor novo daqui em diante, alvo e medida fixos, encerrar | Feito (54, 57, 59), com uma borda nova: a desta semana não se encerra; jornada passos 1, 7 e 8 |
| §3.4 A de período fixo | Feito (54, 57, 59); `metas.spec` |
| §3.5 Excluir com confirmação, sem desfazer; a categoria com metas não se exclui | Feito (54, 59); jornada passo 8 |
| §4.1 A tela Metas, o link entre Backlog e Análise, as seções, o histórico, o formulário | Feito (59); jornada passos 1, 5, 7 e 8 e o celular |
| §4.2 O painel "Metas da semana", que segue a semana exibida e atualiza na hora | Feito (60); jornada passos 2 a 6 e 8 e o celular |
| §4.3 Recolher a Produtividade inteira | Feito (60); `produtividade.spec` |
| §5 No celular: a Duração e o "Feito em" nas folhas, a tela Metas, o painel na folha da gaveta | Feito (56, 58, 59, 60); jornada no celular |
| §6 Fica como está (o "Não fiz", a grade, o backlog, a Análise sem coluna de meta) | Feito |
| §7 Fora da v3.2 | Nada foi feito; tudo no design §12 |
| §8 Nove fases, migrações 012 a 014 | Feito |

## O que ficou pendente

- O comentário de `suporte/Gaveta.ts` ainda descreve a gaveta da Agenda sem as Metas da semana (pendência da
  60). Não mexi: qualquer mudança num arquivo de `suporte/` puxa quase toda a suíte para os specs da mudança.

## Arquivos fora do "Você possui"

- `api/sql/teste/006-usuario-jornada.sql`: só o comentário do topo, que lista as jornadas do usuário 4 (agora com a
  45 e a 61) e diz que ele não tem meta. Nenhuma linha de dado mudou; o seed com ele rodou em todas as rodadas
  abaixo.
- `docs/mudancas-sem-plano/README.md` (a linha da 04, além das da regra 4).
- **"Leia" incompleta** (o contrato não lista o que uma jornada E2E precisa, como na 52): os page objects
  `Metas.ts`, `MetasDaSemana.ts`, `PopoverDetalhes.ts`, `PopoverCriacao.ts`, `CampoDuracao.ts`,
  `CampoCategoria.ts`, `AvisoDesfazer.ts`, `Produtividade.ts`, `PaginaAnalise.ts`, `GradeHorarios.ts`,
  `Casca.ts`, `Gaveta.ts`, `Cabecalho.ts`, `AreaPrincipal.ts`, `celular.ts`, `massa.ts`, `sessao.ts` e
  `relogio.ts`; os specs `jornada-backlog` (o molde), `jornada-v2` e `jornada-celular` (os ajudantes), `metas`,
  `metas-celular`, `metas-da-semana`, `tempo-realizado`, `duracao-dia-inteiro` e `virada-do-dia` (trechos); o
  `eslint.config.js`; do app, `_useMetasDaSemana.ts`, `_formatacaoDaMeta.ts`, `RotaMetas.tsx`, `NaGaveta.tsx`,
  `CampoDuracao.tsx` e trechos de `features/metas/ui` (o veredito e os textos); as massas `006` e `080`; os nomes
  das restrições das migrações 012 a 014; o `api/docs/openapi.html`; o handoff da 45 (o molde do veredito) e o
  histórico do `CLAUDE.md`.

## Números medidos

- `jornada-metas.spec.ts` sozinho, sem repetição: o setup e os dois cenários em 24,9 s, 24,4 s e 25,7 s (três
  rodadas antes da última mudança no spec, todas verdes).

## Verificação

Depois da última mudança no código (o passo 5 do spec; depois dele só mudou este handoff), na raiz da vaga 1, um
comando por vez. Os logs estão no scratchpad, com o prefixo `fase61-`.

- `pnpm -C api check:static`: passou (código 0). type-coverage 100,00 % (18485 / 18485); dependency-cruiser sem
  violação (115 módulos, 407 dependências); Semgrep, 8 regras em 102 arquivos, 0 achados. Rodou depois da última
  mudança fora do app (o comentário da `006`); o spec não entra nele.
- `pnpm -C api test`: passou, **51 arquivos e 1183 testes**, em 72,6 s (idem).
- `pnpm -C app typecheck`: passou (código 0), depois da última mudança no spec.
- `pnpm -C app lint`: passou (código 0, nenhum aviso), idem.
- `pnpm -C app test:e2e spec/e2e/jornada-metas.spec.ts spec/e2e/jornada.spec.ts spec/e2e/jornada-v2.spec.ts
  spec/e2e/jornada-celular.spec.ts`: **6 passaram em 1,2 min** (o setup, os dois da jornada nova e as três
  jornadas de antes), **nenhum `flaky`**.

**Specs da mudança:** a jornada nova, e as três jornadas que usam o mesmo usuário 4, cuja massa (`006`) mudou só
no comentário. As outras mudanças fora de documento são comentários (`RotaAgenda.tsx`) e o README de
`entities/categoria`; nenhum arquivo de `app/spec/e2e/suporte/` mudou.

**A suíte completa** (`pnpm -C app test:e2e`, sem filtro) **não rodou**: é depois da revisão, sobre o código final.

## Surpresas

- **O `openapi.html` não é gerado:** é o Swagger UI que lê o `openapi.yaml` vizinho ao abrir. A pendência que
  vinha de fase em fase desde a 02 não tinha objeto (ver o veredito).
- **O `sed -i` do Git Bash troca o CRLF da cópia de trabalho por LF** (`RotaAgenda.tsx` e o README de
  `entities/categoria`, com `core.autocrlf=true`). O conteúdo é o mesmo e o `git diff` não mostra; devolvi o CRLF
  com `perl`. As quebras propositais voltaram pela cópia, byte a byte (md5).
- **O README de `docs/mudancas-sem-plano/` aponta para a 13 e a 14**, que o usuário apagou no commit `8de50de`
  ("Excluindo alterações planejadas"): dois links quebrados. Não mexi, porque a exclusão foi dele; se a regra
  passou a ser apagar as feitas, a 10 e a 11 podem seguir o mesmo caminho, e o "vão para o fim da lista" do
  README da pasta pede uma revisão.
- **O `pauseAt` de uma semana com a página aberta** andaria sete dias de timers da página (o relógio a cada
  minuto, além dos outros); o `setSystemTime` com a tela aberta de novo evita isso.
- **O contrato** pedia a suíte completa na regra 5 (ela é depois da revisão), não listava os page objects e specs
  que uma jornada precisa ler e pedia "no molde de como a v3.1 ficou" para uma linha que, na v3.1, não dizia
  "concluída".

## Depois da revisão (subcoordenador)

A revisão não bloqueou. Apontou três acertos só de texto, que o subcoordenador fez (nenhum código mudou depois
da verificação acima):

- **`docs/design.md`, §11 da v2:** a decisão 8 ganhou *(v3.2: e as Metas, entre o Backlog e a Análise; v3.2 9)*;
  a 6 e a 21, as marcas da v3.1 (sem itens no backlog; v3.1 21) e da v3.2 (sem metas; v3.2 25).
- **`docs/design.md`, §11 da v3.2:** o parágrafo das *propostas* passou a dizer "entre elas" e a listar também
  as sete que faltavam (a duração e o tempo andando nos escopos, a Duração no Agendar, mudar a duração mantendo o
  tempo informado, os máximos das metas como constantes, a fixa que começa antes de hoje e o "Começa em").
- **`CLAUDE.md`:** "excluir so sem tarefas, itens no backlog nem metas", como o `README.md`.
- E a anotação do revisor sobre a mudança sem plano 04: o cabeçalho do arquivo ganhou "Feita na v3.1 (fases
  46 a 52)", como a 10 e a 11.

**A suíte completa** (`pnpm -C app test:e2e`, sem filtro), rodada pelo subcoordenador na raiz da vaga 1 sobre o
código final: **472 passaram em 19,6 min, nenhum `flaky`, nenhuma falha** (log em
`fase61-suite-completa.log`, no scratchpad). Os dois `flaky` de antes (`categoria-tarefa.spec.ts:199`, da 58, e
`preferencias.spec.ts:131`, da 59) não voltaram.
