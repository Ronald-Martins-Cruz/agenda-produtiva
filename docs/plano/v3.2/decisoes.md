# Decisões tomadas durante a construção — v3.2

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê. As das versões anteriores
estão em [../v1/decisoes.md](../v1/decisoes.md),
[../v1.1/decisoes.md](../v1.1/decisoes.md),
[../v2/decisoes.md](../v2/decisoes.md),
[../v2.1/decisoes.md](../v2.1/decisoes.md),
[../v3/decisoes.md](../v3/decisoes.md) e
[../v3.1/decisoes.md](../v3.1/decisoes.md).

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 53 — decisões técnicas da montagem do plano

As decisões de produto estão no [escopo.md](escopo.md) §9, da conversa de
30/10 a 02/11/2026. Estas são as técnicas, tomadas ao detalhar as fases.

**Nove fases, com duas largadas juntas.** A 53 (a duração, na API) e a 54
(as metas, modelo e cadastro, na API) não dependem de nada e começam juntas.
Com a 53 na `main`, a 55 (o tempo realizado, na API) e a 56 (a duração na
tela) rodam lado a lado. A 57 (o progresso das metas) espera a 54 e a 55,
porque a medida de horas soma o tempo realizado. A 58 (o tempo realizado na
tela) espera a 55 e a 56, que é dona do campo de duração que ela reaproveita.
A 59 (a tela Metas) e a 60 (o painel na gaveta) rodam juntas depois da 57. A
61 entrega. O caminho mais longo é 53 → 55 → 57 → 59 → 61.

**As três migrações só acrescentam e não têm guarda.** A `012` (fase 53) põe
a coluna `duracao_minutos` em `tarefa` e em `ocorrencia`; a `013` (fase 54)
cria `meta` e `meta_valor`; a `014` (fase 55) põe `minutos_realizados` em
`tarefa` e em `ocorrencia`. As linhas que existem ficam com as colunas
novas nulas, que é o estado de hoje (sem duração, o tempo realizado igual ao
planejado). O migrador aplica as que faltam na ordem do número, então a `013`
pode chegar à `main` antes da `012`. As imagens antigas do diário
`alteracao` voltam com as colunas novas nulas, porque o desfazer devolve as
linhas por `jsonb_populate_recordset` com o tipo da tabela (como a migração
008 fez com o `nao_feita_em`).

**A duração da de dia inteiro é uma coluna, e não um término sem hora.**
`duracao_minutos smallint`, nula, com a restrição de só existir sem hora e de
1 a 1439. A tarefa com hora continua tirando a duração de `hora` e
`hora_fim`, e a coluna fica nula nela. Na fronteira HTTP, `duracaoMinutos`,
na tarefa, na ocorrência e nos pedidos de criar, editar e agendar. Assim
nenhuma regra que olha `hora_fim` (o desenho, a meia-noite, a véspera) muda
de sentido.

**Ir e voltar da faixa guarda a duração, pela API.** O `PATCH` com `hora:
null` e sem `duracaoMinutos` leva a duração da base (`horaFim − hora`) para a
coluna; `duracaoMinutos: null` explícito tira. O `PATCH` com `hora` e sem
`horaFim`, numa de dia inteiro, põe o término na hora mais a duração da base,
ou mais `DURACAO_PADRAO_MINUTOS` se ela não tem duração. É o mesmo lugar que
já resolve o horário (`resolverHorario`, em `Horario.ts`).

**O campo `diaInteiro` da Análise e da carga não muda de nome.** Ele passa a
contar só as tarefas sem duração (as que ficam fora das horas). Trocar o nome
quebraria o app entre a 53 e a 56; o `openapi.yaml` documenta o sentido novo,
e a 56 troca os textos da tela.

**O tempo realizado tem rota própria.** `PUT /tarefas/:id/tempo-realizado`,
com `{ minutos: number | null, dataOriginal? }`, no molde do
`PUT /tarefas/:id/nao-feita`: vale por ocorrência, sem escopo, e responde o
`alteracaoId`. `null` volta ao planejado. A coluna `minutos_realizados
smallint` (1 a 1439) só existe com `concluida_em`, e na `tarefa` só na
avulsa, como a conclusão. A API recusa (422) o tempo numa tarefa sem duração
ou não concluída. Desmarcar a conclusão, marcar "Não fiz" e tirar a duração
numa edição apagam o tempo, na mesma alteração.

**Os pontos concluídos se somam em milésimos inteiros.** Com o tempo
realizado, o concluído de uma ocorrência é `peso × min(realizado,
planejado) ÷ planejado`, que pode ser uma dízima (5 × 50 ÷ 60). Somar em
ponto flutuante faria 100% virar 99% por arredondamento. A API calcula o
concluído de cada ocorrência em milésimos de ponto, inteiro, arredondado para
baixo (`floor(1000 × peso × min(r, p) ÷ p)`), soma inteiros, e o percentual
sai da soma em milésimos sobre o total em milésimos (`1000 × pesos`). A
concluída inteira vale exatamente `1000 × peso`, então 100% continua sendo
tudo feito. As respostas trazem os pontos concluídos em pontos, com até três
casas (`17.6`, `4.166`): a tela arredonda para uma casa, para baixo.

**As horas concluídas são o realizado, sem teto.** Os minutos concluídos de
uma ocorrência são `minutos_realizados`, ou o planejado quando ele é nulo. O
planejado e o que conta, em minutos, continuam com a duração planejada.

**As metas têm duas tabelas.** `meta` guarda o alvo (`categoria_id`, nula =
todas as tarefas, com chave `on delete restrict`), a medida (`produtividade`,
`vezes` ou `horas`), o período (`semanal` ou `fixo`) e as datas (`de` e
`ate`: na semanal, o domingo da semana de criação e, depois de encerrar, o
sábado da última semana; na fixa, o período). `meta_valor` guarda a vigência
do valor: `(meta_id, desde, valor)`, uma linha por mudança, com `desde` no
domingo da semana em que o valor começou; na fixa, uma linha só. O valor é um
inteiro na unidade da medida: percentual (1 a 100), vezes (1 a
`META_VEZES_MAXIMA`) ou minutos (1 a `META_HORAS_MAXIMAS` × 60). Nada nas
metas grava no diário `alteracao`.

**As rotas das metas recebem o `hoje`.** Criar uma semanal, mudar o valor
dela e encerrá-la dependem da semana de hoje, e a API não lê o relógio
(restrição dura 3): `POST /metas?hoje`, `PATCH /metas/:id?hoje` e
`POST /metas/:id/encerrar?hoje`, como o `concluir?hoje` do backlog.

**A semanal que começou na semana de hoje não se encerra.** Encerrar fecha a
meta na semana anterior à de hoje; a que nasceu nesta semana ficaria sem
semana nenhuma. A API recusa (409), e a tela desabilita o "Encerrar" nela e
diz que ela se exclui. Não estava no escopo: é a borda da decisão 14.

**O resultado de uma meta não se guarda.** A API o calcula a cada consulta,
das ocorrências do período, com o `hoje` do navegador, pelas mesmas somas da
Análise (`SomaDaAnalise`): a produtividade é o cumprimento em pontos do
alvo, as horas são o concluído em minutos, e as vezes contam as concluídas.
O histórico de uma semanal monta as ocorrências uma vez, do começo da meta
até o fim do período consultado, e as reparte por semana.

**Os valores máximos das metas viram constantes.** `META_VEZES_MAXIMA = 999`
e `META_HORAS_MAXIMAS = 999`, na API e no app (design §9): na API com a
fase 54, e no app com a 59, a primeira tela que as usa.

**O campo de duração é um só, em `shared/ui`.** A Duração da de dia inteiro
(fase 56) e o tempo do "Feito em" (fase 58) usam o mesmo campo, com duas
caixas numéricas, horas e minutos, que aceita de 1 min a 23 h 59. A 56 o
cria; a 58 o reaproveita.

**A massa das metas tem um usuário só dela.** A fase 59 cria
`api/sql/teste/080-metas.sql`, com o usuário 7 (a lista inicial de
categorias, tarefas com duração e tempo realizado e algumas metas), como a
Análise tem o 5 e o Backlog tem o 6. Isso muda a massa que outros specs veem
(a primeira categoria criada pela API deixa de ser a 77, e o
`MigracaoPreferencia.spec.ts` passa a contar 7 usuários), e por isso a 59
roda a suíte completa. A 56 e a 58 criam o que precisam no próprio spec, pela
tela ou pela API, com `restaurarMassa()`, sem mexer na massa compartilhada.

**Os textos novos da tela, sem pergunta.** O aviso de corrigir o tempo é
"Tempo alterado · Desfazer". A linha da data nos detalhes da de dia inteiro
com duração é "terça-feira, 6 de outubro · 2 h". O link da gaveta "Metas" usa
o ícone `Target` do lucide. Se algum incomodar no uso, muda numa fase nova.

---

## Fase 53 — API: a duração na tarefa de dia inteiro

**A duração que vai para a faixa é a da ocorrência movida.** Em "Esta e as
seguintes" e em "Todas", levar à faixa uma ocorrência guarda a duração dela
(`horaFim − hora` da ocorrência que se arrastou ou editou), e não a da série,
como já faz o término (design §3.1). A montagem dizia "a duração da base";
na avulsa e em "Esta tarefa" as duas coincidem.

**Na volta à grade, a duração guardada.** O contrato dizia "hoje, sempre o
padrão" para o término da de dia inteiro que volta à grade, o que só valia
antes de a coluna existir. A API põe o término na hora mais a duração
guardada, ou mais `DURACAO_PADRAO_MINUTOS` na que não tem duração, como a
montagem e o escopo §1 pedem.

**O limite da duração é uma constante, `DURACAO_MAXIMA_MINUTOS = 1439`.** O
construtor a fez local no validador; o subcoordenador a levou a
`api/src/config/constantes.ts` e ao design §9 (restrição dura 6), porque o
mesmo limite volta no tempo realizado (fase 55) e no campo de duração do app
(fases 56 e 58). Os contratos da 55 e da 56 foram emendados para usá-la.

**Excluir com "Esta tarefa" tira a duração da linha**, junto com os outros
campos da edição (como na fase 22); o desfazer a devolve.

**O cartão e o histórico do item do backlog não trazem a duração.** O
`tarefaAgendada` e o histórico do item continuam como estavam: o contrato
pedia o campo na tarefa e na ocorrência, e nem o escopo nem a fase 56 o
mostram no backlog.

**O agendar valida a duração no `ValidadorTarefa` e a monta no
`GestorBacklog`.** O contrato listava `AgendamentoItemBacklog.ts`,
`ValidadorBacklog.ts` e `BacklogControlador.ts`, mas o corpo do agendar já
passava pelo validador da tarefa e a tarefa nasce em `tarefaDoAgendamento`,
no `GestorBacklog.ts`. Os três arquivos da lista não mudaram.

**Um E2E de fase anterior mudou com a regra.** Em `arrastar-tarefa.spec.ts`,
o cenário "da faixa para a grade a tarefa ganha 1 h" passou a "volta com a
duração que tinha": depois do reload, 11:00 – 13:30 (a massa é de 14:00 a
16:30). O bloco que anda continua com 1 h, porque a tela ainda não conhece a
duração; o contrato da 56 foi emendado para que ele tenha a duração guardada.

**O `design.md`** ganhou a parte da API do §2, §3.1, §4.3, §4.4, §5.8, §8.3
e §8.4 (pelo construtor) e, pelo subcoordenador, o §4.3 (o dia que mostra só
os pontos é o que não tem tarefa com duração), o §9 (`DURACAO_MAXIMA_MINUTOS`
e a nota no `DURACAO_PADRAO_MINUTOS`), o §11 (a decisão 16 da v2 anota a
v3.2) e o título do §8.3, com as fases 53 e 54. Os textos de tela (o hover
da carga, o "(2 de dia inteiro fora)" e o bloco que anda do §5.8) ficam para
a 56.

## Fase 54 — API: as metas, modelo e cadastro

**A categoria arquivada como alvo é 409, não 422.** O contrato se contradizia:
a regra 3 dizia "a arquivada é recusada, como na tarefa", e o cenário 3
juntava as três recusas com "(422)". Ficou como na tarefa e no backlog: 409,
com `A categoria "X" está arquivada.`; a de outro usuário e a inexistente
continuam 422. O app mostra a mensagem do 409 como veio. O `design.md` §8.4
diz isso.

**Encerrar apaga a vigência que começaria depois do novo `ate`.** Mudar o
valor da semanal na semana de hoje e encerrá-la em seguida deixava uma
vigência que não vale em semana nenhuma, e a tela mostraria como "valor
atual" um número que nunca foi cobrado. Nenhuma semana julgada perde o seu
valor. O `design.md` §8.4 diz isso.

**A vigência da semanal nunca começa antes de `de`.** Com um `hoje` anterior
ao começo (o relógio do navegador atrasado), o `PATCH` grava o valor em `de`,
e não num domingo antes dele, que o deixaria escondido atrás da vigência
inicial. Assim a primeira vigência é sempre a de `de`, que é o que a fase 57
assume. Pela mesma razão, encerrar com um `hoje` anterior ao começo é o
mesmo 409 da que começou nesta semana.

**O `DELETE /metas/:id` responde 204**, como o `DELETE /categorias/:id`.

## Fase 55 — API: o tempo realizado

**`minutosRealizados` também na tarefa.** O contrato pedia o campo na
ocorrência; ele saiu também no `TarefaDto` (o da avulsa; na série, sempre
nulo), como `concluida` e `naoFeita`, para a resposta do `PUT` na avulsa
mostrar o que gravou. A 58 pode lê-lo de lá.

**A rota recusa a não concluída também com `null`** (422): o tempo só existe
na concluída, e "voltar ao planejado" numa pendente não tem sentido.

**A série que fica sem duração apaga os tempos que migram** em "Esta e as
seguintes" e "Todas", inclusive o da ocorrência cuja duração vinha só da
edição "Esta tarefa" que esses escopos descartam. Sem isso, o tempo ficaria
numa ocorrência que a rota recusa (sem duração) e não sairia mais.

**Uma concluída pode somar 0 milésimo** (peso 1 em 1439 min feita em 1 min).
Por isso a categoria entra nas fatias quando tem `pontos > 0 || minutos > 0`,
e pode vir com `pontos: 0`.

**A soma das categorias só fecha com o painel em milésimos.** Quem somar os
`pontos.concluido` de três casas no cliente soma `Math.round(v × 1000)`, não
os números com casas; um teste de fase anterior (`AnaliseControlador.spec.ts`,
"as categorias somam o painel") passou a somar assim, com a mesma igualdade
exata. O `cumprimento` da Análise perdeu o `maximum: 100` no `openapi.yaml`
(0.18.0), porque o de minutos passa de 100.

**O 1000 dos milésimos é unidade, não comportamento:** `MILESIMOS_POR_PONTO`,
local em `Produtividade.ts`, como o `CEM_POR_CENTO`; o design §9 não muda.

**A referência sorteia o tempo num sorteio próprio** (`SEMENTE + 55`), para os
cenários de antes não mudarem.

## Fase 56 — App: a duração na tela

**Na criação, marcar "Dia inteiro" não leva a duração do horário.** No
popover rápido, na página nova e no Agendar do backlog, a Duração aparece
vazia, como o escopo §1 pede; só a edição de uma tarefa que já existe leva a
duração ao marcar (14:00 – 16:30 dá 2 h 30). Sem isso, clicar às 15:30 e
marcar "Dia inteiro" daria uma tarefa de 1 h, que entra nas horas sem o
usuário pedir. Desmarcar com uma duração põe o término no início mais ela
nos três formulários. O `design.md` §5.5 e §5.7 dizem isso.

**Os três juntos, ao pé da letra.** Na edição, quando a hora, o término ou a
duração mudam, o `PATCH` leva os três, também com hora (`duracaoMinutos:
null`); o `POST` e o agendar levam sempre a `duracaoMinutos`. Assim o corpo
é um só, como o par da fase 25. Os corpos de `PATCH` que o `termino.spec.ts`
confere com `toEqual` ganharam o campo.

**`Ocorrencia.duracao` inclui a duração da de dia inteiro.** É o ponto único
de "quanto a tarefa dura" no app: nula só na de dia inteiro sem duração. O
bloco que anda vindo da faixa tira dela a altura, e a atualização otimista
leva a duração à faixa antes de a API responder. A regra mora em
`features/mover-tarefa`, e não em `grade-horarios`, como o contrato supunha;
a grade só lê a duração das que têm hora.

**O campo de duração** (`shared/ui/CampoDuracao.tsx`) é um `group` com o
rótulo que quem usa dá, duas caixas (horas e minutos) e o aviso "Entre 1 min
e 23 h 59." dentro do grupo, montado com `DURACAO_MAXIMA_MINUTOS`. Uma caixa
só preenchida vale, com a outra em zero. O campo não guarda estado: quem usa
decide se o vazio vale e se pode salvar (`duracaoValida`).

**O nome acessível da tarefa da faixa continua o título.** A duração ("·
2 h") fica só no texto à vista, para os page objects seguirem achando a
tarefa pelo título.

**Os textos do "fora":** "Só tarefas com duração (2 sem duração fora)", na
carga e na Análise em Horas. Os textos vazios dos gráficos em Horas
("Nenhuma tarefa com horário neste período.") não mudaram: continuam
verdadeiros, porque só aparecem quando nenhuma tarefa tem duração.

## Fase 57 — API: o progresso das metas

**O `hoje` é obrigatório no `GET /metas`** (422 sem ele), porque a situação e
o período atual dependem dele. Criar, editar e encerrar continuam
respondendo a `Meta` sem o progresso; depois delas, a tela relê a lista.

**O histórico nunca traz o período atual** (decisão do subcoordenador). O
contrato dizia que, na semanal encerrada, o histórico vai "até `ate`", e o
período atual dela é a última semana: a mesma semana sairia duas vezes, e a
tela Metas (59) teria de tirar uma. Ficou uma regra só, para a em andamento
e para a encerrada: o período atual mais o histórico dão todas as semanas,
sem repetir nenhuma. Na encerrada, o histórico vai até a semana anterior à
do `ate`; a encerrada de uma semana só fica com o histórico vazio. O
`design.md` §4.5 diz isso.

**A semanal com `de` depois de `hoje`** (o relógio do navegador atrasado) é
`futura`, com a primeira semana como período atual e o histórico vazio. O
`futura` vence os outros vereditos: o período que não começou é futuro,
mesmo com uma adiantada que já chegou ao valor. O primeiro e o último dia do
período estão em andamento.

**O `PERIODO_MAXIMO_DIAS` é o tamanho de cada leitura, não um corte.** As
ocorrências de todas as metas do usuário se montam juntas, nos períodos que
se cruzam, em pedaços de até 3660 dias, e o histórico de uma semanal de mais
de dez anos vem inteiro. O `hoje` não tem teto: um `hoje` muito adiantado
no navegador faz ler da criação até ele (o revisor mediu ~180 ms na parte
pura com 50 leituras de dez anos, mais a expansão no banco). Aceito, por ser
usuário único e para o histórico não ser cortado.

**Valor e número na unidade gravada:** percentual, vezes ou minutos (a meta
de 10 h tem `valor: 600`). A tela converte.

**As vezes contam por uma `SomaDoQueConta` por categoria,** ao lado da
`SomaDaAnalise`, que dá a produtividade e as horas; o módulo `analise/` não
mudou. O `idsDoAlvo` de `ProgressoMeta.ts` decide as categorias do alvo nas
vezes, ao lado do `ramosDe` da Análise: hoje são iguais, e o teste de
referência pega se divergirem. Quem mudar um muda o outro.

**O `GestorMeta` recebe o `RepositorioTarefa`.** O `GestorCategoria.spec.ts`,
que monta um `GestorMeta`, ganhou o argumento; os testes da 54 do
`listar` passaram a mandar `hoje` e a comparar a definição com
`objectContaining`, porque a resposta cresceu (a forma exata é conferida
pelos testes novos).

**O `design.md`** ganhou o §4.5 (a regra das metas) e mudou o §8.4 (as duas
rotas), o §8.1 (as metas entre as regras da API) e o §10 (o teste de
referência das metas).

## Fase 58 — App: o tempo realizado na tela

**Salvar o tempo nos detalhes fecha os detalhes,** como concluir e o "Não
fiz" (o molde da 34), e abre o aviso "Tempo alterado · Desfazer". A ação
`"alterarTempo"` entrou em `ACOES_COM_DESFAZER` (`entities/alteracao`). A
tela nunca manda `minutos: null`: voltar ao planejado é desmarcar e concluir
de novo, que a API já faz.

**Na edição, o tempo vai antes do `PATCH`.** Com "Esta e as seguintes", a
ocorrência pode sair da série de antes, e o `PUT` com a `dataOriginal`
depois do `PATCH` daria 404. Os dois registram `"editar"`, sem desfazer,
como toda a edição (design §5.9). O campo "Feito em" da edição só aparece na
tarefa que abre concluída com duração (a rota recusaria o tempo da que ganha
a duração na própria edição) e some com "Dia inteiro" e a Duração vazia.

**"Em quanto tempo foi feita" é um getter da entidade** (`minutosFeitos`,
em `Tarefa` e `Ocorrencia`): o realizado, ou o planejado sem ele; nulo na
pendente, na "Não fiz", na sem duração e na série. Não é conta de pontos nem
de horas: é a escolha do que a linha mostra.

**Os pontos concluídos passam por um formatador só,**
`pontosComUmaCasa` (`shared/lib/pontos.ts`), em milésimos inteiros e depois
em décimos, para baixo. Nada soma pontos no cliente. Nas medidas da Análise,
o singular sai do texto formatado ("1 ponto" para 1 e para 1,04); no "N de M
pontos", segue o total.

**O `CampoDuracao` não ganhou prop:** o rótulo "Feito em" do campo é o
próprio texto da linha ("Feito em [h] [min] de 5 h").

## Fase 60 — App: o painel "Metas da semana"

**A pizza do planejado mora dentro do painel Produtividade.** Recolher o
painel esconde o percentual, a barra, os pontos, o "Planejado", a pizza e a
legenda. A pizza continua de `features/analise` e entra pelo `children` do
`PainelProdutividade`, composta na `RotaAgenda`; o cabeçalho com a seta saiu
para `shared/ui/SecaoRecolhivel.tsx`, sem mudar o DOM, e serve às duas seções
(uma feature não importa a outra). O `design.md` §4.3 e §5.2 dizem isso.

**Os textos da linha, que o escopo não fixava** (o `design.md` §4.3 os
descreve; a tela Metas da 59, feita ao mesmo tempo, pode ter escolhido
outros, e a 61 alinha):

- o alvo é o caminho da categoria ("FAR › Habilidades sociais"), porque duas
  subcategorias podem ter o mesmo nome;
- "1 de 1 vez", no singular; a produtividade sem nada que conte escreve "— de
  80%", com "Sem tarefas" à direita;
- a barrinha é o número sobre o valor, cheia no valor e saturada (vezes e
  horas passam dele); "72% de 80%" desenha 90%;
- a `futura` fica sem marca, como a em andamento;
- o fim da fixa ganha o ano quando ele não é o ano de **hoje** ("até
  15/01/2027"). O construtor comparava com o ano da data exibida, e a mesma
  semana da virada do ano saía com dois textos conforme o dia da URL
  (decisão do subcoordenador, depois da revisão).

**A consulta leva o domingo da semana, e a chave é a semana mais o `hoje`.**
No Dia, andar dentro da mesma semana não pede de novo; trocar de semana ou
virar o dia descarta as metas de antes no mesmo render (nada de outra semana
aparece, nem na falha). O gatilho de reler é a `versao` do `useOcorrencias`,
o mesmo da Produtividade. A carga é um hook da feature, no desenho do
`ProvedorAnalise`, porque o `useConsulta` é privado de `entities/produtividade`.

**`entities/meta` só com o que o painel usa** (`MetaDaSemana`,
`ProgressoDaMetaDaSemana` e `metasDaSemanaService`), com nomes próprios e um
único `index.ts` no slice, porque a 59 cria a entidade ao mesmo tempo. A
formatação e o veredito ficam em `features/metas-da-semana/ui/_formatacaoDaMeta.ts`.
Quem integrar a segunda das duas fases junta as exportações; o tipo do
progresso e a formatação ficam em dobro até alguém unificá-los.

## Fase 59 — App: a tela Metas

**Os campos de data do Personalizado foram para `@/entities/visao`.** O
contrato pedia "os campos de data do Personalizado da Análise", que eram
privados de `features/analise`: uma feature não importa outra, e `shared` não
pode depender do `ehDataExibivel` da visão. O construtor os moveu com `git mv`
(`CampoData`, `lerDataDigitada`/`formatarDataDigitada`,
`validarPeriodo`/`camposDoPeriodo`), sem mudar o comportamento, e a Análise
passou a importá-los de lá.

**"Todas as tarefas" vem do próprio `CampoCategoria`,** pela prop opcional
`semCategoria` (`@/entities/tarefa`), que põe a opção sem categoria no topo da
lista. Sem a prop, nada muda na tarefa e no backlog.

**O "Encerrar" desabilitado espelha a recusa da API.** A regra (`de` no
domingo da semana de hoje ou depois) mora em `features/metas/model/acoes.ts`,
com a mesma comparação do `GestorMeta` e o mesmo `hoje`; cobre também a
semanal futura (o relógio atrasado), que a API recusa com o mesmo 409. Se as
duas divergirem um dia, o 409 aparece na confirmação.

**O ano das datas, data a data, como no painel da 60** (decisão do
subcoordenador, depois da revisão): cada data que não é do ano de hoje leva o
ano, no intervalo da fixa ("de 01/11 a 31/01/2027"), no "Começa em", no "até"
e nas semanas do histórico ("20–26 dez. 2026"). O construtor tinha posto o ano
nas duas datas do intervalo quando uma delas o pedia, e o histórico nunca o
punha; assim o mesmo 31/01 sairia de dois jeitos entre a tela e a gaveta.

**A semana neutra do histórico escreve o número,** "4–10 out. · — de 80%",
com a marca "Sem tarefas" do veredito neutro do cartão no lugar do ✓/✗, como
o painel da 60 escreve a neutra.

**O formulário da meta** abre em Produtividade e Toda semana, sem alvo nem
valor; trocar a medida esvazia o valor. O valor de horas tem caixas próprias
(o `CampoDuracao` tem o teto de 23 h 59 dentro dele). Editar só habilita o
Salvar com uma mudança que vale, e o valor que se edita é o do período atual.

**A massa `080-metas.sql`** (usuário 7) tem também tarefas de setembro, para o
histórico mostrar ✓ e ✗ com o valor antigo, e uma fixa encerrada a mais
(Saúde, horas), para as Encerradas mostrarem o resultado final da fixa. A
primeira categoria criada pela API passa a ser a 89 e a primeira meta, a 9.

**Na integração com a 60**, o `index.ts` de `entities/meta` soma as
exportações das duas fases. O tipo do progresso (`ProgressoDaMeta` e
`ProgressoDaMetaDaSemana`, da mesma forma), a barra e a formatação dos
textos ficam em dobro, uma cópia em cada feature, até alguém unificá-los
(pendência).
