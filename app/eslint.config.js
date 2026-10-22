import js from "@eslint/js";
import { fixupPluginRules } from "@eslint/compat";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

const profundidadeMaximaImportRelativo = 5;

function caminhosRelativosPara(alvo) {
  return Array.from(
    { length: profundidadeMaximaImportRelativo + 1 },
    (_, indice) => {
      const prefixo = indice === 0 ? "./" : "../".repeat(indice);
      return `${prefixo}${alvo}`;
    },
  );
}

function caminhosRelativosParaSegmentos(segmentos) {
  return segmentos.flatMap((segmento) => [
    ...caminhosRelativosPara(segmento),
    ...caminhosRelativosPara(`${segmento}/**`),
  ]);
}

const padroesGlobaisImportRestrito = [
  {
    group: ["../../*", "../../../*"],
    message:
      "Evite imports relativos longos. Use aliases como @/app, @/routes, @/features ou @/shared.",
  },
  {
    group: [
      ...caminhosRelativosPara("features/*"),
      ...caminhosRelativosPara("features/*/**"),
    ],
    message:
      "Importe features pelo alias da fachada: @/features/<slice>.",
  },
  {
    group: ["@/features/*/*", "@/features/*/**"],
    message:
      "Importe somente a fachada da feature: @/features/<slice>. Nao alcance ui/api/model/lib diretamente.",
  },
];

const padroesImportDentroDeFeature = [
  ...padroesGlobaisImportRestrito,
  {
    group: ["@/features/*", "@/features/*/*", "@/features/*/**"],
    message:
      "Uma feature nao importa outra feature. Mova codigo comum para shared/entities ou componha na rota.",
  },
];

function noRestrictedImports(patterns) {
  return [
    "error",
    {
      patterns,
    },
  ];
}

function padroesImportSegmento(segmentosProibidos) {
  return [
    ...padroesImportDentroDeFeature,
    {
      group: caminhosRelativosParaSegmentos(segmentosProibidos),
      message:
        "Respeite a direcao FSD entre segmentos: ui -> api -> model -> lib. Segmentos de baixo nao importam segmentos de cima.",
    },
  ];
}

export default defineConfig([
  // shared/shadcn e vendored: a CLI do shadcn gera e sobrescreve esses arquivos.
  globalIgnores(["dist", "dev-dist", "src/shared/shadcn"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      // eslint-plugin-react (<= 7.37.x) ainda chama APIs removidas no ESLint 10
      // (context.getFilename); fixupPluginRules as restaura. Remover o fixup
      // quando o plugin declarar suporte a ESLint 10.
      react: fixupPluginRules(react),
    },
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      // Rotas do React Router exportam loader/action/etc. junto do componente;
      // libera esses nomes e mantem o aviso (warn) para os demais casos.
      "react-refresh/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
          allowExportNames: [
            "loader",
            "action",
            "clientLoader",
            "clientAction",
            "ErrorBoundary",
            "meta",
            "links",
            "headers",
            "handle",
            "shouldRevalidate",
          ],
        },
      ],

      "@typescript-eslint/no-explicit-any": "error",

      "@typescript-eslint/no-floating-promises": "error",

      "@typescript-eslint/no-misused-promises": [
        "error",
        {
          checksVoidReturn: {
            attributes: false,
          },
        },
      ],

      "react-hooks/rules-of-hooks": "error",

      "react-hooks/exhaustive-deps": "warn",

      "@typescript-eslint/switch-exhaustiveness-check": "error",

      "@typescript-eslint/no-deprecated": "error",

      "@typescript-eslint/no-unnecessary-condition": "warn",

      "no-restricted-imports": noRestrictedImports(padroesGlobaisImportRestrito),

      complexity: ["error", 10],

      "max-lines-per-function": [
        "warn",
        {
          max: 80,
          skipBlankLines: true,
          skipComments: true,
        },
      ],

      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],

      "no-unused-vars": "off",

      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],

      "react/no-array-index-key": "warn",

      "react/no-danger": "error",

      eqeqeq: ["error", "always"],

      "@typescript-eslint/no-unsafe-assignment": "error",

      "no-param-reassign": [
        "error",
        {
          props: false,
        },
      ],

      curly: ["error", "all"],

      "react/no-unstable-nested-components": [
        "error",
        {
          allowAsProps: true,
        },
      ],

      "react/jsx-no-useless-fragment": [
        "warn",
        {
          allowExpressions: true,
        },
      ],
    },
  },
  {
    files: [
      "vite.config.ts",
      "playwright.config.ts",
      "spec/**/*.{ts,tsx}",
    ],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": noRestrictedImports(padroesImportDentroDeFeature),
    },
  },
  {
    files: ["src/features/*/model/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": noRestrictedImports(
        padroesImportSegmento(["api", "ui"]),
      ),
    },
  },
  {
    files: ["src/features/*/api/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": noRestrictedImports(
        padroesImportSegmento(["ui"]),
      ),
    },
  },
  {
    files: ["src/features/*/lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": noRestrictedImports(
        padroesImportSegmento(["api", "model", "ui", "config"]),
      ),
    },
  },
  {
    files: ["src/features/*/config/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": noRestrictedImports(
        padroesImportSegmento(["api", "model", "ui", "lib"]),
      ),
    },
  },
  {
    files: ["src/features/**/index.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportAllDeclaration[source.value=/\\/_/]",
          message:
            "Arquivos privados prefixados com _ nao devem ser reexportados pela Public API.",
        },
        {
          selector: "ExportNamedDeclaration[source.value=/\\/_/]",
          message:
            "Arquivos privados prefixados com _ nao devem ser reexportados pela Public API.",
        },
        {
          selector: "ExportSpecifier[exported.name=/^_/]",
          message:
            "Exports publicos da feature nao devem expor nomes privados prefixados com _.",
        },
      ],
    },
  },
  {
    files: ["src/features/*/*.{ts,tsx}"],
    ignores: ["src/features/*/index.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message:
            "Arquivos da raiz de uma feature devem ficar em um segmento (ui/api/model/lib/config). A raiz expoe apenas index.ts.",
        },
      ],
    },
  },
  {
    files: ["src/features/*/*/**/*.{ts,tsx}"],
    ignores: [
      "src/features/*/ui/**/*.{ts,tsx}",
      "src/features/*/api/**/*.{ts,tsx}",
      "src/features/*/model/**/*.{ts,tsx}",
      "src/features/*/lib/**/*.{ts,tsx}",
      "src/features/*/config/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message:
            "Features usam apenas os segmentos FSD ui/api/model/lib/config. Mova este arquivo para um segmento valido.",
        },
      ],
    },
  },
]);
