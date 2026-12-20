# SACCA — Fase 4: Retiros de haberes (parcial y total)

Retiro parcial sobre el disponible y liquidación total cruzando la deuda de
préstamos, sobre el ledger inmutable de las fases anteriores.

**Requisito:** Fase 3 verificada, commiteada y pusheada a GitHub, con el
árbol limpio en `main`. No aplicar esta fase sobre cambios sin commitear.

## Defaults aprobados (configurables por instalación)

En `ConfiguracionSistema` (migración + seed los dejan con estos valores):

| Parámetro | Campo | Default |
|---|---|---|
| Tope del retiro parcial | `retiro_parcial_tope_porcentaje` | 100 = disponible completo (80% de haberes − bloqueado) |
| Frecuencia entre parciales pagados | `retiro_frecuencia_meses` | 6 meses |
| Antigüedad mínima (parcial) | `retiro_antiguedad_meses` | 6 meses |

Orden de descuento por cubeta: **voluntario → socio → patronal**. Cada
cubeta genera su asiento en el ledger (`PARTIAL_WITHDRAWAL` /
`TOTAL_WITHDRAWAL` con `haberes_bucket`), así los saldos por tipo de la
ficha siempre cuadran con el ledger.

## Reglas implementadas

- **Parcial:** socio activo, antigüedad mínima, frecuencia, monto > 0 y
  monto ≤ máximo retirable (disponible con tope). Nunca toca la garantía
  bloqueada por préstamos. Estados: Pendiente → Aprobado/Rechazado
  (motivo obligatorio) → Pagado; cancelable pendiente o aprobado.
  Segregación al aprobar/rechazar: quien crea no aprueba, salvo
  `super_admin` con motivo registrado en auditoría.
- **Pago:** referencia única idempotente (repetir el mismo pago no
  duplica; misma referencia con otro monto u otro retiro = conflicto),
  método y referencia bancaria. Al pagar se **revalidan** disponible,
  frecuencia y deuda dentro de la transacción: si cambió desde la
  aprobación, no se paga y se muestra el motivo.
- **Total / liquidación:** haberes totales − deuda de préstamos activos
  (capital vigente + interés vencido) = neto. El interés futuro no se
  cobra: al cruzar, el préstamo se cancela y ese interés queda condonado
  (queda registrado en el detalle y en auditoría). Si la deuda supera los
  haberes, la liquidación **se bloquea** mostrando el saldo a cobrar;
  nunca se genera un neto negativo. Préstamos heredados/demo sin tabla en
  VES bloquean la liquidación con mensaje claro hasta regularizarlos.
  Al pagar: préstamos cruzados cancelados, bloqueado liberado, cubetas en
  cero y socio en estado **RETIRED**, sin borrar historial, todo atómico.
- **Reverso** de un retiro pagado, con motivo y segregación (quien pagó no
  reversa, salvo `super_admin` con motivo): restaura cubetas, préstamos
  cruzados (cuotas y bloqueado) y el estado ACTIVE del socio si fue total.
  Nada se edita ni se borra: todo son asientos de reverso enlazados.
- **Auditor:** solo lectura en todo (puede simular y ver; crear, aprobar,
  pagar o reversar devuelve 403).
- Todo queda en `AuditLog`: `WITHDRAWAL_CREATED/APPROVED/REJECTED/
  CANCELLED/PAID/REVERSED`.

Fuera de alcance: portal del socio, contabilidad/conciliación (siguiente
fase), dividendos.

## Aplicar la fase (PowerShell, un comando a la vez)

Con MySQL encendido en XAMPP y la Fase 3 commiteada/pusheada:

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
```

```powershell
git status --short --branch
```

Debe estar limpio en `main`. Descomprime `sacca-fase4.zip` sobre
`sacca-v2` (reemplaza/agrega archivos, no borra nada) y luego:

```powershell
npx prisma migrate deploy
```

```powershell
npx prisma generate
```

```powershell
npx prisma migrate status
```

Debe decir que no hay migraciones pendientes (8 migraciones en total).

```powershell
npm test
```

Deben pasar **113 tests** (95 anteriores + 18 de retiros).

```powershell
npm run typecheck
```

```powershell
npm run build
```

```powershell
npm run dev
```

## Prueba en vivo determinista

Entra como `admin@sacca.local`. Como hay un solo administrador, al aprobar
y reversar escribe un motivo (ej. `Prueba Fase 4`) para la excepción de
segregación de `super_admin`.

### A. Retiro parcial

1. Crea un socio nuevo de prueba con fecha de ingreso a la caja de hace
   más de 6 meses (ej. `2025-01-15`) y regístrale aportes: socio
   **6.000**, patronal **6.000**, voluntario **1.500** (total 13.500).
2. En **Retiros de Haberes → Nueva solicitud**, elige ese socio, tipo
   Parcial, monto `11000` y pulsa **Simular**: disponible **10.800** y
   error de monto superior al máximo retirable.
3. Cambia el monto a `5000`, simula: descuento voluntario 1.500 + socio
   3.500. Crea la solicitud, apruébala con motivo y registra el pago con
   referencia `RET-PRUEBA-001`, método Transferencia.
4. En la ficha del socio debe verse: voluntario **0**, socio **2.500**,
   patronal **6.000**, total **8.500**, disponible **6.800**.
5. Intenta crear otro retiro parcial de `1000`: debe bloquearlo por
   **frecuencia** (próximo permitido 6 meses después del pago).
6. Reversa el retiro pagado con motivo: estado **Reversado** y la ficha
   vuelve a total **13.500**, disponible **10.800** (un retiro reversado
   no cuenta para la frecuencia).

### B. Liquidación total con cruce de préstamo (20.000 − 5.000 = 15.000)

1. Crea otro socio de prueba, ingreso `2025-01-15`, salario mensual
   `100000`, y aportes: socio **8.000**, patronal **8.000**, voluntario
   **4.000** (total 20.000).
2. En **Préstamos**, créale una solicitud de **5.000** a 12 meses
   mensuales, apruébala con motivo y desembólsala hoy. En su ficha:
   bloqueado **5.000**.
3. En **Retiros → Nueva solicitud**, elige ese socio, tipo **Total** y
   simula: haberes **20.000**, deuda a cruzar **5.000** (capital; sin
   interés vencido porque se desembolsó hoy), neto **15.000**.
4. Crea la solicitud, apruébala con motivo y paga con referencia
   `LIQ-PRUEBA-001`. Debe verse: retiro **Pagado** por 15.000, préstamo
   **Pagado** en el detalle del cruce, y en la ficha del socio haberes
   **0**, bloqueado **0** y estado **RETIRED**.
5. Reversa la liquidación con motivo: el socio vuelve a **ACTIVE**,
   haberes **20.000**, bloqueado **5.000** y el préstamo vuelve a
   **Activo** con capital 5.000.

### C. Auditor

Entra como `auditor@sacca.local`: puede ver retiros y simular, pero al
intentar crear una solicitud debe recibir **403** (solo lectura).

## Commit y push

Si todo cuadra, en PowerShell, un comando a la vez:

```powershell
git add .
```

```powershell
git commit -m "Fase 4: retiros de haberes parcial y total"
```

```powershell
git push
```

Si algún paso da error, detente ahí y pega la salida exacta antes de
seguir.
