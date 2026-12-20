// Repara la migración Fase 1 que quedó aplicada a medias en sacca_audit:
// crea solo lo que falta (índice de fecha + FKs), sin tocar datos.
// Idempotente: se puede correr más de una vez.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function exists(sql) {
  const rows = await prisma.$queryRawUnsafe(sql);
  return rows.length > 0;
}

async function main() {
  // Huérfanos que impedirían las FKs: reportar y abortar sin tocar nada.
  const checks = [
    ['SavingsAccount sin socio', 'SELECT COUNT(*) AS n FROM SavingsAccount a LEFT JOIN User u ON u.id = a.memberId WHERE u.id IS NULL'],
    ['SavingsLedger sin cuenta', 'SELECT COUNT(*) AS n FROM SavingsLedger l LEFT JOIN SavingsAccount a ON a.id = l.accountId WHERE a.id IS NULL'],
    ['SavingsLedger created_by_id inválido', 'SELECT COUNT(*) AS n FROM SavingsLedger l LEFT JOIN User u ON u.id = l.created_by_id WHERE l.created_by_id IS NOT NULL AND u.id IS NULL'],
    ['SavingsLedger reversal_of_id inválido', 'SELECT COUNT(*) AS n FROM SavingsLedger l LEFT JOIN SavingsLedger o ON o.id = l.reversal_of_id WHERE l.reversal_of_id IS NOT NULL AND o.id IS NULL'],
  ];
  let orphans = 0;
  for (const [label, sql] of checks) {
    const rows = await prisma.$queryRawUnsafe(sql);
    const n = Number(rows[0].n);
    console.log(`${label}: ${n}`);
    orphans += n;
  }
  if (orphans > 0) {
    console.error('Hay huérfanos; no se creó nada. Reporta esta salida.');
    process.exit(1);
  }

  if (!(await exists("SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='SavingsLedger' AND INDEX_NAME='idx_ledger_account_date'"))) {
    await prisma.$executeRawUnsafe('CREATE INDEX `idx_ledger_account_date` ON `SavingsLedger`(`accountId`, `transaction_date`)');
    console.log('Creado índice idx_ledger_account_date');
  } else console.log('Índice idx_ledger_account_date ya existe');

  const fks = [
    ['SavingsAccount_memberId_fkey', 'ALTER TABLE `SavingsAccount` ADD CONSTRAINT `SavingsAccount_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE'],
    ['SavingsLedger_accountId_fkey', 'ALTER TABLE `SavingsLedger` ADD CONSTRAINT `SavingsLedger_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `SavingsAccount`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE'],
    ['SavingsLedger_created_by_id_fkey', 'ALTER TABLE `SavingsLedger` ADD CONSTRAINT `SavingsLedger_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE'],
    ['SavingsLedger_reversal_of_id_fkey', 'ALTER TABLE `SavingsLedger` ADD CONSTRAINT `SavingsLedger_reversal_of_id_fkey` FOREIGN KEY (`reversal_of_id`) REFERENCES `SavingsLedger`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE'],
  ];
  for (const [name, sql] of fks) {
    if (!(await exists(`SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA=DATABASE() AND CONSTRAINT_NAME='${name}'`))) {
      await prisma.$executeRawUnsafe(sql);
      console.log(`Creada FK ${name}`);
    } else console.log(`FK ${name} ya existe`);
  }

  console.log('Reparación Fase 1 completa.');
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
