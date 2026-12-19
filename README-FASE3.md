# SACCA Fase 3 — Préstamos

**Requisito:** aplica este ZIP solo después de verificar y commitear la Fase 2
(nómina CSV) en `main`, con el árbol limpio. Descomprime el ZIP sobre
`C:\Users\Edgar Rojas\dev\sacca-v2` reemplazando los archivos.

## Qué trae

Flujo completo y caminable de préstamos sobre el modelo moderno (legacy
intacto, sin `tenantId`):

1. **Solicitud** para un socio activo, eligiendo tipo de préstamo del
   catálogo, monto, plazo (cuotas) y frecuencia (mensual/quincenal), con
   simulación previa de cuota, disponible y capacidad.
2. **Reglas en servidor** (specs.md §5, configurables en
   `ConfiguracionSistema`):
   - Disponible = % de haberes − bloqueado. El % es el del tipo de préstamo
     sin superar el de configuración (default **80%**; ej. Libre Inversión
     50%). El **bloqueado** es el saldo de capital vigente de préstamos
     desembolsados, registrado en el ledger de haberes como
     `LOAN_GUARANTEE_LOCK` al desembolsar y `LOAN_GUARANTEE_RELEASE` por la
     porción de capital de cada pago.
   - **Antigüedad mínima** en la caja (default **6 meses** desde
     `membershipDate`). Excepción solo de `super_admin` con motivo, queda
     registrada en la solicitud y en auditoría.
   - **Capacidad de descuento**: cuotas vigentes (equivalente mensual) +
     cuota nueva (equivalente mensual) + aporte obligatorio mensual
     (default **10%** del salario) ≤ **40%** del salario mensual. Sin
     salario registrado la solicitud se bloquea con mensaje claro.
3. **Aprobación/rechazo con segregación**: quien crea la solicitud no la
   aprueba ni la rechaza, salvo `super_admin` con motivo (override en
   AuditLog, mismo criterio de fases anteriores). Al aprobar se revalidan
   disponible y capacidad. Rechazo exige motivo. También se puede cancelar
   una solicitud pendiente o aprobada.
4. **Desembolso idempotente**: genera la tabla de amortización **francesa**
   en VES (decimal exacto, redondeo a céntimos, última cuota ajustada para
   que el capital sume exacto), bloquea la garantía en el ledger y pasa el
   préstamo a **Activo**. Repetir el desembolso no duplica cuotas ni
   garantía. Estados: Pendiente → Aprobado/Rechazado → Activo → Pagado
   (más Cancelado).
5. **Pagos/abonos manuales** con referencia única idempotente, aplicados a
   la cuota más antigua primero (interés y luego capital), con saldo deudor
   actualizado y paso automático a Pagado al cancelar. **Reverso de pago**
   con motivo y segregación, sin borrar nada. Cuotas vencidas se marcan con
   días de mora (sin interés moratorio en esta fase).
6. **Abono por nómina**: el CSV de Fase 2 acepta la columna opcional
   `abono_prestamo`. La vista previa valida que el socio tenga préstamo
   activo con saldo y que el abono no supere el saldo deudor (si supera,
   bloquea con mensaje). Al confirmar, el abono se aplica al préstamo
   activo más antiguo dentro de la misma transacción atómica del lote, con
   referencia determinística `NOM-<periodo>-<cedula>-ABONO`. El total del
   lote incluye aportes + abonos. Reversar el lote también reversa los
   abonos y restaura saldos.
7. **UI**: menú **Préstamos** con listado y filtro por estado, nueva
   solicitud con simulación, detalle con tabla de cuotas, pagos y acciones
   según estado. En la ficha del socio: bloqueado, disponible y resumen de
   préstamos. El auditor es solo lectura en todo (puede simular y ver; no
   crear, aprobar, desembolsar, pagar ni reversar: 403).
8. **Seed demo** de préstamos actualizado: montos acordes a los haberes
   demo, cuotas en VES y bloqueo de garantía, idempotente. Si ya existen
   los préstamos demo viejos (montos millonarios sin tabla VES ni garantía)
   no crea otros encima; esos préstamos viejos no bloquean haberes ni
   admiten abonos, y se ven en el listado como referencia histórica.

Fuera de alcance: retiros de haberes, conciliación bancaria, portal del
socio, garantías documentales e interés moratorio.

## Aplicar (PowerShell)

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
git status --short --branch
```

Debe estar limpio en `main` con el commit de la Fase 2. Descomprime el ZIP
encima, con MySQL encendido en XAMPP (BD `sacca_audit`), y corre:

```powershell
npx prisma migrate deploy
npx prisma generate
npm test
npm run typecheck
npm run lint
npm run build
npm run dev
```

Esperado: migración `20261219194500_fase3_prestamos` aplicada, tests en
verde (95 en la copia de Muse), typecheck y build sin errores, lint con 0
errores (5 warnings viejos conocidos).

> Nota de verificación: en la copia de Muse la descarga de motores Prisma
> falló por red (ECONNRESET, igual que en Fases 0–2), así que migración,
> typecheck completo y build se verifican en tu PC con los comandos de
> arriba. Tests (95/95) y lint (0 errores) sí pasaron de este lado.

## Prueba en vivo con números exactos

Usa un socio nuevo de prueba para que los números sean exactos sin depender
de los demo ni de la nómina de la Fase 2.

### 1. Socio de prueba y haberes

En **Socios → Nuevo socio** crea:

- Nombre: `Prueba Fase 3`
- Cédula: `V-99999999`
- Correo: `prueba.fase3@sacca.local`
- Fecha de ingreso a la caja: `2020-01-01`
- Salario mensual: `15000`
- Estado: activo

En su ficha registra tres aportes (referencias únicas):

| Tipo | Monto | Referencia |
|---|---|---|
| Aporte del socio | 5000 | `F3-APORTE-SOCIO` |
| Aporte patronal | 7500 | `F3-APORTE-PATRONAL` |
| Aporte voluntario | 1000 | `F3-APORTE-VOLUNTARIO` |

Debe verse: haberes totales **13.500**, bloqueado **0**, disponible (80%)
**10.800**.

### 2. Solicitud inválida y válida

En **Préstamos → Nueva solicitud**, socio `Prueba Fase 3`, tipo
**Préstamo Ordinario (Garantía Haberes)**, 12 cuotas mensuales:

- Monto `12000` → **Simular**: no cumple; el error indica el máximo
  **Bs. 10.800** (80% de 13.500). No se crea nada.
- Monto `7000` → **Simular**: cumple. Cuota **Bs. 621,94**, descuento total
  mensual **Bs. 2.121,94** (cuota 621,94 + aporte obligatorio 1.500) contra
  límite de capacidad **Bs. 6.000** (40% de 15.000).

Pulsa **Crear solicitud**: nace **Pendiente**.

### 3. Aprobación y desembolso

En el detalle del préstamo pulsa **Aprobar**. Como creaste tú la solicitud
y eres `super_admin`, te pedirá un motivo (ej. `Prueba Fase 3, un solo
administrador`); queda como override en auditoría. Estado: **Aprobado**.

Pulsa **Desembolsar** con referencia `DES-F3-001`. Debe verse:

- Estado **Activo**, cuota **Bs. 621,94**, 12 cuotas en la tabla.
- Cuota 1: capital **551,94**, interés **70,00**, total **621,94**.
- Última cuota: total **621,98** (ajuste de céntimos; el capital suma
  exacto 7.000).
- Saldo capital **7.000**, interés pendiente **463,32**, saldo deudor total
  **7.463,32**.
- En la ficha del socio: bloqueado **7.000**, disponible **3.800**
  (10.800 − 7.000).

### 4. Pago manual idempotente

En el detalle, registra pago de **621,94** con referencia `F3-PAGO-001`:

- Cuota 1 queda **PAID** (1/12).
- Saldo capital **6.448,06**, saldo deudor total **6.841,38**.
- Ficha del socio: bloqueado **6.448,06**, disponible **4.351,94**.

Repite el mismo pago con la misma referencia y monto: responde que ya
estaba registrado y **ningún saldo cambia**.

### 5. Abono por nómina

En **Nómina de Aportes** sube `ejemplos\nomina-abono-ejemplo.csv` con un
período nuevo, por ejemplo `2027-01-Q1`, y total declarado `871.94`:

```csv
cedula,aporte_socio,aporte_patronal,aporte_voluntario,abono_prestamo
V-99999999,100.00,150.00,0.00,621.94
```

- Vista previa: aporte socio **100**, patronal **150**, abono préstamo
  **621,94**, total del lote **871,94**, sin errores.
- Confirma el lote y revisa el préstamo: cuota 2 **PAID** (2/12), saldo
  capital **5.890,60**, saldo deudor total **6.219,44**.
- Ficha del socio: haberes **13.750**, bloqueado **5.890,60**, disponible
  **5.109,40** (80% de 13.750 = 11.000 − 5.890,60).
- Re-subir el mismo archivo y período avisa duplicado y no cambia saldos.

### 6. Reverso del lote y del pago

Reversa el lote `2027-01-Q1` con motivo. Debe volver todo a como estaba
tras el paso 4: haberes **13.500**, bloqueado **6.448,06**, disponible
**4.351,94**, cuota 2 pendiente otra vez y el abono marcado reversado en el
detalle del préstamo.

Opcional: reversa también el pago manual `F3-PAGO-001` con motivo; el
préstamo vuelve a saldo capital **7.000** y bloqueado **7.000**.

### 7. Auditor solo lectura

Entra como `auditor@sacca.local`: puede ver préstamos, simular y ver la
ficha, pero crear solicitud, aprobar, desembolsar, registrar pago o
reversar responde **403**.

## Commit

Si todo cuadra, en PowerShell:

```powershell
git add .
git commit -m "Fase 3: prestamos con aprobacion, desembolso, cuotas y abono por nomina"
git log -1 --oneline
git status --short --branch
```

Verifica antes que no entren `.env`, `node_modules` ni `.next`.
