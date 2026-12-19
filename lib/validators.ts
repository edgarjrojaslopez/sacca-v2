// Validaciones compartidas entre la API y el cliente para datos de proveedor.

/** RIF canónico: J-, V-, E-, G-, C- o P- + 8 dígitos + dígito de verificación (con o sin guiones). */
export const RIF_REGEX = /^[JVEGCP]-?(?:\d{8}-\d|\d{9})$/i;

/** Teléfonos móviles venezolanos: 0 + 10 dígitos, con o sin guión (ej. 0412-7254310). */
export const PAGO_MOVIL_REGEX = /^(0\d{10}|0\d{3}-\d{7})$/;

/** Normaliza un RIF al formato canónico X-DDDDDDDD-D. */
export function normalizeRif(rif: string): string {
  const letras = rif.replace(/\d/g, '');
  const digitos = rif.replace(/\D/g, '');
  return `${letras[0].toUpperCase()}-${digitos.slice(0, 8)}-${digitos.slice(8)}`;
}
