// Seed DEMO (opt-in explícito): socios, préstamos, proveedores y
// comprobantes de prueba. NUNCA correr en la base de una caja real.
// Requiere SACCA_SEED_DEMO=1 en el entorno. Idempotente por guardas de
// existencia en cada archivo demo.
const { execSync } = require('child_process');
const path = require('path');

if (process.env.SACCA_SEED_DEMO !== '1') {
  console.error('⛔ Seed demo bloqueado. Define SACCA_SEED_DEMO=1 solo en una base de prueba.');
  process.exit(1);
}
if (process.env.NODE_ENV === 'production') {
  console.error('⛔ Seed demo prohibido con NODE_ENV=production.');
  process.exit(1);
}

const projectRoot = path.join(__dirname, '..', '..');
for (const file of ['06-socios-prueba.cjs', '07-prestamos-prueba.cjs', '08-proveedores-facturas.cjs', '09-comprobantes.cjs']) {
  console.log(`\n▶️  ${file} (demo)`);
  execSync(`node "${path.join(__dirname, file)}"`, { stdio: 'inherit', cwd: projectRoot, env: process.env });
}
console.log('\n✅ Seed demo completado.');
