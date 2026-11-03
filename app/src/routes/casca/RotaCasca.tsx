import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { Casca } from "@/features/casca";
import { DialogoPreferencias } from "@/features/preferencias";
import { MenuUsuario } from "@/features/sessao";
import { useHoje } from "@/shared/hooks";

import {
  agendaDoCaminho,
  destinosDaGaveta,
  telaDoCaminho,
} from "./_destinosDaGaveta";
import { useUltimaAgenda } from "./_useUltimaAgenda";

/**
 * A rota de layout das cinco telas (a Agenda, o Backlog, as Metas, a
 * Análise e Categorias), sob a sessão: desenha a casca uma vez só, e a tela aberta
 * entra no `Outlet`.
 * Trocar de tela não remonta a casca, e por isso o estado da gaveta dura.
 *
 * Aqui mora o que os links da gaveta precisam saber: a tela aberta (pelo
 * caminho) e a última agenda aberta na aba. A tela põe no cabeçalho e na
 * gaveta o que é dela (`NoCabecalho`, `NaGaveta`).
 *
 * Aqui também se compõem o menu do avatar e o diálogo das Preferências, que
 * são de features diferentes: "Preferências" no menu abre o diálogo.
 */
export function RotaCasca() {
  const { pathname } = useLocation();
  const hoje = useHoje();
  const tela = telaDoCaminho(pathname);
  const agenda = useUltimaAgenda(
    tela === "agenda" ? agendaDoCaminho(pathname) : null,
  );
  const [preferenciasAbertas, setPreferenciasAbertas] = useState(false);

  return (
    <>
      <Casca
        telaAtual={tela}
        destinos={destinosDaGaveta({ tela, pathname, agenda, hoje })}
        menuUsuario={
          <MenuUsuario
            aoAbrirPreferencias={() => {
              setPreferenciasAbertas(true);
            }}
          />
        }
      >
        <Outlet />
      </Casca>
      <DialogoPreferencias
        aberto={preferenciasAbertas}
        aoFechar={() => {
          setPreferenciasAbertas(false);
        }}
      />
    </>
  );
}
