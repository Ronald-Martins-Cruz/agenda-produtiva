import { Button } from "@/shared/shadcn/button";
import { cn } from "@/shared/lib/tailwind";

import { TEXTOS } from "./_textos";

type PropsBotoesDaJanela = {
  /** O botão que confirma ("Salvar", "Encerrar", "Excluir"): é o `submit` do formulário. */
  confirmar: string;
  /** Falso enquanto o que foi preenchido não pode ir à API, ou um pedido está em curso. */
  podeConfirmar: boolean;
  /** O confirmar de uma ação que não se desfaz (encerrar, excluir), em vermelho e sem fundo. */
  destrutivo?: boolean;
  aoCancelar: () => void;
};

/** "Cancelar" e o botão que confirma, no pé da janela, como os diálogos de Categorias. */
export function BotoesDaJanela({
  confirmar,
  podeConfirmar,
  destrutivo = false,
  aoCancelar,
}: PropsBotoesDaJanela) {
  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="ghost"
        className="rounded-full text-primary"
        onClick={aoCancelar}
      >
        {TEXTOS.cancelar}
      </Button>
      <Button
        type="submit"
        variant={destrutivo ? "ghost" : "default"}
        disabled={!podeConfirmar}
        className={cn("h-9 rounded-full px-6", destrutivo && "text-destructive")}
      >
        {confirmar}
      </Button>
    </div>
  );
}
