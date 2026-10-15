# Decisões tomadas durante a construção — v2

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê. As das versões anteriores
estão em [../v1/decisoes.md](../v1/decisoes.md) e
[../v1.1/decisoes.md](../v1.1/decisoes.md).

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 20 — decisões do usuário (13/10/2026)

As perguntas *(produto)* do [escopo.md](escopo.md) §10, e uma dúvida da lista
inicial.

| # | Pergunta | Decisão |
|---|---|---|
| 21 | Excluir uma categoria com subcategorias | **Exclui junto**: a categoria e as subcategorias saem juntas, desde que nenhuma delas tenha tarefa. Se alguma tiver, a ação é recusada e diz qual. |
| 22 | Desfazer na tela Categorias | **Não há desfazer.** Excluir pede confirmação num diálogo. Arquivar se reverte desarquivando; renomear, trocar a cor e mover se refazem à mão. |
| 23 | A gaveta de navegação | **Como a barra lateral de hoje:** começa aberta, empurrando o conteúdo; o ≡ recolhe e mostra; o estado vale para as três telas. Na Análise e em Categorias ela mostra só a lista de telas. |
| 24 | O nome da categoria FAR na lista inicial | **"FAR"**, só a sigla. |

---

## Antes da fase 20 — decisões técnicas da montagem do plano

Tomadas ao detalhar as fases, sem pergunta (escopo §10, os itens sem
*(produto)*).

**Treze fases, com a API e a tela separadas, como na v1.**
A categoria e o término mexem nos mesmos arquivos da tarefa na API
(`GestorTarefa`, `RepositorioTarefaEmBDR`, o validador, a montagem das
ocorrências). Por isso as fases de API que tocam a tarefa vão em fila: o
término (21) e depois a categoria na tarefa (22). O módulo de categorias (20)
e a gaveta (23) não tocam a tarefa e rodam ao lado delas. A Análise tem a
regra na API (29) e a tela em duas fases (30 e 31), porque gráficos, período e
tabela não cabem num contexto só.

**A categoria fica obrigatória só na fase 27, junto com o campo na tela.**
Se a API passasse a exigir a categoria antes de a tela mandá-la, todo E2E que
cria tarefa quebraria, e nenhuma fase pode commitar com a verificação
falhando. Então a coluna nasce nula (migração 005), a API a aceita opcional
(fase 22), e a 27 faz as três coisas juntas: a migração que a torna
obrigatória, a API que a exige e o campo no popover e na página.

**Três migrações, e a guarda do escopo fica na última.**

- `005` (fase 20): a tabela `categoria`, a lista inicial de cada usuário e as
  colunas `categoria_id`, nulas, em `tarefa` e `ocorrencia`. Coluna nula não
  quebra uma imagem antiga do diário.
- `006` (fase 21): `hora_fim` em `tarefa` e `ocorrencia`. Preenche as tarefas
  que já existirem com o início + 1 h e limpa o diário `alteracao`, porque uma
  imagem sem `hora_fim` voltaria com a hora preenchida e o término nulo.
- `007` (fase 27): a guarda do escopo §7 (qualquer tarefa no banco → falha com
  mensagem clara, sem mudar nada), `categoria_id` obrigatória e o diário
  limpo.

A 005 e a 006 não dependem uma da outra: o migrador aplica as pendentes em
ordem de nome, e as duas podem chegar à `main` em qualquer ordem.

**A lista inicial é uma função SQL da migração 005.**
A migração a chama para cada usuário que já existe. O `pnpm usuario:criar`
(que grava direto no banco), o `POST /usuarios` e a massa de teste a chamam
para o usuário novo. É um lugar só para a lista. Cores: Saúde verde, FAR rosa,
Carreira azul.

**A paleta tem dez cores, guardadas por nome.**
`vermelho`, `laranja`, `amarelo`, `verde`, `turquesa`, `azul`, `anil`,
`roxo`, `rosa` e `cinza`. A API guarda e valida o nome; o app transforma cada
nome em dois tokens CSS, um por tema. A fase 26 escolhe os valores, com
contraste de pelo menos 4,5:1 entre o texto do bloco e o fundo nos dois
temas.

**O nome da categoria tem de 1 a 40 caracteres, sem os espaços das pontas.**
Nomes iguais entre irmãs não valem, sem diferença de maiúsculas, contando as
arquivadas (desarquivar não pode criar um par repetido). Em pais diferentes,
valem ("Geral" em Saúde e em Carreira).

**Arquivar guarda o instante, e desarquivar devolve o que saiu junto.**
Arquivar uma categoria arquiva, no mesmo instante, as subcategorias ativas
dela. Desarquivá-la devolve ela e as subcategorias com esse mesmo instante; uma
subcategoria arquivada antes, sozinha, continua arquivada. Desarquivar uma
subcategoria de categoria arquivada é recusado.

**Mover vale só para a subcategoria, de uma categoria para outra.**
Uma subcategoria não vira categoria, e uma categoria não vira subcategoria.
Mover para uma categoria arquivada é recusado.

**A categoria arquivada só é aceita se já é a da tarefa.**
Criar uma tarefa numa categoria arquivada, ou trocar para uma, é recusado.
Editar outro campo de uma tarefa que já está numa arquivada continua valendo, e
"Esta e as seguintes" leva a categoria dela para a série nova.

**Desfazer que esbarra numa categoria excluída responde 409.**
Excluir uma tarefa, excluir a categoria (agora vazia) e desfazer a exclusão da
tarefa traria de volta uma linha que aponta para uma categoria que não existe.
O desfazer recusa ("Não foi possível desfazer"), como já faz com a alteração
que não é a última.

**O término ausente na API vem do padrão, e mover mantém a duração.**
`POST /tarefas` com hora e sem `horaFim` grava o início +
`DURACAO_PADRAO_MINUTOS`. `PATCH` com hora nova e sem `horaFim` mantém a
duração que a tarefa tinha (ou usa o padrão, se ela era de dia inteiro). É a
regra do mover (escopo §3) e fica na API (design §8.1). De quebra, a tela
continua funcionando entre a fase 21 e a 25, antes de ter o campo.

**`GET /ocorrencias` traz a véspera que atravessa a meia-noite, e a
produtividade não muda.** A tarefa conta inteira no dia do início (escopo §2):
a ocorrência da véspera vem na lista só para a grade desenhar a parte da
manhã, e nenhuma soma a conta no período.

**A altura mínima do bloco é de 30 minutos, e a sobreposição usa o bloco
desenhado.** O `MINUTOS_BLOCO_TAREFA` vira `MINUTOS_MINIMOS_BLOCO`. Uma tarefa
de 10 min ocupa 30 min na grade, para caber o título. Duas tarefas cujos blocos
desenhados se cruzam ficam lado a lado, como no Google; para tarefas de 30 min
ou mais, isso é a duração real.

**A parte da manhã de uma tarefa que atravessa a meia-noite não se arrasta.**
Um clique nela abre os detalhes. O arraste começa pela parte do dia do início.
Arrastar as duas pedia duas âncoras para a mesma ocorrência.

**Os campos da criação se chamam "Início" e "Término".**
O "Hora" de hoje vira "Início", e o término vem ao lado, como no Google.

**Os campos novos dos formulários moram num lugar só.**
O popover rápido e a página de edição repetem os campos de data, hora e peso
(pendência da fase 13). O término e a categoria nascem uma vez, em
`entities/tarefa/ui`, e as duas features os usam.

**Salvar sem categoria fica desabilitado, como sem título.**
É o comportamento que o popover já tem para o título.

**As URLs.**

| Tela | URL |
|---|---|
| Categorias | `/categorias` |
| Análise, Semana, Mês e Ano | `/analise/semana/2026/10/6`, `/analise/mes/2026/10/6`, `/analise/ano/2026/10/6` (a data de referência, como na agenda) |
| Análise, Personalizado | `/analise/personalizado/2026-10-01/2026-10-06` |
| Análise sem período | `/analise` → a semana de hoje |

A Análise abre no período da agenda: Dia e Semana → a semana daquele dia;
Mês → o mês. O link "Agenda" da gaveta volta à última visão da agenda aberta
na aba (ou à raiz). O alternador Pontos | Horas e a categoria aberta no
detalhe não vão para a URL.

**A fatia das barras sai do tamanho do período, e a API decide.**
Até `FATIA_DIARIA_MAXIMA_DIAS` (14) dias, por dia; até
`FATIA_SEMANAL_MAXIMA_DIAS` (92), por semana de domingo a sábado; acima, por
mês. As semanas e os meses são cortados nas bordas do período. A Semana cai
por dia, o Mês por semana e o Ano por mês, como o escopo pede; o
Personalizado segue a mesma regra.

**Os gráficos usam o `Chart` do shadcn (Recharts).**
É o que a skill do shadcn manda para gráficos, e ele dá pronto o tooltip com o
valor, o eixo e a grade, além dos casos de borda (fatia de 100%, fatias
minúsculas, escala das barras). O que o E2E precisa passa pelo `<Cell>`: no
Recharts 3, as props dele chegam ao `<path>` da fatia e ao retângulo do
segmento, então `aria-label` e `role` dão a cada um o nome acessível
("Saúde: 40 pontos, 35%"), e o `onClick` do `Pie` e do `Bar` abre o detalhe.
A animação fica desligada (`isAnimationActive={false}`), para o teste não
esperar a transição. O peso da biblioteca não conta num app local. *(14/10/2026:
substitui o "SVG próprio, sem biblioteca" da montagem, que se apoiava na
navegação por teclado em cada fatia; o `CLAUDE.md` tirou a acessibilidade do
escopo.)*

**A casca fica acima das rotas.**
Para o estado da gaveta valer nas três telas, a casca vira a moldura comum da
Agenda, da Análise e de Categorias (rota de layout), e cada tela põe no
cabeçalho os controles dela.

**O cabeçalho da Análise mostra o indicador de produtividade do período dela;
o de Categorias não mostra nenhum.** A produtividade "sempre exposta" é a de um
período, e Categorias não tem período.

**Horas viajam em minutos inteiros.** A API soma minutos; a tela escreve
"12 h 30".

**Os tons das subcategorias são calculados no app.** É apresentação: a mesma
cor da categoria, mais clara ou mais escura por subcategoria, nos dois temas.

**O bloco fantasma da criação fica com a cor neutra de hoje.** A cor da
categoria pinta as tarefas gravadas (fase 28); o fantasma não espera a
escolha.

**A tag da versão é `v2.0`.** A pasta não tem ponto (README do plano).

---

## Fase 20 — Categorias na API

**As respostas das rotas de categoria vêm sem envelope.** O `GET /categorias`
devolve o array da árvore; o `POST` e o `PATCH`, a categoria como o `GET` a
mostra; o `DELETE` responde 204 sem corpo.

**As mensagens de 409 vêm em pt-BR com acento; as de 422 e 404 seguem o
ASCII das tarefas.** A tela de Categorias (fase 26) mostra a de 409 como veio.
Ao excluir, a mensagem diz todas as que têm tarefa, em ordem de pt-BR.

**`paiId` inexistente ou de outro usuário responde 404**, como o `:id`. E
`paiId: null` no `PATCH` responde 422 ("paiId deve ser o id de uma
categoria"), para qualquer alvo: quem mandar o objeto inteiro como o `GET` o
mostra não deve mandar o `paiId` de uma categoria.

**Apagar o usuário apaga as categorias dele** (`on delete cascade`, como o
`alteracao`). Sem isso, todo usuário nasceria preso às suas doze categorias.
O `design.md` §8.3 diz isso.

**Na ocorrência editada, `categoria_id` nulo quer dizer "sem categoria", não
"a da série".** A fase 22 grava a categoria em toda linha editada, como o
peso; o banco só pega o esquecimento na fase 27, que pede o `categoria_id` na
editada.

---

## Fase 21 — Término na API

**`horaFim: null` quer dizer "sem término", e não "use o padrão".**
*(Construtor da fase 21, aceito pelo subcoordenador e pelo revisor.)*
O "sem `horaFim`" do contrato é o campo ausente. `null` só vale quando o
resultado não tem hora (`{ hora: null, horaFim: null }`); com hora, 422
`horaFim e obrigatorio quando ha hora`. Bate com o escopo §3 (obrigatório
quando há hora, nulo no dia inteiro).

**A tarefa que termina à 00:00 em ponto não atravessa a meia-noite.**
*(Construtor da fase 21.)* 23:00 – 00:00 dura 1 h e não tem parte no dia
seguinte: a véspera do `GET /ocorrencias` não a traz, e a grade (fase 24) a
desenha inteira na coluna do início.

**Em "Esta e as seguintes" e "Todas", a hora e o término que não vieram são
os da série; a duração mantida é a da ocorrência pedida.** *(Construtor da
fase 21; o revisor achou a consequência para a tela.)* É a regra de todos os
campos desde a fase 05: o que não vem no corpo sai da série. A hora nova sem
término mantém a duração do bloco que o usuário arrastou (a edição "Esta
tarefa" dele, se houver). Consequência: mandar **só** o término numa
ocorrência cuja hora "Esta tarefa" mudou combina a hora da série com o
término novo (série 09:00 – 10:00, ocorrência 14:00 – 15:00, término 16:00
com "Todas" → série 09:00 – 16:00), e numa série de dia inteiro dá 422. Por
isso o `PATCH` da tela leva `hora` e `horaFim` juntos quando qualquer um dos
dois mudou, como o contrato da 25 já pede. Caso de borda aceito: só o término
com "Todas", numa ocorrência que "Esta tarefa" deixou de dia inteiro, vale se
a série tem hora (a edição da ocorrência é descartada, como sempre em
"Todas").

**A véspera mora só na rota.** *(Construtor da fase 21.)*
`GestorTarefa.listarOcorrencias` lê `[de − 1, ate]` e guarda, do dia
`de − 1`, só as ocorrências que atravessam a meia-noite. O
`ocorrenciasDoPeriodo` continua exato (`[de, ate]`), e a produtividade lê
pelo `listarDoPeriodo` e pelo `percorrerPesos`, que não mudaram. A fase 29
soma pelo período exato, sem a véspera. Com `de = 0001-01-01`, não há
véspera (em vez de um 500).

**A 006 não reescreve a `ocorrencia_campos_so_editada` da 003.**
*(Revisor da fase 21.)* A garantia de que a linha não editada não tem término
já vem das restrições: a da 003 obriga `hora` nula nela, e
`ocorrencia_hora_fim_com_hora` obriga então `hora_fim` nulo. Recriar a
restrição com o mesmo nome colidiria com a 005 (fase 20), se ela também a
reescrever para a `categoria_id`: num banco novo (005 → 006) a versão da 006
apagaria a da 005 sem aviso, e a ordem de chegada à `main` deixaria os
bancos com restrições diferentes sob o mesmo nome.

---

## Fase 22 — A tarefa ganha categoria, na API

**`categoriaId: null` no `POST` vale como ausente; no `PATCH`, é 422.**
*(Subcoordenador da fase 22.)* No `POST`, como `cor` e `paiId` na fase 20:
sem categoria, enquanto ela é opcional. No `PATCH`, ausente não muda, e nulo
já é recusado (`categoriaId deve ser o id de uma categoria`), como a fase 27
pede ("no `PATCH`, nunca nulo"). A 27 só vira a chave do `POST`.

**A arquivada que "já é a da tarefa" é a atual da ocorrência pedida ou a da
série.** *(Subcoordenador da fase 22.)* Na série, em qualquer escopo, o
`categoriaId` arquivado é aceito quando é igual à categoria da ocorrência
pedida (a da edição "Esta tarefa" dela, se houver) ou à da série; na avulsa,
à da tarefa. No `POST`, nenhuma é atual: arquivada é sempre 409, com a frase
do pai arquivado da fase 20 (`A categoria "X" está arquivada.`). A categoria
inexistente ou de outro usuário é 422 (`categoriaId: categoria nao
encontrada`).

**O desfazer devolve a categoria como era, arquivada ou não.**
*(Subcoordenador da fase 22.)* Só a categoria excluída depois recusa o
desfazer: a restauração esbarra na chave (`23503` em `tarefa_categoria_fk` ou
`ocorrencia_categoria_fk`), e a API responde 409 `A categoria da tarefa foi
excluida`, sem mudar nada e sem marcar a alteração como desfeita.

**Excluir uma ocorrência com "Esta tarefa" tira dela a edição.**
*(Revisor e subcoordenador da fase 22; muda o comportamento da fase 05.)* A
linha fica só excluída (`editada = false`, os campos da edição nulos,
`categoria_id` inclusive; a conclusão fica). Sem isso, a ocorrência editada
para outra categoria e depois excluída prendia essa categoria (a chave
`on delete restrict` e a recusa de excluir da fase 20 a contam), sem nenhuma
tarefa visível nela. O desfazer não perde nada, porque a imagem guarda a
linha inteira. O `design.md` §8.3 diz isso.

**A tarefa 100 da massa (usuário 2, isolamento) tem uma categoria só dela,
"Isolamento".** *(Construtor da fase 22.)* Numa categoria da lista inicial, a
mensagem de excluir afirmada pelo spec da fase 20 mudaria. O usuário 2 da
massa tem 13 categorias, e a primeira criada pela API recebe o id 50 (não
mais 49). Nos specs e na massa, ache sempre pelo usuário e pelo nome.

---

## Fase 23 — Gaveta de navegação

**A agenda tem uma rota por visão, e não `:visao/...`.**
O React Router escolhe a rota mais específica, não a primeira da lista, e
`:visao/:ano/:mes/:dia` ganhava de `analise/*`:
`/analise/personalizado/2026-10-01/2026-10-06` caía na agenda e ia para `/`.
Com `dia/...`, `semana/...` e `mes/...`, a agenda não disputa caminho com
nenhuma outra tela, e a ordem das rotas deixou de importar. Um primeiro
segmento desconhecido cai no `*` e vai para `/`, como antes. Substitui o "as
rotas da Análise vêm antes da rota da agenda" do contrato.

**A tela põe os controles dela na casca por portais.**
`NoCabecalho` e `NaGaveta` (`@/features/casca`) levam os filhos para o
cabeçalho e para a gaveta. Na árvore do React eles ficam onde a tela os
declarou, e os provedores da tela valem neles: o indicador e o painel da
Agenda leem a produtividade dela, e a Análise (fase 30) faz o mesmo. A casca
não conhece tela nem URL; a rota de layout (`routes/casca/RotaCasca.tsx`)
monta os destinos dos links.

**`SEMANAS_MINICALENDARIO` virou `SEMANAS_SELETOR_DATA`, e não saiu.**
O seletor de data da calculadora usa as mesmas seis semanas, e a calculadora
fica no painel até a fase 30. O design §9 tem a constante nova.

**O Personalizado inválido segue as regras da calculadora.** O contrato
mandava ignorar o período inválido sem dizer o que é inválido no
Personalizado. Vale o que a calculadora já aceita (design §4.3): datas
`AAAA-MM-DD` que existem, na faixa exibível, `de` até `até`, e no máximo
`PERIODO_MAXIMO_DIAS`. O resto vai para a semana de hoje. A URL da Análise
vai para a forma canônica (sem zeros à esquerda), como a da agenda.

**"Análise" sem agenda anterior aponta para a semana de hoje, e não para
`/analise`.** O link já leva à URL final, sem redirecionar.

**A raiz fica sob a casca.** "Agenda", aberto antes de qualquer agenda na aba,
leva a `/` sem remontar a casca, e a gaveta não volta ao padrão.

**Os tokens do Criar saíram do `index.css`.** *(Decisão do subcoordenador.)*
Ficaram sem uso com o botão; o arquivo não era da fase, mas nenhuma outra fase
de tela rodava ao mesmo tempo.

**O contrato 31 ganhou a `RotaAgenda`.** *(Emenda do subcoordenador.)* A pizza
do planejado entra na gaveta pelo `NaGaveta` da `RotaAgenda`, que fica em
`routes/agenda`, fora do que o contrato da fase 31 possuía.

---

## Fase 24 — A grade desenha a duração

**O texto do bloco passa a duas linhas a partir de 45 minutos desenhados.**
*(Construtor, aceito pelo revisor.)* O limiar mora em
`grade-horarios/ui/_medidas.ts`, e não no design §9: é medida do texto (duas
linhas de `text-xs`, o respiro e a borda na hora de 48 px), como o
`ALTURA_DA_LINHA_PX` do Mês.

**O fantasma do arraste tem a duração inteira sobre a grade.** *(Construtor.)*
Também na tarefa que atravessa a meia-noite, pega pela noite: ela anda com a
duração toda. Fora de uma coluna de horários, o fantasma tem a altura do bloco
pego, como na fase 14.

**O fantasma da criação que passa da meia-noite continua na manhã seguinte.**
*(Construtor.)* Pela mesma conta dos blocos, porque a API grava a tarefa
atravessando. A duração dele mora só em `trechoDoFantasma`, onde a fase 25
liga o término digitado.

**A atualização otimista do arraste desenha o término no destino.**
*(Construtor, aceito pelo revisor.)* A hora nova mais a duração, só para o
bloco não encolher até a recarga. O `PATCH` continua só com a data e a hora.

**A massa da duração usa subcategorias que o E2E de Categorias não exclui.**
*(Decisão do subcoordenador.)* O `categorias.spec.ts` (fase 26) exclui
"Carreira" e "Sono" esperando sucesso; com tarefa nelas, a API recusa. A
massa `040-grade-duracao.sql` fica nas subcategorias de FAR e de Saúde que
nenhum cenário exclui. Quem puser tarefa da massa em categoria (fases 22, 27
e 28) precisa do mesmo cuidado.

**Pressionar a parte da manhã e soltar num vazio não abre a criação.**
*(Decisão do subcoordenador, achado do revisor.)* A manhã não se arrasta e,
sem isso, o clique que o navegador manda ao soltar caía na coluna e abria a
criação ali, fácil de acontecer na visão Dia.

---

## Fase 25 — Término no popover, na página e nos detalhes

**O par Início e Término mora em `entities/tarefa/ui/CamposHorario.tsx` e não
guarda estado.** *(Construtor, aceito pelo revisor.)* Cada formulário (popover
e página) o controla; a regra do Google (pôr o início leva o término 1 h
depois, mudar o início leva o término junto) é pura, em
`entities/tarefa/model/horario.ts`. É o único campo de hora do app.

**O término às 00:00 em ponto não mostra "(dia seguinte)".** *(Construtor,
aceito pelo revisor.)* Segue a decisão da fase 21: 23:00 – 00:00 fica inteira
no dia do início, na API e na grade.

**Com um campo incompleto, o término não anda e o Salvar fica desabilitado
sem aviso.** *(Construtor, aceito pelo revisor.)* O fantasma usa 1 h enquanto
isso, e o aviso é só do término igual ao início, como pede o contrato. Por
isso, apagar a hora do Início e digitar outra perde a duração: o término vai
para 1 h depois do início novo. A tela mostra antes de salvar.

**O fantasma da criação tem o texto em duas linhas** (título e intervalo)
pelo mesmo limiar do bloco (fase 24). *(Construtor, aceito pelo revisor.)* O
nome acessível não mudou. A marcação repete a de `_TextoDoBloco.tsx`.

**O `DURACAO_PADRAO_MINUTOS` (design §9) também põe o término no
formulário.** *(Construtor.)* A célula do §9 dizia que o app só desenhava o
fantasma com ela.

---

## Fase 26 — Tela de Categorias

**O cenário "excluir uma categoria com tarefa" responde o 409 por
`page.route`.** *(Decisão do subcoordenador.)* No branch da fase, nenhuma
tarefa da massa tinha categoria (quem dá é a fase 22, que corria ao lado) e a
API ainda não aceitava `categoriaId`. O spec intercepta o `DELETE` e responde
o corpo exato da API (`{ codigo: "RegraNegocioException", errors: [...] }`),
como o `editar-tarefa.spec.ts` já fazia com um 422. A recusa em si é testada
na API (fases 20 e 22). O contrato 27 (tarefa 7) foi emendado para trocar o
`page.route` por uma tarefa real da massa: a 27 possui a massa e o E2E, e
roda depois da 22.

**O provedor das categorias fica acima do roteador, sob a sessão.**
*(Construtor.)* Em `app/App.tsx`, dentro do `ProvedorAlteracoes`: vale nas três
telas da casca e nas páginas da tarefa (`/tarefas/nova` e a edição, que a
fase 27 usa). Carrega quando chega o usuário da sessão e de novo no
`recarregar`; sem sessão, não pede nada.

**A cor da categoria pinta por variável CSS, não por classe.** *(Construtor.)*
A cor vem da API em tempo de execução, e a classe montada assim não existe
para o Tailwind: `tokensDaCor(cor)` dá `var(--categoria-<cor>)` e o
`-foreground`, para `style` e para `fill` no SVG. As classes
`bg-categoria-*` existem para quem as escreve por extenso. No claro, tons
escuros com texto branco (o amarelo, com texto escuro); no escuro, tons
claros com texto escuro. A tabela está no design §6.

**"Nova categoria" e "Nova subcategoria", e não "+ Categoria".**
*(Construtor, aceito pelo revisor.)* O "+" é o ícone; o nome do botão diz a
ação. O design §5.10 usa os nomes novos.

**A subcategoria não tem amostra de cor na lista.** *(Construtor.)* A cor é da
categoria (escopo §1); uma amostra por linha confundiria a da categoria com a
das filhas. Quem pinta usa `buscar(id).cor`, que dá a cor do pai.

**O menu de cada linha oferece o que a API ainda pode recusar.**
*(Construtor.)* Desarquivar a subcategoria de uma categoria arquivada, por
exemplo: o app não decide a regra da árvore, e a recusa aparece na linha.

**O seletor de cor usa o `RadioGroup` do Radix direto.** *(Construtor, aceito
pelo revisor.)* O `RadioGroupItem` do shadcn é um anel com um ponto em
`bg-primary`, e mudar a cor dele por `className` é o que a skill do shadcn
proíbe. O nome da cor é o nome acessível de cada amostra, porque o E2E a acha
por ele.

---

## Fase 27 — Categoria obrigatória

**O filtro do campo procura o trecho em qualquer parte do caminho.**
*(Decisão do subcoordenador.)* Sem diferença de maiúsculas e acentos, em
"Saúde › Sono", e não só no nome: é o caminho que faz "sau" trazer as filhas
de Saúde, como o contrato pede. Por isso "so" traz também "FAR › Habilidades
sociais" e "Carreira › Concursos", e o E2E afirma a lista exata. A regra é a
função pura `filtrarCategorias`, em `entities/categoria/model`; o filtro
difuso do `cmdk` fica desligado.

**O campo é o Combobox do shadcn para Radix: um botão que abre um `Popover`
com o `Command` (cmdk).** *(Construtor, aceito pelo revisor.)* Digitar filtra
dentro da lista aberta, e não no gatilho. Setas e Enter vêm do `cmdk`, sem
teclado próprio (o `CLAUDE.md` tirou a acessibilidade do escopo). O Esc fecha
só a lista porque o Radix fecha só a camada mais alta. O Enter que escolhe não
salva o popover porque o `cmdk` cancela o evento e a lista abre num portal,
fora do `<form>`. O `combobox` novo do shadcn traz o `@base-ui/react`, e o Esc
dele fecharia o popover de criação junto. O `command.tsx` e o
`input-group.tsx` foram vendorizados à mão, a partir do `--view` da CLI: o
`add` queria sobrescrever quatro vendorizados e escrevia
`import { cn } from "cn"`. Dependência nova: `cmdk` 1.1.1.

**Primeiro import de uma entidade em outra no app.** *(Construtor, anotado
pelo revisor.)* O `CampoCategoria`, em `entities/tarefa/ui`, lê
`@/entities/categoria` pela fachada (`useCategorias`, `filtrarCategorias`, a
amostra da cor). Nem o lint nem a skill de FSD proíbem, e é consequência de
"os campos novos dos formulários moram num lugar só" (montagem): o campo
precisa das categorias e mora na entidade da tarefa. A dependência vai só da
tarefa para a categoria.

**A categoria padrão dos testes é "Saúde › Alimentação".** *(Construtor, na
regra do subcoordenador.)* O `criar(titulo)` do `PopoverCriacao` e o
`escolherCategoriaPadrao()` do popover e da página a escolhem
(`CATEGORIA_PADRAO_DOS_TESTES`). Ela é uma das sete em que a massa do usuário 1
pode ter tarefa, porque o `categorias.spec.ts` exclui Carreira, as filhas
dela e Sono esperando sucesso.

**O `POST` sem categoria responde 422 `categoriaId e obrigatorio`; com
`null`, a mesma mensagem do `PATCH`.** *(Construtor.)* Em ASCII, como os 422
das tarefas.

**Sair da página com só a categoria mudada pergunta se descarta.**
*(Construtor.)* Como o término: a categoria conta em `formularioMudou`.

**O 409 da categoria arquivada não tem tratamento próprio no app.**
*(Construtor, aceito pelo revisor.)* A lista não oferece arquivada, e salvar
outro campo não manda a categoria, então ele só viria de uma corrida (a
categoria arquivada entre abrir e salvar). Se vier, o formulário mostra o
"Não foi possível salvar a tarefa." de sempre, sem uma terceira cópia da
frase.

**O seed dos testes para num banco que ainda tem a massa da 006.**
*(Achado do construtor.)* O `popular-dados-teste.cjs` aplica as migrações
pendentes antes de limpar a massa, e a guarda da 007 o barra. Num banco de
testes que está na 006 com a massa (o da worktree principal e o de cada vaga
que rebasear sobre a 27), rode `pnpm -C api db:recriar:teste` uma vez. Depois
disso o seed volta a funcionar como antes.

**Saíram os ramos da tarefa sem categoria que a 28 e a 29 deixaram.**
*(Emendas do contrato, feitas no rebase sobre as duas.)* Na Análise, a
ocorrência sem categoria que entrava só no total, com o teste dela e a
ressalva do design §4.4. Na agenda, a linha do `categoriaId` nulo em
`useCategoriaDaTarefa.ts`, e com ela a frase do design §6. O `COR_NEUTRA`
ficou: é a cor enquanto as categorias da sessão não chegaram ou quando a carga
falhou.

---

## Fase 28 — A cor da categoria na agenda

**A cor da tarefa sai de um hook da entidade de categorias.**
*(Construtor, aceito pelo revisor.)* `useCorDaTarefa({ categoriaId,
concluida })`, em `@/entities/categoria`, é o ponto único: `buscar(id).cor`
→ `tokensDaCor`. O tipo é estrutural (`TarefaPintada`), para a entidade de
categorias não importar a de ocorrência. Nenhuma feature tem tabela de cores.

**A concluída esmaece misturando a cor com o fundo.** *(Construtor, aceito
pelo revisor.)* `color-mix(in srgb, var(--categoria-<cor>) 25%,
var(--background))`, com o texto da concluída de antes
(`--tarefa-concluida-foreground`), e continua riscada. Segue o tema sozinha,
sem token novo. Os 25 % são medida visual, em `paleta.ts`, e não no design
§9, como o `MINUTOS_PARA_DUAS_LINHAS`.

**A cor neutra fica também para quando as categorias ainda não chegaram.**
*(Construtor, aceito pelo revisor.)* O `categoriaId` nulo é tratado numa
linha só, em `useCategoriaDaTarefa.ts`. Quando a fase 27 torna o tipo não
nulo, sai só essa linha. O `COR_NEUTRA` de `corDaTarefa` fica, porque é a cor
de uma tarefa cujo id o `buscar` não acha: a árvore da sessão ainda não
chegou, ou a carga falhou. *(A fase 27 tirou a linha.)*

**No Mês, o ponto da cor substitui o ícone na tarefa com hora.**
*(Construtor, aceito pelo revisor.)* É o "ponto antes da hora" do Google. A
tarefa sem hora fica com o fundo da cor e mantém o ícone.

**Nos detalhes, o quadradinho do título também pinta, com a cor da tarefa.**
*(Construtor, aceito pelo revisor.)* Na concluída, ele fica esmaecido, como
o bloco. A linha da categoria tem a amostra da categoria, com a cor cheia, e
o caminho.

**Os E2E esperam a cor exata da categoria, e não "diferente do token".**
*(Decisão do subcoordenador, achado do revisor.)* As categorias e as
ocorrências chegam por pedidos separados. Uma espera que só exige uma cor
diferente da cheia passava também com a neutra, e o cenário seguia antes da
cor chegar.

---

## Fase 29 — Análise na API

**O planejado é a soma da produtividade com o hoje no fim do período.**
*(Construtor, aceito pelo revisor.)* A Análise soma pelo `SomaDoPeriodo` da
produtividade: o concluído e o contam com o hoje do navegador, e o planejado
com `hoje = ate`, quando tudo o que está no período conta. Assim o "o que
conta" e o "está no período" não ganharam uma terceira cópia (pendência
"Regra duplicada na soma"). O `percorrerPesos` virou `percorrerContaveis`, e
a visita recebe os campos da ocorrência (peso, categoria, hora e término);
os campos da editada moram num lugar só (`camposDe`), usado pela lista do
`GET /ocorrencias` e pelas somas. Isso resolve a metade "peso da editada" da
pendência; `somar` × `somarVarias` continuam duplicados. O nome antigo segue
nos registros da fase 21 e no handoff 06.

**A "geral" é uma linha das subcategorias, com o id e o nome da própria
categoria.** *(Construtor.)* Vem primeiro, com `geral: true`, e nas fatias do
detalhe tem o mesmo id. A tela não precisa de um id inventado.

**As fatias vêm esparsas.** *(Construtor, aceito pelo revisor.)* Todas as
fatias do período vêm, e cada uma traz só quem concluiu algo nela; a tela
preenche os zeros. O tamanho do período para escolher a fatia conta as
pontas (a Semana tem 7 dias), ao contrário do `PERIODO_MAXIMO_DIAS`, que
limita `diasEntre(de, ate)`.

**A categoria das fatias: 404 se não é do usuário, 422 se é subcategoria.**
*(Construtor.)* Como o `:id` das categorias; o detalhe é de uma categoria. A
arquivada vale.

**Até a fase 27, a tarefa sem categoria entra só no total.** *(Construtor,
aceito pelo subcoordenador.)* Não há linha "sem categoria", e nesse intervalo
as categorias deixam de somar o painel quando existe uma (o design §4.4
ressalva). O banco de desenvolvimento não tem tarefas até a v2 acabar, então
isso só aparece nos testes. O contrato 27 foi emendado para tirar o ramo, o
teste dele e a ressalva quando a categoria virar obrigatória. *(Feito na
fase 27.)*

---

## Fase 30 — Análise: período, alternador e tabela

**A massa da Análise é de um usuário só dela.** *(Decisão do subcoordenador.)*
`050-analise.sql` cria o usuário 5 (`usuario.analise@example.com`, senha
`senha-correta`), com a lista inicial (categorias 50 a 61), Trabalho e FAR
arquivadas e as tarefas 60 a 75, todas com categoria. O usuário 1 não pode
ter tarefa em Carreira nem em Sono (o `categorias.spec.ts` as exclui), e uma
arquivada dele mudaria a tela de Categorias. Assim o exemplo do escopo §2 fica
literal (Carreira 100, 50, 62%), e a fase 31 afirma as fatias sobre uma massa
limpa. A primeira categoria criada pela API passa a ter o id 62, e o primeiro
usuário, o 6; nenhum spec dependia disso.

**"Planejado", e não "Planejamento".** *(Construtor, aceito pelo revisor.)* O
contrato usava "Planejado" nas colunas e "Planejamento · 4–10 out." no rótulo
(copiado do escopo §2). O rótulo é o cabeçalho da coluna, e um número tem um
nome só na tela: "Planejado · 4–10 out.", "Concluído · 4–10 out.",
"Cumprimento · 4–10 out.". O contrato 31 foi emendado (as pizzas e o rótulo da
gaveta) e passou a possuir `entities/analise`, onde entram as fatias.

**O indicador do cabeçalho da Análise lê o `ProvedorProdutividade`.**
*(Construtor, aceito pelo revisor.)* A rota monta o provedor com o período da
Análise e passa o mesmo `IndicadorProdutividade` da Agenda. O Total da tabela
vem do `GET /analise`, e os dois batem porque a API garante. O provedor pede
também o `GET /produtividade/dias`, que a Análise não usa (pendência).

**O período da Análise mora em `entities/visao`, e não em
`entities/analise`.** *(Construtor, aceito pelo revisor.)* O handoff 23
previa a descida para `entities/analise`, mas o módulo usa
`dataDosSegmentos`, `ehDataExibivel` e `periodoDaVisao`, e uma entidade não
importa outra. `entities/analise` ficou só com os dados (`analiseService`,
`ProvedorAnalise`, `useAnalise`).

**A calculadora mudou de feature, inteira.** *(Construtor, aceito pelo
revisor.)* `dataDigitada`, a validação, o campo, o seletor de data e a grade
dele foram de `features/produtividade` para `features/analise`; o resultado
da calculadora agora é a própria Análise. O painel da Agenda ficou com o
percentual, a barra e os pontos.

**O Personalizado navega a cada período válido, e escolhê-lo já leva a um
período.** *(Construtor, aceito pelo revisor.)* Escolher "Personalizado" no
seletor vai para a URL com os dias do período que estava na tela, então nunca
há Personalizado sem período. Cada mudança nos campos que forma um período
válido e diferente do da URL navega (e empilha no histórico); erro ou campo
incompleto não consulta nada. Os campos ficam no painel, acima da tabela, e
não no cabeçalho, onde não cabem com um título longo a 1280 px.

**"Nenhuma tarefa neste período." vale quando o planejado do Total é zero.**
*(Construtor.)* Até a fase 27, uma tarefa sem categoria entra só no Total, e o
usuário sem categorias ainda vê o Total.

**As durações:** "12 h 30" (os minutos com dois dígitos, "1 h 05"), "12 h" na
hora cheia, "45 min" abaixo de uma hora e "0 min" sem nada. *(Construtor.)*
Estão no design §5.11. A linha do `SEMANAS_SELETOR_DATA` no §9 passou a citar
o §5.11, fora dos parágrafos que o contrato dava.

**Três specs fora do contrato mudaram.** *(Construtor; a jornada por decisão
do subcoordenador.)* O `virada-do-dia.spec.ts` e o passo 8 da
`jornada.spec.ts` usavam a calculadora do painel e passaram ao Personalizado
da Análise, afirmando os mesmos números. O `gaveta.spec.ts` afirmava o título
provisório "Análise" da fase 23 e o cabeçalho só com ele.

---

## Fase 31 — Gráficos da Análise e pizza da barra lateral

**A parte da fatia é o valor sobre o total da API, arredondado ao inteiro
mais próximo; o segmento da barra não tem parte.** *(Decisão do
subcoordenador.)* O total é o que a API já dá para aquela pizza: o `total` no
nível das categorias e os números da própria categoria no detalhe. O
percentual do segmento pediria somar a coluna no app, e o contrato proíbe
soma no app. As partes podem não somar 100 por causa do arredondamento. O
app faz duas contas de apresentação. Uma é a parte da fatia. A outra são as
barras em Horas, desenhadas em horas (os minutos sobre 60), para as marcas
do eixo caírem em horas cheias. Por isso o design §5.11 diz "sem somar", e
não mais "sem somar nem dividir".

**O tom de uma subcategoria é a cor da categoria em outra luminosidade, e
vem da posição dela na árvore.** *(Construtor; a posição na árvore por
decisão do subcoordenador, aceita pelo revisor.)* O `tomDaCor(cor, posicao)`
mora em `entities/categoria`. A "geral" fica com a cor cheia. Cada
subcategoria fica com o mesmo matiz e croma
(`oklch(from var(--categoria-<cor>) …)`), e a luminosidade anda 0,11 por
posição numa faixa de 0,35 a 0,90. A posição é a da subcategoria entre as
irmãs na árvore da sessão (`ResumoCategoria.posicao`, contando as
arquivadas), e não a posição na resposta do período. Assim, trocar o
período ou a unidade não repinta as subcategorias que continuam na tela. O
tom não se mistura com nenhum fundo, para não repetir a pendência da
concluída nos popovers. Da quinta subcategoria em diante, os tons se
repetem.

**O vão entre as marcas tem a cor da superfície onde o gráfico está.**
*(Decisão do subcoordenador.)* É `--background` na Análise e `--superficie`
na gaveta.

**A fatia e o segmento são `button` quando abrem o detalhe e `img` quando
não abrem.** *(Construtor, aceito pelo revisor.)* No detalhe e na gaveta
eles não têm clique.

**O provedor da pizza da gaveta mora num arquivo da rota.** *(Construtor,
aceito pelo revisor.)* O arquivo `routes/agenda/_ProvedorAnaliseDaRota.tsx`
fica fora do "Você possui". Ele lê a `versao` do `useOcorrencias()`, que só
existe dentro do `ProvedorOcorrencias` da `RotaAgenda`, no molde do
`_ProvedorProdutividadeDaRota`. A Agenda passa a pedir também
`GET /analise` a cada carga.

**O `Chart` entrou sem o pacote `cn`.** *(Construtor, aceito pelo
revisor.)* O `shadcn add chart` trouxe o `recharts` 3.8.0 e também o `cn`,
que o `chart.tsx` do registro importava. O import passou para
`@/shared/lib/tailwind`, e o `cn` saiu. Um `shadcn add chart --overwrite`
desfaz isso. O `react-is` não entrou, porque o pnpm não pediu: o peer foi
satisfeito pelo 16.13.1 que já estava na árvore. Com esse `react-is`, um
`<Cell>` dentro de fragmento é descartado sem erro.

**O rótulo do mês nas barras leva o ano quando o período passa por mais de
um ano.** *(Construtor, aceito pelo revisor.)* Fica "out. 2025", para que
um Personalizado longo não tenha dois "out.".

**A pizza da gaveta tem um spec só dela.** *(Construtor, aceito pelo
revisor.)* É o `pizza-da-gaveta.spec.ts`. O `gaveta.spec.ts` não altera
tarefas, e o cenário da criação altera e depois restaura a massa.

## Fase 32 — Ponta a ponta e entrega

**A jornada da v2 é um spec novo, com o usuário 4.** *(Construtor, aceito
pelo revisor.)* É o `jornada-v2.spec.ts`, e não passos na jornada da v1,
cuja conta mudaria a cada passo novo. O relógio vai de segunda 05/10/2026
às 08:00 a terça 06/10 às 08:00.

**O título "5.5 Criar" fica no design.** *(Construtor, aceito pelo revisor
e pelo subcoordenador.)* O critério de aceite ("nenhum 'Criar' no design")
foi lido como o botão Criar, que a v2 tirou: o §5.5 é a ação de criar uma
tarefa, e renomeá-lo quebraria a âncora `#55-criar`, que um documento do
usuário fora do plano usa. A frase do §5.9 foi reescrita, e o §11 evita as
palavras vetadas.

**Fora do "Você possui":** a linha do `recharts` 3.8.0 no
`app/VERSOES-INSTALADAS.md` (decisão do subcoordenador, a sobra da fase 31)
e o comentário do topo de `api/sql/teste/006-usuario-jornada.sql` (a massa
não mudou). Nenhum arquivo de produção mudou: a jornada não achou bug.

**O design §7 ganhou a ressalva do 422.** *(Subcoordenador, da revisão.)*
A `categoriaId` de outro usuário, na criação e na edição de uma tarefa, é
entrada inválida (422), e não 404, como o resto do que é de outro usuário.
O subcoordenador também corrigiu, no handoff, a frase do passo 7 (a jornada
escolhe "Esta tarefa" e não confere os três escopos, que estão no
`categoria-tarefa.spec.ts`) e acrescentou o veredito do "E2E intermitente".
Só documentos: nenhum código mudou depois da verificação do construtor.
