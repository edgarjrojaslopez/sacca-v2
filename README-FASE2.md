# SACCA — Fase 2: carga de nómina de aportes en lote (CSV)

> ⚠️ **NO APLICAR hasta cerrar la Fase 1**: la Fase 1 (socios + haberes)
> debe estar verificada en tu PC y con su commit hecho en `main`
> (`git status` limpio). Este ZIP se construyó sobre la Fase 1.

Modelo: una instalación y una base de datos por cliente, sin `tenantId`.
La nómina acredita sobre el ledger inmutable de la Fase 1. Sin Excel
`.xlsx` todavía, sin abono a préstamos y sin tocar las tablas legacy.

Todos los comandos son para **PowerShell** en Windows, dentro de
`C:\Users\Edgar Rojas\dev\sacca-v2`. No pegues contraseñas ni tu `.env`
en el chat.

## Qué trae esta fase

1. **Vista previa sin escribir**: subes el CSV con período (ej.
   `2026-12-Q1`), fecha de acreditación, referencia del patrono y total
   declarado opcional. Valida cédulas no encontradas, duplicadas en el
   archivo, montos negativos/cero/formato inválido, socios
   retirados/suspendidos y totales de control por tipo. Si el total
   declarado no cuadra con la suma del archivo, **bloquea** la
   confirmación. La previa es efímera: no guarda nada.
2. **Confirmación atómica (todo o nada)**: revalida todo en el servidor
   y acredita cada aporte en el ledger en una sola transacción. Si una
   fila falla, no entra ninguna. Referencias determinísticas
   `NOM-<periodo>-<cedulaSinGuion>-SOCIO/PATRONAL/VOLUNTARIO`: re-subir
   el mismo lote no duplica, y la misma referencia con otro monto da
   conflicto claro. Montos en cero no generan movimiento.
3. **Registro del lote**: período, fecha, referencia del patrono, hash
   SHA-256 del archivo, totales por tipo, estado
   (confirmado/reversado) y quién confirmó/reversó. Mismo archivo y
   período avisa duplicado antes de acreditar.
4. **Reverso completo del lote** con motivo obligatorio: genera el
   reverso enlazado de cada movimiento. Quien confirmó no reversa,
   salvo `super_admin` con motivo marcado en auditoría. El auditor es
   solo lectura: ve lotes y totales, no sube, confirma ni reversa.
5. Todo queda en `AuditLog` (`PAYROLL_BATCH_CONFIRMED/REVERSED`).

### Formato del CSV

```csv
cedula,aporte_socio,aporte_patronal,aporte_voluntario
V-12345678,1000.00,1500.00,500.00
V-23456789,800.00,1200.00,0.00
```

- `aporte_voluntario` es opcional; si la columna no viene, vale cero.
- Separador coma, punto y coma o tabulador (se detecta solo).
- Montos: `1000.50`, `1000,50`, `1.000,50`, `1,000.50` y `1.000`
  (miles) se aceptan. Ojo: `1.000` se interpreta como mil, no como 1.
- Cédula: `V-12345678`, `V12345678` o `12345678` se normalizan igual.
- Montos en bolívares, decimal exacto, nunca flotante.
- Archivo de ejemplo en `ejemplos/nomina-ejemplo.csv`, con las cédulas
  de los 3 socios demo de la Fase 1. Si no cargaste el seed demo,
  ajusta las cédulas a socios reales activos de tu base de prueba.

## 1. Requisito previo

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
git status --short --branch
git log -1 --oneline
```

Éxito: `main` limpio y el último commit es el de la Fase 1. Si no,
detente y cierra primero la Fase 1.

## 2. Aplicar el ZIP y migrar

Descomprime `sacca-fase2.zip` **sobre** `sacca-v2`, aceptando reemplazar.
No toca tu `.env`, tu base de datos ni `node_modules`. Con MySQL de
XAMPP encendido y tu `.env` apuntando a `sacca_audit`:

```powershell
npx prisma migrate deploy
npx prisma generate
```

Éxito: aplica la migración `20261219193000_fase2_nomina` (tabla
`payroll_batches` + columna `payroll_batch_id` en el ledger).

## 3. Verificar calidad

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Éxito: **74 pruebas** pasando, typecheck y build sin errores, lint con
0 errores (las 5 advertencias viejas conocidas pueden seguir).

## 4. Prueba en vivo (números exactos)

Si no tienes los socios demo, cárgalos solo en la base de prueba:

```powershell
$env:SACCA_SEED_DEMO = "1"
npm run db:seed:demo
```

Levanta la app y entra como administrador:

```powershell
npm run dev
```

En `http://localhost:3000` → menú **Nómina de Aportes**:

1. **Previa con error**: haz una copia del ejemplo, cambia una cédula a
   `V-99999999` y duplica otra fila. La previa debe marcar la cédula no
   encontrada y la duplicada, y el botón Confirmar debe quedar
   deshabilitado. Nada se acreditó.
2. **Total declarado bloquea**: sube `ejemplos/nomina-ejemplo.csv` con
   período `2026-12-Q1`, referencia `NOMINA-DIC-Q1` y total declarado
   `6499.00`. Debe mostrar la diferencia y bloquear la confirmación.
3. **Lote válido**: mismo archivo y período, total declarado `6500.00`.
   La previa debe mostrar socio **2.400**, patronal **3.600**,
   voluntario **500**, total **6.500**. Confirma: debe decir lote
   confirmado con **7 movimientos** (los ceros no generan movimiento).
   En la ficha de Juan Pérez (V-12345678) los haberes suben
   1.000 / 1.500 / 500 exactos.
4. **Re-subida sin duplicar**: sube el mismo archivo y período otra vez.
   Debe avisar que ya fue confirmado y ningún saldo cambia.
5. **Reverso del lote**: en el detalle del lote escribe un motivo y
   reversa. Los saldos de los 3 socios vuelven a como estaban antes
   del lote y quedan visibles movimientos y reversos.
6. **Auditor**: entra como auditor, intenta subir/confirmar/reversar:
   debe responder **403 Forbidden**. Sí puede ver la lista de lotes.

## 5. Commit de la Fase 2

Solo si todo lo anterior pasó:

```powershell
git add .
git diff --cached --name-only | Select-String '\.env|node_modules|^\.next/'
```

Solo debe salir `.env.example` si aparece algo. Luego:

```powershell
git commit -m "Fase 2: nomina de aportes en lote CSV"
git log -1 --oneline
git status --short --branch
```

Éxito: commit en `main` y árbol limpio.

## Qué NO se verificó de nuestro lado

En el entorno donde se preparó esta fase, la descarga de motores de
Prisma falló por red (ECONNRESET), igual que en las fases anteriores:
no se pudieron correr `prisma validate/generate/migrate`, el typecheck
completo (falla solo por tipos Prisma sin generar, también en archivos
preexistentes) ni el build. Sí se verificó: **74/74 tests** (14 nuevos
de nómina: parseo CSV con separadores/decimales, duplicadas, inválidos,
totales de control, referencias determinísticas, previa con cédula no
encontrada/retirado/total declarado, idempotencia/conflicto y
segregación de reverso) y lint con 0 errores. La migración y la prueba
en vivo en tu PC son la verificación definitiva: si algo falla, pégame
el comando y el error exacto (sin contraseñas).
