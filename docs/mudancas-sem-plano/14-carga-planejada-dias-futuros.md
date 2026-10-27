# Carga planejada nos dias futuros

> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.
>
> *(15/10/2026: decidida e posta na [v2.1](../plano/v2.1/escopo.md), §2,
> fases 35 e 36. Hoje mostra a carga, não o %; pontos e horas, só no Dia e
> na Semana; o Mês não muda.)*
>
> *(16/10/2026: feita, nas fases 35 e 36.)*

O % por dia nas grades só aparece até hoje
([design §4.3](../design.md#43-onde-aparece)). Na hora de montar a semana,
os dias futuros não dizem quanto já está planejado neles. A pizza do
planejado (fase 31) mostra o período por categoria, não por dia.

## Como seria

- Nas visões Dia e Semana, o cabeçalho de cada dia futuro mostra o
  planejado: "12 pts · 5 h", onde os dias passados mostram o %.
- As horas só somam as tarefas com horário, como na Análise
  ([design §4.4](../design.md#44-por-categoria)).
- O número vem da API, porque o app não soma
  ([design §8.1](../design.md#81-onde-mora-cada-regra)): uma rota nova, ou
  o planejado por dia numa rota que já existe (`GET /produtividade/dias`
  só traz os dias até hoje, e as fatias da Análise só trazem o concluído).

## Em aberto

- **Hoje:** mostra o %, a carga ou os dois.
- **O Mês:** as células já estão cheias. Talvez fique só no Dia e na Semana.
- **Pontos, horas ou os dois,** e se o texto cabe no cabeçalho ao lado do
  número do dia sem poluir a cara de Google.

## Custo

Pequeno a médio: a rota (ou o campo) com testes e o texto no cabeçalho.
