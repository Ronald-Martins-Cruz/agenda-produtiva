# Agenda v1.1 — correções antes da v2

> **Decidida, ainda não construída.** A v1.1 é a "fase de correções" que o
> [escopo da v2](../v2/escopo.md) §8 pôs antes da v2. A ordem veio da sessão de
> grill de 12/10/2026. A decisão de design da repetição foi tomada em
> 13/10/2026, na montagem deste plano. O [design.md](../../design.md) continua
> descrevendo o sistema como está, e cada fase atualiza a seção que muda.

Só duas correções, ambas candidatas à fase 17 no handoff 16. A Análise, a
pizza do planejado e as tarefas que atravessam a meia-noite, da v2, dependem
da primeira. A segunda é uma promessa da tela que a API não cumpre.

## 1. A virada do dia com a agenda aberta

**Hoje.** O "hoje" da agenda é lido do relógio quando a rota desenha. Quem
deixa a agenda aberta de um dia para o outro continua vendo o dia de ontem
como hoje até navegar ou recarregar. Isso vale para o destaque, para a
produtividade (o que conta é "até hoje") e para o botão "Hoje". Só a linha
vermelha da hora já anda sozinha (fase 09).

**Passa a ser.** Com a agenda aberta, quando a data do relógio muda (à
meia-noite, ou quando a máquina volta da suspensão num dia novo), o "hoje"
muda sozinho em até um minuto, sem ação do usuário:

- o destaque de hoje passa para o dia novo;
- a produtividade é recalculada com o dia novo;
- o "Hoje" e a raiz `/` levam ao dia novo.

A visão exibida **não muda sozinha**: quem olha a semana que acabou continua
nela, e o "Hoje" leva à nova.

## 2. A repetição que depende da data, editada com "Todas"

**Hoje.** A regra não guarda tudo o que a define. O dia do mês da mensal, o
dia da semana da mensal ordinal e o dia e o mês da anual saem da data de
início da série, e a contagem do "a cada *N*" também parte dela. A página de
edição calcula os atalhos e os textos pela data da ocorrência que está aberta.
Com "Todas as tarefas", a API ancorava a regra no início da série. Assim, a
regra gravada era outra:

- numa diária desde 01/10, abrir a de 06/10, escolher "Anual em 6 de
  outubro" e salvar com "Todas" gravava "Anual em 1 de outubro";
- a regra própria da série (a que não é atalho), com a data mudada, mostrava
  um texto que só valia para "Esta tarefa". Com "Mensal no dia 6, 3 vezes",
  levar a de 06/11 para 08/11 mostrava "dia 6", e "Esta e as seguintes" e
  "Todas" gravavam "dia 8";
- "Todos os dias úteis" com a data mudada e "Todas" virava outros dias da
  semana;
- arrastar com "Todas" tinha a mesma causa, escrita como ressalva no design
  §3.1: numa mensal no dia 15, arrastar a de 15/11 para 05/12 punha a série
  no dia 4, e a tarefa não ficava onde foi solta.

**Decisão do usuário (13/10/2026): a âncora é a ocorrência, inclusive no
arraste.**

- **"Todas as tarefas" ancora a regra na ocorrência que você editou ou
  arrastou**, na data nova dela. O dia do mês, o dia da semana e o ordinal da
  mensal, o dia e o mês da anual e a contagem do "a cada *N*" saem dela.
- **A série continua desde o começo:** ela passa a começar na primeira data
  da regra nova a partir do início antigo (andado *d* dias, se a ocorrência
  andou *d*). A diária desde 01/10 que vira "Anual em 6 de outubro" começa em
  06/10/2026. As de 01 a 05/10 somem, com as conclusões delas, como já
  acontece em qualquer troca de regra com "Todas".
- **A página mostra o que vai ser gravado.** A regra própria da série anda
  com a data na tela, como o atalho já anda. Ela mostra "dia 8" no exemplo
  acima, que é o que "Esta e as seguintes" e "Todas" gravam. Com "Esta
  tarefa", só a ocorrência muda, e a série fica como estava (design §5.7,
  como já vale para o atalho).
- **O arraste com "Todas" entra junto:** a tarefa arrastada fica onde foi
  solta, e a ressalva do §3.1 sai. As outras ocorrências continuam como hoje:
  as conclusões e exclusões andam *d* dias e ficam onde a data existe na
  regra nova. Na mensal e na anual, isso pode perder alguma.

"Esta e as seguintes" já ancorava na ocorrência. Só muda um caso: a regra
enviada igual à da série, com a data mudada, passa a valer como veio, em vez
de andar sozinha. É o caso do "Todos os dias úteis".

## 3. Fora da v1.1

- **As respostas fora de ordem no desfazer** (pendência da fase 15): a v2
  decidiu deixá-las sem fase (escopo da v2, §8).
- **A ocorrência movida com "Esta tarefa" que ganha regra nova** (pendências
  da fase 13: "Atalho enganoso numa ocorrência movida" e "Ocorrência movida
  aberta pelo endereço"). A âncora é a data original mais o deslocamento
  pedido, não a data em que a ocorrência estava mostrada. Caso estreito, que
  continua nas pendências.
- As outras pendências da v1, copiadas para o [ESTADO.md](ESTADO.md).

## 4. Fases

| # | Fase | Depende de |
|---|---|---|
| 17 | [Virada do dia com a agenda aberta](fases/17-virada-do-dia.md) | — |
| 18 | ["Todas" ancorado na ocorrência, na API](fases/18-todas-ancora-api.md) | — |
| 19 | [A página de edição mostra a regra que grava](fases/19-todas-ancora-tela.md) | 18 |

A 17 e a 18 começam juntas. A 19 começa quando a 18 estiver na `main`. A
numeração continua na v2, que começa na fase 20. A v1.1 não tem migração, e a
próxima continua sendo a `005`.

## 5. Registro de decisões

| # | Decisão | Quando |
|---|---|---|
| 1 | Antes da v2, só as correções da virada da meia-noite e da repetição com "Todas". O desfazer fora de ordem fica para depois. | 12/10/2026 (grill da v2) |
| 2 | "Todas" ancora a regra na ocorrência editada, e a série continua desde o começo, na primeira data da regra nova. | 13/10/2026 |
| 3 | O arraste com "Todas" segue a mesma regra: a tarefa fica onde foi solta. | 13/10/2026 |
| 4 | As correções viram uma versão própria, a v1.1, com plano e tag próprios. | 13/10/2026 |

As decisões técnicas da montagem, que não foram perguntadas, estão em
[decisoes.md](decisoes.md).
