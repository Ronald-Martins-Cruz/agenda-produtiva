import { type Express } from "express";
import {
  type Requisicao,
  type Resposta,
} from "../infraestrutura/http.js";
import { type Instanciador } from "../instanciador/Instanciador.js";
import { AlteracaoControlador } from "../modulos/alteracao/AlteracaoControlador.js";
import { AnaliseControlador } from "../modulos/analise/AnaliseControlador.js";
import { BacklogControlador } from "../modulos/backlog/BacklogControlador.js";
import { AutenticacaoControlador } from "../modulos/autenticacao/AutenticacaoControlador.js";
import { CategoriaControlador } from "../modulos/categoria/CategoriaControlador.js";
import { MetaControlador } from "../modulos/meta/MetaControlador.js";
import { PreferenciaControlador } from "../modulos/preferencia/PreferenciaControlador.js";
import { ProdutividadeControlador } from "../modulos/produtividade/ProdutividadeControlador.js";
import { TarefaControlador } from "../modulos/tarefa/TarefaControlador.js";

// Composicao das rotas: cria os controladores a partir do instanciador e
// registra os endpoints de cada dominio. Deve ser chamada depois dos
// middlewares globais e antes dos middlewares de erro.
export function registrarRotas(app: Express, instanciador: Instanciador): void {
  const autenticador = instanciador
    .getAutenticacaoMiddleware()
    .criarAutenticador();

  const autenticacaoControlador = new AutenticacaoControlador(
    instanciador.getGestorAutenticacao(),
    instanciador.getGestorCookie(),
  );
  const tarefaControlador = new TarefaControlador(
    instanciador.getGestorTarefa(),
  );
  const produtividadeControlador = new ProdutividadeControlador(
    instanciador.getGestorProdutividade(),
  );
  const analiseControlador = new AnaliseControlador(
    instanciador.getGestorAnalise(),
  );
  const alteracaoControlador = new AlteracaoControlador(
    instanciador.getGestorAlteracao(),
  );
  const categoriaControlador = new CategoriaControlador(
    instanciador.getGestorCategoria(),
  );

  // Autenticacao
  app.post("/login", async (req: Requisicao, res: Resposta) => {
    await autenticacaoControlador.login(req, res);
  });

  // Sem autenticador: e a pergunta "ha sessao?", nao uma rota protegida. Passar
  // pelo autenticador faria a consulta responder SessaoInvalidaException, o
  // mesmo codigo das rotas protegidas, e o front nao conseguiria distinguir a
  // propria sondagem de uma sessao que expirou em uso.
  app.get("/sessao", async (req: Requisicao, res: Resposta) => {
    await autenticacaoControlador.sessao(req, res);
  });

  // Sem autenticador: limpar o cookie precisa funcionar mesmo com sessao ja
  // expirada, senao o usuario fica preso com um token invalido no navegador.
  app.post("/logout", (req: Requisicao, res: Resposta) => {
    autenticacaoControlador.logout(req, res);
  });

  // Sem rotas de usuario: a Agenda e de um usuario so, que nasce por
  // `pnpm usuario:criar` (design 7). Cadastrar ou excluir usuario pela API
  // deixaria qualquer sessao criar contas e apagar a sua.

  // Tarefas e ocorrencias. Todas protegidas; o dono vem da sessao e a tarefa de
  // outro usuario responde 404 (design 7).
  app.get(
    "/ocorrencias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.listarOcorrencias(req, res);
    },
  );

  app.post("/tarefas", autenticador, async (req: Requisicao, res: Resposta) => {
    await tarefaControlador.criar(req, res);
  });

  app.get(
    "/tarefas/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.buscar(req, res);
    },
  );

  app.patch(
    "/tarefas/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.editar(req, res);
    },
  );

  app.delete(
    "/tarefas/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.excluir(req, res);
    },
  );

  app.put(
    "/tarefas/:id/conclusao",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.definirConclusao(req, res);
    },
  );

  // O "Nao fiz" (fase 33), como a conclusao.
  app.put(
    "/tarefas/:id/nao-feita",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.definirNaoFeita(req, res);
    },
  );

  // O tempo realizado (fase 55), por ocorrencia, como o "Nao fiz".
  app.put(
    "/tarefas/:id/tempo-realizado",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await tarefaControlador.definirTempoRealizado(req, res);
    },
  );

  // Produtividade (design 4). Protegidas; o "hoje" vem do navegador na query.
  app.get(
    "/produtividade",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await produtividadeControlador.doPeriodo(req, res);
    },
  );

  app.get(
    "/produtividade/dias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await produtividadeControlador.dosDias(req, res);
    },
  );

  // Analise (design 4.4): os numeros por categoria e as fatias das barras.
  // Protegidas; o "hoje" vem do navegador na query.
  app.get("/analise", autenticador, async (req: Requisicao, res: Resposta) => {
    await analiseControlador.doPeriodo(req, res);
  });

  app.get(
    "/analise/fatias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await analiseControlador.dasFatias(req, res);
    },
  );

  // A carga planejada de cada dia (design 4.4): o planejado, sem o "hoje".
  app.get(
    "/analise/dias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await analiseControlador.dosDias(req, res);
    },
  );

  // Desfazer (design 5.9): so a ultima alteracao do usuario, ainda nao
  // desfeita. Toda rota que altera tarefas responde o `alteracaoId`.
  app.post(
    "/alteracoes/:id/desfazer",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await alteracaoControlador.desfazer(req, res);
    },
  );

  // Categorias (escopo v2 6). Protegidas; a categoria de outro usuario
  // responde 404, como a tarefa. Sem desfazer (decisao 22).
  app.get(
    "/categorias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await categoriaControlador.listar(req, res);
    },
  );

  app.post(
    "/categorias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await categoriaControlador.criar(req, res);
    },
  );

  app.patch(
    "/categorias/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await categoriaControlador.editar(req, res);
    },
  );

  app.delete(
    "/categorias/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await categoriaControlador.excluir(req, res);
    },
  );

  // Preferencias (escopo v2.1 3). Protegidas; valem sempre para o usuario da
  // sessao. Sem `alteracaoId`: nao ha desfazer.
  const preferenciaControlador = new PreferenciaControlador(
    instanciador.getGestorPreferencia(),
  );

  app.get(
    "/preferencias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await preferenciaControlador.buscar(req, res);
    },
  );

  app.patch(
    "/preferencias",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await preferenciaControlador.editar(req, res);
    },
  );

  // Backlog (escopo v3.1 2). Protegidas; o dono vem da sessao.
  const backlogControlador = new BacklogControlador(
    instanciador.getGestorBacklog(),
  );

  app.get("/backlog", autenticador, async (req: Requisicao, res: Resposta) => {
    await backlogControlador.listar(req, res);
  });

  app.post(
    "/backlog/itens",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.criar(req, res);
    },
  );

  app.patch(
    "/backlog/itens/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.editar(req, res);
    },
  );

  app.post(
    "/backlog/reordenar",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.reordenar(req, res);
    },
  );

  app.post(
    "/backlog/itens/:id/descartar",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.descartar(req, res);
    },
  );

  app.post(
    "/backlog/itens/:id/restaurar",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.restaurar(req, res);
    },
  );

  app.delete(
    "/backlog/itens/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.excluir(req, res);
    },
  );

  // O agendamento (fase 47): os detalhes com o historico, e as acoes que
  // mexem em tarefas e respondem o `alteracaoId`.
  app.get(
    "/backlog/itens/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.detalhar(req, res);
    },
  );

  app.post(
    "/backlog/itens/:id/agendar",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.agendar(req, res);
    },
  );

  app.post(
    "/backlog/itens/:id/concluir",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.concluir(req, res);
    },
  );

  app.post(
    "/backlog/itens/:id/reagendar-atrasada",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await backlogControlador.reagendarAtrasada(req, res);
    },
  );

  // Metas (escopo v3.2 3). Protegidas; a meta de outro usuario responde 404.
  // Sem desfazer e sem `alteracaoId`; o "hoje" vem do navegador na query.
  const metaControlador = new MetaControlador(instanciador.getGestorMeta());

  app.get("/metas", autenticador, async (req: Requisicao, res: Resposta) => {
    await metaControlador.listar(req, res);
  });

  // O painel "Metas da semana" da gaveta (fase 57).
  app.get("/metas/semana", autenticador, async (req: Requisicao, res: Resposta) => {
    await metaControlador.daSemana(req, res);
  });

  app.post("/metas", autenticador, async (req: Requisicao, res: Resposta) => {
    await metaControlador.criar(req, res);
  });

  app.patch(
    "/metas/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await metaControlador.editar(req, res);
    },
  );

  app.post(
    "/metas/:id/encerrar",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await metaControlador.encerrar(req, res);
    },
  );

  app.delete(
    "/metas/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await metaControlador.excluir(req, res);
    },
  );

  // Registre aqui as rotas dos demais dominios da aplicacao. As protegidas
  // recebem `autenticador` como middleware, entre o caminho e a callback.
}
