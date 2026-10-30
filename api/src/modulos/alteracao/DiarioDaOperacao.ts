import {
  type AlvosAlteracao,
  type RegistradorAlteracao,
} from "./RegistradorAlteracao.js";

/**
 * O diario do desfazer (fase 07), na transacao da operacao: captura a imagem
 * anterior de `alvos`, aplica a operacao e grava a alteracao, com as tarefas
 * que ela criou. Se a operacao lancar (uma recusa no meio), a transacao
 * inteira volta e nada fica no diario. O `GestorTarefa` e o `GestorBacklog`
 * (fase 47) passam por aqui.
 */
export async function comDiario<T>(
  registrador: RegistradorAlteracao,
  usuarioId: number,
  alvos: AlvosAlteracao,
  agora: Date,
  aplicar: () => Promise<T>,
  criadas: (resultado: T) => number[] = () => [],
): Promise<{ resultado: T; alteracaoId: number }> {
  const antes = await registrador.capturar(usuarioId, alvos);
  const resultado = await aplicar();
  const alteracaoId = await registrador.registrar(
    usuarioId,
    antes,
    criadas(resultado),
    agora,
  );

  return { resultado, alteracaoId };
}
