import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  isBcryptHash,
  isLegacyHash,
  verifyPassword,
} from './password';

function legacyHash(password: string): string {
  return createHash('sha256').update(password + 'salt-sacca').digest('hex');
}

describe('hashPassword / verifyPassword (bcrypt)', () => {
  it('genera un hash bcrypt que verifica la contraseña correcta', async () => {
    const hash = await hashPassword('clave-segura-123');
    expect(isBcryptHash(hash)).toBe(true);
    await expect(verifyPassword('clave-segura-123', hash)).resolves.toEqual({
      ok: true,
      needsRehash: false,
    });
  });

  it('rechaza una contraseña incorrecta', async () => {
    const hash = await hashPassword('clave-segura-123');
    await expect(verifyPassword('otra-clave', hash)).resolves.toEqual({
      ok: false,
      needsRehash: false,
    });
  });

  it('cada hash usa una sal distinta', async () => {
    const [a, b] = await Promise.all([
      hashPassword('misma-clave-123'),
      hashPassword('misma-clave-123'),
    ]);
    expect(a).not.toBe(b);
  });
});

describe('migración de hashes heredados SHA-256', () => {
  it('acepta el hash heredado y pide migración a bcrypt', async () => {
    const stored = legacyHash('clave-vieja');
    expect(isLegacyHash(stored)).toBe(true);
    await expect(verifyPassword('clave-vieja', stored)).resolves.toEqual({
      ok: true,
      needsRehash: true,
    });
  });

  it('rechaza contraseña incorrecta contra hash heredado sin pedir migración', async () => {
    const stored = legacyHash('clave-vieja');
    await expect(verifyPassword('no-es', stored)).resolves.toEqual({
      ok: false,
      needsRehash: false,
    });
  });

  it('rechaza formatos desconocidos o vacíos', async () => {
    await expect(verifyPassword('x', 'texto-plano')).resolves.toEqual({
      ok: false,
      needsRehash: false,
    });
    await expect(verifyPassword('', legacyHash('x'))).resolves.toEqual({
      ok: false,
      needsRehash: false,
    });
  });
});
