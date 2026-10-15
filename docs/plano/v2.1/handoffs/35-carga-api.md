# Handoff 35 — Carga planejada na API

Estado: **completa**. Verificação no fim deste arquivo. O app não mudou. Nenhuma migração, nenhuma massa nova.

## O que ficou pronto

`GET /analise/dias?de&ate` responde, para cada dia do intervalo com alguma ocorrência, o planejado em pontos e
em minutos e quantas de dia inteiro ficaram fora dos minutos. A regra é pura (`Carga.ts`), soma pelo mesmo
percurso da Análise (`somarOcorrencias` do `GestorAnalise`), sem outra cópia do que entra no período, e dois
testes nos 50 cenários aleatórios da referência da Análise a conferem dia a dia com uma conta ingênua e provam
a igualdade com o planejado do `GET /analise`.

## Contratos para a próxima fase (36)

### `GET /analise/dias?de&ate` (autenticador; sem sessão, 401 `SessaoInvalidaException`)

200, **uma lista** sem envelope (como o `GET /produtividade/dias`), um item por dia com alguma ocorrência, em
ordem de data. Exemplo (a massa: usuário 1, semana de dom 04 a sáb 10/10/2026):

```json
[
  { "data": "2026-10-04", "pontos": 5,  "minutos": 0,  "diaInteiro": 1 },
  { "data": "2026-10-05", "pontos": 3,  "minutos": 0,  "diaInteiro": 1 },
  { "data": "2026-10-06", "pontos": 10, "minutos": 30, "diaInteiro": 1 },
  { "data": "2026-10-07", "pontos": 5,  "minutos": 0,  "diaInteiro": 1 },
  { "data": "2026-10-08", "pontos": 10, "minutos": 0,  "diaInteiro": 1 }
]
```

(A, C e E concluídas contam; D, das 14:00 às 14:30, está junto da C, sem hora, na terça; F é futura. Os dias
09 e 10/10 não têm nada e **não vêm**.)

- **As ocorrências** são as do planejado da Análise: todas as do dia, **de qualquer estado** (pendentes,
  concluídas e, quando a fase 33 chegar, as "Não fiz": a carga não lê a conclusão), sem as excluídas, na data
  efetiva (a movida conta no dia novo, também a que vem de fora do intervalo).
- **`pontos`**: a soma dos pesos (≥ 1 em todo item que vem). **`minutos`**: a soma das durações das que têm
  hora, do início ao término, **inteiras no dia do início** (a das 23:00 às 07:00 dá 480 no dia em que
  começa, também no último dia do intervalo; a da véspera de `de` não entra). **`diaInteiro`**: quantas não
  têm hora; entram nos pontos e ficam fora dos minutos. Um dia só com tarefas de dia inteiro vem com
  `minutos: 0` e `diaInteiro > 0`; um dia só com tarefas com hora, com `diaInteiro: 0`.
- **Lista vazia** quando o intervalo não tem nenhuma ocorrência.
- **Sem `hoje`:** o planejado não depende dele. Se vier, é ignorado. A rota devolve os dias passados também;
  quem escolhe onde a carga aparece (hoje e os futuros) é a tela.
- **Igualdade com a Análise:** no mesmo `de` e `ate`, a soma dos `pontos` é `total.pontos.planejado` do
  `GET /analise`, a dos `minutos` é `total.minutos.planejado`, e a dos `diaInteiro` é `total.diaInteiro`
  (testado nos 50 cenários).

**Erros** (422 `EntradaInvalidaException`, todas as mensagens juntas, as mesmas do `GET /ocorrencias` e das
fatias):

| Mensagem | Quando |
|---|---|
| `de: de deve ser uma data no formato AAAA-MM-DD` (idem `ate`) | ausente, repetido ou fora do formato |
| `de: de deve ser uma data valida no formato AAAA-MM-DD` (idem `ate`) | formato certo, data inexistente |
| `de deve ser anterior ou igual a ate` | `de` depois de `ate` |
| `o periodo deve ter no maximo 3660 dias` | `diasEntre(de, ate) > PERIODO_MAXIMO_DIAS` |

No OpenAPI: `calcularCargaPorDia`, o schema `CargaDoDia` e a resposta `EntradaInvalidaPeriodo`.

### Como o app monta `de` e `ate`

- **Semana**: `de` = o domingo da semana exibida, `ate = de + 6` (o mesmo intervalo da produtividade da
  visão).
- **Dia**: `de = ate =` o dia exibido. A resposta tem no máximo um item.
- **Hoje** é a data **local** do navegador (o relógio do app), e não vai na rota: a tela mostra a carga nos
  dias `>= hoje` e o % (do `GET /produtividade/dias`) nos dias até ontem. Dia sem item na lista: não mostra
  nada.
- **Formato** (decisões da v2.1): "12 pts · 5 h", com as horas a partir de `minutos`, no formato da Análise;
  "1 pt"; só os pontos quando `minutos` é 0; o hover usa `diaInteiro` ("(2 de dia inteiro fora)").
- **Recarregar** depois de criar, concluir, editar, mover, excluir ou desfazer, e na virada do dia, no mesmo
  ponto em que a produtividade da visão recarrega.

### Assinaturas públicas (API)

- `api/src/modulos/analise/Carga.ts` (puro): `cargaDosDias(ocorrencias): CargaDoDia[]`, sobre as ocorrências
  já montadas (`{ data } & CamposContaveis`); `SomaDaCarga` (`new ()`, `somar(data, campos)`,
  `somarVarias(datas, campos)`, `resultado(): CargaDoDia[]`); `class CargaDoDia { data; pontos; minutos;
  diaInteiro }`.
- `GestorAnalise.dosDias(usuarioId, consulta)`, com `consulta = req.query`.
- `ValidadorAnalise.dias(brutos) → { de, ate }` (o `ocorrenciasSchema`, sem `hoje`).
- `AnaliseControlador.dosDias`; a rota em `registrarRotas.ts`, logo depois de `/analise/fatias`. O
  `Instanciador` não mudou (o gestor já tinha tudo).

## TDD (etapa vermelha, por comportamento)

- **Regra pura** (`Carga.spec.ts`, 5), contra um stub que devolvia `[]`: 3 falharam por asserção (`expected
  undefined to be an instance of CargaDoDia`, `expected [] to deeply equal [ { data: '2026-10-09', …(3) },
  …(1) ]`, `expected { pontos: +0, … } to deeply equal { pontos: 22, minutos: 705, … }`). Os outros dois
  ("soma do mesmo jeito as concluídas e as pendentes" e "sem ocorrências, nenhum dia") passavam com o stub; o
  vermelho deles são as mutações M1 e M4/M3 abaixo (o primeiro falha com M1).
- **Gestor** (`GestorAnalise.spec.ts`, 5 em `dosDias`), contra um `dosDias` que não validava e devolvia `[]`:
  5 de 5 por asserção (`expected undefined to be an instance of CargaDoDia`, `expected [] to deeply equal [ {
  data: '2026-06-22', …(3) }, …(5) ]`, `expected { pontos: +0, … } to deeply equal { pontos: 114, minutos:
  570, … }`, `expected undefined to be an instance of EntradaInvalidaException`).
- **HTTP** (`AnaliseControlador.spec.ts`, 5 em `dosDias`), sem a rota: 5 de 5 (`expected 404 to be
  401/200/422`; a referência e a igualdade com `semente 20261014: 50 de 50 cenarios divergem`). A igualdade
  falhou primeiro com `TypeError` ao ler o HTML do 404; passei a comparar o status junto, e ela voltou a
  falhar por asserção antes da rota existir.

**Erros plantados** (script em `scratchpad`, fora da raiz; cada um desfeito; os 3 specs da Análise):

| Mutação | Falharam |
|---|---|
| M1 a concluída fora (na regra pura) | 4 puros |
| M1b a concluída fora (no gestor) | 6: 3 do gestor, o 200, a referência e a igualdade (**30 de 50**) |
| M2 a que atravessa a meia-noite sem minutos | 5: 2 puros, o da meia-noite do gestor, a referência e a igualdade (**28 de 50**) |
| M3 o dia inteiro não conta | 9, a referência e a igualdade (24 de 50) |
| M4 sem ordem de data | 4, a referência (23 de 50) |
| M5 o dia inteiro fora dos pontos | 9, a referência e a igualdade (24 de 50) |
| M6 o gestor lê a véspera (`de − 1`) | 7, a referência e a igualdade (20 de 50) |
| M7 a rota pede o `hoje` (o validador da Análise) | 9, a referência e a igualdade (50 de 50) |
| M8 a série sem linha só na primeira data | 3: o de outubro do gestor, a referência e a igualdade (22 de 50) |
| M9 a que atravessa a meia-noite no dia seguinte | 3: o puro e o do gestor da meia-noite, e a **referência** (28 de 50) |

M9 passa pela igualdade (a soma não muda quando a noite troca de dia, e a carga não corta nas bordas): só a
referência dia a dia e os exemplos a pegam. É por isso que há a referência, além da igualdade que o contrato
pedia.

## Decisões que o contrato não fechava

1. **Formato:** uma lista de `{ data, pontos, minutos, diaInteiro }`, como o `GET /produtividade/dias`, com os
   nomes da Análise (`pontos`, `minutos`, `diaInteiro`). Sem envelope, porque não há nada além dos dias.
2. **A carga não corta nas bordas.** Quem decide o que entra no período é o percurso (`listarDoPeriodo(de,
   ate)` e `percorrerContaveis`, que só visitam datas efetivas do intervalo). A regra pura só agrupa por dia e
   não recebe `de` e `ate`: uma checagem de borda nela seria a cópia do "está no período" que o contrato
   proíbe. A véspera, a excluída e a movida são testadas no gestor, com a massa, onde a regra mora.
3. **A carga não recebe a conclusão.** `SomaDaCarga.somar(data, campos)` tem dois parâmetros e cabe no `Soma`
   do gestor (`Pick<SomaDaAnalise, "somar" | "somarVarias">`), que passa um terceiro. Assim, se a fase 33
   mudar o terceiro parâmetro da visita (o "Não fiz"), a carga não muda, e o planejado continua somando
   todas, de qualquer estado.
4. **Os minutos pela `minutosDe` da Análise** (`Analise.ts`), sem outra conta de duração. A contagem de dia
   inteiro soma `UMA_OCORRENCIA`, como na Análise.
5. **`hoje`, se vier, é ignorado** (o `z.object` descarta), como nas fatias.
6. **A versão do `openapi.yaml` não mudou** (continua `0.10.0`): as fases 33, 35 e 37 mexem no contrato ao
   mesmo tempo, e três aumentos da mesma linha dariam conflito no rebase. Fica para o coordenador, se quiser,
   ao integrar.
7. **Uma referência ingênua por dia** (`cargaIngenua` em `referenciaDaAnalise.ts`, reusa `porDia`), além da
   igualdade: ver M9.

## Desvios do contrato e arquivos fora da lista

- **"Leia" incompleta:** li também a massa (`010-tarefas.sql`, `020-series.sql`, `040-grade-duracao.sql`, e
  procurei datas em `006` e `030`) para ancorar os exemplos; `MontagemOcorrencias.ts` (o `percorrer`),
  `Produtividade.ts`, o `listarDoPeriodo` de `RepositorioTarefaEmBDR.ts`, o `ocorrenciasSchema` de
  `ValidadorTarefa.ts` e o `GestorProdutividade.ts`; e os trechos do `openapi.yaml` da Análise e da
  produtividade.
- Nenhum arquivo fora da lista do contrato foi escrito. `Analise.ts` não foi tocado (só importo `minutosDe`).
  O `Instanciador.ts` não precisou mudar.
- Nos specs: `GestorAnalise.spec.ts` e `AnaliseControlador.spec.ts` ganharam um `describe("dosDias")` no fim;
  `referenciaDaAnalise.ts` ganhou `cargaIngenua` no fim; o import de `AnaliseControlador.spec.ts` ganhou
  `cargaIngenua`. Nada existente foi mudado.

## Pendências recebidas

1. **Teste de custo da Análise copiado:** sem teste de custo novo (tarefa 5): o percurso é o da Análise, e
   nada foi copiado. A pendência continua como estava.
2. **Massa da Análise:** nenhuma massa nova; os testes usam a do usuário 1 (010, 020 e 040).
3. **Semgrep:** os dois arquivos novos foram para o índice (`git add`, sem commit). 0 achados em 84 arquivos,
   sem erro intermitente.

## O que ficou pendente

- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores. O YAML foi conferido com o `js-yaml`
  (180 `$ref`, nenhum quebrado).
- A versão do `openapi.yaml` (decisão 6).

## Números medidos

- **Suíte da API:** 785 → **800** testes (+15: 5 puros, 5 do gestor, 5 HTTP), 32 → 33 arquivos.
- **Custo:** não medido (o contrato dispensa: o percurso é o da Análise, medido na fase 29).

## Verificação

Rodada depois da última mudança no código, na raiz da vaga 2, uma suíte por vez:

- `pnpm -C api check:static`: passou (código 0; type-coverage 100 %, 11501 / 11501; dependency-cruiser sem
  violação em 97 módulos; `semgrep:test` 8 de 8; Semgrep com 0 achados em 84 arquivos);
- `pnpm -C api test`: passou, 33 arquivos e **800 testes**, em 53 s;
- `pnpm -C app typecheck`: passou (código 0);
- `pnpm -C app lint`: passou (código 0);
- `pnpm -C app test:e2e`: passou, **273** (o preparo do banco e 272 cenários) em 27,9 min, numa rodada só. Rodado pelo
  subcoordenador, porque o construtor caiu (falha de rede) antes de registrar o resultado; o código não mudou desde
  os outros quatro comandos.

## Surpresas

- `pnpm test -- <arquivo>` roda a suíte inteira (o `--` chega ao Vitest e o filtro se perde);
  `pnpm test <arquivo>` filtra.
- O `sed -i` do Git Bash troca o CRLF da cópia de trabalho por LF no arquivo inteiro. Os arquivos que mexi
  estão em CRLF, como os outros.
- O ESLint (`import-x/no-unused-modules`) reprova `export type` que nenhum outro módulo usa: o tipo da entrada
  da regra pura ficou privado, como os tipos de linha de `Analise.ts`.
