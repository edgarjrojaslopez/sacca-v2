# SACCA Fase 0 - Limpieza segura.
# MUEVE (no borra) la basura conocida y los scripts alternativos peligrosos
# a una carpeta _archivo_fase0 FUERA del repositorio, conservando la ruta
# relativa de cada archivo. Lista todo antes de mover.
#
# Uso en PowerShell, dentro de la carpeta del proyecto:
#   .\scripts\limpieza-fase0.ps1 -WhatIf   # solo muestra qué movería
#   .\scripts\limpieza-fase0.ps1           # pide confirmación y mueve
param(
    [switch]$WhatIf,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Get-Location).Path
if (-not (Test-Path (Join-Path $projectRoot 'package.json'))) {
    Write-Host 'ERROR: ejecuta este script dentro de la carpeta del proyecto SACCA.' -ForegroundColor Red
    exit 1
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$archiveRoot = Join-Path (Split-Path $projectRoot -Parent) "_archivo_fase0\$stamp"

# Patrones relativos al proyecto. NO incluye specs.md, docs utiles ni el
# CSV canonico docs\cuentas_principales.csv.
$patterns = @(
    '{',
    "l.trim().startsWith('{",
    'lib\auth copy.ts',
    '.eslintrc.json',
    'log.txt',
    'errores_migracion.txt',
    '.claude',
    'docs\sudeca_plan.db',
    'docs\*.pdf',
    'cuentas.json',
    'prisma\cuentas.json',
    'fix_seed.js',
    'seed-direct.js',
    'seed-final.cjs',
    'seed-from-json.cjs',
    'prisma\seed.ts.backup',
    'prisma\seeds\07-prestamos-prueba - copia.cjs',
    'prisma\fix-*.js',
    'prisma\fix-*.ts',
    'prisma\reseed-*.js',
    'prisma\clean-and-reseed.js',
    'prisma\check-*.ts',
    'prisma\verify-*.ts',
    'prisma\verify-*.js',
    'prisma\verify-*.cjs',
    'prisma\verify-*.sql',
    'prisma\find-malformed.ts',
    'prisma\count-accounts.ts',
    'prisma\list-users.cjs',
    'prisma\analiza-csv.cjs',
    'prisma\temp-check.ts',
    'prisma\test-count.js',
    'prisma\seed.ts',
    'prisma\seed-*.ts',
    'prisma\seed-*.js',
    'prisma\seed-*.cjs',
    'prisma\seed-*.mjs',
    'scripts\seed-*.js',
    'scripts\check-*.ts',
    'scripts\verify-*.ts',
    'scripts\list-*.js'
)

$found = @()
foreach ($pattern in $patterns) {
    $full = Join-Path $projectRoot $pattern
    $items = Get-ChildItem -Path $full -Force -ErrorAction SilentlyContinue
    foreach ($item in $items) { $found += $item }
}
$found = $found | Sort-Object FullName -Unique

if ($found.Count -eq 0) {
    Write-Host 'No se encontro basura conocida. Nada que mover.'
    exit 0
}

Write-Host "Se moverian $($found.Count) elemento(s) a: $archiveRoot"
foreach ($item in $found) {
    $relative = $item.FullName.Substring($projectRoot.Length).TrimStart('\')
    Write-Host "  - $relative"
}

if ($WhatIf) {
    Write-Host 'Modo -WhatIf: no se movio nada.'
    exit 0
}

if (-not $Force) {
    $answer = Read-Host 'Escribe MOVER para confirmar (cualquier otra cosa cancela)'
    if ($answer -ne 'MOVER') {
        Write-Host 'Cancelado. No se movio nada.'
        exit 0
    }
}

foreach ($item in $found) {
    $relative = $item.FullName.Substring($projectRoot.Length).TrimStart('\')
    $destination = Join-Path $archiveRoot $relative
    $destinationDir = Split-Path $destination -Parent
    New-Item -ItemType Directory -Force -Path $destinationDir | Out-Null
    Move-Item -LiteralPath $item.FullName -Destination $destination
    Write-Host "Movido: $relative"
}

Write-Host "Listo. Archivo de respaldo en: $archiveRoot"
Write-Host 'Nada fue borrado; puedes recuperar cualquier archivo desde esa carpeta.'
