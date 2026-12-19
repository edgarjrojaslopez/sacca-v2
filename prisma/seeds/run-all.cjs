// SEED OFICIAL de SACCA (Fase 0): solo catálogos y configuración de la
// instalación. Seguro de correr dos veces (idempotente) y apto para una
// caja real. Los datos demo NO van aquí: ver run-demo.cjs (opt-in).
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const projectRoot = path.join(__dirname, '..', '..');
const seedFiles = [
  '01-cuentas.cjs',
  '02-configuracion.cjs',
  '03-catalogos-capres.cjs',
  '04-tipos-prestamo.cjs',
  '05-usuarios-roles.cjs',
];

console.log('🌱 Seed oficial SACCA (catálogos + configuración)...\n');
for (const file of seedFiles) {
  const filePath = path.join(__dirname, file);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ No existe: ${file}`);
    process.exit(1);
  }
  console.log(`\n▶️  ${file}`);
  try {
    execSync(`node "${filePath}"`, { stdio: 'inherit', cwd: projectRoot, env: process.env });
  } catch {
    console.error(`❌ ${file} FALLÓ. Revisa el error arriba; no sigas con los demás.`);
    process.exit(1);
  }
}
console.log('\n✅ Seed oficial completado.');
