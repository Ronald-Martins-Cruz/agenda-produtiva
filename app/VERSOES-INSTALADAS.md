# Versoes instaladas no app

Documento gerado automaticamente por `setup/app/02-inicializar-app-vite.sh` em 2026-10-06T17:25:55.154Z.

- Node.js: `v24.4.1`
- pnpm: `10.15.0`

## Dependencias de execucao

| Pacote | Versao instalada |
|---|---:|
| `@fontsource-variable/geist` | `5.3.0` |
| `@fontsource-variable/roboto` | `5.3.0` |
| `@tailwindcss/vite` | `4.3.3` |
| `class-variance-authority` | `0.7.1` |
| `clsx` | `2.1.1` |
| `cmdk` | `1.1.1` |
| `lucide-react` | `1.52.0` |
| `radix-ui` | `1.7.0` |
| `react` | `19.3.0` |
| `react-dom` | `19.3.0` |
| `react-router-dom` | `7.18.4` |
| `recharts` | `3.8.0` |
| `tailwind-merge` | `3.7.0` |
| `tailwindcss` | `4.3.3` |
| `tw-animate-css` | `1.4.0` |

## Dependencias de desenvolvimento

| Pacote | Versao instalada |
|---|---:|
| `@eslint/compat` | `2.1.1` |
| `@eslint/js` | `10.0.1` |
| `@playwright/test` | `1.63.0` |
| `@types/node` | `24.19.1` |
| `@types/react` | `19.3.0` |
| `@types/react-dom` | `19.3.0` |
| `@vitejs/plugin-react` | `6.1.2` |
| `eslint` | `10.12.0` |
| `eslint-plugin-react` | `7.37.5` |
| `eslint-plugin-react-hooks` | `7.1.1` |
| `eslint-plugin-react-refresh` | `0.5.7` |
| `globals` | `17.13.0` |
| `shadcn` | `4.21.3` |
| `typescript` | `5.9.3` |
| `typescript-eslint` | `8.71.1` |
| `vite` | `8.3.3` |

## Depois do setup

Acrescentado à mão, conferido no `package.json` e no `pnpm-lock.yaml`:

- `recharts` (v2, fase 31), `cmdk` (v2, fase 27) e
  `@fontsource-variable/roboto` (a fonte do design §6).
- O `shadcn` (a CLI) passou para as dependências de desenvolvimento, fora
  das fases, entre a v2.1 e a v3.
- A v3 não instalou pacote nenhum: o `sheet.tsx` (as folhas do compacto) é o
  componente que o `shadcn add sheet` copia para `src/shared/shadcn/`, sobre
  o `Dialog` do `radix-ui` 1.7.0 que já estava instalado.
