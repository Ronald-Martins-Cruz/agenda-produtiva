import js from "@eslint/js";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import { importX } from "eslint-plugin-import-x";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Configuracao-base de lint da API (ESLint flat config).
 *
 * Responsabilidade desta ferramenta (ver
 * projeto-padrao/api/linter-configuration.md): problemas LOCAIS de TypeScript,
 * inclusive os que dependem de informacao de tipos, e exports sem consumidor.
 * Limites entre camadas ficam no dependency-cruiser; seguranca/estrutura no
 * Semgrep. Outros tipos de codigo morto ficam fora do pipeline-base do template.
 * Nao duplicar essas politicas aqui (principio de responsabilidade unica).
 */
export default tseslint.config(
  // Artefatos e arquivos gerados: fora do lint.
  { ignores: ["node_modules/", "dist/", "coverage/", "**/*.log"] },

  // Base JavaScript recomendada (aplica a todos os arquivos).
  js.configs.recommended,

  // Ambiente Node no projeto inteiro + falhar em diretivas eslint-disable
  // que ja nao sao necessarias.
  {
    languageOptions: { globals: { ...globals.node } },
    linterOptions: { reportUnusedDisableDirectives: "error" },
  },

  // TypeScript com informacao de tipos: apenas src/ e spec/. Escopar os presets
  // type-checked a `.ts` impede que as regras type-aware atinjam `.js`/`.mjs`
  // (que nao estao em nenhum tsconfig) e evita o erro "file not found in
  // project". spec/ e coberto pelo spec/tsconfig.json.
  {
    files: ["src/**/*.ts", "spec/**/*.ts"],
    extends: [
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { "import-x": importX },
    settings: {
      "import-x/extensions": [".js", ".ts"],
      "import-x/parsers": { "@typescript-eslint/parser": [".ts"] },
      "import-x/resolver-next": [
        createTypeScriptImportResolver({
          noWarnOnMultipleProjects: true,
          project: ["./tsconfig.json", "./spec/tsconfig.json"],
        }),
      ],
    },
    rules: {
      // Variaveis/parametros nao usados: politica unica no ESLint, com excecao
      // por prefixo `_`. A regra base fica desligada para nao duplicar
      // diagnostico com a versao type-aware.
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      // Todo export de producao ou teste deve possuir ao menos um importador no
      // projeto, salvo os pontos de extensao que o template entrega antes do
      // primeiro dominio. O resolver TypeScript entende os imports NodeNext que
      // terminam em `.js`, mas apontam para os fontes `.ts`.
      "import-x/no-unused-modules": [
        "error",
        {
          unusedExports: true,
          ignoreExports: [
            "src/excecoes/NaoAutorizadoException.ts",
            "src/excecoes/NaoEncontradoException.ts",
            "src/excecoes/RegraNegocioException.ts",
            "src/validacao/entrada.ts",
            // Constantes do design 9: as fases seguintes passam a importa-las.
            "src/config/constantes.ts",
          ],
        },
      ],
      // `any` explicito proibido, salvo excecao local justificada.
      "@typescript-eslint/no-explicit-any": "error",
      // Exigir `import type` / `export type` quando aplicavel.
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/consistent-type-exports": "error",
      // Shapes estruturais usam `type`; `interface` fica reservada para
      // contratos implementados por classe, conforme a convencao do monorepo.
      "@typescript-eslint/consistent-type-definitions": "off",
      // `switch` sobre union deve ser exaustivo.
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      // API marcada `@deprecated` some na proxima versao grande: trocar ja.
      "@typescript-eslint/no-deprecated": "error",
      // Nao impor `??`: em alguns fluxos, tratar todos os valores falsy como
      // fallback com `||` e intencional e mais claro.
      "@typescript-eslint/prefer-nullish-coalescing": "off",
      // `process.env` so na camada de ambiente (src/config/env.ts).
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message:
            "Leia variaveis de ambiente apenas em src/config/env.ts (camada unica de ambiente).",
        },
      ],
    },
  },

  // Camada de ambiente: unico ponto autorizado a ler process.env.
  {
    files: ["src/config/env.ts"],
    rules: { "no-restricted-properties": "off" },
  },

  // Infraestrutura de teste: pode ler env direto do processo quando necessario.
  {
    files: ["spec/**/*.ts"],
    rules: { "no-restricted-properties": "off" },
  },

  // Scripts operacionais em CommonJS explicito (.cjs).
  {
    files: ["scripts/**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
);
