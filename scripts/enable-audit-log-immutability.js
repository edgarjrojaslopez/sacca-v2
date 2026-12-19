const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const sql = fs.readFileSync(
    require('path').join(__dirname, 'protect-audit-log.sql'),
    'utf8',
  );

  // Dividir el script en sentencias individuales (los triggers usan DELIMITER,
  // así que ejecutamos cada bloque CREATE TRIGGER por separado).
  const statements = sql
    .split('//')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('DELIMITER') && !s.startsWith('DROP TRIGGER'));

  // Ejecutar DROP TRIGGER por separado
  const dropStatements = sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.startsWith('DROP TRIGGER'));

  for (const stmt of dropStatements) {
    try {
      await prisma.$executeRawUnsafe(stmt);
      console.log('DROP ejecutado:', stmt);
    } catch (e) {
      // Ignorar si el trigger no existe aún
      console.log('DROP omitido (puede no existir):', stmt);
    }
  }

  for (const stmt of statements) {
    try {
      await prisma.$executeRawUnsafe(stmt);
      console.log('Trigger creado:', stmt.substring(0, 60).replace(/\n/g, ' ') + '...');
    } catch (e) {
      console.error('Error creando trigger:', e.message);
      console.error('Sentencia:', stmt.substring(0, 100));
    }
  }

  console.log('\nProtección de audit_log aplicada. Verificando...');

  const triggers = await prisma.$queryRawUnsafe(
    `SELECT TRIGGER_NAME, EVENT_MANIPULATION, ACTION_TIMING
     FROM information_schema.TRIGGERS
     WHERE TRIGGER_SCHEMA = DATABASE()
       AND TRIGGER_NAME LIKE 'trg_auditlog_%'`,
  );
  console.log('Triggers activos:', JSON.stringify(triggers, null, 2));
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
