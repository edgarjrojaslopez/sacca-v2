import { describe, expect, it } from 'vitest';
import {
  authorizeInternal,
  canWriteInternal,
  hasInternalAccess,
  internalOperationalRoles,
  InternalRole,
  isMutatingMethod,
} from './rbac';

describe('hasInternalAccess', () => {
  it('permite los cuatro roles internos', () => {
    expect(hasInternalAccess(InternalRole.Banks)).toBe(true);
    expect(hasInternalAccess(InternalRole.Board)).toBe(true);
    expect(hasInternalAccess(InternalRole.Auditor)).toBe(true);
    expect(hasInternalAccess(InternalRole.SuperAdmin)).toBe(true);
  });

  it('rechaza roles externos o desconocidos', () => {
    expect(hasInternalAccess('member')).toBe(false);
    expect(hasInternalAccess('admin')).toBe(false);
    expect(hasInternalAccess('')).toBe(false);
  });

  // Regresión: un usuario autenticado sin internalRole llega con
  // session.user.role === undefined. Antes el guard cortocircuitaba
  // con `role && ...` y concedía acceso total.
  it('rechaza sesión sin rol definido (undefined)', () => {
    expect(hasInternalAccess(undefined)).toBe(false);
    expect(hasInternalAccess(null)).toBe(false);
  });

  it('la lista blanca no cambia sin revisión', () => {
    expect([...internalOperationalRoles].sort()).toEqual(
      ['auditor', 'board', 'banks', 'super_admin'].sort(),
    );
  });
});

describe('auditor de solo lectura (Fase 0)', () => {
  it('el auditor puede leer pero no mutar', () => {
    expect(authorizeInternal(InternalRole.Auditor, 'GET')).toBe(true);
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(authorizeInternal(InternalRole.Auditor, method)).toBe(false);
    }
    expect(canWriteInternal(InternalRole.Auditor)).toBe(false);
  });

  it('los demás roles internos pueden leer y mutar', () => {
    for (const role of [InternalRole.Banks, InternalRole.Board, InternalRole.SuperAdmin]) {
      expect(authorizeInternal(role, 'GET')).toBe(true);
      expect(authorizeInternal(role, 'POST')).toBe(true);
      expect(authorizeInternal(role, 'DELETE')).toBe(true);
      expect(canWriteInternal(role)).toBe(true);
    }
  });

  it('roles desconocidos o sin rol no pueden nada', () => {
    expect(authorizeInternal(undefined, 'GET')).toBe(false);
    expect(authorizeInternal('member', 'GET')).toBe(false);
    expect(authorizeInternal('member', 'POST')).toBe(false);
    expect(canWriteInternal(null)).toBe(false);
  });

  it('clasifica métodos mutantes sin importar mayúsculas', () => {
    expect(isMutatingMethod('post')).toBe(true);
    expect(isMutatingMethod('GET')).toBe(false);
  });
});
