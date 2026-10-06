export const CAMINHO_LOGIN = "/login";

const CAMINHO_RAIZ = "/";
const PARAMETRO_VOLTA = "volta";

/** O login guardando a rota atual (`/login?volta=%2Fmes%2F2026%2F12%2F25`). */
export function caminhoDoLogin(rotaAtual: string): string {
  const parametros = new URLSearchParams({ [PARAMETRO_VOLTA]: rotaAtual });
  return `${CAMINHO_LOGIN}?${parametros.toString()}`;
}

/**
 * Para onde ir depois de entrar: a rota guardada em `?volta=`, se for um
 * caminho interno do app; senão, a raiz.
 */
export function destinoDepoisDeEntrar(parametros: URLSearchParams): string {
  const volta = parametros.get(PARAMETRO_VOLTA);
  const interno =
    volta !== null &&
    volta.startsWith("/") &&
    !volta.startsWith("//") &&
    !volta.includes("\\") &&
    !volta.startsWith(CAMINHO_LOGIN);
  return interno ? volta : CAMINHO_RAIZ;
}
