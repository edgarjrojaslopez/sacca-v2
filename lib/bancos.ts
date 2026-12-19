import catalogo from '../docs/catalogo_bancos.json';

export interface Banco {
  /** Código bancario de 4 dígitos asignado por el BCV (ej. "0102"). */
  codigo: string;
  nombre: string;
  rif: string;
  tipo: string;
  activo: boolean;
}

/** Catálogo de bancos, ordenado por código. Solo bancos activos. */
export const BANCOS: Banco[] = (catalogo as unknown as Banco[]).filter(
  (b) => b.activo,
);

function normalizar(texto: string): string {
  return texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Resuelve un valor del campo "banco" al código de 4 dígitos del catálogo.
 * Acepta el nombre del banco (datos legados) o el código directamente.
 * Devuelve null si el valor no existe en el catálogo.
 */
export function codigoDeBanco(valor: string | null | undefined): string | null {
  if (!valor || !valor.trim()) return null;
  const limpio = valor.trim();

  // El valor ya es un código del catálogo
  const comoCodigo = BANCOS.find((b) => b.codigo === limpio);
  if (comoCodigo) return comoCodigo.codigo;

  // Coincidencia exacta de nombre
  const exacto = BANCOS.find((b) => b.nombre === limpio);
  if (exacto) return exacto.codigo;

  // Coincidencia difusa (datos legados escritos a mano), insensible a tildes
  const n = normalizar(limpio);
  const difuso = BANCOS.find(
    (b) => normalizar(b.nombre).includes(n) || n.includes(normalizar(b.nombre)),
  );
  return difuso ? difuso.codigo : null;
}

/**
 * Texto de presentación de un valor del campo "banco": si es un código del
 * catálogo muestra "0102 · nombre"; si es un nombre legado, lo muestra como está.
 */
export function describirBanco(valor: string | null | undefined): string {
  if (!valor) return '';
  const codigo = codigoDeBanco(valor);
  if (codigo) {
    const nombre = nombreDeBanco(codigo);
    return nombre ? `${codigo} · ${nombre}` : codigo;
  }
  return valor;
}

/** Nombre formal del banco para un código del catálogo (o undefined). */
export function nombreDeBanco(codigo: string): string | undefined {
  return BANCOS.find((b) => b.codigo === codigo)?.nombre;
}
