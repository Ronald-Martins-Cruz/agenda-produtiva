# Decisões tomadas durante a construção — v2.1

Decisões que o `docs/design.md` não previa, ou que o contradizem. O design
continua sendo a fonte da verdade sobre **o que o sistema faz**. Este arquivo
registra o que mudou **ao construí-lo**, e por quê. As das versões anteriores
estão em [../v1/decisoes.md](../v1/decisoes.md),
[../v1.1/decisoes.md](../v1.1/decisoes.md) e
[../v2/decisoes.md](../v2/decisoes.md).

Uma entrada por decisão, com a fase em que foi tomada. Se uma decisão mudar o
design de forma permanente, atualize também o `design.md` e anote aqui que
fez isso.

---

## Antes da fase 33 — decisões técnicas da montagem do plano

As decisões do usuário estão no [escopo.md](escopo.md) §6. Estas são as
técnicas, tomadas ao detalhar as fases, sem pergunta.

**Cinco fases. O "Não fiz" e a carga têm a API separada da tela, como na v2.**
A regra mora na API (design §8.1) e é testada com Vitest. A tela vem depois
dela, com E2E. As preferências são uma fase só, porque são um campo, uma
tabela e um diálogo. A 33, a 35 e a 37 não tocam nos mesmos módulos da API
e começam juntas. O caminho mais longo tem duas fases.

**Duas migrações, sem guarda e sem limpar o diário.**

- `008` (fase 33): `nao_feita_em timestamptz`, nula, em `tarefa` e em
  `ocorrencia`. Ela nunca convive com `concluida_em` e, na `tarefa`, só vale
  na avulsa, como `concluida_em`.
- `009` (fase 37): a tabela `preferencia`.

O banco de desenvolvimento já tem tarefas, porque o uso real começou com a
v2. As duas migrações só acrescentam, e nenhuma apaga ou reescreve dado. O
diário `alteracao` fica: a restauração não lista colunas
(`RepositorioAlteracaoEmBDR`), e uma imagem gravada antes da `008` volta com
`nao_feita_em` nulo, que era o estado da tarefa naquela época. As duas não
dependem uma da outra: o migrador aplica as pendentes em ordem de nome, e
elas podem chegar à `main` em qualquer ordem.

**O "Não fiz" na API é uma rota que espelha a da conclusão.**
`PUT /tarefas/:id/nao-feita` com `{ naoFeita: boolean }` e, na repetida,
`dataOriginal`, como `PUT /tarefas/:id/conclusao`, com os mesmos erros e o
`alteracaoId` na resposta. Marcar "Não fiz" tira a conclusão, e concluir tira
o "Não fiz", na mesma operação e numa alteração só do diário. `naoFeita:
false` só tira o "Não fiz", e `concluida: false` só tira a conclusão. Uma rota
única de "situação" mudaria o contrato da conclusão, que o app já usa. Com
duas, a da conclusão continua igual, e o app de hoje funciona entre a 33 e a
34.

**O "Não fiz" anda como a conclusão em toda operação.**
Onde o código carrega `concluida_em`, carrega `nao_feita_em`. Isso vale para
"Esta e as seguintes", que passa a marca para a série nova, para "Todas",
que a anda *d* dias, e para mover. Vale também para pôr repetição numa
avulsa, que faz a primeira ocorrência nascer "Não fiz", e para tirar a
repetição. Excluir com "Esta tarefa" guarda a marca na linha, como guarda a
conclusão. O desfazer também a cobre. Assim, nenhuma operação faz o "Não
fiz" sumir ou virar outra coisa. O instante é carimbado pela API, como o
`concluida_em` (design §8.1: o relógio só carimba).

**Na soma, quem conta é a "fechada", e o numerador continua só com a
concluída.** `SomaDoPeriodo` decide o que conta pelo "concluída ou Não fiz"
no lugar do "concluída", nas duas cópias (`somar` e `somarVarias`, pendência
"Regra duplicada na soma"). A Análise herda isso pelo percurso que já
reaproveita: o **contam** ganha a futura "Não fiz", e o planejado, o
concluído e as fatias não mudam. O `GET /produtividade/dias` continua só até
hoje: a futura "Não fiz" conta no período e não aparece por dia.

**A aparência: o texto da "Não fiz" fica na cor de texto do tema.**
O usuário escolheu o contorno, com a borda e o texto na cor da categoria. Na
tabela do design §6, cada cor da categoria tem contraste de 4,5:1 com o
texto do bloco. Como texto sobre o fundo da agenda, o amarelo do tema claro
(`#f6bf26` sobre branco) dá cerca de 1,7:1. O contraste do texto é regra do
projeto (`CLAUDE.md`, legibilidade). Então a borda leva a cor da categoria, e
o texto e o ✕ ficam na cor de texto do tema. O fundo fica vazio: aparece a
superfície onde a tarefa está, a grade ou o popover. Isso também evita a
pendência "Concluída esmaecida nos popovers" (fase 28).

**Os textos do "Não fiz".**
Nos detalhes, a pendente e a concluída têm o botão "Não fiz", e a "Não fiz"
tem "Desmarcar 'Não fiz'". O botão da conclusão continua ("Marcar como
concluída" ou "Marcar como não concluída"). O aviso de desfazer diz "Tarefa
marcada como não feita" e, ao desmarcar, "Tarefa marcada como pendente".
Concluir uma "Não fiz" mostra o aviso da conclusão, "Tarefa concluída".

**A carga é o planejado da Análise por dia, numa rota nova:
`GET /analise/dias?de&ate`.**
Para cada dia do intervalo com alguma tarefa, a rota devolve os pontos, os
minutos e quantas tarefas de dia inteiro ficaram fora das horas. Ela mora no
módulo `analise`, porque o número é o planejado do design §4.4, e
reaproveita o percurso dele. O `GET /produtividade/dias` não serve: ele traz
só os dias até hoje, e o que conta, não o planejado. As fatias da Análise só
trazem o concluído. A rota não recebe `hoje`, porque o planejado não depende
dele. O app pede o intervalo da visão e mostra a carga de hoje em diante.
Isso é apresentação, como escolher onde o % aparece.

**A carga soma também as concluídas e as "Não fiz".**
É o planejado da Análise, sem exceção. Assim, a carga dos dias de uma semana
soma o mesmo que o planejado da Análise para esses dias, e os números da tela
não discordam entre si. Um dia com tudo concluído continua mostrando a carga
que teve.

**O formato da carga.**
"12 pts · 5 h", com as horas no formato da Análise: "5 h 30", "45 min",
"12 h". Um ponto é "1 pt". O dia só com tarefas de dia inteiro mostra só os
pontos ("3 pts"), e o dia sem tarefa não mostra nada. O hover diz "Planejado:
12 pontos e 5 h. Horas: só tarefas com horário (2 de dia inteiro fora).", sem
o parêntese quando nenhuma é de dia inteiro, e sem a segunda frase quando
nenhuma tem horário. Se o texto não couber numa linha ao lado do nome do dia,
quebra em duas: os pontos em cima e as horas embaixo.

**No Mês, a célula de hoje continua com o %.**
A carga não vai para o Mês (decisão 8), e nada toma o lugar do % ali.

**A Análise não pede a carga nem os dias.**
O `ProvedorProdutividade` serve à Agenda e à Análise. A carga só existe no
Dia e na Semana. A fase 36 deixa os dias e a carga opcionais no provedor, e
com isso resolve a pendência "A Análise pede `GET /produtividade/dias` sem
usar" (fase 30).

**As preferências ficam numa tabela própria, e a linha nasce no primeiro
salvar.**
A tabela é `preferencia`, com `usuario_id` como chave e `on delete cascade`,
`visao_inicial` (`dia`, `semana` ou `mes`) e `atualizado_em`. Sem linha,
valem os padrões. Por isso o usuário que já existe e a massa de teste não
mudam, e nem o `pnpm usuario:criar` nem o `POST /usuarios` precisam mudar.
Ela não fica em `usuario`, que é a tabela nativa da autenticação do template,
nem no navegador: a preferência é da conta e não se perde ao limpar os dados
do navegador.

**As rotas das preferências: `GET /preferencias` e `PATCH /preferencias`.**
O `GET` devolve as preferências inteiras, com os padrões onde não há linha. O
`PATCH` leva só o que muda, porque as preferências vão crescer, e responde
as preferências inteiras. Valor fora da lista é 422. As duas exigem sessão e
valem sempre para o usuário dela. Não têm `alteracaoId`: não há desfazer
(escopo §3).

**A constante `VISAO_INICIAL_PADRAO` = `semana`**, na API e no app, e no
design §9 (restrição 6). No app, ela substitui o `VISAO_INICIAL` de
`entities/visao` onde ele é o padrão, e não a escolha do usuário.

**As preferências carregam uma vez por sessão, acima das rotas, como as
categorias.** A raiz espera por elas, para não abrir a semana e pular para o
mês. Se a carga falha, a raiz abre a Semana. Salvar as recarrega, e sair as
descarta.

---

## Fase 35 — Carga planejada na API

**A carga é uma lista sem envelope: `[{ data, pontos, minutos, diaInteiro }]`.**
*(Construtor, aceito pelo revisor.)* Como o `GET /produtividade/dias`, com
os nomes da Análise, um item por dia com alguma ocorrência, em ordem de data.
A fase 36 consome esse formato (handoff 35).

**A regra da carga só agrupa por dia: não corta nas bordas nem lê a
conclusão.** *(Construtor, aceito pelo revisor.)* O que entra no período é
decidido pelo percurso da Análise (`somarOcorrencias`), e uma checagem de
borda na regra pura seria a cópia do "está no período" que o contrato
proíbe. A soma da carga recebe a data e os campos, e não o estado da
ocorrência, então o "Não fiz" da fase 33 não a muda: o planejado soma todas.

**A versão do `openapi.yaml` não subiu.** *(Construtor.)* A 33, a 35 e a 37
mexem no contrato ao mesmo tempo, e três aumentos da mesma linha dariam
conflito no rebase. Fica para o coordenador subir uma vez ao integrar.

---

## Fase 37 — Preferências: a visão inicial

**Retomada sem handoff.** O primeiro construtor caiu por falha de rede, com
quase tudo no disco e sem handoff. Um segundo partiu do disco, conferiu a
API (que estava certa e não mudou), fez o diálogo e o design. A etapa
vermelha do que o primeiro fez não pôde ser observada. No lugar dela, o
handoff registra mutações propositais, uma por comportamento, cada uma
derrubando o teste certo. A vermelha do diálogo foi observada.

**O `PATCH /preferencias` é estrito.** Campo desconhecido é 422 (o contrato
pede), enquanto o `PATCH /categorias` ignora o que não conhece. O corpo `{}`
não grava nada e devolve as preferências de agora, como o `PATCH` vazio das
categorias.

**O diálogo mora na casca.** O `MenuUsuario` (`features/sessao`) ganhou a
prop obrigatória `aoAbrirPreferencias`, e o `RotaCasca` compõe o menu com o
`DialogoPreferencias` (`features/preferencias`), porque uma feature não
importa outra (tarefa 7 do contrato).

**O provedor zera as preferências ao trocar de sessão, mesmo para o mesmo
usuário.** As categorias guardam a árvore do mesmo usuário até a nova
chegar. Aqui a raiz decide pelas preferências, e sair as descarta.

**O Salvar manda sempre o campo marcado**, não só a diferença. Com a carga
falhada, o diálogo mostra a Semana (os padrões) e não tenta recarregar ao
abrir. Salvar nesse estado grava o que a tela mostra, e pode sobrescrever o
gravado que não chegou (pendência da fase).

**Um arquivo fora do "Você possui":**
`features/editar-tarefa/ui/_EdicaoTarefa.tsx`. A assinatura de `saida.ts`
ganhou a visão inicial, e o modelo puro não lê hook, então a página passa
`usePreferencias().preferencias.visaoInicial`. Nenhuma outra fase da v2.1
possui o arquivo.

**O §7 do design, fora das seções da fase, foi acertado pelo
subcoordenador:** as preferências entram entre as rotas que exigem sessão e
valem sempre para o usuário dela. O título do §8.3 ganhou a 37.

---
