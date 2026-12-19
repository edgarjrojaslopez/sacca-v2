#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
Extrae el contenido completo de sudeca_plan.db (plan de cuentas SUDECA Venezuela)
y lo guarda en un archivo de texto para analizar.

Uso (desde cualquier carpeta):
    python extraer_sudeca.py

Salida: sudeca_plan_extract.txt junto a la base de datos, en la carpeta docs del proyecto.
"""

import sqlite3
import os
import sys

# Rutas en raw strings para evitar problemas de escapes en Windows
DB_PATH = r"C:\Users\Edgar Rojas\dev\sacca-v2\docs\sudeca_plan.db"
OUT_PATH = r"C:\Users\Edgar Rojas\dev\sacca-v2\docs\sudeca_plan_extract.txt"

def main():
    if not os.path.exists(DB_PATH):
        print("ERROR: No existe la base de datos:", DB_PATH)
        sys.exit(1)

    size = os.path.getsize(DB_PATH)
    print("Base de datos:", DB_PATH)
    print("Tamano: {:,} bytes".format(size))

    conn = sqlite3.connect(DB_PATH)
    conn.text_factory = lambda b: b.decode("utf-8", errors="replace")
    cur = conn.cursor()

    # Tablas de usuario
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    tables = [r[0] for r in cur.fetchall()]

    lines = []
    lines.append("=" * 78)
    lines.append("EXTRACCION COMPLETA: sudeca_plan.db (Plan de Cuentas SUDECA Venezuela)")
    lines.append("Tablas encontradas: {} -> {}".format(len(tables), ", ".join(tables)))
    lines.append("=" * 78)

    for table in tables:
        # DDL de la tabla
        cur.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name=?", (table,))
        ddl = cur.fetchone()
        lines.append("")
        lines.append("#" * 78)
        lines.append("## TABLA: " + table)
        lines.append("#" * 78)
        if ddl and ddl[0]:
            lines.append(ddl[0])

        # Conteo de filas
        try:
            cur.execute('SELECT COUNT(*) FROM "{}"'.format(table))
            count = cur.fetchone()[0]
            lines.append("-- Filas: {}".format(count))
        except Exception as e:
            lines.append("-- Error contando filas: {}".format(e))
            continue

        # Volcado completo de datos
        cur.execute('SELECT * FROM "{}"'.format(table))
        col_names = [d[0] for d in cur.description] if cur.description else []
        lines.append("-- Columnas: " + " | ".join(col_names))
        lines.append("")
        rows = cur.fetchall()
        for i, row in enumerate(rows, 1):
            vals = []
            for v in row:
                if v is None:
                    vals.append("NULL")
                else:
                    vals.append(str(v))
            lines.append("[{}] ".format(i) + " || ".join(vals))

        lines.append("")

    conn.close()

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

    print("")
    print("OK - Extraccion guardada en:", OUT_PATH)
    print("Total lineas escritas: {:,}".format(len(lines)))
    print("Listo. Avisame cuando termine para leer el archivo.")

if __name__ == "__main__":
    main()