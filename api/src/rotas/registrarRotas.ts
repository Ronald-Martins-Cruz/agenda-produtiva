import { type Express } from "express";
import {
  type Requisicao,
  type Resposta,
} from "../infraestrutura/http.js";
import { type Instanciador } from "../instanciador/Instanciador.js";
import { AlteracaoControlador } from "../modulos/alteracao/AlteracaoControlador.js";
import { AnaliseControlador } from "../modulos/analise/AnaliseControlador.js";
import { AutenticacaoControlador } from "../modulos/autenticacao/AutenticacaoControlador.js";
import { CategoriaControlador } from "../modulos/categoria/CategoriaControlador.js";
import { PreferenciaControlador } from "../modulos/preferencia/PreferenciaControlador.js";
import { ProdutividadeControlador } from "../modulos/produtividade/ProdutividadeControlador.js";
import { TarefaControlador } from "../modulos/tarefa/TarefaControlador.js";
import { UsuarioControlador } from "../modulos/usuario/UsuarioControlador.js";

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
  const usuarioControlador = new UsuarioControlador(
    instanciador.getGestorUsuario(),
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

  // Usuarios. Protegidas apenas pelo autenticador de sessao: o template nasce
  // sem perfis de acesso, entao qualquer usuario logado pode cadastrar ou
  // excluir usuarios. Isso e escopo deliberadamente cortado, nao esquecimento.
  //
  // PONTO DE EXTENSAO — autorizacao. Quando o projeto precisar de perfis:
  //   - regra transversal ("so administrador acessa /usuarios"): mais um
  //     middleware aqui, depois de `autenticador`, lendo
  //     `req.usuarioIdAutenticado` (ver `RequisicaoAutenticada`);
  //   - regra que depende do recurso ("nao pode excluir a si mesmo", "so edita
  //     quem esta na sua equipe"): dentro do `GestorUsuario`, que e quem
  //     enxerga o registro alvo. Nao tente resolver esse caso no middleware.
  app.post("/usuarios", autenticador, async (req: Requisicao, res: Resposta) => {
    await usuarioControlador.cadastrar(req, res);
  });

  app.delete(
    "/usuarios/:id",
    autenticador,
    async (req: Requisicao, res: Resposta) => {
      await usuarioControlador.excluir(req, res);
    },
  );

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

  // Registre aqui as rotas dos demais dominios da aplicacao. As protegidas
  // recebem `autenticador` como middleware, entre o caminho e a callback.
}
