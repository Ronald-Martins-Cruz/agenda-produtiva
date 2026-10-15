# Agenda v2 — categorias, término e Análise

> **Construída** (fases 20 a 32, de 13 a 15/10/2026). O
> [design.md](../../design.md) é a referência do sistema como ele ficou: o
> conteúdo daqui entrou nele, nas seções que o §11 lista, e as decisões do §9,
> no registro de decisões dele (§11). Este arquivo fica como o registro do que
> a v2 pediu e por quê, decidido na sessão de grill de 12/10/2026, e não é
> mais atualizado. Antes desta versão veio a v1.1, só de correções (§8).
>
> *(13/10/2026: plano montado, com as fases 20 a 32, em [ESTADO.md](ESTADO.md).
> As respostas do §10 estão no [decisoes.md](decisoes.md). A conferência de
> cada item, no [handoff da fase 32](handoffs/32-entrega.md).)*

O objetivo é ver **no que você tem se empenhado mais**, medido pelo peso das
tarefas: cada tarefa ganha uma categoria, e uma tela nova, a **Análise**,
mostra o planejado, o concluído e o cumprimento por categoria. A tarefa com
hora ganha também um **horário de término**, que dá o tamanho do bloco na
grade e soma horas na Análise.

## 1. Categoria

- **Dois níveis:** categoria e subcategoria. A tarefa fica numa categoria
  ou numa subcategoria dela ("Saúde" ou "Saúde › Sono"). Uma categoria
  soma o que está nela e nas subcategorias. O que está direto nela aparece
  no detalhe como "Saúde (geral)".

- **Obrigatória** em toda tarefa. No popover rápido e na página de edição, o
  campo começa vazio ("Escolha a categoria") e o Salvar exige que seja
  preenchido. Digitar no campo filtra a lista ("so" → Saúde › Sono). O
  seletor não oferece as arquivadas.

- **Cor** só na categoria, escolhida de uma paleta fixa (cerca de 10 cores
  que funcionam nos dois temas; sem seletor livre). A subcategoria usa a cor
  da categoria. A cor pinta os blocos da agenda, as pizzas e as legendas. Na
  Análise, as subcategorias aparecem em tons da cor da categoria.

- **Nas repetidas, a categoria funciona como o peso:** faz parte da série,
  pode mudar só numa ocorrência ("Esta tarefa") e segue os três escopos
  (design §3.1).

- **Arquivar** tira a categoria do seletor. As tarefas que já estão nela
  continuam nela e contam na Análise com o nome dela. Arquivar uma categoria
  arquiva as subcategorias. Desarquivar devolve.

- **Excluir** só vale para categoria sem nenhuma tarefa.

- **Mover** uma subcategoria para outra categoria é permitido. A Análise usa
  sempre a árvore atual: o histórico acompanha a mudança.

- **Lista inicial**, criada pela migração:
  
  - Saúde: Sono, Tratamento da dor, Atividade física, Alimentação
  - FAR (Família, amigos e relacionamentos): Aparência, Habilidades sociais
  - Carreira: Faculdade, Concursos, Trabalho
  
  O resto se ajusta pelo uso, na tela Categorias.

## 2. Os números

Para um período e o dia de **hoje** (design §4.1), por categoria e por
subcategoria:

| Número          | Regra                                                                                                                        |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **planejado**   | soma dos pesos de **todas** as ocorrências do período, inclusive as futuras pendentes                                        |
| **concluído**   | soma dos pesos das ocorrências concluídas do período                                                                         |
| **cumprimento** | concluído ÷ soma dos pesos das que **contam** (design §4.1, 2: até hoje e as futuras já concluídas); é a produtividade da categoria |

O cumprimento segue o resto do design §4.1: inteiro arredondado para baixo, e
"—" quando nada conta. As categorias somam exatamente o "N de M pontos" do
painel.

**Exemplo.** Semana de 04 a 10/10/2026, hoje é terça. Carreira tem 100
pontos na semana, 80 deles até hoje, e 50 concluídos: planejado **100**,
concluído **50**, cumprimento **62%** (50 de 80; 62,5% para baixo). A tarefa
de quinta entra no planejado e fica fora do cumprimento até chegar o dia ou
ser concluída. Num período que já passou, os dois denominadores são iguais.

**Horas.** Os mesmos três números, com a duração (§3) no lugar do peso.
Só entram as tarefas com horário; as de dia inteiro contam nos pontos e
ficam fora das horas. Uma tarefa que atravessa a meia-noite pertence
inteira ao dia do início, nos pontos e nas horas, mesmo quando a parte da
manhã cai em outra semana.

**Todo número diz o que calcula e de que período.** O rótulo curto fica à
vista ("Planejamento · 4–10 out."), e o detalhe vai no hover ("Todas as
tarefas da semana, inclusive as futuras"; "Horas: só tarefas com horário
(3 de dia inteiro fora)").

## 3. Horário de término

| Campo   | Regra                                                         |
| ------- | ------------------------------------------------------------- |
| término | `HH:mm`; **obrigatório quando há hora** e nulo no dia inteiro |

- **Padrão:** ao pôr a hora de início, o término vem como início + 1 h
  (`DURACAO_PADRAO_MINUTOS`), como no Google, e você o ajusta. Trocar o
  início leva o término junto, mantendo a duração. O clique num horário
  vazio cria do começo do trecho até 1 h depois (15:40 → 15:30 – 16:30).
- **Meia-noite:** término menor que o início quer dizer **no dia seguinte**
  (23:00 – 07:00). Término igual ao início não vale. A duração vai de 1 min
  a 23 h 59.
- **Grade (Dia e Semana):** o bloco vai do início ao término, e a
  sobreposição lado a lado usa a duração real. A tarefa que atravessa a
  meia-noite aparece nas duas colunas, como no Google. Isso revoga o bloco de
  altura fixa do design §5.3.
- **Mês:** só a hora de início, e só no dia do início.
- **Texto:** "14:00 – 16:30"; "23:00 – 07:00 (dia seguinte)".
- **Mover** (design §5.8) mantém a duração. Levar para a faixa "dia inteiro" tira o
  início e o término. Da faixa para a grade, a tarefa recebe o início do
  trecho e 1 h de duração.
- **Sem gestos novos:** não há esticar o bloco pela borda nem arrastar no
  vazio para criar. O término muda pelo popover ou pela página de edição.
- **Nas repetidas,** o término segue os escopos como a hora.

## 4. Navegação e barra lateral

- **O ≡ abre a gaveta de navegação.** No topo ficam as telas: **Agenda**,
  **Análise** e **Categorias**, com lugar para outras no futuro. Isso
  substitui o "recolhe a barra lateral" do design §5.2.
- **Na Agenda, abaixo das telas:**
  - o painel Produtividade do período exibido (percentual, barra, "N de M
    pontos"), sem a calculadora;
  - a **pizza do planejado** do período exibido, por categoria, só em
    pontos.
- **Saem da barra lateral:** o botão **Criar** (cria-se clicando na grade
  ou num dia do Mês), o **minicalendário** e a **calculadora de período
  personalizado**, que vai para a Análise.
- O indicador do cabeçalho e o % por dia nas grades continuam como no design §4.3.

## 5. Tela de Análise

- **Período:** Semana, Mês, Ano ou Personalizado, com Hoje e ‹ ›, como na
  agenda. A Semana e o Mês são os do design §4.2; o Ano vai de 01/01 a 31/12. O
  Personalizado é a calculadora que saiu da barra lateral, com as mesmas
  validações (design §4.3). A Análise abre no período que a agenda estava
  mostrando, e a URL guarda o período.
- **Conteúdo:**
  - duas pizzas lado a lado, a do **planejado** e a do **concluído**; a
    diferença entre elas mostra para onde o esforço foi;
  - uma tabela com as categorias e as subcategorias: planejado, concluído e
    cumprimento;
  - barras empilhadas do **concluído por categoria**, fatiado pelo próprio
    período: por dia na Semana, por semana no Mês e por mês no Ano. No
    Personalizado, a fatia sai do tamanho do período.
- **Detalhe:** clicar numa fatia, numa barra ou numa linha da tabela troca as
  pizzas e as barras para as subcategorias daquela categoria, com "‹ Todas
  as categorias" para voltar. A tabela sempre mostra os dois níveis.
- **Alternador Pontos | Horas** no topo: troca pizzas, barras e tabela, com
  as mesmas regras do §2. Começa em Pontos.
- As categorias arquivadas que têm tarefas no período aparecem
  normalmente.

## 6. Tela de Categorias

Lista em árvore com a cor de cada categoria. Ações: **+ Categoria**,
**+ Subcategoria**, renomear, trocar a cor, mover a subcategoria para outra
categoria, arquivar, desarquivar e excluir (só sem tarefas, §1). As
arquivadas ficam numa seção própria, recolhida.

## 7. Dados e API (rascunho, fechado pelas fases)

```
categoria                   nova
  id, usuario_id
  nome
  cor             da paleta; só na categoria (pai nulo)
  pai_id          nula = categoria; preenchida = subcategoria (dois níveis)
  arquivada       ou o instante do arquivamento
  criado_em, atualizado_em

tarefa                      + categoria_id (not null), + hora_fim (time;
                            nula se e só se hora for nula)
ocorrencia                  + categoria_id, + hora_fim nos campos da editada
```

- **Migração:** se houver qualquer tarefa no banco, ela falha com uma
  mensagem clara e não muda nada; o usuário só começa a usar a agenda com as
  categorias prontas. Sem tarefas, ela cria a lista inicial (§1) e limpa
  o diário `alteracao`, cujas imagens têm tarefas sem categoria e quebrariam
  um desfazer (pendência "Imagens antigas do diário" da fase 07).
- **`GET /ocorrencias?de&ate`** passa a trazer também as ocorrências da
  véspera de `de` que atravessam a meia-noite para dentro do intervalo,
  para a grade desenhar a parte da manhã.
- **Rotas novas:** as da tela Categorias e as da Análise (por categoria e
  por fatia do período). A regra fica na API (design §8.1).
- **Constante nova:** `DURACAO_PADRAO_MINUTOS` = 60 (§3). O papel de
  `MINUTOS_BLOCO_TAREFA` muda (§10).

## 8. Ordem de construção

1. **Primeiro, uma fase de correções** com duas das candidatas à fase 17
   (handoff 16):
   - **virada da meia-noite com a página aberta:** o "hoje" do destaque, da
     produtividade e da rota passa a mudar sozinho. A Análise, a pizza do
     planejado e as tarefas que atravessam a meia-noite dependem dele;
   - **repetição que depende da data, editada com "Todas":** a regra salva
     tem que ser a que a tela mostrou. Isso pede uma decisão de design
     antes do código: **quem montar o plano pergunta ao usuário** antes de
     escrever o contrato dessa fase.

   *(13/10/2026: virou a [v1.1](../v1.1/escopo.md), com as fases 17 a 19.
   A decisão de design foi "Todas" ancorar na ocorrência, inclusive no
   arraste. Ela muda o design §3.1 e §5.7 antes da v2.)*
2. **Depois,** as fases desta versão, a partir da 20.
3. **Sem fase, nas pendências:** as respostas fora de ordem no desfazer. O
   desfazer é uma funcionalidade extra e não é prioridade agora.

## 9. Registro de decisões (sessão de grill de 12/10/2026)

| #   | Decisão                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | O empenho se mede por pontos: planejado, concluído e cumprimento por categoria, com pizzas do planejado e do concluído lado a lado. |
| 2   | O planejado é o período inteiro, inclusive as futuras pendentes. O cumprimento usa a regra da produtividade (só o que venceu).      |
| 3   | Dois níveis. A tarefa fica numa categoria ou numa subcategoria.                                                                     |
| 4   | Categoria obrigatória, sem valor padrão no popover.                                                                                 |
| 5   | A lista inicial entra como o usuário escreveu e se ajusta pelo uso.                                                                 |
| 6   | As categorias se mantêm numa tela própria, com arquivar. Excluir só sem tarefas.                                                    |
| 7   | Cor só na categoria, de uma paleta fixa. Ela pinta os blocos da agenda.                                                             |
| 8   | O ≡ vira a gaveta de navegação (Agenda, Análise, Categorias).                                                                       |
| 9   | Saem da barra lateral da agenda o Criar, o minicalendário e a calculadora. Entra a pizza do planejado.                              |
| 10  | Todo número diz o que calcula e de que período, com o detalhe no hover.                                                             |
| 11  | Análise com Semana, Mês, Ano e Personalizado. Abre no período da agenda.                                                            |
| 12  | Barras empilhadas do concluído, fatiado pelo período.                                                                               |
| 13  | Clicar numa categoria mostra as subcategorias dela nos gráficos.                                                                    |
| 14  | O término desenha o bloco e soma horas, com o alternador Pontos \| Horas na Análise.                                                |
| 15  | Término obrigatório quando há hora, com padrão de 1 h.                                                                              |
| 16  | As tarefas de dia inteiro ficam fora das horas.                                                                                     |
| 17  | O término pode atravessar a meia-noite, e a tarefa conta inteira no dia do início.                                                  |
| 18  | Nenhum gesto novo na grade (nem esticar o bloco, nem arrastar para criar).                                                          |
| 19  | A migração para se houver tarefas no banco.                                                                                         |
| 20  | Antes desta versão, as correções da meia-noite e da repetição com "Todas". O desfazer fora de ordem fica para depois.               |

## 10. Em aberto (para os contratos das fases)

Quem montar o plano **pergunta ao usuário** os itens marcados *(produto)*,
como na sessão de grill. Os demais decide sozinho e registra em
`docs/plano/v2/decisoes.md`, como na montagem do primeiro plano.

*(13/10/2026: todos respondidos no [decisoes.md](decisoes.md). As do
usuário: excluir uma categoria leva as subcategorias junto, se nenhuma tiver
tarefa; a tela Categorias não tem desfazer, e excluir confirma; a gaveta
funciona como a barra lateral de hoje e, fora da Agenda, mostra só as telas.
A categoria da lista inicial se chama "FAR".)*

- *(produto)* Excluir uma categoria com subcategorias: se exclui junto e
  quando é permitido.
- *(produto)* Se as ações da tela Categorias têm desfazer (design §5.9).
- *(produto)* O que a gaveta mostra nas telas Análise e Categorias, e se
  ela começa aberta.
- O tamanho máximo do nome da categoria, e se nomes iguais entre irmãs
  valem.
- As cores exatas da paleta e a cor de cada categoria da lista inicial
  (o usuário troca depois, na tela Categorias).
- Como a lista inicial chega a um usuário criado depois por
  `pnpm usuario:criar`.
- O formato das URLs da Análise e das Categorias, e de onde a Análise abre
  quando a agenda está na visão Dia.
- A regra da fatia das barras no Personalizado (quando por dia, por semana
  ou por mês).
- A altura mínima de um bloco curto na grade, e se `MINUTOS_BLOCO_TAREFA`
  continua como essa altura mínima.

## 11. O que muda no que existe

Para quem montar o plano: o que cada seção do design.md perde ou ganha. Ao
fim das fases desta versão, essas seções do design são reescritas; este
arquivo fica, sem ser mais atualizado.

| Seção | Muda |
|---|---|
| design §1 e o `CLAUDE.md` ("O que é esse projeto") | ganham as categorias, o término e a Análise |
| design §2 | a tarefa ganha categoria (obrigatória) e término (§3); sai "Sem duração" |
| design §3.1 | categoria e término entram nos campos que os escopos e a edição "Esta tarefa" carregam |
| design §4.3 | o painel perde a calculadora, que vai para a Análise, e ganha a pizza do planejado; o cabeçalho e o % por dia ficam |
| design §5.2 | o ≡ vira a gaveta de navegação; saem o Criar e o minicalendário; a URL ganha as rotas da Análise e das Categorias |
| design §5.3 | o bloco vai do início ao término, a sobreposição usa a duração real e a tarefa que atravessa a meia-noite aparece nas duas colunas |
| design §5.4 | só a hora de início, no dia do início |
| design §5.5 | o popover ganha categoria e término; o clique cria com 1 h; sai "o Criar, no próximo horário cheio de hoje" |
| design §5.6 | os detalhes mostram a categoria e o intervalo |
| design §5.7 | a página de edição ganha categoria e término |
| design §5.8 | mover mantém a duração; faixa ↔ grade como no §3 |
| design §8.3 e design §8.4 | tabela `categoria`, colunas novas, rotas novas e `GET /ocorrencias` com a véspera (§7) |
| design §9 | `DURACAO_PADRAO_MINUTOS`; o papel de `MINUTOS_BLOCO_TAREFA` |
| design §10 | a massa de teste passa a ter categorias |

**O que quebra de propósito** (levantado em 12/10/2026):

- **Categoria obrigatória:** tudo o que grava tarefa sem categoria. Isso
  inclui a massa SQL de `api/sql/teste/` (`010-tarefas.sql`,
  `020-series.sql`, `030-grade-horarios.sql`), os specs da API que inserem
  tarefas (`massaGerada.ts`, `MigracaoOcorrencia.spec.ts`) e os
  repositórios em BDR de `tarefa` e `alteracao`. Confira também o que a
  v1.1 acrescentou (os handoffs 17 a 19 dizem que specs e que massa).
- **O botão Criar sai:** `barra-lateral`, `criar-tarefa`, `desfazer` e
  `jornada` (`.spec.ts`), mais o page object `BarraLateral.ts`.
- **O minicalendário sai:** `barra-lateral` e `navegacao`, mais
  `BarraLateral.ts` e `MiniCalendario.ts`.
- **A calculadora vai para a Análise:** `produtividade` e `jornada`, mais
  `Produtividade.ts`.
- A próxima migração é a `005`.
