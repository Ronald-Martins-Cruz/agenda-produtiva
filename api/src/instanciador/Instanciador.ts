import { type Pool } from "pg";
import { type ConfiguracaoAutenticacao } from "../config/env.js";
import { GestorExcecaoHttp } from "../excecoes/GestorExcecaoHttp.js";
import { AutenticacaoMiddleware } from "../infraestrutura/AutenticacaoMiddleware.js";
import { EmissorTokenSessaoJWT } from "../infraestrutura/EmissorTokenSessaoJWT.js";
import { ExceptionMiddleware } from "../infraestrutura/ExceptionMiddleware.js";
import { GestorCookie } from "../infraestrutura/GestorCookie.js";
import { LoggerWinston } from "../infraestrutura/LoggerWinston.js";
import { VerificadorSenhaBcrypt } from "../infraestrutura/VerificadorSenhaBcrypt.js";
import { VerificadorTokenSessaoJWT } from "../infraestrutura/VerificadorTokenSessaoJWT.js";
import { GestorAlteracao } from "../modulos/alteracao/GestorAlteracao.js";
import { type RepositorioAlteracao } from "../modulos/alteracao/RepositorioAlteracao.js";
import { RepositorioAlteracaoEmBDR } from "../modulos/alteracao/RepositorioAlteracaoEmBDR.js";
import { ValidadorAlteracao } from "../modulos/alteracao/ValidadorAlteracao.js";
import { GestorAnalise } from "../modulos/analise/GestorAnalise.js";
import { ValidadorAnalise } from "../modulos/analise/ValidadorAnalise.js";
import { GestorBacklog } from "../modulos/backlog/GestorBacklog.js";
import { type RepositorioItemBacklog } from "../modulos/backlog/RepositorioItemBacklog.js";
import { RepositorioItemBacklogEmBDR } from "../modulos/backlog/RepositorioItemBacklogEmBDR.js";
import { ValidadorBacklog } from "../modulos/backlog/ValidadorBacklog.js";
import { type EmissorTokenSessao } from "../modulos/autenticacao/EmissorTokenSessao.js";
import { GestorAutenticacao } from "../modulos/autenticacao/GestorAutenticacao.js";
import { ValidadorAutenticacao } from "../modulos/autenticacao/ValidadorAutenticacao.js";
import { type VerificadorSenha } from "../modulos/autenticacao/VerificadorSenha.js";
import { type VerificadorTokenSessao } from "../modulos/autenticacao/VerificadorTokenSessao.js";
import { GestorCategoria } from "../modulos/categoria/GestorCategoria.js";
import { type RepositorioCategoria } from "../modulos/categoria/RepositorioCategoria.js";
import { RepositorioCategoriaEmBDR } from "../modulos/categoria/RepositorioCategoriaEmBDR.js";
import { ValidadorCategoria } from "../modulos/categoria/ValidadorCategoria.js";
import { GestorMeta } from "../modulos/meta/GestorMeta.js";
import { type RepositorioMeta } from "../modulos/meta/RepositorioMeta.js";
import { RepositorioMetaEmBDR } from "../modulos/meta/RepositorioMetaEmBDR.js";
import { ValidadorMeta } from "../modulos/meta/ValidadorMeta.js";
import { GestorPreferencia } from "../modulos/preferencia/GestorPreferencia.js";
import { type RepositorioPreferencia } from "../modulos/preferencia/RepositorioPreferencia.js";
import { RepositorioPreferenciaEmBDR } from "../modulos/preferencia/RepositorioPreferenciaEmBDR.js";
import { ValidadorPreferencia } from "../modulos/preferencia/ValidadorPreferencia.js";
import { GestorProdutividade } from "../modulos/produtividade/GestorProdutividade.js";
import { ValidadorProdutividade } from "../modulos/produtividade/ValidadorProdutividade.js";
import { GestorRelogio } from "../modulos/relogio/GestorRelogio.js";
import { type Relogio } from "../modulos/relogio/Relogio.js";
import { GestorTarefa } from "../modulos/tarefa/GestorTarefa.js";
import { type RepositorioTarefa } from "../modulos/tarefa/RepositorioTarefa.js";
import { RepositorioTarefaEmBDR } from "../modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../modulos/tarefa/ValidadorTarefa.js";
import { type RepositorioUsuario } from "../modulos/usuario/RepositorioUsuario.js";
import { RepositorioUsuarioEmBDR } from "../modulos/usuario/RepositorioUsuarioEmBDR.js";

export class Instanciador {
  private autenticacaoMiddleware?: AutenticacaoMiddleware;
  private emissorTokenSessao?: EmissorTokenSessao;
  private exceptionMiddleware?: ExceptionMiddleware;
  private gestorAlteracao?: GestorAlteracao;
  private gestorAnalise?: GestorAnalise;
  private gestorAutenticacao?: GestorAutenticacao;
  private gestorBacklog?: GestorBacklog;
  private gestorCategoria?: GestorCategoria;
  private gestorCookie?: GestorCookie;
  private gestorExcecaoHttp?: GestorExcecaoHttp;
  private gestorProdutividade?: GestorProdutividade;
  private gestorTarefa?: GestorTarefa;
  private loggerHttp?: LoggerWinston;
  private relogio?: Relogio;
  private repositorioAlteracao?: RepositorioAlteracao;
  private repositorioCategoria?: RepositorioCategoria;
  private repositorioItemBacklog?: RepositorioItemBacklog;
  private repositorioTarefa?: RepositorioTarefa;
  private repositorioUsuario?: RepositorioUsuario;
  private validadorAlteracao?: ValidadorAlteracao;
  private validadorAnalise?: ValidadorAnalise;
  private validadorBacklog?: ValidadorBacklog;
  private validadorCategoria?: ValidadorCategoria;
  private validadorProdutividade?: ValidadorProdutividade;
  private validadorTarefa?: ValidadorTarefa;
  private validadorAutenticacao?: ValidadorAutenticacao;
  private verificadorSenha?: VerificadorSenha;
  private verificadorTokenSessao?: VerificadorTokenSessao;

  constructor(
    private readonly pool: Pool,
    private readonly configuracaoAutenticacao: ConfiguracaoAutenticacao,
  ) {}

  getLoggerHttp(): LoggerWinston {
    if (!this.loggerHttp) {
      this.loggerHttp = new LoggerWinston(
        {
          arquivo: "error",
          nivel: "error",
          console: false,
        },
        this.getGestorExcecaoHttp(),
      );
    }

    return this.loggerHttp;
  }

  getGestorExcecaoHttp(): GestorExcecaoHttp {
    if (!this.gestorExcecaoHttp) {
      this.gestorExcecaoHttp = new GestorExcecaoHttp();
    }

    return this.gestorExcecaoHttp;
  }

  getExceptionMiddleware(): ExceptionMiddleware {
    if (!this.exceptionMiddleware) {
      this.exceptionMiddleware = new ExceptionMiddleware(
        this.getGestorExcecaoHttp(),
      );
    }

    return this.exceptionMiddleware;
  }

  getAutenticacaoMiddleware(): AutenticacaoMiddleware {
    if (!this.autenticacaoMiddleware) {
      this.autenticacaoMiddleware = new AutenticacaoMiddleware(
        this.getGestorCookie(),
        this.getVerificadorTokenSessao(),
        this.getRepositorioUsuario(),
      );
    }

    return this.autenticacaoMiddleware;
  }

  getGestorAutenticacao(): GestorAutenticacao {
    if (!this.gestorAutenticacao) {
      this.gestorAutenticacao = new GestorAutenticacao(
        this.getRepositorioUsuario(),
        this.getValidadorAutenticacao(),
        this.getVerificadorSenha(),
        this.getEmissorTokenSessao(),
        this.getVerificadorTokenSessao(),
      );
    }

    return this.gestorAutenticacao;
  }

  getGestorCookie(): GestorCookie {
    if (!this.gestorCookie) {
      this.gestorCookie = new GestorCookie();
    }

    return this.gestorCookie;
  }

  getValidadorAutenticacao(): ValidadorAutenticacao {
    if (!this.validadorAutenticacao) {
      this.validadorAutenticacao = new ValidadorAutenticacao();
    }

    return this.validadorAutenticacao;
  }

  getEmissorTokenSessao(): EmissorTokenSessao {
    if (!this.emissorTokenSessao) {
      this.emissorTokenSessao = new EmissorTokenSessaoJWT(
        this.configuracaoAutenticacao,
      );
    }

    return this.emissorTokenSessao;
  }

  getVerificadorTokenSessao(): VerificadorTokenSessao {
    if (!this.verificadorTokenSessao) {
      this.verificadorTokenSessao = new VerificadorTokenSessaoJWT(
        this.configuracaoAutenticacao,
      );
    }

    return this.verificadorTokenSessao;
  }

  getVerificadorSenha(): VerificadorSenha {
    if (!this.verificadorSenha) {
      this.verificadorSenha = new VerificadorSenhaBcrypt(
        this.configuracaoAutenticacao.pepper,
        this.configuracaoAutenticacao.bcryptRounds,
      );
    }

    return this.verificadorSenha;
  }

  getRepositorioUsuario(): RepositorioUsuario {
    if (!this.repositorioUsuario) {
      this.repositorioUsuario = new RepositorioUsuarioEmBDR(this.pool);
    }

    return this.repositorioUsuario;
  }

  getGestorTarefa(): GestorTarefa {
    if (!this.gestorTarefa) {
      this.gestorTarefa = new GestorTarefa(
        this.getRepositorioTarefa(),
        this.getRepositorioCategoria(),
        this.getValidadorTarefa(),
        this.getRelogio(),
      );
    }

    return this.gestorTarefa;
  }

  getRepositorioTarefa(): RepositorioTarefa {
    if (!this.repositorioTarefa) {
      this.repositorioTarefa = new RepositorioTarefaEmBDR(this.pool);
    }

    return this.repositorioTarefa;
  }

  getValidadorTarefa(): ValidadorTarefa {
    if (!this.validadorTarefa) {
      this.validadorTarefa = new ValidadorTarefa();
    }

    return this.validadorTarefa;
  }

  getGestorAlteracao(): GestorAlteracao {
    if (!this.gestorAlteracao) {
      this.gestorAlteracao = new GestorAlteracao(
        this.getRepositorioAlteracao(),
        this.getValidadorAlteracao(),
        this.getRelogio(),
      );
    }

    return this.gestorAlteracao;
  }

  // O lado do desfazer. As operacoes de tarefa gravam o diario por um
  // registrador que o `RepositorioTarefaEmBDR` liga a propria transacao.
  getRepositorioAlteracao(): RepositorioAlteracao {
    if (!this.repositorioAlteracao) {
      this.repositorioAlteracao = new RepositorioAlteracaoEmBDR(this.pool);
    }

    return this.repositorioAlteracao;
  }

  getValidadorAlteracao(): ValidadorAlteracao {
    if (!this.validadorAlteracao) {
      this.validadorAlteracao = new ValidadorAlteracao();
    }

    return this.validadorAlteracao;
  }

  getRelogio(): Relogio {
    if (!this.relogio) {
      this.relogio = new GestorRelogio();
    }

    return this.relogio;
  }

  // A produtividade le as ocorrencias pelo mesmo repositorio das tarefas.
  getGestorProdutividade(): GestorProdutividade {
    if (!this.gestorProdutividade) {
      this.gestorProdutividade = new GestorProdutividade(
        this.getRepositorioTarefa(),
        this.getValidadorProdutividade(),
      );
    }

    return this.gestorProdutividade;
  }

  getValidadorProdutividade(): ValidadorProdutividade {
    if (!this.validadorProdutividade) {
      this.validadorProdutividade = new ValidadorProdutividade();
    }

    return this.validadorProdutividade;
  }

  // A Analise le as ocorrencias como a produtividade, e a arvore atual das
  // categorias.
  getGestorAnalise(): GestorAnalise {
    if (!this.gestorAnalise) {
      this.gestorAnalise = new GestorAnalise(
        this.getRepositorioTarefa(),
        this.getRepositorioCategoria(),
        this.getValidadorAnalise(),
      );
    }

    return this.gestorAnalise;
  }

  getValidadorAnalise(): ValidadorAnalise {
    if (!this.validadorAnalise) {
      this.validadorAnalise = new ValidadorAnalise();
    }

    return this.validadorAnalise;
  }

  getGestorCategoria(): GestorCategoria {
    if (!this.gestorCategoria) {
      this.gestorCategoria = new GestorCategoria(
        this.getRepositorioCategoria(),
        this.getValidadorCategoria(),
        this.getRelogio(),
      );
    }

    return this.gestorCategoria;
  }

  getRepositorioCategoria(): RepositorioCategoria {
    if (!this.repositorioCategoria) {
      this.repositorioCategoria = new RepositorioCategoriaEmBDR(this.pool);
    }

    return this.repositorioCategoria;
  }

  getValidadorCategoria(): ValidadorCategoria {
    if (!this.validadorCategoria) {
      this.validadorCategoria = new ValidadorCategoria();
    }

    return this.validadorCategoria;
  }

  // Preferencias (fase 37; escopo v2.1 3): uma linha por usuario, sem
  // desfazer. Os campos ficam junto dos metodos, num bloco so.
  private gestorPreferencia?: GestorPreferencia;
  private repositorioPreferencia?: RepositorioPreferencia;
  private validadorPreferencia?: ValidadorPreferencia;

  getGestorPreferencia(): GestorPreferencia {
    if (!this.gestorPreferencia) {
      this.gestorPreferencia = new GestorPreferencia(
        this.getRepositorioPreferencia(),
        this.getValidadorPreferencia(),
        this.getRelogio(),
      );
    }

    return this.gestorPreferencia;
  }

  getRepositorioPreferencia(): RepositorioPreferencia {
    if (!this.repositorioPreferencia) {
      this.repositorioPreferencia = new RepositorioPreferenciaEmBDR(this.pool);
    }

    return this.repositorioPreferencia;
  }

  getValidadorPreferencia(): ValidadorPreferencia {
    if (!this.validadorPreferencia) {
      this.validadorPreferencia = new ValidadorPreferencia();
    }

    return this.validadorPreferencia;
  }

  getGestorBacklog(): GestorBacklog {
    if (!this.gestorBacklog) {
      this.gestorBacklog = new GestorBacklog(
        this.getRepositorioItemBacklog(),
        this.getRepositorioCategoria(),
        this.getRepositorioTarefa(),
        this.getValidadorBacklog(),
        this.getValidadorTarefa(),
        this.getRelogio(),
      );
    }

    return this.gestorBacklog;
  }

  getRepositorioItemBacklog(): RepositorioItemBacklog {
    if (!this.repositorioItemBacklog) {
      this.repositorioItemBacklog = new RepositorioItemBacklogEmBDR(this.pool);
    }

    return this.repositorioItemBacklog;
  }

  getValidadorBacklog(): ValidadorBacklog {
    if (!this.validadorBacklog) {
      this.validadorBacklog = new ValidadorBacklog();
    }

    return this.validadorBacklog;
  }

  // Metas (fase 54; escopo v3.2 3): o cadastro, sem desfazer, e o progresso
  // (fase 57), que le as tarefas pelo repositorio delas. Os campos ficam junto
  // dos metodos, num bloco so.
  private gestorMeta?: GestorMeta;
  private repositorioMeta?: RepositorioMeta;
  private validadorMeta?: ValidadorMeta;

  getGestorMeta(): GestorMeta {
    if (!this.gestorMeta) {
      this.gestorMeta = new GestorMeta(
        this.getRepositorioMeta(),
        this.getRepositorioCategoria(),
        this.getRepositorioTarefa(),
        this.getValidadorMeta(),
        this.getRelogio(),
      );
    }

    return this.gestorMeta;
  }

  getRepositorioMeta(): RepositorioMeta {
    if (!this.repositorioMeta) {
      this.repositorioMeta = new RepositorioMetaEmBDR(this.pool);
    }

    return this.repositorioMeta;
  }

  getValidadorMeta(): ValidadorMeta {
    if (!this.validadorMeta) {
      this.validadorMeta = new ValidadorMeta();
    }

    return this.validadorMeta;
  }

  // Adicione aqui gestores, repositórios e outras dependências da aplicação.
}
