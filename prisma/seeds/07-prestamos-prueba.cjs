const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📖 07-prestamos-prueba: Creando préstamos de prueba...');

  // Obtener socios y tipo de préstamo
  const socios = await prisma.user.findMany({
    where: { internalRole: 'member' },
    select: { id: true, fullName: true },
    orderBy: { email: 'asc' },
  });
  if (socios.length === 0) {
    console.log('  ↷ Sin socios demo; se omite 07-prestamos-prueba');
    await prisma.$disconnect();
    return;
  }
  const tipoOrd = await prisma.loanType.findFirst({
  where: { name: { contains: 'Ordinario' } },  // ← name, no nombre
});
  const tipoHip = await prisma.loanType.findFirst({
  where: { name: { contains: 'Hipotecario' } },  // ← name
});
  if (!tipoOrd || !tipoHip) {
    console.error('❌ Faltan tipos de préstamo. Ejecuta 04-tipos-prestamo primero.');
    process.exit(1);
  }
// Obtener tasa de cambio actual (USD/VES)
const tasa = await prisma.exchangeRate.findFirst({
  where: { currencyPair: 'USD/VES' },
  orderBy: { effectiveDate: 'desc' },
});
const exchangeRate = Number(tasa?.rate || 36.50);  // fallback

  const prestamos = [
    {
      loanTypeId: tipoOrd.id,
      principalVes: 5000000,
      interestRate: 12.00,
      termCount: 24,
      frequency: 'BIWEEKLY',
      status: 'ACTIVE',
      disbursedAt: new Date('2024-01-15'),
    },
    {
      loanTypeId: tipoOrd.id,
      principalVes: 3000000,
      interestRate: 12.00,
      termCount: 18,
      frequency: 'BIWEEKLY',
      status: 'ACTIVE',
      disbursedAt: new Date('2024-03-01'),
    },
    {
      loanTypeId: tipoHip.id,
      principalVes: 50000000,
      interestRate: 10.00,
      termCount: 120,
      frequency: 'MONTHLY',
      status: 'ACTIVE',
      disbursedAt: new Date('2023-06-01'),
    },
    {
      loanTypeId: tipoOrd.id,
      principalVes: 2000000,
      interestRate: 12.00,
      termCount: 12,
      frequency: 'BIWEEKLY',
      status: 'PAID',
      disbursedAt: new Date('2023-09-01'),
    },
    {
      loanTypeId: tipoOrd.id,
      principalVes: 1500000,
      interestRate: 12.00,
      termCount: 10,
      frequency: 'BIWEEKLY',
      status: 'ACTIVE',
      disbursedAt: new Date('2024-05-15'),
    },
  ].slice(0, socios.length).map((p, i) => ({ ...p, memberId: socios[i].id }));

  for (const p of prestamos) {
    // Idempotente: no duplicar el préstamo demo del mismo socio/tipo/monto.
    const yaExiste = await prisma.loan.findFirst({
      where: { memberId: p.memberId, loanTypeId: p.loanTypeId, principalVes: p.principalVes },
    });
    if (yaExiste) { console.log('  ↷ Préstamo demo ya existe, se omite'); continue; }
    const loan = await prisma.loan.create({
      data: p,
    });

    // Generar cuotas (amortización francesa simple)
    const rate = p.interestRate / 100 / (p.frequency === 'MONTHLY' ? 12 : 24);
    const payment = p.principalVes * rate / (1 - Math.pow(1 + rate, -p.termCount));
    let balance = p.principalVes;
    let dueDate = new Date(p.disbursedAt);
    const freqMs = p.frequency === 'MONTHLY' ? 30 * 24 * 60 * 60 * 1000 : 14 * 24 * 60 * 60 * 1000;

    for (let i = 1; i <= p.termCount; i++) {
      const interest = balance * rate;
      const principal = payment - interest;
      balance -= principal;
      dueDate = new Date(dueDate.getTime() + freqMs);

      await prisma.loanInstallment.create({
        data: {
          loanId: loan.id,
          installmentNumber: i,
          dueDate,
          principalDueUsd: Math.round((principal / exchangeRate) * 10000) / 10000,
          interestDueUsd: Math.round((interest / exchangeRate) * 10000) / 10000,
          totalDueUsd: Math.round((payment / exchangeRate) * 10000) / 10000,
          status: i <= (p.status === 'PAID' ? p.termCount : 0) ? 'PAID' : 'PENDING',
        },
      });
    }
  }
  console.log(`  ✅ Préstamos (${prestamos.length}) con cuotas generadas`);

  console.log('\n✅ 07-prestamos-prueba completado');
  await prisma.$disconnect();
}

main().catch(e => { console.error('💥', e); process.exit(1); });