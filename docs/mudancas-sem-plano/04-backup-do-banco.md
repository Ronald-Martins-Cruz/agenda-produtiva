# Backup do banco de desenvolvimento

> **Ideia, ainda não decidida** (14/10/2026). Ferramenta local, fora do plano
> de fases.

O banco de desenvolvimento é o de uso real (restrição 1 do
[CLAUDE.md](../../CLAUDE.md)) e só existe nesta máquina. Hoje não há backup
nenhum: entre os scripts de [api/scripts/](../../api/scripts/), nenhum faz
cópia do banco. Um disco que falha, um `drop` no banco errado ou uma migração
que dê errado levam tudo.

## Como seria

- Um `pnpm -C api db:backup` que roda `pg_dump -Fc` no banco do
  `.env.development` e grava um arquivo com a data no nome
  (`agenda-2026-10-14.dump`). Ele lê a conexão do `.env` como o
  [migrar.cjs](../../api/scripts/migrar.cjs) já lê, sem exibi-la.
- A restauração é um `pg_restore` documentado no README, sem script.
- Roda quando você quiser, sem agendamento, como as outras ferramentas
  locais: o mínimo que resolve.

## Em aberto

- **A pasta dos arquivos:** fora do repositório (ou no `.gitignore`). Uma
  pasta sincronizada com a nuvem tira a cópia da máquina.
- **Quantos guardar:** todos, ou só os N mais recentes.
- **O `pg_dump` no PATH,** na mesma versão principal do servidor.
- **Os agentes:** a restrição 1 só deixa rodar `pnpm db:migrar` no banco de
  desenvolvimento. O backup só lê, mas, se os agentes forem rodá-lo (antes de
  uma migração, por exemplo), o `CLAUDE.md` tem que dizer isso.

## Custo

Pequeno: um script, uma linha no `package.json` da API e o trecho do README.
