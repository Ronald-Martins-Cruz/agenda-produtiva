// Fonte da verdade da arquitetura de modulos da API (ver
// projeto-padrao/api/linter-configuration.md). Responsabilidade unica: grafo de
// imports e limites entre camadas. NAO fiscaliza codigo morto/orfaos, tipos
// (TypeScript/type-coverage) nem estrutura/seguranca (Semgrep).
//
// Os padroes de caminho abaixo seguem as convencoes de nome da skill
// arquitetura-api-node-express. "Gestor de dominio" e escopado a
// src/modulos/<Dominio>/Gestor<Dominio>.ts, o que exclui de proposito
// GestorConexao (src/conexao/) e GestorExcecaoHttp (src/excecoes/), que
// legitimamente tocam driver/infra.

// --- Camadas internas (caminhos relativos a api/) ---
const EM_MODULO = "^src/modulos/[^/]+/";
const GESTOR_DOMINIO = `${EM_MODULO}Gestor[^/]+\\.ts$`;
const CONTROLADOR = `${EM_MODULO}[^/]+Controlador\\.ts$`;
const REPOSITORIO = `${EM_MODULO}Repositorio[^/]+\\.ts$`; // contrato + concreto
const CONCRETO_EM_BDR = "EmBDR\\.ts$"; // implementacao concreta de repositorio
const ENTIDADE_OU_DTO = `${EM_MODULO}[^/]+\\.ts$`;
const SUFIXOS_DE_PAPEL = "(Gestor|Controlador|Repositorio|Validador)[^/]*\\.ts$";

// --- Alvos externos / de teste ---
// Regex tolerante ao layout do pnpm: o caminho real resolvido ainda contem
// "node_modules/<pacote>/" mesmo dentro de .pnpm/<pacote>@versao/node_modules/.
const EXPRESS = "(^|/)node_modules/express(/|$)";
const DRIVER_BANCO = "(^|/)node_modules/pg(/|$)";
const ARQUIVO_DE_TESTE = "(^spec/|\\.spec\\.ts$|\\.test\\.ts$)";

/** @type {import('dependency-cruiser').IConfiguration} */
export default {
  forbidden: [
    {
      name: "producao-nao-depende-de-teste",
      comment:
        "Codigo de producao (src/) nunca importa arquivos de teste (spec/, " +
        "*.spec.ts, *.test.ts). Teste depende de producao, jamais o contrario.",
      severity: "error",
      from: { path: "^src/" },
      to: { path: ARQUIVO_DE_TESTE },
    },
    {
      name: "gestor-nao-toca-http-driver-controlador-nem-concreto",
      comment:
        "Gestor de dominio orquestra regras: nao importa Express, driver de " +
        "banco, controladores nem repositorios concretos (*EmBDR). Persistencia " +
        "so pelo contrato de repositorio injetado.",
      severity: "error",
      from: { path: GESTOR_DOMINIO },
      to: { path: [EXPRESS, DRIVER_BANCO, CONTROLADOR, CONCRETO_EM_BDR] },
    },
    {
      name: "controlador-nao-toca-driver-conexao-nem-concreto",
      comment:
        "Controlador so adapta HTTP: nao importa driver de banco, camada de " +
        "conexao (src/conexao/) nem repositorios concretos (*EmBDR). Fala com o " +
        "gestor. (Express e permitido: Request/Response.)",
      severity: "error",
      from: { path: CONTROLADOR },
      to: { path: [DRIVER_BANCO, "^src/conexao/", CONCRETO_EM_BDR] },
    },
    {
      name: "entidade-ou-dto-nao-toca-http-nem-driver",
      comment:
        "Entidades e DTOs sao dados simples: nao dependem de Express nem de " +
        "driver de banco.",
      severity: "error",
      from: { path: ENTIDADE_OU_DTO, pathNot: SUFIXOS_DE_PAPEL },
      to: { path: [EXPRESS, DRIVER_BANCO] },
    },
    {
      name: "contrato-repositorio-agnostico-a-http-driver-e-concreto",
      comment:
        "Contrato de repositorio e uma interface pura: nao importa Express, " +
        "driver de banco (mantem o contrato agnostico ao SGBD) nem a " +
        "implementacao concreta *EmBDR.",
      severity: "error",
      from: { path: REPOSITORIO, pathNot: CONCRETO_EM_BDR },
      to: { path: [EXPRESS, DRIVER_BANCO, CONCRETO_EM_BDR] },
    },
    {
      name: "repositorio-concreto-nao-sobe-para-gestor-nem-controlador",
      comment:
        "Repositorio concreto (*EmBDR) e folha da persistencia: nao importa " +
        "gestores nem controladores (dependencia sobe, nunca desce).",
      severity: "error",
      from: { path: CONCRETO_EM_BDR },
      to: { path: [GESTOR_DOMINIO, CONTROLADOR] },
    },
    {
      name: "excecoes-nao-dependem-de-camadas-de-aplicacao",
      comment:
        "Excecoes de dominio/HTTP sao transversais: nao importam controladores, " +
        "gestores nem repositorios.",
      severity: "error",
      from: { path: "^src/excecoes/" },
      to: { path: [GESTOR_DOMINIO, CONTROLADOR, REPOSITORIO] },
    },
    {
      name: "sem-dependencias-circulares",
      comment:
        "Ciclos de import acoplam modulos e escondem ordem de inicializacao. " +
        "Quebre o ciclo extraindo o que e compartilhado.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "sem-imports-nao-resolviveis",
      comment:
        "Import que nao resolve para um arquivo/pacote existente e sempre erro " +
        "(caminho errado, dependencia faltando ou modulo removido).",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],

  options: {
    // Registra a dependencia sobre pacotes de node_modules (para as regras de
    // driver/Express casarem), mas nao percorre o conteudo deles.
    doNotFollow: { path: "node_modules" },
    // Detecta tambem imports usados so em tipos (ex.: `import type { Request }`),
    // essenciais para pegar vazamento de Express/driver via tipo.
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".js", ".mjs", ".cjs", ".json"],
    },
  },
};
