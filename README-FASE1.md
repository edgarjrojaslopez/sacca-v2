# SACCA — Fase 1: socios + aportes/haberes con ledger inmutable

Modelo: **una instalación y una base de datos por cliente** (sin tenantId).
Se construyó sobre el modelo moderno (`User` como socio con
`internalRole='member'`, `SavingsAccount`, `SavingsLedger`). Las tablas
legacy (`Socio/Aporte/Prestamo`) **no se tocaron**: quedan para un futuro
importador por cliente si alguna caja trae datos reales.

## Qué trae

- **Socios**: listado con búsqueda y filtro por estado, alta, edición y
  ficha (cédula única, empleador, cargo, fechas, estado, beneficiarios).
  Un socio no se borra: se cambia su estado.
- **Aportes**: socio, patronal y voluntario entran a un **ledger
  inmutable**. No hay editar ni borrar movimientos; un error se corrige
  con un **reverso enlazado** con motivo obligatorio.
- **Idempotencia**: la referencia es única por cuenta de haberes. Repetir
  el mismo registro no duplica; misma referencia con otro monto/tipo da 409.
- **Saldos**: siempre derivados del ledger en decimal, separados por tipo,
  con disponible = 80% de (socio+patronal+voluntario) − bloqueado.
  `SavingsAccount` es solo un resumen recalculado en la misma transacción.
- **Permisos**: auditor solo lectura. Quien registró un aporte no puede
  reversarlo, salvo `super_admin` con motivo (queda marcado
  `segregationOverride` en AuditLog). Alta/edición de socio, aporte y
  reverso quedan en `AuditLog`.
- **Estado de cuenta** por período en la ficha, descargable en CSV
  (saldo inicial + movimientos + saldo final).

## Pasos en PowerShell

Todos dentro de `C:\Users\Edgar Rojas\dev\sacca-v2`, con MySQL de XAMPP
encendido. No pegues contraseñas ni tu `.env` en el chat.

### 1. Respaldo y estado limpio

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
git status --short --branch
```

Éxito: `## main` sin archivos pendientes (tu commit de Fase 0).

### 2. Aplicar el ZIP

Descomprime `sacca-fase1.zip` **sobre** `sacca-v2`, aceptando reemplazar.
No toca tu `.env` ni tu base de datos.

### 3. Migración (sobre la BD de prueba `sacca_audit`)

```powershell
npx prisma migrate deploy
npx prisma generate
```

Éxito: aplica `20261219190000_fase1_socios_haberes` sin perder los datos
de la Fase 0 (las 1.205 cuentas y los usuarios admin/auditor siguen ahí).

### 4. Seed demo opcional (solo base de prueba)

```powershell
$env:SACCA_SEED_DEMO = "1"
npm run db:seed:demo
```

Crea 3 socios demo con aportes de los 3 tipos. Es idempotente: correrlo
de nuevo no duplica. Sin esta variable, el seed demo se bloquea.

### 5. Verificación automática

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Éxito: **60 tests** pasando, typecheck sin errores, lint 0 errores
(5 advertencias viejas conocidas) y build completo.

### 6. Prueba en vivo

```powershell
npm run dev
```

Abre `http://localhost:3000`, entra como **admin@sacca.local** y ve a
**Socios** en el menú:

1. Crea un socio nuevo (cédula, nombre, correo). Debe aparecer en el
   listado con haberes en cero.
2. En su ficha registra 3 aportes: socio Bs. 1.000, patronal Bs. 1.500,
   voluntario Bs. 500, cada uno con referencia distinta
   (ej. `NOM-001`, `PAT-001`, `VOL-001`).
   Éxito: cubetas 1.000 / 1.500 / 500, total **Bs. 3.000**,
   disponible **Bs. 2.400** (80%).
3. Repite el aporte del socio con la **misma referencia** `NOM-001` y el
   mismo monto. Éxito: mensaje «Referencia ya registrada; no se duplicó»
   y el saldo no cambia.
4. Reversa el aporte voluntario con motivo y referencia `REV-VOL-001`.
   Éxito: quedan visibles el aporte y su reverso, el voluntario baja a 0
   y el total queda en **Bs. 2.500**.
5. Descarga el **estado de cuenta CSV** del mes: saldo inicial +
   movimientos = saldo final Bs. 2.500.
6. Cierra sesión, entra como **auditor@sacca.local**: puede ver socios y
   movimientos, pero crear un socio o registrar un aporte debe ser
   rechazado (**403 Forbidden**).

### 7. Commit de la Fase 1

Solo si todo lo anterior pasó, en una ventana nueva de PowerShell:

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
git add .
git diff --cached --name-only | Select-String '\.env|node_modules|^\.next/'
```

Solo debe salir `.env.example` si aparece algo. Si está limpio:

```powershell
git commit -m "Fase 1: socios y haberes con ledger inmutable"
git log -1 --oneline
git status --short --branch
```

## Qué NO se verificó de nuestro lado

En el entorno donde se preparó esta fase, la descarga de motores de
Prisma falló por red (ECONNRESET), igual que en la Fase 0. Por eso **no**
se pudieron correr `prisma generate/migrate`, el typecheck completo
(falla solo por tipos Prisma sin generar, también en archivos viejos) ni
el build. Sí se verificó: **60/60 tests** (11 nuevos de socios/haberes),
lint 0 errores y sintaxis del seed demo. Los pasos 3, 5 y 6 en tu PC son
la verificación definitiva: si algo falla, pégame el comando y el texto
exacto del error (sin contraseñas).

## Fuera de alcance

Nómina/Excel, retiros, préstamos, conciliación bancaria, estados
financieros/SIGECAF y portal del socio: fases siguientes sobre este núcleo.
