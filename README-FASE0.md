# SACCA — Fase 0: base segura, reproducible y versionada

Modelo decidido: **una instalación y una base de datos por cliente** (cada caja
tiene su SACCA separado). Esta fase no añade módulos nuevos; sanea la base:
contraseñas bcrypt, auditor de solo lectura, dashboard sin cifras inventadas,
seed oficial idempotente, dinero decimal en los cálculos críticos, limpieza
segura y repositorio listo para el primer commit.

Todos los comandos son para **PowerShell** en Windows, dentro de
`C:\Users\Edgar Rojas\dev\sacca-v2`, salvo que se indique otra carpeta.
No pegues contraseñas ni el contenido de tu `.env` en el chat.

## 1. Respaldo previo (obligatorio)

```powershell
cd "C:\Users\Edgar Rojas\dev"
Copy-Item ".\sacca-v2" ".\sacca-v2-respaldo-antes-fase0" -Recurse
```

Éxito: existe la carpeta `sacca-v2-respaldo-antes-fase0`. Si ya existe, usa
otro nombre con la hora; no sobrescribas un respaldo anterior.

## 2. Aplicar el ZIP

Descomprime `sacca-fase0.zip` **sobre** la carpeta `sacca-v2`, aceptando
reemplazar los archivos existentes. El ZIP solo trae archivos nuevos o
modificados; no toca tu `.env`, tu base de datos ni `node_modules`.

## 3. Limpieza segura (mueve, no borra)

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
.\scripts\limpieza-fase0.ps1 -WhatIf
```

Revisa la lista. Si estás de acuerdo:

```powershell
.\scripts\limpieza-fase0.ps1
```

Escribe `MOVER` cuando lo pida. La basura conocida (archivos `{`, copias,
logs, PDF pesados, base SQLite, `cuentas.json` duplicado y los scripts
`fix-*`/`seed-*` alternativos) queda en `..\_archivo_fase0\<fecha-hora>\`,
fuera del repositorio y recuperable. No se mueven `specs.md`, la documentación
útil ni `docs\cuentas_principales.csv`.

Si PowerShell bloquea el script por política de ejecución, corre solo en esa
ventana: `Set-ExecutionPolicy -Scope Process Bypass` y repite el comando.

## 4. Base de datos de prueba separada

Enciende MySQL en XAMPP. Crea una base **nueva** de prueba (no uses la actual):

```powershell
& "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS sacca_audit CHARACTER SET utf8mb4;"
```

Si tu MySQL tiene contraseña de root, añade `-p` y escríbela cuando la pida
(no la pegues en el chat).

## 5. Configurar `.env` local

Copia `.env.example` como `.env` y edítalo con el Bloc de notas o tu editor.
Debe apuntar a la base de prueba, por ejemplo la línea `DATABASE_URL` con
`sacca_audit`, y `NEXTAUTH_SECRET` con un secreto aleatorio largo inventado
por ti. El `.env` nunca se sube al repositorio (ya está en `.gitignore`).

## 6. Instalar, migrar y sembrar (dos veces)

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
npm install
npx prisma validate
npx prisma migrate deploy
```

Define el administrador inicial **solo en tu sesión** de PowerShell (elige tú
la contraseña, mínimo 12 caracteres; no la compartas):

```powershell
$env:SACCA_ADMIN_EMAIL = "admin@sacca.local"
$env:SACCA_ADMIN_PASSWORD = "TU-CLAVE-LARGA-AQUI"
$env:SACCA_AUDITOR_EMAIL = "auditor@sacca.local"
$env:SACCA_AUDITOR_PASSWORD = "OTRA-CLAVE-LARGA-AQUI"
npm run db:seed
npm run db:seed
```

El seed oficial solo carga catálogos y configuración (plan de cuentas SUDECA,
configuración, catálogos, tipos de préstamo y los usuarios de arriba).
Correrlo dos veces **no debe duplicar nada**: la segunda corrida debe reportar
las mismas **1.205 cuentas, 7 raíces y 0 huérfanas**.

Los datos demo quedaron fuera del camino oficial. Solo en una base de prueba
y si los quieres: `$env:SACCA_SEED_DEMO = "1"; npm run db:seed:demo`.

## 7. Verificar calidad

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm run dev
```

Abre `http://localhost:3000` e inicia sesión con el administrador que creaste.

## 8. Qué debes ver para declarar éxito

1. El seed (ambas veces) termina con: `Cuentas canónicas en BD: 1205`,
   `Raíces: 7`, `Huérfanas: 0` y `Seed oficial completado`.
2. `npm test` pasa completo (49 pruebas).
3. `npm run typecheck` y `npm run build` terminan sin errores; `npm run lint`
   puede mostrar advertencias viejas de hooks, pero **0 errores**.
4. El dashboard, con la base de prueba recién sembrada, muestra **ceros** y el
   aviso "Instalación sin datos todavía". Ninguna cifra de ejemplo.
5. Inicias sesión como administrador y navegas el panel interno.
6. Cierras sesión, entras como **auditor** y compruebas que puede consultar,
   pero cualquier intento de crear/editar/borrar responde **403 Forbidden**
   (por ejemplo, crear un banco o un comprobante).
7. Si tenías un usuario viejo con contraseña anterior, puede iniciar sesión
   una vez y su clave queda migrada a bcrypt automáticamente.

## 9. Primer commit (solo después de verificar lo anterior)

```powershell
cd "C:\Users\Edgar Rojas\dev\sacca-v2"
git branch -M main
git status --short
git add .
git status --short
git diff --cached --stat
git diff --cached --name-only | Select-String '(^|/)\.env$|node_modules|/\.next/|\.db$|\.pdf$'
```

La última línea **no debe mostrar resultados**. Si aparece `.env`,
`node_modules`, `.next`, una base `.db` o un PDF, **no hagas commit**: avísame
con la salida. Si está limpio:

```powershell
git commit -m "chore: Fase 0 - base segura, reproducible y versionada"
git log -1 --oneline
git status --short --branch
```

Éxito: un commit en `main` y árbol limpio (salvo archivos ignorados).

## Qué cambió en esta fase

- **Contraseñas:** bcrypt para claves nuevas; migración transparente al
  iniciar sesión para hashes heredados SHA-256; usuarios inactivos no entran.
  Sin credenciales demo hardcodeadas en el camino oficial: el administrador
  (y auditor opcional) se crean desde variables de entorno.
- **RBAC:** el rol `auditor` es de solo lectura en toda la API (helper central
  `authorizeInternal`/`canWriteInternal` en `lib/rbac.ts`); todas las rutas
  mutantes quedaron revisadas. El GET de tasa BCV ya no escribe en BD cuando
  lo llama un auditor.
- **Dashboard:** solo datos reales; ceros y aviso honesto sin datos o con
  error de base de datos. Fuera las cifras inventadas y la tasa de ejemplo.
- **Seed oficial idempotente:** `npm run db:seed` carga el plan de cuentas
  desde `docs/cuentas_principales.csv` con todos los campos SUDECA
  (`codContable`, `codPrimerAuxiliar`, `codContableAuxiliar`), valida
  duplicados/huérfanos antes de escribir y verifica 1.205/7/0 al final.
  Demo opt-in con `SACCA_SEED_DEMO=1` y guardas anti-duplicado.
- **Dinero decimal:** helpers en `lib/money.ts` (decimal.js); balance de
  comprobantes al contabilizar, dashboard, haberes y conciliación calculan
  en decimal. Quedan conversiones a `Number` solo de presentación en algunas
  pantallas y respuestas JSON (pendiente documentado, no afecta saldos).
- **Versiones:** ESLint 9 + `eslint-config-next` 15 con `eslint.config.mjs`
  (fuera `next lint`), scripts `typecheck`, `db:migrate`, `db:seed`,
  `db:seed:demo`. No se tocó el esquema Prisma ni el modelo legacy.

## Qué NO se verificó de nuestro lado

En el entorno donde se preparó esta fase, la descarga de los motores de
Prisma falló por red (ECONNRESET), así que **no** se pudieron correr
`prisma validate/generate/migrate`, el seed contra MySQL, ni el build
completo (falla solo porque el cliente Prisma no estaba generado). Sí se
verificó: instalación de dependencias, **49/49 tests**, lint con 0 errores,
typecheck sin errores propios (solo faltaban los tipos generados de Prisma),
la lógica pura del plan de cuentas contra el CSV real (1.205 cuentas, 7
raíces, 0 huérfanos) y la sintaxis de todos los seeds. Por eso los pasos 6–8
en tu PC son la verificación definitiva: si algo falla, pégame el comando y
el texto exacto del error (sin contraseñas) y lo corregimos.
