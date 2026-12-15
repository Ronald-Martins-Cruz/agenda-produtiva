# Agenda

Uma agenda pessoal no molde do Google Agenda, só com **tarefas**, e com um
número sempre à vista: a **produtividade** do período que você está olhando.
Você vê o dia ou a semana; cria uma tarefa clicando num horário ou na faixa
"dia inteiro"; marca como concluída, edita, arrasta para outro dia ou
horário e exclui; repete tarefas (todo dia, nos dias úteis, toda semana, todo
mês, todo ano, ou uma regra sua); e desfaz a última exclusão, movimentação ou
conclusão pelo aviso que aparece no canto da tela. Cada tarefa tem um peso de
1 a 10, e a produtividade mostra quanto do peso do período você já concluiu.

Cada tarefa fica numa **categoria** (Saúde, FAR, Carreira e as subcategorias
delas, que você ajusta na tela **Categorias**), e a cor da categoria pinta a
tarefa na agenda. A tarefa com hora tem início e **término**, e o bloco na
grade vai de um ao outro, inclusive passando da meia-noite; a de dia inteiro
pode ter uma **duração** ("2 h de estudo na terça, na hora que der"). A tela
de **Análise** mostra no que você tem se empenhado mais: por categoria, o
planejado, o concluído e o cumprimento da semana, do mês, do ano ou de um
período seu, em pontos ou em horas.

Concluir uma tarefa registra o tempo planejado; se ela levou outro tempo, os
detalhes corrigem: "Feito em 4 h de 5 h". É o **tempo realizado**: a tarefa
de 5 h feita em 4 h vale quatro quintos do peso na produtividade (feita em
mais tempo, vale o peso, sem passar dele), e as horas concluídas da Análise
somam o tempo de verdade.

As **Metas** dizem se o que você cumpriu bastou: "3 vezes de Atividade física
por semana", "80% de produtividade de 01/11 a 31/12", "10 h de Concursos por
semana". A tela Metas as cria e mostra o progresso de cada uma, com ✓ ou ✗
quando o período acaba e o histórico das semanas; a gaveta da Agenda mostra
as metas da semana na tela.

O que você quer fazer, mas ainda não sabe quando, espera no **Backlog**: um
quadro como o do Trello, com uma lista por categoria, onde cada item guarda
o dia em que entrou. Quando chega a hora, **Agendar** põe na agenda uma
tarefa ligada ao item, e concluir essa tarefa conclui o item. O item nunca
conta na produtividade; a tarefa ligada conta, como qualquer outra.

Roda nesta máquina, para um usuário só, em português e no tema claro ou
escuro do sistema, e abre também no celular, pela sua tailnet do Tailscale
(abaixo, em "No celular").

## Como subir

### Uma vez só

Os bancos e os arquivos `.env` você já criou antes da construção. Confira
duas coisas e crie o seu usuário:

1. Em `api/.env.development`, para a sessão durar 30 dias sem pedir login de
   novo: `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000` (vale o mais
   curto dos dois; o modelo `api/.env.development.example` já vem assim). O
   `PORT` é `4711` e o `ORIGIN` precisa conter `http://localhost:4710`.
2. Em `app/.env.development`, as linhas `VITE_API_PORTA=4711` (a porta da
   API; sem ela, o app não acha a API, e a tela de login avisa) e
   `PORTA=4710`. O app chama a API no mesmo endereço em que foi aberto,
   nessa porta.

   4710 (app) e 4711 (API) são as portas desta agenda, fora das usuais para
   não colidir com outros projetos. Para trocar, mude nos dois arquivos.
3. Crie o papel com que a API conecta ao banco, só de DML, dentro de `api/`
   e conectado ao banco da agenda (o `DB_NAME` do `.env.development`):

   ```powershell
   psql -U postgres -d nome_do_banco -v senha='uma-senha-nova' -f sql/papel-api.sql
   ```

   Em `api/.env.development`, `DB_USER=agenda_api` e `DB_PASSWORD` com essa
   senha; o superusuário vai para `DB_MIGRACAO_USER` e
   `DB_MIGRACAO_PASSWORD`, que só o `pnpm db:migrar` usa. Rodar o script de
   novo só troca a senha e refaz os direitos.
4. Aplique o schema e crie o seu usuário, dentro de `api/`:

   ```powershell
   pnpm db:migrar
   pnpm usuario:criar "Seu Nome" "voce@exemplo.com" "sua-senha"
   ```

   O `usuario:criar` roda **uma vez só**: não há tela de cadastro, e esse é o
   e-mail e a senha (8 caracteres ou mais) do login. Rodar de novo com o
   mesmo e-mail é recusado. O usuário já nasce com a lista inicial de
   categorias (abaixo, em "As categorias").

   A senha digitada nesse comando fica no histórico do terminal. No
   PowerShell, ele é o arquivo de `(Get-PSReadLineOption).HistorySavePath`:
   abra-o depois e apague a linha do `usuario:criar`.

   **A migração `007` exige a agenda sem tarefas.** Na v2 toda tarefa tem
   categoria, e a agenda começa vazia, com as categorias prontas. Se o banco
   de desenvolvimento tiver alguma tarefa, o `pnpm db:migrar` para na `007`
   com uma mensagem ("A migração 007 exige a agenda sem tarefas (v2): o banco
   tem N tarefas…") e não muda nada. Nesse caso, apague as tarefas (`delete
   from tarefa;`, as ocorrências vão junto) e rode `pnpm db:migrar` de novo.
   A `006` e a `007` também apagam o histórico do desfazer.

### Pelo atalho

Uma vez, na raiz do repositório (e de novo se mover o repositório de pasta):

```powershell
powershell -ExecutionPolicy Bypass -File atalho\criar-atalho.ps1
```

Isso cria o atalho **Agenda** na Área de Trabalho, no Menu Iniciar e na pasta
Inicializar do Windows, que o roda sozinho ao entrar na sessão. Sem
janela nenhuma, ele aplica as migrações novas, sobe a API e o app e, em uns
5 s, abre a agenda no Chrome, no perfil `Default` (para outro, troque
`$perfilChrome` em `atalho/iniciar.ps1`): numa aba da janela que já estiver
aberta, ou numa janela nova se o Chrome estiver fechado.

- **Já no ar:** o atalho não sobe nada de novo, só abre a agenda no Chrome.
  Um segundo clique enquanto ela ainda sobe não faz nada; o primeiro abre o
  Chrome.
- **Até quando:** a API e o app ficam no ar em segundo plano até você sair da
  sessão do Windows ou reiniciar.
- **Ao ligar o computador:** para não abrir mais sozinha, apague `Agenda.lnk`
  da pasta Inicializar (Win+R, `shell:startup`).
- **Erros e saída:** se algo falhar, uma caixa de mensagem mostra o fim do log.
  A saída de cada servidor fica em `atalho/logs/` (`api.log`, `app.log`),
  refeita a cada vez que ele sobe.

### No dia a dia, sem o atalho

Em dois terminais:

```powershell
# terminal 1, dentro de api/
pnpm db:migrar   # aplica as migrações novas, se houver ("Nada a aplicar" se não)
pnpm dev         # a API, na porta 4711

# terminal 2, dentro de app/
pnpm dev         # o app, na porta 4710
```

Abra **http://localhost:4710** e entre com o e-mail e a senha do seu usuário.
A agenda abre na semana de hoje. O endereço acompanha a tela, a visão e a
data (`/semana/2026/10/6`, `/dia/2026/10/6`,
`/analise/mes/2026/10/6`, `/analise/personalizado/2026-10-01/2026-10-06`,
`/backlog`, `/metas`, `/categorias`), então dá para guardar nos favoritos e usar o voltar do
navegador. A agenda tem o Dia e a Semana; um favorito antigo do Mês
(`/mes/2026/10/6`) abre a semana da mesma data.

O `pnpm dev` usa o banco de `api/.env.development`: é a sua agenda de verdade.
Os testes usam outro banco (`api/.env.test`) e outras portas (4001 e 4173), e
podem rodar com a agenda aberta.

### No celular

A agenda abre no celular pela sua **tailnet**, a rede privada do Tailscale
entre os seus aparelhos, de onde o celular estiver. A API e o app continuam
escutando só nesta máquina (`127.0.0.1`): quem leva as duas portas até a
tailnet é o `tailscale serve`, e o tráfego entre o celular e o PC vai cifrado
pelo WireGuard do Tailscale. O Wi-Fi continua sem acesso: só os aparelhos da
sua tailnet chegam à agenda.

Uma vez só:

1. Instale o Tailscale no PC e no celular e entre com a mesma conta nos dois.
   O nome do PC na tailnet, `<maquina>.<tailnet>.ts.net`, aparece no app do
   Tailscale e no `tailscale status`.
2. Publique as duas portas na tailnet, num terminal do PC:

   ```powershell
   tailscale serve --bg --http=4710 4710
   tailscale serve --bg --http=4711 4711
   ```

   É uma vez só: a publicação fica entre reinícios. `tailscale serve status`
   confere o que está publicado, e `tailscale serve reset` desfaz tudo.
3. Em `app/.env.development`, a linha `HOSTS_PERMITIDOS=.ts.net` (sem ela, o
   app recusa o endereço da tailnet). Em `api/.env.development`, a origem do
   celular na `ORIGIN`, depois de uma vírgula:
   `ORIGIN=http://localhost:4710,http://<maquina>.<tailnet>.ts.net:4710`.
4. Reinicie a API e o app, para lerem os `.env`: pare os dois `pnpm dev` e
   suba de novo; se subiram pelo atalho, feche-os antes (saia da sessão do
   Windows e entre de novo, por exemplo), porque o atalho não sobe de novo o
   que já está no ar.
5. No celular, abra `http://<maquina>.<tailnet>.ts.net:4710` e entre com
   o seu e-mail e a sua senha. No Chrome, ⋮ › **Adicionar à tela inicial** dá
   um ícone que abre a agenda direto.

Daí em diante, o celular abre a agenda sempre que ela estiver no ar no PC e
o Tailscale estiver ligado nos dois. O login vale 30 dias, como no PC.

**HTTPS, se quiser:** ligue "Enable HTTPS" na tailnet (painel do Tailscale,
DNS), rode `tailscale serve reset` e os dois comandos do passo 2 com
`--https` no lugar de `--http`, e ponha a origem com `https` na `ORIGIN`
(`https://<maquina>.<tailnet>.ts.net:4710`). O código não muda: o app usa o
protocolo da página.

**Como fica no celular.** Abaixo de 1024 px de largura (o celular, em pé ou
deitado, ou uma janela estreita no PC), a mesma agenda se arruma para a tela
estreita e para o dedo, sem nada rolar para o lado:

- o cabeçalho tem duas linhas: em cima, ≡, o período, o % e o avatar;
  embaixo, Hoje, ‹ › e Dia / Semana. O ≡ abre a gaveta por cima da tela, com
  as cinco telas, o painel Produtividade (com a pizza) e as Metas da semana;
  tocar num link ou fora dela a fecha;
- o **Dia** é a visão do celular: a grade inteira, com o % ou a carga do dia
  no canto e o ícone de cada tarefa (toque nele para concluir, marcar "Não
  fiz" ou voltar a pendente);
- a **Semana** mostra os sete dias, estreitos: serve para ver a carga de cada
  dia (só os pontos) e o % dos que passaram, e o toque no número de um dia
  abre o Dia;
- tocar num horário vazio ou na faixa "dia inteiro" cria uma tarefa, e tocar
  numa tarefa abre os detalhes, numa folha que sobe pela base da tela; o
  aviso de desfazer fica na base;
- para mover uma tarefa, **segure-a** meio segundo e arraste; perto da borda
  de cima ou de baixo, a grade rola sozinha. O dedo que só passa rola a
  grade;
- no **Backlog**, cada lista tem quase a largura da tela, e o quadro rola
  para o lado, parando no começo de cada uma; os detalhes do item abrem numa
  folha pela base, e segurar um cartão meio segundo o arrasta (perto da
  borda, o quadro rola sozinho até a lista vizinha);
- nas **Metas**, os cartões cabem na largura da tela, e o formulário da meta
  e as confirmações abrem numa folha pela base; o "Feito em" fica na folha
  dos detalhes da tarefa;
- o que no PC aparece ao passar o mouse (o "8 de 10 pontos" do % do dia, o
  que a carga soma) não aparece no celular.

### O que dá para fazer

- **Navegar:** o ≡ do cabeçalho mostra e esconde a gaveta da esquerda, com
  as cinco telas: **Agenda**, **Backlog**, **Metas**, **Análise** e
  **Categorias**. Na Agenda, a gaveta tem também o painel Produtividade, com
  a pizza do planejado do período na tela, por categoria, e, abaixo dele, as
  **Metas da semana**. Cada um recolhe pelo título.
- **Criar:** clique num horário vazio ou na faixa "dia inteiro" (Dia e
  Semana). O popover pede título, data, **Início** e **Término** (ou
  dia inteiro, com a **Duração**, que pode ficar vazia), **categoria**, peso
  e descrição. O clique num horário já põe
  1 h de duração (15:40 → 15:30 – 16:30); mudar o início leva o término
  junto, e o término antes do início é no dia seguinte (23:00 – 07:00, "(dia
  seguinte)"). A de dia inteiro com duração mostra na faixa "Estudar · 2 h" e
  entra nas horas; sem duração, fica fora delas. A categoria é obrigatória:
  digite um pedaço do nome para
  filtrar ("so" → Saúde › Sono). **Mais opções** abre a página completa, com
  a repetição.
- **Ver e concluir:** clique numa tarefa para ver os detalhes, marcar como
  concluída (ou desmarcar), marcar "Não fiz", editar ou excluir; o ícone
  antes do título passa a tarefa de pendente a concluída, a "Não fiz" e de
  volta, sem abrir nada. A concluída fica riscada; a atrasada continua no dia
  dela. Na concluída com duração, "Feito em 5 h de 5 h": clique no tempo para
  dizer quanto ela levou de verdade (de 1 min a 23 h 59).
- **Arrastar:** no Dia e na Semana, muda o dia e a hora em passos de 15 min,
  mantendo a duração (para a faixa "dia inteiro", tira a hora e guarda a
  duração; da faixa para a grade, volta com ela, ou com 1 h se não tinha).
  Esc cancela. A tarefa que passa da
  meia-noite aparece nos dois dias, e se arrasta pela parte do dia em que
  começa. No celular, segure a tarefa meio segundo antes de arrastar.
- **Repetir:** na página da tarefa, os atalhos do Google ("Diariamente",
  "Semanal: cada terça-feira", "Todos os dias úteis (segunda a sexta-feira)"…)
  ou **Personalizar…**. Mudar, mover ou excluir uma tarefa repetida pergunta:
  **Esta tarefa**, **Esta e as seguintes** ou **Todas as tarefas**. "Esta e
  as seguintes" a partir de uma data no passado não apaga o que você já
  concluiu. A categoria e o término seguem os escopos como o peso e a hora:
  dá para pôr um dia da série em outra categoria com "Esta tarefa".
- **Desfazer:** depois de excluir, mover, concluir ou desmarcar, marcar o
  "Não fiz" e corrigir o tempo, o aviso no canto inferior esquerdo (no
  celular, na base da tela) oferece **Desfazer** por 8 segundos. Só a última
  alteração pode ser desfeita.

## O Backlog

Na gaveta, **Backlog** abre o quadro: uma lista por categoria ativa, lado a
lado, com o número de itens e a soma dos pesos no topo ("3 itens · 16 pts").
O item fica na categoria da lista ou numa subcategoria dela, que aparece como
etiqueta no cartão. O cartão diz também o peso, há quanto tempo o item espera
("há 12 dias") e, se ele está na agenda, para quando ("qui, 08/10 · 14:00"),
"Atrasado desde seg, 05/10" ou "Não fiz em seg, 05/10".

- **Criar:** "+ Adicionar um item", no fim da lista, pede só o título; o
  item entra no fim dela, com peso 5. O resto se ajusta nos detalhes.
- **Arrastar** um cartão muda a ordem da lista; para outra lista, troca a
  categoria (sem subcategoria). Não tem desfazer: arraste de volta.
- **Detalhes:** clique no cartão. Dá para editar o título, a descrição, o
  peso e a categoria, e ver quando o item entrou e o histórico de cada vez
  que ele foi agendado ("seg, 05/10 · Não fiz").
- **Agendar** pede o dia e, se quiser, o início e o término, e cria a tarefa
  na agenda, com o título, a descrição, o peso e a categoria do item. Ela é
  uma tarefa como as outras (só não se repete), e os detalhes dela dizem "Do
  backlog · entrou em…". Um agendamento por vez: com a tarefa pendente, o
  item não se agenda de novo.
- **Concluir a tarefa** na agenda leva o item para "Concluídos", no fim da
  lista; desmarcar ou desfazer o devolve. "Não fiz" na tarefa deixa o item
  no quadro, sem agenda, com a tentativa no histórico.
- **Atrasado:** a tarefa que passou do dia fica no dia dela. Nos detalhes do
  item, **Não fiz e agendar de novo** fecha a atrasada como "Não fiz" e
  agenda outra.
- **Concluir**, nos detalhes, é para o que você fez sem agendar: cria a
  tarefa já concluída hoje, que conta, e tem o aviso de desfazer. Se o item
  já tem uma tarefa pendente na agenda, ele conclui essa tarefa, no dia dela,
  em vez de criar outra.
- **Descartar** é desistir: o item vai para "Descartados", de onde
  **Restaurar** o devolve. Com uma tarefa pendente na agenda, o item não se
  descarta (o botão fica desabilitado, e os detalhes dizem por quê). **Excluir** apaga o item e o histórico dele, com
  o aviso de desfazer; as tarefas que ele teve ficam na agenda.

Arquivar uma categoria tira a lista dela do quadro, com os itens, até
desarquivar. Uma categoria com itens no backlog (mesmo concluídos ou
descartados) não se exclui.

## As metas

Na gaveta, **Metas** abre a tela delas. Uma meta junta três escolhas, em
qualquer combinação:

- **o alvo:** todas as tarefas, uma categoria (com as subcategorias dela) ou
  uma subcategoria;
- **a medida:** produtividade (pelo menos 80%), vezes (pelo menos 3 tarefas
  concluídas; a feita em menos tempo também conta, e a "Não fiz", não) ou
  horas (pelo menos 10 h de tempo realizado);
- **o período:** toda semana, de domingo a sábado, ou um período fixo, de /
  até.

Cada meta é um cartão com o alvo, o que ela pede ("3 vezes por semana", "80% ·
de 01/11 a 31/12"), uma barra e o número do período ("2 de 3 vezes", "72% de
80%", "6 h 30 de 10 h"). Vezes e horas ganham o ✓ assim que chegam ao valor;
a produtividade, que sobe e desce, só ganha ✓ ou ✗ quando o período acaba, e
sem nada que conte fica "Sem tarefas". Os números são recalculados das
tarefas: concluir depois uma atrasada pode virar uma semana passada para ✓.

- **Nova meta** pede o alvo, a medida, o valor e o período.
- **A semanal** começa na semana em que é criada. O **histórico** (recolhido
  no cartão) mostra cada semana passada com ✓ ou ✗. **Editar** muda só o
  valor, que vale desta semana em diante: as semanas de antes continuam
  julgadas pelo valor que tinham. Para trocar o alvo ou a medida, encerre e
  crie outra.
- **Encerrar** (só a semanal) a fecha na semana passada e a leva às
  **Encerradas**, com o histórico; não reabre. A que começou nesta semana não
  se encerra: exclua-a.
- **A de período fixo** se edita no valor e nas datas e se encerra sozinha
  quando o "até" passa, com o resultado final.
- **Excluir** pede confirmação e apaga a meta com o histórico. Nada nas metas
  tem desfazer.

Na Agenda, a gaveta mostra as **Metas da semana** na tela (no Dia, a semana
do dia): as semanais que valiam nela, com o número daquela semana, e as de
período fixo que a cruzam, com o número do período inteiro. Elas se atualizam
na hora, junto com a produtividade. Uma categoria com metas (mesmo
encerradas) não se exclui; arquivá-la não mexe nas metas.

## As categorias

Toda tarefa fica numa categoria ou numa subcategoria dela, e a categoria soma
o que está nela e nas subcategorias. A lista inicial, que todo usuário
recebe:

- **Saúde** (verde): Sono, Tratamento da dor, Atividade física, Alimentação;
- **FAR** (família, amigos e relacionamentos; rosa): Aparência, Habilidades
  sociais;
- **Carreira** (azul): Faculdade, Concursos, Trabalho.

O resto se ajusta pelo uso, na tela **Categorias** (o ⋮ de cada linha):
nova categoria e nova subcategoria, renomear, trocar a cor (uma de dez, que
funcionam nos dois temas; a subcategoria usa a da categoria), mover uma
subcategoria para outra categoria, arquivar, desarquivar e excluir.

- **Arquivar** tira a categoria (e as subcategorias dela) da lista da
  criação. As tarefas que já estão nela continuam nela, com a cor dela, e
  contam na Análise com o nome dela. As arquivadas ficam numa seção
  recolhida, de onde se desarquivam.
- **Excluir** só vale para a categoria sem nenhuma tarefa, sem nenhum item
  no Backlog, mesmo concluído ou descartado, e sem nenhuma meta, mesmo
  encerrada (as subcategorias saem junto), e pede confirmação. A tela
  Categorias não tem desfazer.
- **Mover** uma subcategoria leva o histórico junto: a Análise usa sempre a
  árvore de agora.

## A Análise

Na gaveta, **Análise** abre a semana que a agenda mostrava (a do Dia ou a da
Semana). No cabeçalho, **Semana**, **Mês**, **Ano** ou
**Personalizado** (de / até, digitado ou escolhido no calendário), com Hoje e
‹ ›. Para cada categoria e subcategoria:

- **Planejado:** os pontos de **todas** as tarefas do período, inclusive as
  futuras ainda pendentes;
- **Concluído:** os pontos das concluídas do período (a feita em menos tempo
  vale a parte do peso, com uma casa: "17,6");
- **Cumprimento:** a produtividade da categoria, o concluído sobre o que
  conta (a regra está em "A produtividade", abaixo).

As categorias somam exatamente o painel da agenda: a linha **Total** é o "N
de M pontos" do mesmo período. Duas pizzas lado a lado (no celular, uma
abaixo da outra), o planejado e o concluído, mostram para onde o esforço foi, e as barras empilhadas mostram o
concluído por dia (na Semana), por semana (no Mês) ou por mês (no Ano).
Clicar numa fatia, numa barra ou numa linha abre as subcategorias daquela
categoria ("‹ Todas as categorias" volta). O alternador **Pontos | Horas**
troca tudo para as horas: a duração das tarefas com horário e das de dia
inteiro com duração; as de dia inteiro sem duração ficam fora delas, e a
tarefa que passa da meia-noite conta inteira no dia em que começa. Em Horas,
o concluído é o tempo realizado, sem teto: quem investiu mais tempo do que
planejou vê o cumprimento passar de 100%. No PC, passe o mouse num número
para ver o que ele calcula.

## A produtividade

Cada tarefa vale **pontos**: o peso dela, de 1 a 10 (5 se você não mudar). A
produtividade de um período é **quantos pontos você concluiu, dividido pelos
pontos que contam** no período.

- **Contam** só as tarefas que **já terminaram**, concluídas ou não: a com
  horário quando passa a hora do término (a das 14:00 às 14:30 conta a partir
  das 14:30), e a sem horário quando o dia dela acaba. Uma tarefa que ainda
  não terminou não derruba a sua produtividade, e também não a sobe: concluir
  cedo só aparece no % quando o término chega. A tela atualiza sozinha, em até
  um minuto.
- Uma tarefa atrasada que você conclui depois conta normalmente no dia dela.
  Por isso a produtividade de uma semana passada sobe quando você limpa as
  pendências dela.
- A tarefa com duração feita em menos tempo vale a parte do peso: peso 5,
  planejada para 5 h e feita em 4 h, vale 4 pontos. Feita em mais tempo, vale
  o peso, sem passar dele. Os pontos aparecem com uma casa, para baixo ("17,6
  de 23 pontos"), e o % continua inteiro.
- Uma tarefa marcada "Não fiz" conta como não concluída, quando termina.
- O período é o da visão: o dia ou a semana (de domingo a sábado). Para o
  mês (do dia 1 ao último), o ano ou qualquer outro período (de / até, no
  **Personalizado**), use a Análise.
- O número é arredondado **para baixo**: 100% só quando tudo o que conta está
  concluído. Sem nada que conte, aparece **"—"**.
- O % aparece no cabeçalho, ao lado do título, no painel Produtividade da
  gaveta (com os pontos: "18 de 23 pontos") e, discreto, em cada dia das
  grades até hoje.

**Exemplo.** Semana de 04 a 10/10/2026, terça, 06/10, às 10:00:

| Dia | Tarefa | Peso | Situação | Conta? |
|---|---|---|---|---|
| dom 04 | A | 5 | concluída | sim |
| seg 05 | B | 3 | pendente (atrasada) | sim |
| ter 06 | C | 8 | concluída, sem horário | não (o dia não acabou) |
| ter 06 | D | 2 | pendente, 14:00–14:30 | não (termina às 14:30) |
| qua 07 | E | 5 | concluída (adiantada) | não |
| qui 08 | F | 10 | pendente | não (futura) |

Concluídos 5 pontos; contam 5 + 3 = 8 pontos; 5 ÷ 8 = 62,5%, e a tela mostra
**62%**. Às 14:30, a D passa a contar (5 de 10, **50%**); na quarta, a C
(13 de 18, **72%**); na quinta, a E (18 de 23, **78%**).

## O que fica de fora

De propósito: vários calendários, eventos, feriados, pesquisa, atalhos de
teclado e tela de configurações (a semana começa no domingo, o relógio é de
24 h, o idioma é pt-BR).
Sem marca do Google: o ícone e o nome são "Agenda", e a fonte é Roboto.

**Para depois** (sem data; cada item vira uma fase nova): eventos com duração;
pesquisa; atalhos de teclado; tela de configurações (primeiro dia da semana,
ocultar concluídas, tema manual); no celular, o detalhe que no PC fica ao
passar o mouse e uma visão de lista (a "Programação" do Google); lembretes e
notificações; importar as tarefas do Google Tasks; subtarefas; build de
produção; visões Ano e N dias; no Backlog, arrastar
para a grade, o backlog na Análise, pesquisa no quadro e itens que se
repetem; no tempo realizado, o cronômetro e a comparação entre o estimado e o
real; nas metas, a meta na Análise, metas mensais, de pontos ou de "no
máximo", a sequência de semanas cumpridas e o desfazer.

**Limites conhecidos** (registrados no plano, sem conserto por enquanto):
fechar a aba ou recarregar a página de edição com mudança não salva não
pergunta antes; se a rede do Windows trocar enquanto o app carrega, a página
pode ficar em branco (recarregue); uma falha ao carregar as tarefas não
mostra aviso, a grade só fica vazia.

O comportamento completo está em [docs/design.md](docs/design.md).

---

# Desenvolvimento

Monorepo em TypeScript com dois pacotes:

- `api/` — backend Node.js + Express + PostgreSQL (`pg`), validação com zod, testes
  com Vitest e análise estática (ESLint, type-coverage, dependency-cruiser, Semgrep).
- `app/` — frontend React + Vite + Tailwind CSS v4 + shadcn/ui, em Feature-Sliced Design,
  com testes E2E no Playwright.

Convenções compartilhadas: identificadores e nomes de arquivo em português, TypeScript
estrito e `pnpm` como gerenciador de pacotes. Cada pacote tem seu próprio `CLAUDE.md`
(`api/CLAUDE.md`, `app/CLAUDE.md`) com a stack, os comandos e as skills daquele contexto.

## Pré-requisitos

- **Node.js** (LTS recente) e **pnpm**.
- **PostgreSQL** acessível (local ou remoto) — a API não sobe sem banco.
- **Semgrep** no `PATH`, apenas para `pnpm check:static` da API (opcional para desenvolver).

As dependências dos dois pacotes já foram instaladas pelo inicializador. O banco de dados, os arquivos `.env` e o schema **não** são criados por ele: são os passos manuais descritos a seguir.

## 1. Configurar e subir a API

Dentro de `api/`:

1. **Variáveis de ambiente.** Copie o modelo de desenvolvimento e preencha com os seus valores:

   ```bash
   cp .env.development.example .env.development
   ```

   Ajuste `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `ORIGIN` (a origem do
   front, `http://localhost:4710`) e `PORT` (4711 em desenvolvimento). Mantenha `ENVIRONMENT=development` para
   desenvolvimento. O comando `pnpm dev` seleciona esse arquivo com
   `ENV_FILE=.env.development`.

   > As variáveis de autenticação (`JWT_SECRET`, `PEPPER`, `JWT_EXPIRACAO` etc.) são
   > obrigatórias: a API não sobe sem elas. Gere o segredo com `pnpm jwt:gerar` e cole a
   > linha `JWT_SECRET=...` no arquivo. Para a sessão de 30 dias da Agenda, use
   > `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000`.

2. **Banco e schema.** Crie o banco no PostgreSQL. O schema vem de migrações
   numeradas em [api/sql/migracoes/](api/sql/migracoes/) (`NNN-nome.sql`), aplicadas por:

   ```bash
   pnpm db:migrar
   ```

   O comando aplica, em ordem, as migrações ainda não aplicadas e as registra na tabela
   `migracao` (nome, hash sha256, data). Uma migração já aplicada **não pode mudar**: o
   comando reprova citando o arquivo. Mudança de schema é uma migração nova. Um banco que
   já tinha a tabela `usuario` (do antigo `criar-tabelas.sql`) tem a `001` registrada sem
   ser reexecutada.

3. **Subir a API:**

   ```bash
   pnpm dev
   ```

## 2. Configurar e subir o App

Dentro de `app/`:

```bash
pnpm dev
```

O app consome a API e tem porta fixa: crie `app/.env.development` com:

```bash
VITE_API_PORTA=4711
PORTA=4710
```

(consumida por `src/shared/api/RequisicaoService.ts`). Garanta que essa origem do front
esteja listada em `ORIGIN` no `.env.development` da API (CORS).

## 3. Testes da API (banco separado e descartável)

Os testes da API e os testes E2E usam `api/.env.test` e o mesmo banco exclusivo,
separado dos bancos de desenvolvimento e produção. O seed limpa e repovoa as
tabelas desse banco. Por compartilharem a massa, as duas suítes não devem ser
executadas simultaneamente **na mesma cópia do repositório**. Outra cópia (uma
worktree do git, com outro banco e outras portas) roda as suas ao mesmo tempo;
veja "Uma segunda cópia" abaixo.

1. Copie o modelo de testes e preencha as credenciais de um banco
   **exclusivo/descartável** — **nunca** reutilize um banco de desenvolvimento,
   produção ou qualquer banco com dados reais:

   ```bash
   cp .env.test.example .env.test
   ```

   Mantenha `ENVIRONMENT=test`. O comando `pnpm test` seleciona esse arquivo com
   `ENV_FILE=.env.test`, enquanto o script de seed o carrega diretamente.

   Use `PORT=4001` (a API de testes; a de desenvolvimento usa 4000) e
   `PORTA_APP_TESTE=4173` (o app de testes, lida pelo Playwright). Assim os testes
   rodam com a sua agenda aberta. O `ORIGIN` precisa conter a porta do app de
   teste. Sem `PORTA_APP_TESTE`, vale 4173.

2. Aplique as migrações nesse banco com `pnpm db:migrar:teste` (o `pnpm db:seed` também
   aplica as pendentes antes de popular).

3. Rode a suíte:

   ```bash
   pnpm test
   ```

   O seed só roda quando o `.env.test` declara `ENVIRONMENT=test`; ele recusa
   qualquer outro valor como salvaguarda.

Para apagar e criar de novo o banco de testes (vazio; o `db:seed` de cada suíte
aplica as migrações), use `pnpm db:recriar:teste` em `api/`. Ele recusa
`ENVIRONMENT` diferente de `test`, um `DB_NAME` igual ao do `.env.development`
(o local e também o da worktree principal, que existe mesmo quando a cópia não tem
o seu) e nomes fora de `[a-z0-9_]`. O usuário do `.env.test` precisa poder criar bancos.

### Uma segunda cópia (worktree) em paralelo

Cada cópia do repositório precisa do seu `api/.env.test`, com `DB_NAME`, `PORT`,
`PORTA_APP_TESTE` e `ORIGIN` próprios (o `ORIGIN` com a porta do app dela). A
cópia não tem `api/.env.development`: nunca copie esse arquivo para lá. Depois:

```bash
pnpm install --frozen-lockfile   # em api/ e em app/
pnpm -C api db:recriar:teste
```

Dentro de cada cópia vale a regra de não rodar as duas suítes juntas; entre
cópias, não há conflito.

## 4. Testes E2E

Os testes E2E ficam em `app/spec/` e usam Playwright. Eles reutilizam o banco e o
seed de testes da API descritos na seção anterior; não existe uma segunda massa
específica para E2E.

Com `api/.env.test` configurado e o schema aplicado, execute dentro de `app/`:

```bash
pnpm test:e2e
```

O Playwright lê do `api/.env.test` só as duas portas (`PORT` e `PORTA_APP_TESTE`,
padrão 4001 e 4173), inicia a API de testes na primeira, inicia o Vite em
`http://localhost:<PORTA_APP_TESTE>`, executa `api/package.json -> db:seed` como projeto de
preparação e somente depois libera os specs no Chromium. O projeto Chromium usa
um único worker porque os testes compartilham a mesma massa.

O `pnpm test:e2e` roda só o projeto `chromium` (fuso `America/Sao_Paulo`, locale `pt-BR`).
O projeto `prints` fica de fora: `pnpm prints` (em `app/`) gera PNG das telas, nos temas
escuro e claro, em `app/prints/` (ignorada pelo git).

Não rode `pnpm test` em `api/` e `pnpm test:e2e` em `app/` simultaneamente **na
mesma cópia**: ambos restauram e alteram o mesmo banco descartável. Em cópias
diferentes (outro `DB_NAME` e outras portas) podem rodar juntos. Para desenvolver os specs com
interface interativa, use `pnpm test:e2e:ui`; esse comando prepara a massa uma
vez antes de abrir a UI. Reinicie o comando quando precisar restaurá-la.

## Comandos por pacote

Consulte os detalhes em [api/CLAUDE.md](api/CLAUDE.md) e [app/CLAUDE.md](app/CLAUDE.md).

**api/** (dentro de `api/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` | Sobe a API em modo watch. |
| `pnpm build` / `pnpm start` | Compila o TypeScript / executa a build. |
| `pnpm db:migrar` / `pnpm db:migrar:teste` | Aplica as migrações pendentes no banco de `.env.development` / `.env.test`. |
| `pnpm usuario:criar "Nome" "email" "senha"` | Cria o usuário no banco de `.env.development` (uma vez só; não há cadastro na tela). |
| `pnpm db:seed` | Aplica as migrações pendentes, limpa e popula o banco exclusivo de `.env.test`. |
| `pnpm db:recriar:teste` | Apaga e cria de novo, vazio, o banco de `.env.test`. |
| `pnpm test` | Roda a suíte (Vitest) contra o banco separado do `.env.test`. |
| `pnpm check:static` | Roda toda a análise estática (requer Semgrep no `PATH`). |

**app/** (dentro de `app/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` / `pnpm dev:rede` | Servidor Vite (local / exposto na rede local; não é o caminho do celular, que é a tailnet, em "No celular"). |
| `pnpm build` | `tsc -b && vite build`. |
| `pnpm typecheck` / `pnpm lint` | Checagem de tipos / ESLint. |
| `pnpm test` / `pnpm test:e2e` | Prepara o banco compartilhado e roda os E2E no Chromium. |
| `pnpm test:e2e:ui` | Abre a interface interativa do Playwright. |
| `pnpm prints` | Gera PNG das telas (temas escuro e claro) em `app/prints/`. |
| `pnpm preview` | Serve a build de produção. |
