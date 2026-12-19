import bcrypt from 'bcryptjs';
// Sin imports de node:crypto: este módulo lo carga también el middleware
// (runtime edge) a través de lib/auth.ts. Se usa WebCrypto.

// Hash de contraseñas de SACCA (Fase 0).
// - Las contraseñas nuevas se guardan con bcrypt (sal aleatoria por usuario).
// - Los hashes heredados SHA-256 con sal fija se aceptan UNA vez para no
//   dejar fuera a usuarios existentes; al iniciar sesión correctamente se
//   migran a bcrypt de forma transparente (ver lib/auth.ts).

const BCRYPT_ROUNDS = 12;
const LEGACY_SALT = 'salt-sacca';
const BCRYPT_RE = /^\$2[aby]\$\d{2}\$/;
const LEGACY_SHA256_RE = /^[0-9a-f]{64}$/i;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function isBcryptHash(stored: string): boolean {
  return BCRYPT_RE.test(stored);
}

export function isLegacyHash(stored: string): boolean {
  return LEGACY_SHA256_RE.test(stored);
}

export interface PasswordCheck {
  ok: boolean;
  /** true si el hash guardado es heredado y debe migrarse a bcrypt. */
  needsRehash: boolean;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<PasswordCheck> {
  if (!password || !storedHash) return { ok: false, needsRehash: false };

  if (isBcryptHash(storedHash)) {
    const ok = await bcrypt.compare(password, storedHash);
    return { ok, needsRehash: false };
  }

  if (isLegacyHash(storedHash)) {
    const data = new TextEncoder().encode(password + LEGACY_SALT);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    const candidate = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    // Comparación en tiempo constante sobre el hex de 64 caracteres.
    let diff = candidate.length ^ storedHash.length;
    for (let i = 0; i < candidate.length; i++) {
      diff |= candidate.charCodeAt(i) ^ storedHash.toLowerCase().charCodeAt(i);
    }
    const ok = diff === 0;
    return { ok, needsRehash: ok };
  }

  return { ok: false, needsRehash: false };
}
