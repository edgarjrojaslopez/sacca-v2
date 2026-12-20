const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('== _prisma_migrations ==');
  const migs = await prisma.$queryRawUnsafe(
    'SELECT migration_name, started_at, finished_at, rolled_back_at, applied_steps_count, LEFT(logs, 500) AS logs FROM _prisma_migrations ORDER BY started_at'
  );
  for (const m of migs) console.log(JSON.stringify(m, (k, v) => (typeof v === 'bigint' ? v.toString() : v), 1));

  console.log('\n== Tablas clave ==');
  const tables = await prisma.$queryRawUnsafe(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('payroll_batches','loan_payments','Loan','SavingsLedger','User')"
  );
  console.log(tables.map((t) => t.TABLE_NAME).join(', '));

  console.log('\n== Columnas clave ==');
  const cols = await prisma.$queryRawUnsafe(
    "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND ((TABLE_NAME='User' AND COLUMN_NAME IN ('employer','beneficiaries')) OR (TABLE_NAME='SavingsLedger' AND COLUMN_NAME IN ('is_reversal','payroll_batch_id')) OR (TABLE_NAME='Loan' AND COLUMN_NAME IN ('reference_code','outstanding_principal_ves')) OR (TABLE_NAME='payroll_batches' AND COLUMN_NAME='total_loan_payment_ves')) ORDER BY TABLE_NAME, COLUMN_NAME"
  );
  for (const c of cols) console.log(`${c.TABLE_NAME}.${c.COLUMN_NAME}`);

  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
