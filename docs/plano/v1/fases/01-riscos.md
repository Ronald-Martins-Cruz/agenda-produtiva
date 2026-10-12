# Fase 01 — Riscos técnicos

- **Depende de:** 00
- **Orçamento:** ~130k · **Modelo:** opus
- **Entrega:** um veredito medido para cada ponto que pode invalidar o
  desenho

## Objetivo

Quatro partes do desenho dependem de coisas que ninguém verificou neste
projeto. Primeiro, arrastar e soltar testável no Playwright. Depois, o
relógio fixo do navegador decidindo "hoje". Também a comparação de prints
feita pelo agente. Por fim, o custo de expandir repetições num período longo.
Se uma delas não funcionar como o design supõe, é melhor saber **antes** de
escrever o produto.

Esta fase é **experimental**. O produto dela é o **handoff**: um veredito por
experimento, com números e com o caminho que as fases seguintes devem seguir.

## Leia

- `CLAUDE.md`
- `docs/plano/v1/handoffs/00-fundacao.md`
- `docs/design.md` seções **5.3**, **5.4**, **5.8**, **6**, **8.1** e **9**

## Você possui

`spikes/**` · **temporariamente:** `app/src/routes/__spike/**`,
`app/spec/spikes/**` e uma rota de spike no `router.tsx`. Ao terminar, mova o
código de spike do app para `spikes/` (só como referência, fora de build e de
lint) e devolva o app ao estado da fase 00, inclusive o `package.json` e o
`pnpm-lock.yaml`: dependência instalada para o spike sai. Quem a instala de
verdade é a fase 14.

## Tarefas

### A. Arrastar e soltar

1. Numa rota de spike, monte uma grade de semana falsa (7 colunas × 24 h,
   mais a faixa "dia inteiro") e uma grade de mês falsa, com blocos fixos em
   memória.
2. Implemente o arraste de dois jeitos: com `@dnd-kit/core` e com Pointer
   Events próprios. O arraste muda dia e hora em passos de 15 min, vai da grade
   para a faixa e da faixa para a grade, e, no mês, de uma célula para outra.
3. Com o Playwright (`page.mouse` com passos intermediários), escreva o
   helper `arrastar(origem, destino)` e confira, nos dois jeitos: a hora e o
   dia de destino exatos; um clique simples que não vira arraste (abre algo);
   20 repetições seguidas sem falha.
4. **Veredito:** qual abordagem a fase 14 usa, o helper de teste, o limiar
   de clique × arraste, e o custo de pacote (se for o dnd-kit).

### B. Relógio fixo

1. Com `page.clock` (fuso `America/Sao_Paulo`), confira:
   - que a data civil local que o app calcula é a fixada, inclusive às
     23:30 locais (02:30 UTC do dia seguinte);
   - que a linha da hora atual andaria com `clock.runFor`;
   - que um temporizador de 8 s dispara com `clock.runFor(8000)` e não antes.
2. **Veredito:** o padrão de relógio que todo spec usa (`install` ou
   `setFixedTime`, antes ou depois do `goto`) e o horário-base da massa
   (sugestão: terça, 06/10/2026, 10:00).

### C. Prints e comparação

*(Emenda durante a fase: o usuário tirou do plano a comparação de prints. O
veredito C fica só como registro; nenhuma fase seguinte usa o procedimento.)*

1. Rode `pnpm -C app prints` e leia os PNG gerados com a ferramenta de
   leitura de imagem. Se já existirem prints em `docs/referencias/`, compare
   um com a página inicial do app, como um revisor faria.
2. Escolha o viewport padrão dos prints (sugestão: 1440 × 900) e veja o
   tamanho dos arquivos.
3. **Veredito:** o procedimento de comparação que as fases 08 a 16 seguem —
   quais prints gerar, como nomear (`<fase>-<tela>-<tema>.png`), o que
   registrar no handoff — e o limite prático do que o agente consegue
   enxergar (cor exata? espaçamento de 2 px?).

### D. Custo da expansão

1. Num script em `spikes/expansao/`, expanda de forma ingênua (dia a dia)
   300 séries diárias, semanais e mensais num período de
   `PERIODO_MAXIMO_DIAS`, e meça o tempo em Node.
2. **Veredito:** se 3660 dias cabem numa consulta (alvo: < 300 ms para um
   usuário com 300 séries), ou o novo valor de `PERIODO_MAXIMO_DIAS`.

## Critério de aceite

- Cada experimento tem um veredito com números no handoff.
- O app volta ao estado da fase 00: os cinco comandos de verificação passam
  e não sobra rota de spike.
- Se um veredito muda um contrato futuro, diga qual e como, no handoff. O
  subcoordenador emenda.

## Fora de escopo

Qualquer código de produto.

## Handoff — registre

O veredito e os números de cada experimento, o helper `arrastar` (código
pronto para copiar), o padrão de relógio, o procedimento de prints, o valor
final de `PERIODO_MAXIMO_DIAS` e as emendas propostas aos contratos 09, 14 e
16.
