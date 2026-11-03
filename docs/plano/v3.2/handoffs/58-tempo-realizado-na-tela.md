# Handoff 58 — App: o tempo realizado na tela

Estado: **completa**. A API não mudou, e a massa compartilhada também não. A verificação está no
fim deste arquivo.

## O que ficou pronto

Nos detalhes da concluída com duração, a linha **"Feito em 5 h de 5 h"**. O clique no tempo o
troca pelo campo de duração da 56, com "Cancelar" e "Salvar". Salvar manda `PUT
/tarefas/:id/tempo-realizado` (com a `dataOriginal` na ocorrência, sem escopo), fecha os detalhes e
mostra o aviso "Tempo alterado · Desfazer". A página de edição tem o mesmo campo, que vai pela rota
do tempo antes do `PATCH`. Os pontos concluídos aparecem com uma casa, para baixo, sem o ",0", no
painel, no indicador, no % do dia e em toda a Análise. Tudo isso vale no largo e no compacto.

## Contratos para as próximas fases

### O formatador de pontos (`@/shared/lib/pontos`)

- `pontosComUmaCasa(pontos: number): string`: `17.65` dá "17,6", `4` dá "4" e `4.999` dá "4,9". A
  conta é em milésimos inteiros (`Math.round(v × 1000)`), depois em décimos, para baixo. É o único
  lugar que formata pontos concluídos, e quem mostra pontos usa ele:
  - `textoDosPontos(produtividade)` (`@/entities/produtividade`): "4,1 de 5 pontos", com o
    singular pelo total. Serve ao painel, ao `title` do indicador, ao `title` do % do dia e ao
    detalhe do cumprimento da Análise em Pontos;
  - `textoDoValor` (a tabela e as legendas) e `textoDaMedida` (as fatias, os segmentos e os
    tooltips; "1 ponto" quando o texto formatado é "1") em `features/analise`.
- O eixo das barras não mudou: ele já tem só marcas inteiras (`allowDecimals={false}`).
- **Nada soma pontos no app.** Se uma fase futura somar `pontos.concluido` no cliente, deve somar
  os milésimos (pendência da 55).

### A tarefa e a ocorrência

- `Ocorrencia.minutosRealizados: number | null`, no construtor **logo depois de `naoFeita`**, como
  na API. O `comMovimento` de `mover-tarefa` repassa `atual.minutosRealizados`.
- `Tarefa.minutosRealizados: number | null`, logo depois de `concluida`. Na série é sempre `null`.
- **`minutosFeitos`** (getter, nas duas classes): o tempo feito da concluída com duração, que é o
  realizado ou, sem ele, o planejado. É `null` na pendente, na "Não fiz", na sem duração e, na
  `Tarefa`, na série. É o ponto único de "em quanto tempo foi feita". O planejado é
  `Ocorrencia.duracao` (o da 56) ou, na `Tarefa`, o do início ao término ou a `duracaoMinutos`.
- `tarefaService.definirTempoRealizado(alvo, minutos: number | null): Promise<number>`: `PUT
  /tarefas/:id/tempo-realizado` com `{ minutos }` na avulsa e `{ minutos, dataOriginal }` na
  ocorrência. Devolve o `alteracaoId`, e o não-ok vira `Error("Não foi possível alterar o
  tempo.")`. A tela nunca manda `null`: quem volta ao planejado é desmarcar e concluir de novo, que
  a API já apaga.

### Os detalhes (`features/detalhes-tarefa`)

- `_LinhaFeitoEm` (privado), entre a linha "Não fiz" e a categoria. Na leitura, um `<p>` "Feito em
  {botão com o tempo} de {planejado}", com o ícone `Timer` e o `title` "Corrigir o tempo" no botão.
  Na edição, o `CampoDuracao` com `rotulo="Feito em"` e `vazioValido={false}`, depois "de 5 h", e
  embaixo "Cancelar" e "Salvar". O "Salvar" fica desabilitado sem uma duração válida.
- `useAcoesTarefa(...).corrigirTempo(minutos)` usa o mesmo `executar` da conclusão:
  `registrar(id, "alterarTempo")`, fecha os detalhes e chama o `recarregar()`. Na recusa, o erro
  "Não foi possível alterar o tempo." (`alert`), e os detalhes ficam abertos.
- **Atualizar na hora:** o `recarregar()` muda a `versao` do `useOcorrencias`, e a produtividade
  (o painel, o indicador e o % por dia) e a pizza do planejado se consultam de novo. **Para a fase
  60:** o painel "Metas da semana" deve se pendurar na mesma `versao`, para acompanhar a correção do
  tempo e o desfazer.

### O desfazer

- `AcaoAlteracao` ganhou `"alterarTempo"` (`@/entities/alteracao`), que está em
  `ACOES_COM_DESFAZER`. O texto é "Tempo alterado" (`features/desfazer-tarefa/ui/_textos.ts`).
- O "Desfazer" é o de sempre (`POST /alteracoes/:id/desfazer` e `recarregar()`).

### A página de edição (`features/editar-tarefa`)

- `FormularioEdicao.feitoEm: DuracaoDigitada | null`. É o tempo feito na tarefa que abre concluída
  com duração (`(ocorrencia ?? tarefa).minutosFeitos`); nas outras, e na nova, é `null`. O
  `CamposDigitados` do "Mais opções" não o tem.
- Model (puro): `comFeitoEm(formulario)` diz se o campo aparece (ele some com "Dia inteiro" e a
  Duração vazia); `feitoEmValido(formulario)`, e o `dadosDoFormulario` devolve `null` com o campo à
  vista e inválido; `tempoAoSalvar(inicial, atual)` devolve os minutos quando o campo à vista mudou,
  e senão `null`. O `formularioMudou` conta o "Feito em".
- `_CampoFeitoEm` (privado): o ícone `Timer` e o `CampoDuracao` "Feito em", logo abaixo de
  `CamposQuando`.
- `useSalvarEdicao().salvar(dados, repeticao, minutos)`: os pedidos de uma edição são, **na
  ordem**, o tempo (se `minutos` não é nulo, sem escopo) e o `PATCH` (se há mudanças, com o escopo).
  Só o tempo não pergunta o escopo. Com mudanças numa ocorrência de série, o diálogo pergunta, e a
  resposta leva os dois. Os dois registram `"editar"`, então a edição continua sem desfazer.

### Page objects (`app/spec/e2e/suporte/`)

- `PopoverDetalhes`: `linhaFeitoEm` (o `<p>` que começa com "Feito em ", para conferir a ausência;
  o texto inteiro se confere com `texto("Feito em 4 h de 5 h")`), `tempoFeito` (o botão do tempo,
  dentro da linha), `campoFeitoEm` (`CampoDuracao(dialogo, "Feito em")`), `salvarTempo` e
  `cancelarTempo`.
- `PaginaEdicao.feitoEm`: o `CampoDuracao` "Feito em".

## TDD

- **`tempo-realizado.spec.ts`** (novo; 9 cenários na primeira entrega e 10 depois da revisão).
  Contra o código de antes, deu vermelho em 8 de 9, todos pelo comportamento: a linha "Feito em 5 h de 5 h" não existia (`element(s) not found`),
  o clique no tempo esperava o botão (timeout) e o grupo "Feito em" não existia na edição. Com a
  linha pronta, o 3 e o 4 ficaram vermelhos pelo formato: `Expected: "4,1 de 5 pontos"`,
  `Received: "4.166 de 5 pontos"`, e `"7,5 de 15 pontos"` contra `"7.5 de 15 pontos"`. Esse foi o
  vermelho do formatador.
- **Passou de primeira:** o 7, a Análise em Horas acima de 100%, porque a API já manda o número e a
  tela o mostra como vem. A quebra proposital foi limitar o cumprimento a 100 em
  `textoDoCumprimento`. Com ela, o cenário falhou na linha "Total" ("100%" no lugar de "125%"). A
  quebra foi desfeita pela cópia, com o md5 conferido.
- **Um erro meu no cenário 8:** a pendente do mesmo dia, que o cenário cria para mostrar que ela não
  tem o campo, também conta no painel. O cenário esperava "3,5 de 5 pontos", e o certo era "3,5 de
  10 pontos" e 35%. Corrigi a conta antes de o cenário ter passado alguma vez. Nenhuma afirmação foi
  afrouxada.
- **Na revisão, a ordem "tempo antes do `PATCH`" (decisão 2) ganhou teste.** O cenário 8 passou a
  guardar os pedidos de gravar na ordem em que saem do navegador (`pedidosDaEdicao`, no spec) e a
  conferir `[tempo, patch]`. Um cenário novo, o 10, cobre "Esta e as seguintes" numa ocorrência
  concluída de série: o título e o tempo mudam na edição, o `PUT` sai antes do `PATCH`, e depois do
  corte a ocorrência mostra "Feito em 30 min de 1 h", com o painel em "2,5 de 15 pontos". Os dois
  foram escritos depois do código, e a prova foi inverter a ordem em `pedidosDaEdicao`
  (`_useSalvarEdicao.ts`), por uma cópia no scratchpad, com o md5 conferido antes e depois. Com a
  ordem invertida, os dois falharam:
  - o 8 recebeu `rota: "patch"` antes de `rota: "tempo"`;
  - no 10, o `PUT` depois do corte falhou e a página de edição ficou aberta, então o painel não
    apareceu (`"2,5 de 15 pontos"`: `element(s) not found`).

## Decisões que tomei

1. **Salvar o tempo fecha os detalhes**, como concluir e o "Não fiz" (o molde da 34): os detalhes
   guardam a ocorrência do clique, e reabri-los mostra o tempo novo. O aviso "Tempo alterado"
   oferece o desfazer.
2. **Na edição, o tempo vai antes do `PATCH`.** Nos escopos "Esta e as seguintes" e "Todas" o tempo
   anda com a conclusão, e a ocorrência pode deixar de estar na série de antes ("seguintes" corta a
   série): o `PUT` com a `dataOriginal` depois do `PATCH` daria 404. Se o `PATCH` tira a duração, a
   API apaga o tempo, que é o certo.
3. **Na edição, as duas alterações registram `"editar"`**, sem aviso de desfazer, porque a edição
   não tem desfazer (design §5.9).
4. **O campo da edição só existe na tarefa que abre concluída com duração.** Na de dia inteiro sem
   duração que ganha uma duração na própria edição, o campo não aparece, porque a rota recusaria o
   tempo antes do `PATCH`. O tempo se corrige depois, nos detalhes. Ele some com "Dia inteiro" e a
   Duração vazia. A série cuja ocorrência não se acha (aberta pelo endereço, fora do dia) também
   fica sem ele.
5. **Não acrescentei prop ao `CampoDuracao`.** O rótulo dele, "Feito em", é o próprio texto da
   linha: "Feito em [h] [min] de 5 h". O nome do `group` continua o `rotulo`.
6. **O tempo feito é um getter da entidade** (`minutosFeitos`), e não uma conta no componente: a
   regra "o realizado, ou o planejado" mora num lugar só, em cada classe.
7. **O singular das medidas da Análise sai do texto formatado.** `textoDaMedida` dá "1 ponto"
   quando o texto é "1", e com isso 1,04 também dá "1 ponto". O "N de M pontos" segue o total.
8. **O botão do tempo tem o `title` "Corrigir o tempo"**, que é a dica de que o tempo se clica. O
   nome acessível continua o tempo ("5 h").

## Arquivos fora do "Você possui" (mudança mínima)

- `app/src/features/mover-tarefa/model/movimento.ts`: o construtor da `Ocorrencia` ganhou o
  argumento novo (`atual.minutosRealizados`).
- `app/src/entities/alteracao/model/AlteracaoRegistrada.ts`, `ui/ProvedorAlteracoes.tsx` e
  `README.md`: a ação `"alterarTempo"` na união e em `ACOES_COM_DESFAZER`. Sem ela, o aviso do
  desfazer não abre.
- READMEs: `entities/tarefa`, `entities/produtividade`, `features/analise`,
  `features/detalhes-tarefa`, `features/editar-tarefa`, `features/desfazer-tarefa` e
  `entities/alteracao`.
- No `docs/design.md`, só as seções do contrato, com mudanças localizadas: §4.1 (item 3, a tela com
  uma casa), §4.3 (o painel e o "atualiza na hora"), §5.6 (a linha e o campo), §5.7 (o campo na
  edição e a ordem), §5.9 (o aviso "Tempo alterado") e §5.11 (os pontos com uma casa e o
  cumprimento acima de 100%).
- **"Leia" incompleta:** li também `entities/alteracao` (a união das ações e o provedor),
  `mover-tarefa/model/movimento.ts`, `shared/ui/LegendaDoGrafico.tsx` e `GraficoBarras.tsx` (o
  eixo), os POs `GradeHorarios`, `Grafico`, `CampoDuracao` e `DialogoEscopo`, e as massas
  `api/sql/teste/*` (para achar uma semana sem tarefa do usuário 1).

## O que ficou pendente

- O E2E não cobre o campo da edição sumindo com "Dia inteiro" e a Duração vazia (decisão 4).
- Herdado da 56: os textos vazios dos gráficos em Horas ainda dizem "com horário".
- O `api/docs/openapi.yaml` não foi tocado, porque a API não mudou.

## Números medidos

O contrato não pediu medição. O `tempo-realizado.spec.ts` sozinho roda os 10 cenários (9 até a
revisão) e o setup em cerca de 45 s.

## Verificação

Rodei na raiz da vaga 2, um comando por vez, depois da última mudança no código (depois deles só
mudaram o design e este handoff). Os logs estão no scratchpad, com o prefixo `fase58-`.

- `pnpm -C api check:static`: passou, código 0 (type-coverage 100 %, 17383 / 17383;
  dependency-cruiser sem violação em 114 módulos; Semgrep com 0 achados em 101 arquivos). A API não
  mudou.
- `pnpm -C api test`: passou, 49 arquivos e **1155 testes**, em 73 s.
- `pnpm -C app typecheck`: passou, código 0 (com o `typecheck:e2e`).
- `pnpm -C app lint`: passou, código 0, sem erro nem aviso.
- `pnpm -C app test:e2e` com os specs da mudança: código 0, **370 passaram em 15,9 min** (369
  testes e o setup), numa rodada, **sem `flaky`**, em 35 specs:
  - o novo: `tempo-realizado`;
  - os que importam `PopoverDetalhes` ou `PaginaEdicao`, que mudaram: `arrastar-celular`,
    `arrastar-tarefa`, `backlog-ciclo-vida`, `bloco-agrupado`, `carga-do-dia`, `categoria-tarefa`,
    `cores-agenda`, `criar-tarefa`, `desfazer`, `detalhes-tarefa`, `duracao-dia-inteiro`,
    `editar-data-serie`, `editar-tarefa`, `grade-celular`, `grade-horarios`, `jornada`,
    `jornada-backlog`, `jornada-celular`, `jornada-v2`, `nao-fiz`, `preferencias`,
    `repeticao-gravada`, `repeticao`, `tarefa-celular`, `termino` e `virada-do-dia`;
  - os que passam pelos pontos (o painel, o indicador, o % do dia e a Análise): `produtividade`,
    `pizza-da-gaveta`, `analise` e `analise-celular`;
  - os que passam pela `Ocorrencia` (o construtor mudou) ou pelo aviso do desfazer:
    `alternador`, `backlog-arraste-desktop`, `backlog-celular` e `backlog-quadro`.

### Depois da revisão, sobre o código rebaseado na `main` (com a fase 57)

O revisor pediu o teste da ordem (veja "TDD"). Só o spec mudou: `tempo-realizado.spec.ts` ganhou a
ordem no cenário 8 e o cenário 10. O código de produção não mudou. A 57 não trouxe migração nova (a
última continua a `014`), nem massa, nem app, então o banco de testes não precisou de `db:recriar`:
o seed aplica as migrações que faltam. Rodei de novo na raiz da vaga 2, um comando por vez, depois
da última mudança no spec:

- `pnpm -C api check:static`: passou, código 0 (type-coverage 100 %, 18485 / 18485;
  dependency-cruiser sem violação em 115 módulos; Semgrep com 0 achados em 102 arquivos).
- `pnpm -C api test`: passou, 51 arquivos e **1183 testes**, em 80 s.
- `pnpm -C app typecheck`: passou, código 0.
- `pnpm -C app lint`: passou, código 0, sem erro nem aviso.
- `pnpm -C app test:e2e` com 38 specs (os 35 de cima, mais `gaveta`, `casca-celular` e
  `categorias-celular`, a pedido do revisor: os dois primeiros desenham o painel e o indicador, e o
  terceiro abre a Análise): código 0, **401 passaram e 1 `flaky` em 18,0 min** (401 testes e o
  setup).
  - **flaky:** `categoria-tarefa.spec.ts:199`, "cria numa subcategoria e numa categoria". A
    primeira tentativa caiu no `page.goto` com `net::ERR_NO_BUFFER_SPACE`, que é a rede da
    máquina, antes de a tela abrir, e passou na repetição. A fase não mexe na criação.

A suíte completa não roda nesta fase: nem a massa compartilhada nem o setup do E2E mudaram.

## Surpresas

- **A semana de 13 a 19/09/2026 está vazia para o usuário 1 na massa**, e é nela que o spec monta
  tudo pela API. Os números do painel saem exatos, sem as tarefas da semana de hoje.
- **O `git checkout -- arquivo` desfaz tudo o que não foi commitado.** Usei-o por engano para
  desfazer a quebra proposital, e ele levou junto a mudança da fase em `_textosDaAnalise.ts`.
  Restaurei a cópia de antes da quebra, e o md5 bateu com o de antes. Para as quebras, use a cópia,
  e não o git.
- **`test.use(CELULAR)` não vale dentro de um `describe`** (o `defaultBrowserType` pede um worker
  novo). O cenário do celular usa as opções do Pixel 7 sem ele, como a 56 fez.
