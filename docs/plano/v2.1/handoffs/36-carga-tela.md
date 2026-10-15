# Handoff 36 — A carga no cabeçalho dos dias

Estado: **completa**. Verificação no fim deste arquivo, rodada depois da última mudança no código. A API não
mudou (nem o `openapi.yaml`, que continua em `0.10.0`). Nenhuma migração, nenhuma massa nova.

## O que ficou pronto

No Dia e na Semana, o canto do cabeçalho de hoje e de cada dia futuro mostra a carga planejada do dia ("10 pts
· 30 min", o detalhe no hover), que vem de `GET /analise/dias`; os dias antes de hoje continuam com o %. O Mês
não mudou, e a Análise deixou de pedir os % por dia. A duração ("5 h 30") passou a ter um lugar só,
`@/shared/lib/duracao`, para a Análise e a carga.

## Contratos para a próxima fase

### Onde a carga é pedida e guardada, e quem a recarrega

- **`ProvedorProdutividade({ de, ate, dias?, carga?, hoje, versao, children })`** (`@/entities/produtividade`).
  `dias` e `carga` são `{ de, ate }` opcionais. Sem `dias`, não pede `GET /produtividade/dias`; sem `carga`,
  não pede `GET /analise/dias`. Eram `diasDe` e `diasAte`, obrigatórios.
- **Na Agenda**, `routes/agenda/_ProvedorProdutividadeDaRota.tsx` recebe `periodoDaCarga: Periodo | null`, e a
  `RotaAgenda` passa `visao === "mes" ? null : periodo`: no Dia, o dia; na Semana, de domingo a sábado (o
  mesmo das ocorrências). No Mês, `null`, e a carga não é pedida. Os `dias` continuam como antes (no Mês, a
  grade inteira).
- **`useProdutividade()`** → `{ periodo, carregando, falhou, dias, carga }`, com `carga: ReadonlyMap<DataCivil,
  CargaDoDia>` (vazia sem a carga, enquanto carrega e quando falha). **Saíram `hoje` e `versao`**, que ninguém
  lia (a pendência "Resto da calculadora", com o comentário que falava dela).
- **A recarga** é a dos outros números do provedor: a chave da carga é `${de}/${ate}` (navegar apaga a
  anterior na hora, e ir ao Mês e voltar à Semana não a traz de volta) e o gatilho é `${versao}/${hoje}`.
  Cada `recarregar` das ocorrências (criar, concluir, editar, mover, excluir, desfazer) e a virada do dia
  pedem de novo, e nessas o valor antigo fica até o novo chegar. A rota não leva `hoje`, então a virada
  não muda o que a carga soma: ela só troca que dia mostra o quê. A virada não pisca, porque a chave é a
  mesma.
- **`produtividadeService.cargaDosDias(de, ate, signal?)`** → `CargaDoDia[]`. A classe `CargaDoDia` (`data`,
  `pontos`, `minutos`, `diaInteiro`, com `deObjeto`) mora em `entities/produtividade/model`.
- **`useConsulta(consulta | null, gatilho)`** (privado, em `entities/produtividade/ui/_useConsulta.ts`): as três consultas do
  provedor passam por ele. Ele guarda o resultado com a chave que o pediu, e uma consulta nova cancela a
  anterior. Devolve `undefined` enquanto nada da chave chegou, `null` na falha e o valor quando chega. É o
  que os dois `useEffect` repetidos faziam, agora num lugar só, com `useEffectEvent` (React 19.3).
  **O resultado guardado só vale para a chave que o pediu:** quando a chave muda ou vira `null` (o Mês, que
  não pede a carga), ele é descartado, no render e não num efeito. Voltar a uma chave não mostra o que veio
  antes: do Mês à Semana, a carga só aparece quando a resposta nova chega. Ao pedir de novo pela mesma chave
  (o gatilho mudou), o valor antigo fica até o novo chegar.

### O que mudou no provedor para a Análise

`RotaAnalise` monta `<ProvedorProdutividade de={inicio} ate={fim} hoje={hoje} versao={0}>`, sem `dias` e sem
`carga`: a Análise pede só `GET /produtividade` (o indicador) e `GET /analise`. Isso resolve a pendência "A
Análise pede `GET /produtividade/dias` sem usar" (fase 30). Um E2E confere que ela não pede nem a carga nem os
dias.

### A tela

- **`<PlanejadoDoDia dia className? />`** (`@/entities/produtividade`): `img` com o nome "Planejado do dia: 12
  pts · 5 h" e o `title` "Planejado: 12 pontos e 5 h. Horas: só tarefas com horário (2 de dia inteiro
  fora)." Sem o parêntese quando nenhuma é de dia inteiro, e só "Planejado: 3 pontos." quando nenhuma tem
  horário. O dia que não vem na lista não desenha nada. Os textos ficam em `ui/_textosDaCarga.ts`, privados
  (`pontosDaCarga`, `horasDaCarga`, `textoDaCarga`, `detalheDaCarga`).
- **As duas partes:** um `span` com os pontos ("12 pts", ou "1 pt"), um "·" e um `span` com as horas ("5 h",
  "5 h 30", "45 min", de `textoDaDuracao`), num `flex flex-wrap justify-end overflow-hidden`. O "·" tem
  `w-3 -mr-3`: não ocupa lugar na linha e fica na margem `ml-3` das horas. Quando as horas descem para a
  segunda linha, ele sobra à direita dos pontos, fora da caixa, e é cortado. Só pontos (`minutos` 0, a
  duração vai de 1 min em diante): só o primeiro `span`.
- **No cabeçalho** (`features/casca/ui/_CabecalhoColunas.tsx`): `comparar(dia, hoje) < 0` → `PercentualDoDia`,
  como antes; senão `PlanejadoDoDia` com `absolute top-2 right-2 max-w-[calc(50%-1.5rem)]`. A largura máxima
  é a metade da coluna menos a folga do canto e a metade do nome do dia. Assim a carga não cobre o nome e,
  em duas linhas (`leading-none`, 22 px), acaba acima do número.
- **O Mês** (`features/grade-mensal/ui/_CelulaDia.tsx`) não mudou: o `PercentualDoDia`, inclusive em hoje.
- **`textoDaDuracao(minutos)`** saiu de `features/analise/ui/_textosDaAnalise.ts` para
  `app/src/shared/lib/duracao.ts`, com o mesmo corpo. `_textosDaAnalise.ts` e `_textosDosGraficos.ts` o
  importam de lá. `MINUTOS_NA_HORA` continua exportado de `_textosDaAnalise.ts`, para a escala das barras.

### Page objects (`app/spec/e2e/suporte/`)

- `Produtividade.planejadoDoDia(onde)`: o `img` "Planejado do dia: …" dentro de `onde` (o `columnheader`).
- `Produtividade.parteDoPlanejado(planejado, texto)`: uma das duas partes ("10 pts", "30 min"), pelo texto
  exato, para medir as caixas.
- `AreaPrincipal.nomeDoDia(nome)`: o dia da semana abreviado ("ter.") no cabeçalho da coluna.
- Nas jornadas, `Jornada.planejado(dia)` (`jornada.spec.ts` e `jornada-v2.spec.ts`), ao lado do `doDia`.

### Valores na massa (usuário 1; conferidos pela tela, que mostra o que a API soma)

| Hoje | Visão | Dia | Mostra |
|---|---|---|---|
| ter 06/10/2026 | Semana 04–10/10 | dom 04, seg 05 | 100%, 0% |
| | | ter 06 | "10 pts · 30 min" (C 8 de dia inteiro, concluída; D 2, 14:00–14:30), 1 de dia inteiro fora |
| | | qua 07, qui 08 | "5 pts", "10 pts" (só de dia inteiro) |
| | | sex 09, sáb 10 | nada |
| dom 21/06/2026 | Semana 21–27/06 (massa 040) | qua 24, qui 25, sáb 27 | "15 pts · 10 h" (o plantão das 23:00 às 07:00 inteiro), "15 pts · 1 h 25" (sem a manhã), "5 pts · 8 h" |
| | Semana 28/06–04/07 | dom 28 | "5 pts" (a manhã da viagem não soma) |

## Os cenários novos

`app/spec/e2e/carga-do-dia.spec.ts` (9; restaura a massa antes de cada um e no fim):

- os dias antes de hoje mostram o %, e hoje e os futuros mostram a carga da massa, com o hover; só de dia
  inteiro, só os pontos; dia sem tarefa, nada;
- os textos ("1 pt · 45 min", "12 pts · 5 h 30", "3 pts", "1 pt" e os hovers, com e sem parêntese), sobre uma
  resposta fixa de `GET /analise/dias` (`page.route`);
- criar uma tarefa na quinta (das 10:00 às 11:00, peso 5) a leva de "10 pts" a "15 pts · 1 h"; excluí-la a
  devolve a "10 pts", e o desfazer a "15 pts · 1 h";
- a que atravessa a meia-noite conta inteira no dia do início (hoje = 21/06/2026, massa 040);
- a 1280 px e com a gaveta aberta, a carga não cruza a caixa do nome nem a do número, fica dentro da coluna, e
  "30 min" fica embaixo de "10 pts";
- no Dia, a carga fica numa linha só;
- o Mês continua com o % em hoje (80%), sem carga, e não pede `GET /analise/dias`;
- a Análise não pede `GET /analise/dias` nem `GET /produtividade/dias`;
- ir ao Mês e voltar à Semana não traz a carga de antes: com a resposta nova de `GET /analise/dias` presa
  (`segurarResposta`, de `suporte/rede.ts`), o pedido saiu e a semana está na tela, e a quinta não tem carga;
  solta a resposta, a quinta volta a "10 pts". É o conserto do `useConsulta` (ver o TDD).

`virada-do-dia.spec.ts` (+1): "à meia-noite, o dia que acabou passa da carga ao %, e o novo hoje mostra a
carga". Antes da virada, a quarta (hoje) tem "5 pts" e a quinta "10 pts", nenhuma com %. Depois, a quarta
tem "100%" e nenhuma carga, e a quinta continua com "10 pts".

## TDD (etapa vermelha, por comportamento)

Os 8 cenários novos e o da virada foram escritos antes do código de produção. Contra o código de antes:

- **A carga de hoje e dos futuros, os textos, a criação, a meia-noite, as caixas, a linha só do Dia e a
  virada** (7): `element(s) not found` no `img` "Planejado do dia" (por exemplo, `waiting for … columnheader
  { name: 'terça-feira, 6 de outubro de 2026' } … getByRole('img', { name: /^Planejado do dia/ })`). No
  primeiro cenário, as asserções do % de domingo e segunda passaram antes, e a falha veio na carga de hoje.
  Na primeira rodada, esse cenário caiu no login (o título não apareceu em 5 s, a infraestrutura). Rodei de
  novo, e ele falhou na carga.
- **A Análise não pede os dias**: `expect(dias).toEqual([])` recebeu a URL de `/produtividade/dias`.
- **O Mês continua com o %** passou de primeira (afirma o que não muda); o vermelho dele é a M4.

Erros plantados depois do verde, um por vez (script em `scratchpad`, fora da raiz; cada arquivo voltou ao
original, conferido por `md5`):

| Mutação | Cenário que falhou (e como) |
|---|---|
| M1 hoje mostra o % (`<= 0`) | "os dias antes de hoje…": a carga de hoje não apareceu |
| M3 a carga sem a `versao` no gatilho | a criação: recebeu "Planejado do dia: 10 pts" no lugar de "15 pts · 1 h" |
| M4 o Mês pede a carga | o Mês: a lista de pedidos a `/analise/dias` não ficou vazia |
| M6 sem a largura máxima | as caixas a 1280 px: a carga cruzou o nome (`Received: true`) |
| M8 "0 min" no dia só de dia inteiro | "os dias antes de hoje…": "5 pts · 0 min" no lugar de "5 pts" |
| M9 sem o singular | os textos: "1 pts · 45 min" |
| M10 o parêntese com zero | os textos: "(0 de dia inteiro fora)" |
| M12 sempre em coluna | as caixas (o "·" virou uma linha e desceu sobre o número) e a linha só do Dia (y 94 no lugar de 72) |

Faltam M2, M5, M7 e M11: a sessão foi interrompida, e não ficou registro do que eram.

Na continuação (os ajustes da revisão), outras três, um erro por vez, cada arquivo de volta ao original
(conferido por `md5`):

| Mutação | Cenário que falhou (e como) |
|---|---|
| M13 `GET /produtividade/dias` devolve 20/10 (futuro, 9 de 9, 100%), via `page.route` sobre a resposta real | Mês, "os dias futuros não mostram nada…": o % da célula de 20/10, `Expected: 0`, `Received: 1` |
| M14 o Mês pede a carga (`periodoDaCarga={periodo}`) e a célula desenha o `PlanejadoDoDia` | o mesmo cenário: a carga da célula de 19/10, `Expected: 0`, `Received: 1` |
| M15 só hoje mostra a carga (`comparar(dia, hoje) !== 0` → %) | `jornada.spec.ts:302` (a carga da segunda, futura, no passo 3) e `jornada-v2.spec.ts:467` (a da quinta, no passo 5): `element(s) not found` |

A M13 é a resposta da API simulada, e não um erro na API: o filtro mora em `SomaPorDia` (`porDia`), e a
continuação não mexe na API.

Na segunda continuação (depois do rebase sobre a 37), o conserto do `useConsulta`, que a revisão pediu: o
estado guardava o último resultado mesmo com a chave em `null`, e a `RotaAgenda` é o mesmo componente nas
três visões. O cenário "ao voltar do Mês" foi escrito antes do conserto e, contra o código de antes, falhou
pelo comportamento: `toHaveCount(0)` na carga da quinta, `Expected: 0`, `Received: 1` (o locator resolveu a
um elemento as 13 vezes, em 5 s), porque a carga de antes do Mês voltou com a Semana e ficou ali com a
resposta nova presa. Com o conserto, os 9 cenários do spec passaram.

## Specs que já existiam e mudaram (o comportamento mudou: hoje mostra a carga, não o %)

Os cenários afirmavam o % de **hoje** no Dia ou na Semana, e o contrato o tira de lá (decisão 7 do escopo).
Troquei a afirmação do % de hoje pela da carga de hoje, ou a passei para um dia antes de hoje, mantendo o
que o cenário protege. Nenhum cenário saiu.

| Spec | Cenário | O que mudou |
|---|---|---|
| `produtividade.spec.ts` | "o dia de hoje mostra o percentual do dia no cabeçalho, no painel e na coluna" → "…no cabeçalho e no painel, e a coluna, a carga planejada" | a coluna: sem %, com "10 pts · 30 min" |
| | "na semana, só de domingo a terça mostram o percentual" → "só domingo e segunda…: de hoje em diante, a coluna mostra a carga" | terça sem %; o `title` conferido passou para a segunda ("0 de 3 pontos") |
| | "avançar o relógio para quarta e recarregar faz a quarta contar" → "…para quinta e recarregar faz a quarta mostrar o percentual" | o relógio vai para a quinta, 08/10, e a âncora antes do recarregar é a segunda (0%) |
| `virada-do-dia.spec.ts` | "à meia-noite no meio da semana…" | antes, a quarta (hoje) sem %; depois, a quarta com 100% e a quinta sem % (era a quinta com 0%) |
| `arrastar-tarefa.spec.ts` | "mover uma tarefa concluída de hoje para amanhã muda a produtividade do dia" → "…leva os pontos dela para a carga de amanhã, e a semana não muda" | o % de hoje (80% → 0%) virou a carga de hoje ("10 pts · 30 min" → "2 pts · 30 min") e a de amanhã ("5 pts" → "13 pts"); o 78% da semana ficou |
| `detalhes-tarefa.spec.ts` | "concluir risca a tarefa e a produtividade sobe; desmarcar desfaz" | o % de hoje (80 → 100 → 80) virou a carga de hoje, que não muda ("10 pts · 30 min"): ela soma as concluídas. O indicador (78 → 86 → 78) ficou |
| `jornada.spec.ts` | passos 3 a 7 e `esperarSemana` | o % de hoje (domingo no passo 3, segunda do 4 em diante) virou a carga de hoje: "11 pts · 1 h", "10 pts · 2 h", "4 pts · 1 h" ao mover e desfazer, e a de terça com o peso novo ("7 pts · 1 h"); no passo 7, a segunda sem carga depois de excluir. O Mês (passo 8) não mudou |
| `jornada-v2.spec.ts` | passos 5 e 6 e `esperarSemana` | segunda (hoje no passo 5): "12 pts · 11 h", com o Dormir inteiro; terça (hoje do passo 6 em diante): "7 pts · 2 h", sem a manhã do Dormir, antes e depois de concluí-lo pela manhã |
| `produtividade.spec.ts` (revisão) | "uma semana com tarefas futuras já concluídas não mostra percentual nos dias futuros" → "no Mês, os dias futuros não mostram nada, nem o que tem tarefa já concluída" | na Semana, o dia futuro mostra a carga e nunca desenha o %, e o cenário passaria mesmo com a API devolvendo os dias futuros. Agora abre `/mes/2026/10/20`, espera `/produtividade/dias?de=2026-09-27`, confere o mês (34 de 51, com os 9 do relatório), o relatório concluído na célula de 20/10 e o 80% de hoje, e então que as células de 18 a 24/10 não têm nem % nem carga (M13, M14) |
| `jornada.spec.ts` (revisão) | passo 3 | "A segunda ainda é futura: sem % do dia" (`doDia(SEG_05)` sem nada, verdade por construção) virou a carga da segunda, "10 pts · 2 h": o relatório concluído adiantado continua nela, com os Exercícios (M15) |
| `jornada-v2.spec.ts` (revisão) | passo 5 | "O dia futuro não mostra %" (`doDia(QUI_08)`) virou a carga da quinta, "2 pts · 30 min": o alongamento concluído adiantado (M15) |

## Decisões que o contrato não fechava

1. **A carga mora em `entities/produtividade`**, com o serviço `cargaDosDias` ao lado de `dosDias`, embora a
   rota seja `/analise/dias`. O contrato manda a carga para o `ProvedorProdutividade` ("deixe os dois
   opcionais no provedor"), e uma entidade não importa outra (`entities/analise`).
2. **No canto, no lugar do %, e não embaixo do número.** A carga fica fora do fluxo (`absolute`), como o %:
   não muda a altura do cabeçalho de uma semana para outra. Medido a 1280 px com a gaveta aberta, a coluna
   tem 131,6 px, a caixa da carga 41,8 px, e as duas linhas acabam 2,5 px acima do número e 4 px à direita do
   nome. Com a gaveta recolhida, a coluna tem cerca de 170 px e a caixa até uns 61 px (conta, não medida):
   "10 pts · 30 min" (76 px numa linha) ainda quebra. No Dia, cabe numa (medido pelo E2E).
3. **A quebra é a do `flex-wrap`**, e não um limiar de largura: quebra quando não cabe, e o "·" some sozinho
   (ver "As duas partes"). Ele é um item à parte, e não um filho dos pontos, porque um filho mudaria o texto
   dos pontos e o `getByText` exato não acharia a parte.
4. **A virada pede a carga de novo**, como o contrato manda ("nos mesmos momentos do %"), mas com a mesma
   chave: o valor fica até o novo chegar, e o novo hoje mostra a carga sem piscar.
5. **Os textos da carga são privados da UI** (`ui/_textosDaCarga.ts`), e não `model/textos.ts`: só o
   `PlanejadoDoDia` os usa, e são vocabulário de tela.
6. **"(1 de dia inteiro fora)"** no singular, como na Análise (`detalheDaColuna`).
7. **O desfazer da criação:** criar não tem desfazer (design §5.9). O cenário cria, exclui a tarefa criada e
   desfaz a exclusão, e a carga acompanha cada passo.
8. **A meia-noite usa a massa da grade (040)**, com o relógio em domingo, 21/06/2026. A massa de outubro não
   tem tarefa que atravesse a meia-noite de hoje em diante.
9. **O `useConsulta` descarta o resultado em qualquer troca de chave, e não só no `null`.** A revisão decidiu
   pelo `null` (o Mês). A condição `resultado.chave !== chave` cobre também a volta a uma semana antes de a
   seguinte responder (A → B → A com B ainda no caminho), que mostraria a A antiga do mesmo jeito, e é a
   mesma linha. O descarte é no render, e não num efeito, para o primeiro quadro da chave nova já sair sem o
   resultado de outra (num efeito, a carga velha apareceria por um quadro).

## Arquivos fora do "Você possui"

- `app/src/shared/lib/duracao.ts` (novo): o formato das durações, que o contrato dá "onde ele estiver". Ele
  desceu de `features/analise` para `shared/lib` porque a casca (por `entities/produtividade`) e a Análise o
  usam, e uma feature não importa outra.
- `app/src/features/analise/ui/_textosDaAnalise.ts`, `_textosDosGraficos.ts` e `README.md`: só a saída do
  `textoDaDuracao` e o import novo. O corpo da função não mudou.
- Nenhum dos arquivos da fase 37 (`RotaRaiz.tsx`, `entities/visao/**`, `MenuUsuario.tsx`, o page object
  `Cabecalho.ts`). Do `routes/agenda/`, mudaram só `RotaAgenda.tsx` (uma prop e o comentário) e
  `_ProvedorProdutividadeDaRota.tsx`.
- READMEs de `entities/produtividade` e `features/casca` (pastas da fase).
- O `docs/plano/v2.1/ESTADO.md` e o `decisoes.md` não foram tocados.

## Pendências recebidas

- **A Análise pede `GET /produtividade/dias` sem usar** (fase 30): resolvida (acima).
- **Resto da calculadora** (fase 30): resolvida. Saíram `hoje` e `versao` do `ValorProdutividade`, e o
  comentário que falava da calculadora.
- **A Agenda pede `GET /analise` a cada carga** (fase 31): ficou como está. A carga é outra consulta, só no Dia
  e na Semana.
- **Specs fora do typecheck:** `pnpm -C app typecheck:e2e` passa (código 0).
- **"Mais opções" sem page object** (fase 32): a fase não passou por ele. Ficou como estava.

## O que ficou pendente

- O "·" cortado quando a carga quebra não tem E2E. É aparência, e o `toBeVisible` não vê o corte do
  `overflow`.
- A carga pedida de novo na virada não tem E2E, porque não se vê na tela (o número é o mesmo). O cenário da
  virada confere a troca entre a carga e o %.
- A volta A → B → A entre duas semanas, sem passar pelo Mês, não tem E2E próprio: passa pela mesma linha do
  descarte que o cenário "ao voltar do Mês" protege (decisão 9).
- Outras asserções de "sem %" num dia **só futuro** da Semana continuam, e são verdade por construção (o
  cabeçalho não desenha o % de hoje em diante): `jornada.spec.ts` passo 4 (`doDia(TER_06)`), o "antes" da
  virada em `produtividade.spec.ts` (`doDia(QUA_07)`) e em `virada-do-dia.spec.ts` (a quinta), e os dias sem
  tarefa de `carga-do-dia.spec.ts`. A revisão pediu só as duas das jornadas e o cenário do `produtividade`, e
  não mexi nas outras. As que passam também por hoje (os laços de `esperarSemana`, "só domingo e segunda")
  falham com a M1.

## Números medidos

- E2E, contando o setup: 273 → **282** na fase (+8 do `carga-do-dia.spec.ts`, +1 do `virada-do-dia.spec.ts`),
  e **294** depois do rebase sobre a 37 (+11 de `preferencias.spec.ts`) e do conserto (+1 em
  `carga-do-dia.spec.ts`). O spec novo sozinho: 9 cenários e o setup em 56 s.
- A coluna da Semana a 1280 px com a gaveta aberta: 131,6 px; a carga em duas linhas: 41,8 × 22 px.

## Verificação

Rodada na raiz da vaga 2 sobre o estado que vai à `main`: depois do conserto do `useConsulta` (a última
mudança no código) e do rebase sobre a 37 e a 33, uma suíte por vez. Pelo subcoordenador, com o código do
commit e nenhuma mudança fora dele.

- `pnpm -C api check:static`: código 0 (type-coverage 100 %, 12194 / 12194; dependency-cruiser sem violação em
  103 módulos e 322 dependências; `semgrep:test` 8 de 8; Semgrep com 0 achados em 90 arquivos);
- `pnpm -C api test`: código 0, 37 arquivos e **886 testes** (os da 33 entraram com o rebase), em 66 s;
- `pnpm -C app typecheck`: código 0 (e `pnpm -C app typecheck:e2e`, código 0);
- `pnpm -C app lint`: código 0, nenhum erro nem aviso;
- `pnpm -C app test:e2e`: código 0, **294 passaram** (28 specs e o setup) em 17,1 min, nenhum instável, de
  primeira.

Antes do rebase sobre a 33, a mesma rodada, sobre a 37, deu 830 testes no Vitest e os mesmos 294 no E2E.

## Surpresas

- **Sete cenários de cinco specs, e as duas jornadas, afirmavam o % de hoje** no Dia ou na Semana. O contrato
  não os listava (ver "Specs que já existiam e mudaram").
- **O contrato pede "o desfazer a devolve" depois de criar**, mas a criação não tem desfazer (design §5.9). Ver
  a decisão 7.
- **"Próxima semana" a partir de 24/06 vai a `/semana/2026/7/1`** (mantém o dia da semana), e não ao domingo
  28/06. O primeiro rascunho do cenário da meia-noite esperava o domingo.
- **Um filho dentro do texto quebra o `getByText` exato:** o primeiro desenho punha o "·" dentro do `span`
  dos pontos, e o texto dele virava "10 pts·". Por isso o "·" é um item à parte, com a margem negativa.
- Li além do "Leia": `RotaAgenda.tsx`, `_ProvedorAnaliseDaRota.tsx`, `RotaAnalise.tsx`,
  `features/analise/ui/_textosDaAnalise.ts` e `_textosDosGraficos.ts` (o formato das durações), o
  `eslint.config.js`, o `playwright.config.ts`, o `index.css` (as larguras da gaveta e da calha), a massa
  `010`, `020` e `040`, os page objects (`Produtividade`, `AreaPrincipal`, `GradeHorarios`, `PopoverCriacao`,
  `AvisoDesfazer`, `Casca`, `Gaveta`, `Cabecalho`, `PaginaAnalise`, `massa`, `relogio`, `sessao`) e os specs que
  afirmavam o % de hoje.
