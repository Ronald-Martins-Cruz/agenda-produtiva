# Decisões tomadas durante a construção — v1.1

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê. As da v1 estão em
[../v1/decisoes.md](../v1/decisoes.md).

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 17 — decisões da montagem do plano

As decisões do usuário estão no [escopo.md](escopo.md) §5. Estas são as
técnicas, tomadas ao detalhar as fases, sem pergunta.

**Três fases, e não uma.**
O escopo da v2 falava em "uma fase de correções". As duas correções não
tocam nos mesmos arquivos. A da meia-noite é só do app (rota, casca,
produtividade). A da repetição muda o `editarTodas` da API e o modelo da
página de edição. Juntas passariam do orçamento de contexto de uma fase.
Então a meia-noite é a 17, e a repetição se divide como na v1, com a regra
na API (18) e a tela (19) depois dela. A 17 e a 18 rodam em paralelo.

**A visão exibida não muda sozinha na virada do dia.**
A URL é a verdade sobre o que está na tela (design §5.2). Pular de semana
sozinho à meia-noite tiraria do lugar quem está olhando outra coisa. Muda o
"hoje": o destaque, a produtividade, o "Hoje" e a raiz.

**Um relógio só para "hoje" e para a linha da hora.**
A linha da hora já relê o relógio a cada minuto (fase 09). O "hoje" da rota
passa a vir da mesma fonte, para que os dois mudem juntos. Ao voltar a
ficar visível, a página relê o relógio na hora, porque o navegador atrasa
os timers de uma aba escondida.

**A âncora é a data original mais o deslocamento pedido.**
A API mede o deslocamento a partir da `dataOriginal` (handoff 05), e a
página só manda `data` quando o usuário a muda (emenda da fase 05). Então a
âncora de "Todas" é `dataOriginal + d`. Numa ocorrência que já tinha sido
movida com "Esta tarefa", ela não é a data mostrada. Esse caso continua nas
pendências da fase 13 (escopo §3).

**A série nova continua desde o começo: o início é a primeira ocorrência da
regra ancorada que não fica antes do início antigo andado *d* dias.**
É o que faz "Todas" valer para a série toda, e não só dali em diante, que é
o "Esta e as seguintes". Na primeira ocorrência, e nas regras em que andar
*d* dias é exato (a diária e a semanal de intervalo 1), o resultado é o
mesmo de antes.

**A migração das conclusões e exclusões não muda.**
Elas continuam andando *d* dias e ficando onde a data existe na regra nova
(handoff 05). Mapear "a *k*-ésima continua *k*-ésima" seria mais fiel na
mensal e na anual, mas é outra mudança, e o usuário pediu só as correções.

**A repetição enviada com a data mudada vale como veio.**
Hoje a API trata uma `repeticao` igual à da série como não enviada, e aí a
anda junto com a data. Com *d* ≠ 0, ela passa a valer como veio, ancorada na
ocorrência. Assim o "Todos os dias úteis" que a página mostra é o que fica.
Com *d* = 0, igual à da série continua sendo "não enviada".

**A tela anda a regra própria da série como a API a anda.**
A página não manda a regra própria quando só a data mudou: a API a anda com
o `deslocar` a partir da ocorrência. A tela mostra o mesmo cálculo, como já
faz com o atalho que acompanha a data. Isso é apresentação, como os atalhos,
e não expansão de repetição. Quem prova que o texto mostrado é o gravado é o
E2E, que confere o texto dos detalhes depois de salvar. A alternativa, uma
rota de prévia na API, pediria uma consulta a cada data digitada.

**A tag da versão é `v1.1`.**
A v1 fechou com `v1.0`. A pasta já tem o ponto, então a tag é o nome dela.

---

## Fase 17 — virada do dia

**O relógio da tela é um store de módulo, em `shared/hooks`.**
`useHoje()` e `useAgora()` (`@/shared/hooks`) leem a mesma fonte, um store
lido com `useSyncExternalStore`, com **um** `setInterval` de
`CADENCIA_RELOGIO_MS` e **um** ouvinte de `visibilitychange` para a tela
inteira, ligados pelo primeiro assinante e desligados pelo último. Com um
estado por componente, a rota e a grade teriam um timer cada, e a linha da
hora e o destaque poderiam mudar com até um minuto de distância. Quem monta
entre a virada e o tique seguinte pega o valor guardado: até um minuto de
atraso, dentro do "em até um minuto".

**`useHoje` separado do `useAgora`.**
A rota só precisa da data. O `useHoje` devolve uma string, e a `RotaAgenda`
só desenha de novo quando a data muda; só a grade de horários desenha a cada
minuto, como antes. A Análise da v2 usa o `useHoje`.

**A cadência é constante do design.**
`CADENCIA_RELOGIO_MS = 60_000` foi para `shared/config/constantes.ts` e para
o design §9 (restrição 6). O design §4.3 passou a dizer que o hoje muda
sozinho na virada do dia e que a visão exibida fica onde está.

**`hoje()` saiu de `shared/lib/data-civil`.** *(Decisão do subcoordenador.)*
Ficou sem chamador, e era uma armadilha: quem a chamasse no render ficaria no
dia de ontem depois da meia-noite. Na tela, o hoje vem de `useHoje()`; o
`agora()` continua sendo o único `new Date()` do app, para as leituras de
momento (a próxima hora cheia, a rolagem inicial, o início padrão).

---

## Fase 18 — "Todas" ancorado na ocorrência, na API

**O design §3.1 foi reescrito** com a regra ancorada ("Todas as tarefas" e
"Mover com 'Todas'"), pela sugestão do contrato e mais três ressalvas que a
revisão achou: a semanal a cada *N* semanas também não anda exatamente *d*
dias (a contagem das semanas parte da semana da data nova); o "após *N*"
conta do início novo e pode terminar a série antes da ocorrência editada ou
arrastada; e a regra igual à da série enviada com a data mudada vale como
veio também em "Esta e as seguintes".

**A ocorrência editada ou arrastada com "Todas" pode sumir, sem 422.**
É o item 4 do contrato: o "após *N*" conta a partir do início novo, e a
`repeticao` enviada vale inteira, com o `em` dela. Quando o término corta a
âncora e a série ainda tem outras ocorrências, ela fica sem a editada. Não é
defeito (no arraste da mensal no dia 31, o código antigo gravava a mesma
série): fica como pendência, para o usuário decidir. Acontece no arraste
sem regra nova nos dias 29 a 31, no 29/02 e na semanal a cada *N* semanas,
e com mais frequência com uma regra nova com "após *N*" (handoff 18, "A
ocorrência pode sumir depois de salvar").

**Em "Esta e as seguintes", a regra igual à da série enviada com a data
mudada recomeça o "após *N*".** É consequência da decisão da montagem
("vale como veio"). Sem `repeticao`, a série nova continua levando só as
ocorrências que faltavam (fase 05). Por isso a fase 19 não manda a regra
própria quando o usuário só mudou a data.

**O 422 "a serie ficaria sem nenhuma ocorrencia visivel" com o prefixo
`repeticao:` ficou certo.** Com a âncora, sem `repeticao` no corpo a
ocorrência andada sempre casa com a regra andada, e o "após *N*" não deixa
a série sem nenhuma visível. Esse 422 só sai quando vem uma `repeticao`. A
pendência "Mensagem com o campo errado" (fase 05) se resolve sem mudar o
código.

**Contrato da 19 emendado:** a frase do §5.7 ganhou a ressalva do "após
*N*" em "Esta e as seguintes", e entrou o aviso de que a ocorrência pode
sumir ao salvar.

---

## Fase 19 — A página de edição mostra a regra que grava

**O design §5.7 foi reescrito**, como o contrato pedia: a regra com que a
tarefa abriu anda com a data, como a API a anda (§3.1), e entrou a frase "a
repetição mostrada é a que 'Esta e as seguintes' e 'Todas as tarefas'
gravam; com 'Esta tarefa', só a ocorrência muda", com a ressalva do "após
*N*" em "Esta e as seguintes".

**A regra andada parte da data original, não da mostrada.** A escolha fixa
guarda a data com que a página abriu, e nela a regra é a da série (o
`PATCH` não leva `data`, e a API mede *d* = 0). Em outra data, ela anda
*d* = data nova − data original, que é o que a API mede. Numa ocorrência que
já tinha sido movida com "Esta tarefa", isso faz o texto andar a partir da
original (handoff 19, "A escolha fixa").

**Com a data mudada, um "Personalizar…" escolhido também vai sempre no
`PATCH`, e não só o atalho.** É o que o handoff 18 pede para toda regra que
o usuário escolheu. Só a regra própria da série (andada ou não) fica de
fora, porque mandá-la recomeçaria o "após *N*" em "Esta e as seguintes".

**Na tela, o "Termina em" andado para em 31/12/9999.** Andar o `em` além
disso quebraria a página enquanto o usuário digita um ano distante. Quem
recusa é a API, com 422 `data: a serie sairia das datas suportadas`.

**"Todos os dias úteis" com a data mudada e "Todas" perde o começo da série
e as conclusões que caem no fim de semana.** A regra vai como veio e a
série recomeça no início andado *d* dias (design §3.1): de segunda a sexta
desde 05/10, com a de 07/10 levada a 09/10, ela passa a começar em 07/10, e
uma conclusão em 08/10 andada para o sábado 10/10 some, o que muda a
produtividade de uma semana passada. Antes desta fase, sem a regra no
corpo, os dias andavam junto e a conclusão sobrevivia. É o comportamento
decidido; vai junto da pendência "Ocorrência que some com 'Todas'", para o
usuário decidir.
