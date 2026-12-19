#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
Genera un seed de Prisma (TypeScript) con el Plan de Cuentas SUDECA completo
a partir de sudeca_plan.db (tabla accounts).

Salida: prisma/seed-sudeca.ts (en el proyecto sacca-v2)
"""

import sqlite3
import os
import re
import sys

DB_PATH = r"C:\Users\Edgar Rojas\dev\sacca-v2\docs\sudeca_plan.db"
OUT_PATH = r"C:\Users\Edgar Rojas\dev\sacca-v2\prisma\seed-sudeca.ts"

# Clase contable y naturaleza por primer digito del codigo SUDECA
CLASE_POR_DIGITO = {
    "1": ("ACTIVOS", "DEUDORA"),
    "2": ("PASIVOS", "ACREDORA"),
    "3": ("PATRIMONIO", "ACREDORA"),
    "4": ("INGRESOS", "ACREDORA"),
    "5": ("GASTOS", "DEUDORA"),
    "6": ("IMPUESTOS", "DEUDORA"),   # cuentas de orden deudoras
    "7": ("IMPUESTOS", "ACREDORA"),  # cuentas de orden acreedoras
}

def limpiar_nombre(name):
    n = name.strip()
    n = re.sub(r"\s+", " ", n)
    return n

def nivel_de_codigo(code):
    segs = [s for s in code.split(".") if s != ""]
    if len(segs) == 1:
        return 1
    return len(segs)

def padre_de_codigo(code):
    parts = [p for p in code.split(".") if p != ""]
    if len(parts) <= 1:
        return None
    return ".".join(parts[:-1])

def es_valida(row):
    """Filtra filas basura extraidas del PDF (sin codigo contable real)."""
    code = row["code"] or ""
    name = row["name"] or ""
    if not re.match(r"^\d", code):
        return False
    if len(code.replace(".", "")) < 4:
        return False
    if len(name) > 120:
        return False
    return True

def normalizar_codigo(code):
    return code.strip()

def esc(s):
    return s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ").replace("\r", "")

def main():
    if not os.path.exists(DB_PATH):
        print("ERROR: no existe", DB_PATH)
        sys.exit(1)

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute("SELECT id, code, group_digit, name, page_num, context_snippet FROM accounts ORDER BY id")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()

    validas = [r for r in rows if es_valida(r)]

    cuentas = []
    vistos = set()
    for r in validas:
        code = normalizar_codigo(r["code"])
        if code in vistos:
            continue
        vistos.add(code)

        name = limpiar_nombre(r["name"])
        first_digit = code[0]
        clase, naturaleza = CLASE_POR_DIGITO.get(first_digit, ("OTROS", "DEUDORA"))
        nivel = nivel_de_codigo(code)
        padre = padre_de_codigo(code)

        cuentas.append({
            "codigo": code,
            "nombre": name,
            "clase": clase,
            "naturaleza": naturaleza,
            "nivel": nivel,
            "padre": padre,
            "descripcion": (r["context_snippet"] or "")[:500],
            "pagina": r["page_num"],
        })

    def sort_key(c):
        parts = []
        for p in c["codigo"].split("."):
            if p.isdigit() and p != "":
                parts.append(int(p))
            else:
                parts.append(0)
        while len(parts) < 4:
            parts.append(-1)
        return tuple(parts)

    cuentas.sort(key=sort_key)

    ts = []
    ts.append("// ===========================================================================")
    ts.append("// SEED: Plan de Cuentas SUDECA (Venezuela)")
    ts.append("// Generado automaticamente desde docs/sudeca_plan.db")
    ts.append("// Modelo destino: CuentaContable (prisma/schema.prisma)")
    ts.append("// ===========================================================================")
    ts.append("")
    ts.append("import { PrismaClient } from '@prisma/client';")
    ts.append("")
    ts.append("const prisma = new PrismaClient();")
    ts.append("")
    ts.append("interface CuentaSeed {")
    ts.append("  codigo: string;")
    ts.append("  nombre: string;")
    ts.append("  clase: 'ACTIVOS' | 'PASIVOS' | 'PATRIMONIO' | 'INGRESOS' | 'GASTOS' | 'IMPUESTOS';")
    ts.append("  naturaleza: 'DEUDORA' | 'ACREDORA';")
    ts.append("  nivel: number;")
    ts.append("  cuentaPadreCodigo?: string;")
    ts.append("  descripcion?: string;")
    ts.append("}")
    ts.append("")
    ts.append("const CUENTAS: CuentaSeed[] = [")

    for c in cuentas:
        padre_line = ", cuentaPadreCodigo: '" + c["padre"] + "'" if c["padre"] else ""
        desc = esc(c["descripcion"])
        desc_line = ", descripcion: '" + desc + "'" if desc else ""
        linea = "  { codigo: '" + c["codigo"] + "', nombre: '" + esc(c["nombre"]) + "', clase: '" + c["clase"] + "', naturaleza: '" + c["naturaleza"] + "', nivel: " + str(c["nivel"]) + padre_line + desc_line + " },"
        ts.append(linea)

    ts.append("];")
    ts.append("")
    ts.append("async function main() {")
    ts.append("  console.log('Sembrando plan de cuentas SUDECA: ' + CUENTAS.length + ' cuentas...');")
    ts.append("")
    ts.append("  // Mapa codigo -> id para enlazar padres")
    ts.append("  const idPorCodigo = new Map<string, string>();")
    ts.append("")
    ts.append("  // Insertar en orden: nivel 1 primero, luego subcuentas")
    ts.append("  for (const cuenta of CUENTAS) {")
    ts.append("    const { cuentaPadreCodigo, descripcion, ...data } = cuenta;")
    ts.append("    let cuentaPadreId: string | undefined;")
    ts.append("    if (cuentaPadreCodigo) {")
    ts.append("      cuentaPadreId = idPorCodigo.get(cuentaPadreCodigo);")
    ts.append("    }")
    ts.append("    const { id } = await prisma.cuentaContable.upsert({")
    ts.append("      where: { codigo: cuenta.codigo },")
    ts.append("      update: {")
    ts.append("        nombre: data.nombre,")
    ts.append("        clase: data.clase,")
    ts.append("        naturaleza: data.naturaleza,")
    ts.append("        nivel: data.nivel,")
    ts.append("        ...(cuentaPadreId ? { cuentaPadre: { connect: { id: cuentaPadreId } } } : {}),")
    ts.append("        ...(descripcion ? { descripcion } : {}),")
    ts.append("      },")
    ts.append("      create: {")
    ts.append("        ...data,")
    ts.append("        ...(cuentaPadreId ? { cuentaPadre: { connect: { id: cuentaPadreId } } } : {}),")
    ts.append("        ...(descripcion ? { descripcion } : {}),")
    ts.append("      },")
    ts.append("    });")
    ts.append("    idPorCodigo.set(cuenta.codigo, id);")
    ts.append("  }")
    ts.append("")
    ts.append("  console.log('OK: ' + CUENTAS.length + ' cuentas sembradas.');")
    ts.append("}")
    ts.append("")
    ts.append("main()")
    ts.append("  .catch((e) => {")
    ts.append("    console.error(e);")
    ts.append("    process.exit(1);")
    ts.append("  })")
    ts.append("  .finally(async () => {")
    ts.append("    await prisma.$disconnect();")
    ts.append("  });")

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(ts))

    print("OK - Seed generado en:", OUT_PATH)
    print("Total cuentas validas: {}".format(len(cuentas)))

    resumen = {}
    for c in cuentas:
        resumen[c["clase"]] = resumen.get(c["clase"], 0) + 1
    for clase in sorted(resumen):
        print("  {}: {}".format(clase, resumen[clase]))

if __name__ == "__main__":
    main()
