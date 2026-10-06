/**
 * Gera um JWT_SECRET aleatorio e seguro.
 *
 * Uso:
 *   node scripts/gerar-jwt-secret.cjs
 *
 * Copie a linha gerada para o arquivo .env.
 */

const crypto = require("node:crypto");

const secret = crypto.randomBytes(64).toString("hex");

console.log(`JWT_SECRET=${secret}`);
