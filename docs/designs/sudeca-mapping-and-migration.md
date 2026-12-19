# SACCA: Mapeo SUDECA y Plan de Migración de Registros

*   **Author:** OpenCode Agent / User
*   **Status:** Draft
*   **Date:** 2026-11-26
*   **Fuentes de verdad normativas:**
    *   `docs/ilide.info-manual-compilado-sudeca-pr_d171f10e8546e6b55d8a309e6fc80a8e.pdf` (Manual compilado SUDECA)
    *   `docs/ilide.info-circulares-sudeca-venezuela-pr_220889c54b9edff052116d94f382239e.pdf` (Circulares SUDECA)
    *   `specs.md` (especificación de producto)

> **Nota:** los códigos de cuentas de este documento son una **propuesta preliminar** basada
> en el Plan Único de Cuentas (PUC) de Cajas de Ahorro. Deben **validarse contra los PDFs
> normativos** arriba citados antes de la puesta en producción (ver "Validación normativa").

---

## 1. Objetivo

1.  Mapear los movimientos que registra SACCA (`savings_ledger`, futuros préstamos) a las
    **cuentas contables del PUC de SUDECA**, de modo que los estados financieros generados
    por el sistema sean reportables ante el ente regulador.
2.  Definir un **plan de migración verificable** desde planillas de cálculo y registros en
    papel hacia la base de datos MySQL (`sacca`), con controles de conciliación y corte.

## 2. Alcance

*   **En alcance:** migración de saldos de socios, movimientos históricos y datos de
    cambio; mapping contable de los tipos de transacción existentes.
*   **Fuera de alcance (release 1):** migración de préstamos históricos (módulo diferido),
    contabilización automática de nómina y nómina de socios.

---

## 3. Mapeo al Plan Único de Cuentas (PUC) de SUDECA

### 3.1 Estructura de clases

| Clase | Denominación | Ejemplos relevantes a SACCA |
|-------|--------------|------------------------------|
| 1 | **Activos** | Efectivo en caja, depósitos bancarios, cartera de préstamos, bienes |
| 2 | **Pasivos** | Depósitos de ahorro de los socios, obligaciones con proveedores |
| 3 | **Patrimonio** | Fondo social / utilidades retenidas y distribuidas |
| 4 | **Ingresos** | Intereses cobrados, comisiones, otros ingresos financieros |
| 5 | **Gastos** | Nómina, alquileres, servicios públicos, mantenimiento |
| 7 | **Impuestos y tasas** | Impuestos sobre la renta, tasas e impuestos aplicables |

### 3.2 Mapeo de `SavingsLedger.transactionType` → cuentas (débito / crédito)

| `TransactionType` | Movimiento económico | Débito | Crédito |
|---|---|---|---|
| `MEMBER_CONTRIBUTION` | Aporte del socio en efectivo | 1.1.x Efectivo / caja | 2.1.x Depósitos de ahorro del socio |
| `EMPLOYER_CONTRIBUTION` | Aporte patronal recibido | 1.1.x Efectivo / caja | 2.1.x Depósitos de ahorro del socio |
| `VOLUNTARY_DEPOSIT` | Depósito voluntario | 1.1.x Efectivo / caja | 2.1.x Depósitos de ahorro del socio |
| `PARTIAL_WITHDRAWAL` | Retiro parcial | 2.1.x Depósitos de ahorro del socio | 1.1.x Efectivo / caja |
| `TOTAL_WITHDRAWAL` | Retiro total (baja del socio) | 2.1.x Depósitos de ahorro del socio | 1.1.x Efectivo / caja |
| `LOAN_GUARANTEE_LOCK` | Bloqueo de garantía por préstamo | 1.2.x Cartera de préstamos / garantías | 1.1.x (o cuenta de garantías) |
| `LOAN_GUARANTEE_RELEASE` | Liberación de garantía | Cuenta de garantías | 1.2.x Cartera de préstamos / garantías |
| `DIVIDEND_CREDIT` | Reparto de utilidades al socio | 3.x Utilidades a distribuir | 2.1.x Depósitos de ahorro del socio |

**Campos de soporte en `savings_ledger` para el reporte:**

*   `amountVes` → importe en moneda de registro (VES, `DECIMAL(18,4)`).
*   `exchangeRateApplied` / `amountUsdRef` → referencia BCV cuando aplique.
*   `referenceCode` → número de comprobante / planilla de origen (clave de auditoría de migración).
*   `transactionDate` → fecha de la operación (no la fecha de captura; `createdAt` conserva esta).

### 3.3 Estados financieros derivados

*   **Balance general:** saldos de `savings_accounts` agrupados por clase 1/2/3.
*   **Estado de resultados:** ingresos (clase 4) y gastos (clase 5) del período.
*   **Conciliación de depósitos:** Σ `savings_ledger` de la cuenta = saldos de `savings_accounts`.

---

## 4. Plan de migración de planillas y registros en papel

### Fase 0 — Inventario y congelamiento de fuentes

*   Listar todas las planillas (Excel/Google Sheets) y libros físicos en uso, con:
    responsable, última actualización, rango de fechas y formato de columnas.
*   **Congelar** la fuente: se toma una copia de solo lectura (hash SHA-256 por archivo)
    que sirve como línea base de conciliación.
*   Responsable: Bancos. Aprobación: Consejo.

### Fase 1 — Digitalización de doble captura (doble tecleo)

*   Captura A y captura B **independientes** por dos personas distintas.
*   Comparación automática fila a fila; discrepancias → revisión manual antes de aceptar.
*   Cada fila migrada conserva su `referenceCode` = código de fila original (trazabilidad).

### Fase 2 — Carga a staging (tabla de staging, no producción)

*   Cargar a tablas `migration_*` en MySQL con las mismas columnas que `savings_ledger`
    y `savings_accounts`.
*   **Validaciones automáticas de staging:**
    *   Montos `>= 0`, precisión exacta (sin float; `DECIMAL(18,4)`).
    *   Fechas dentro del rango declarado; sin fechas futuras.
    *   `memberId` resuelve a un `User` existente (socio real).
    *   Tipos de transacción ∈ enum `TransactionType`.
    *   Sin duplicados: (`accountId`, `transactionDate`, `amountVes`, `referenceCode`).

### Fase 3 — Conciliación (doble vía)

1.  **Conciliación por socio:** Σ movimientos de cada socio en staging == saldo reportado
    en la planilla original (tolerancia: 0).
2.  **Conciliación global:** Σ total de socios == total general del balance de la fundación
    a la fecha de corte.
3.  **Reporte de diferencias:** cualquier diferencia se documenta con causa raíz
    (error de planilla / error de captura / redondeo) antes de avanzar.

### Fase 4 — Aprobación y fecha de corte

*   Generar **reporte de migración** (CSV/PDF): totales, nº de socios, nº de movimientos,
  hash de la fuente, hash del lote de staging.
*   Aprobación formal del Consejo sobre el reporte.
*   Fijar **fecha de corte**: todo lo anterior es histórico migrado; lo posterior se
  captura en el sistema.

### Fase 5 — Cutover y verificación post-migración

*   Promover de `migration_*` → tablas definitivas en **una transacción**.
*   Verificación posterior inmediata:
    *   Recalcular saldos desde `savings_ledger` y comparar con `savings_accounts`.
    *   Repetir conciliación global (Fase 3.2) contra la línea base congelada.
    *   Registrar la verificación en `audit_log` (acción `MIGRATION_VERIFIED`).
*   **Rollback:** si la verificación falla, reversar la transacción y volver a Fase 3;
  nunca se corrige sobre datos ya promovidos.

### Controles generales

*   Todo proceso de migración genera registro en `audit_log` (`oldValues`/`newValues` con
  hashes), cumpliendo inmutabilidad del rastro de auditoría (Open Question 2 del diseño).
*   Los usuarios que ejecutan migración son roles `super_admin` (control de acceso).

---

## 5. Validación normativa (pendiente)

- [ ] Extraer del **Manual compilado SUDECA** los códigos exactos de las cuentas 1.x/2.x/3.x
      usadas en §3.2 y reemplazar los marcadores `1.1.x`, `2.1.x`, etc.
- [ ] Revisar **Circulares SUDECA** por cambios en tratamiento contable vigentes
      (Providencias/Circulares/Comunicados/Leyes) y actualizar la tabla.
- [ ] Confirmar formato de reportes periódicos exigidos (estados financieros, cartera)
      y agregarlos a la cola de generación de PDF.

## 6. Verificación técnica asociada

*   **Unit tests:** ya existentes en `lib/savings.test.ts` (10 tests) — ampliar con casos de
  conciliación (staging vs. saldos).
*   **Scripts:** `scripts/seed-scenario.js` deja de ser la única fuente de datos una vez
  migrado; agregar `scripts/verify-migration.js` que ejecute Fase 3 y Fase 5.
