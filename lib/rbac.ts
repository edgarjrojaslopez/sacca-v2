// RBAC helpers for internal operational access.
// Internal roles authorized to use the SACCA application.

export const InternalRole = {
  Banks: 'banks',
  Board: 'board',
  Auditor: 'auditor',
  SuperAdmin: 'super_admin',
} as const;

export type InternalRoleValue = (typeof InternalRole)[keyof typeof InternalRole];

export const internalOperationalRoles: InternalRoleValue[] = [
  InternalRole.Banks,
  InternalRole.Board,
  InternalRole.Auditor,
  InternalRole.SuperAdmin,
];

export function hasInternalAccess(role: string | null | undefined): boolean {
  if (!role) return false;
  return internalOperationalRoles.includes(role as InternalRoleValue);
}

// --- Fase 0: segregación de funciones ---
// El auditor es estrictamente de solo lectura en toda la API: puede consultar
// (GET/HEAD/OPTIONS) pero ninguna mutación (POST/PUT/PATCH/DELETE).

export const MUTATING_METHODS: ReadonlySet<string> = new Set([
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
]);

export function isMutatingMethod(method: string): boolean {
  return MUTATING_METHODS.has(method.toUpperCase());
}

export function isReadOnlyRole(role: string | null | undefined): boolean {
  return role === InternalRole.Auditor;
}

/** true si el rol puede ejecutar una operación mutante. */
export function canWriteInternal(role: string | null | undefined): boolean {
  return hasInternalAccess(role) && !isReadOnlyRole(role);
}

/**
 * Autorización central por método HTTP para las rutas internas.
 * Devuelve true si la operación está permitida para el rol.
 */
export function authorizeInternal(
  role: string | null | undefined,
  method: string,
): boolean {
  if (!hasInternalAccess(role)) return false;
  if (isMutatingMethod(method)) return canWriteInternal(role);
  return true;
}
