# criar-tarefa

O popover rápido de criação (design §5.5): título (com o foco), data, hora
ou "Dia inteiro", peso (padrão `PESO_PADRAO`) e descrição, com "Salvar"
desabilitado enquanto o título está vazio (ou só com espaços). Esc, clique
fora e Fechar descartam. Enquanto ele está aberto, as grades desenham o
fantasma da tarefa (o `rascunho`).

## Interface pública

- `useCriacao(): ControleCriacao`: o estado, guardado pela rota.
  - `abrir(inicio, ancora)`: abre em `inicio` (`{ data, hora }`; `hora` nula
    abre com "Dia inteiro" marcado e a hora sugerida no campo, o próximo
    horário cheio de agora). `ancora` é o retângulo na tela onde o popover se
    ancora (o trecho, a célula ou o botão clicado).
  - `abrirAgora(ancora)`: o "Criar", no próximo horário cheio de hoje
    (`proximaHoraCheia`: às 10:00, 11:00; depois das 23:00, 00:00 do dia
    seguinte).
  - `rascunho`: o que as grades desenham (`null` com o popover fechado, ou
    com a data ou a hora inválidas).
  - `abertura`: o número da abertura atual (muda a cada `abrir`; o popover
    remonta com ele).
  - `fechar()`: fecha o que estiver aberto (a rota, ao abrir os detalhes).
  - `fecharAbertura(abertura)`: fecha só se o aberto ainda é essa abertura. É
    o que o popover usa para fechar a si mesmo (Esc, clique fora, Fechar e o
    salvar que termina): um salvar que termina depois de o usuário abrir
    outra criação não fecha a nova.
  - `alterar(campos)`, `formulario`, `ancora`.
- `PopoverCriacao({ criacao })`: o popover. Fica dentro do
  `ProvedorOcorrencias` e do `ProvedorAlteracoes`: salvar faz `POST /tarefas`,
  guarda o `alteracaoId` (`registrar(id, "criar")`), chama o `recarregar` e
  só então fecha a própria abertura. Se a API recusa, mostra "Não foi possível salvar a tarefa."
  (`alert`) e continua aberto.
- "Mais opções" (fase 13, `_BotaoMaisOpcoes`): navega para `/tarefas/nova`
  com o estado `{ voltar: <caminho desta agenda>, digitado: <o formulário
  como está> }`; a página completa abre com o que já foi digitado.

## Segmentos

- `model/`: `FormularioCriacao`, `formularioInicial`, `rascunhoDo`,
  `dadosDaTarefa` (o corpo, ou `null` se não dá para salvar), `PESOS`,
  `proximaHoraCheia`. Puro.
- `ui/`: o hook, o popover e os campos (`_CamposQuando`, `_CampoPeso`).
