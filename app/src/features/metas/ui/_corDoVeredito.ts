import type { VereditoMeta } from "@/entities/meta";

/**
 * A cor do veredito, no cartão e na marca de cada semana do histórico: o ✓
 * na cor de destaque, o ✗ na de erro, a neutra ("Sem tarefas") e a futura em
 * cinza. Na encerrada (`apagada`), o ✓ e o ✗ ficam no cinza do cartão.
 */
export function corDoVeredito(veredito: VereditoMeta, apagada: boolean): string | undefined {
  switch (veredito) {
    case "atingida":
      return apagada ? undefined : "text-primary";
    case "nao_atingida":
      return apagada ? undefined : "text-destructive";
    case "neutra":
    case "futura":
      return "text-muted-foreground";
    case "em_andamento":
      return undefined;
  }
}
