import { LogOutIcon, SettingsIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/shared/shadcn/avatar";
import { Button } from "@/shared/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/shadcn/dropdown-menu";

import { useSessao } from "./useSessao";

function inicialDoNome(nome: string): string {
  return nome.trim().charAt(0).toLocaleUpperCase("pt-BR");
}

type PropsMenuUsuario = {
  /**
   * "Preferências" no menu. O diálogo é de outra feature: quem compõe a
   * casca o abre (uma feature não importa outra).
   */
  aoAbrirPreferencias: () => void;
};

/**
 * O avatar com a inicial do nome; o menu dele mostra quem entrou,
 * "Preferências" e "Sair".
 */
export function MenuUsuario({ aoAbrirPreferencias }: PropsMenuUsuario) {
  const { estado, sair } = useSessao();
  if (estado.tipo !== "autenticado") {
    return null;
  }
  const { usuario } = estado;
  const rotulo = `Conta: ${usuario.nome} (${usuario.email})`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="size-10 rounded-full"
          aria-label={rotulo}
          title={rotulo}
        >
          <Avatar>
            <AvatarFallback className="bg-primary font-medium text-primary-foreground">
              {inicialDoNome(usuario.nome)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-2xl p-2">
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-2">
          <span className="text-sm font-medium text-foreground">
            {usuario.nome}
          </span>
          <span className="truncate text-xs font-normal">{usuario.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem className="px-2 py-2" onSelect={aoAbrirPreferencias}>
            <SettingsIcon />
            Preferências
          </DropdownMenuItem>
          <DropdownMenuItem
            className="px-2 py-2"
            onSelect={() => {
              void sair();
            }}
          >
            <LogOutIcon />
            Sair
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
