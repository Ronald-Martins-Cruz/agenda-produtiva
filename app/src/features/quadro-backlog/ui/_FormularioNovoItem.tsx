import { useRef, useState } from "react";

import { backlogService, useBacklog } from "@/entities/backlog";
import { PESO_PADRAO, TITULO_MAXIMO } from "@/shared/config/constantes";
import { Button } from "@/shared/shadcn/button";
import { Input } from "@/shared/shadcn/input";

import { tituloDoItemValido } from "../model";
import { TEXTOS } from "./_textos";
import { useCliqueFora } from "./_useCliqueFora";

type PropsFormularioNovoItem = {
  /** A lista em que o item entra: a categoria dela (a raiz). */
  categoriaId: number;
  /** Esc ou o clique fora: recolhe o campo, sem criar. */
  aoFechar: () => void;
};

/**
 * O campo do título no fim da lista. Enter ou "Adicionar" cria o item na
 * categoria da lista, com o peso padrão (o resto se ajusta nos detalhes), e
 * o quadro recarrega: o item aparece no fim dela, e o topo, com os números
 * novos. O campo continua aberto e vazio, para o próximo. Esc ou o clique
 * fora o recolhem sem criar. Se a API recusa, o título fica e o aviso
 * aparece embaixo.
 */
export function FormularioNovoItem({
  categoriaId,
  aoFechar,
}: PropsFormularioNovoItem) {
  const { recarregar } = useBacklog();
  const [titulo, setTitulo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const valido = tituloDoItemValido(titulo);
  useCliqueFora(formulario, aoFechar);

  const criar = async (): Promise<void> => {
    if (!valido || enviando) {
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await backlogService.criar({
        titulo: titulo.trim(),
        categoriaId,
        peso: PESO_PADRAO,
      });
      await recarregar();
      setTitulo("");
      campo.current?.focus();
    } catch {
      setErro(TEXTOS.falhaCriacao);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form
      ref={formulario}
      className="flex flex-col gap-2"
      onSubmit={(evento) => {
        evento.preventDefault();
        void criar();
      }}
    >
      <Input
        ref={campo}
        autoFocus
        aria-label={TEXTOS.tituloDoItem}
        placeholder={TEXTOS.placeholderDoTitulo}
        maxLength={TITULO_MAXIMO}
        value={titulo}
        className="bg-card dark:bg-card"
        onChange={(evento) => {
          setTitulo(evento.target.value);
        }}
        onKeyDown={(evento) => {
          if (evento.key === "Escape") {
            evento.preventDefault();
            aoFechar();
          }
        }}
      />
      {erro === null ? null : (
        <p role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      )}
      <Button
        type="submit"
        size="sm"
        className="self-start"
        disabled={!valido || enviando}
      >
        {TEXTOS.adicionar}
      </Button>
    </form>
  );
}
