// Seed DEMO (opt-in SACCA_SEED_DEMO=1): préstamos coherentes con la Fase 3.
// Montos acordes a los haberes demo, tabla de cuotas en VES (francés) y
// bloqueo de garantía en el ledger. Idempotente por referenceCode; si ya
// existen los préstamos demo viejos (montos millonarios sin garantía), no
// crea otros encima.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function cents(value) {
  return Math.round(value * 100) / 100;
}

function buildSchedule(principal, annualRatePct, termCount, disbursementDate) {
  const r = annualRatePct / 100 / 12;
  const payment = r === 0 ? cents(principal / termCount) : cents((principal * r) / (1 - Math.pow(1 + r, -termCount)));
  let balance = principal;
  const rows = [];
  for (let i = 1; i <= termCount; i++) {
    const interest = cents(balance * r);
    const principalPart = i === termCount ? balance : cents(payment - interest);
    const total = cents(principalPart + interest);
    balance = cents(balance - principalPart);
    const dueDate = new Date(disbursementDate);
    dueDate.setMonth(dueDate.getMonth() + i);
    rows.push({ installmentNumber: i, dueDate, principalPart, interest, total });
  }
  return { payment, rows };
}

const DEMO = [
  { cedula: 'V-12345678', referenceCode: 'DEMO-PRESTAMO-V12345678', principalVes: 7000, termCount: 12 },
  { cedula: 'V-23456789', referenceCode: 'DEMO-PRESTAMO-V23456789', principalVes: 5000, termCount: 12 },
  { cedula: 'V-34567890', referenceCode: 'DEMO-PRESTAMO-V34567890', principalVes: 4000, termCount: 10 },
];
const OLD_DEMO_PRINCIPALS = [5000000, 3000000, 50000000, 2000000, 1500000];

async function main() {
  console.log('07-prestamos-prueba: préstamos demo Fase 3 (idempotente)...');
  const tipoOrd = await prisma.loanType.findFirst({
    where: { name: { contains: 'Ordinario' } },
  });
  if (!tipoOrd) {
    console.error('Faltan tipos de préstamo. Ejecuta el seed oficial primero.');
    process.exit(1);
  }
  const disbursementDate = new Date();
  disbursementDate.setMonth(disbursementDate.getMonth() - 1);

  for (const demo of DEMO) {
    const socio = await prisma.user.findFirst({
      where: { nationalId: demo.cedula, internalRole: 'member' },
    });
    if (!socio) {
      console.log(`  ↷ Socio demo ${demo.cedula} no existe; se omite`);
      continue;
    }
    const yaExiste = await prisma.loan.findFirst({
      where: {
        OR: [
          { referenceCode: demo.referenceCode },
          {
            memberId: socio.id,
            loanTypeId: tipoOrd.id,
            principalVes: { in: OLD_DEMO_PRINCIPALS },
          },
        ],
      },
    });
    if (yaExiste) {
      console.log(`  ↷ Préstamo demo de ${demo.cedula} ya existe; se omite`);
      continue;
    }
    const rate = Number(tipoOrd.annualInterestRate);
    const { payment, rows } = buildSchedule(demo.principalVes, rate, demo.termCount, disbursementDate);
    const outstandingTotal = cents(rows.reduce((acc, r) => acc + r.total, 0));
    const loan = await prisma.loan.create({
      data: {
        memberId: socio.id,
        loanTypeId: tipoOrd.id,
        principalVes: demo.principalVes.toFixed(2),
        interestRate: rate.toFixed(2),
        termCount: demo.termCount,
        frequency: 'MONTHLY',
        status: 'ACTIVE',
        referenceCode: demo.referenceCode,
        purpose: 'Préstamo demo Fase 3',
        requestedAt: disbursementDate,
        approvedAt: disbursementDate,
        disbursedAt: disbursementDate,
        paymentVes: payment.toFixed(2),
        outstandingPrincipalVes: demo.principalVes.toFixed(2),
        outstandingTotalVes: outstandingTotal.toFixed(2),
      },
    });
    for (const row of rows) {
      await prisma.loanInstallment.create({
        data: {
          loanId: loan.id,
          installmentNumber: row.installmentNumber,
          dueDate: row.dueDate,
          principalDueVes: row.principalPart.toFixed(2),
          interestDueVes: row.interest.toFixed(2),
          totalDueVes: row.total.toFixed(2),
          status: 'PENDING',
        },
      });
    }
    const account = await prisma.savingsAccount.upsert({
      where: { memberId: socio.id },
      update: {},
      create: { memberId: socio.id },
    });
    await prisma.savingsLedger.upsert({
      where: {
        accountId_referenceCode: {
          accountId: account.id,
          referenceCode: `PRESTAMO-${loan.id}-GARANTIA`,
        },
      },
      update: {},
      create: {
        accountId: account.id,
        transactionType: 'LOAN_GUARANTEE_LOCK',
        amountVes: demo.principalVes.toFixed(2),
        referenceCode: `PRESTAMO-${loan.id}-GARANTIA`,
        description: 'Garantía bloqueada por préstamo demo',
        transactionDate: disbursementDate,
      },
    });
    const entries = await prisma.savingsLedger.findMany({ where: { accountId: account.id } });
    const blocked = entries.reduce((acc, e) => {
      if (e.transactionType === 'LOAN_GUARANTEE_LOCK') return acc + Number(e.amountVes) * (e.isReversal ? -1 : 1);
      if (e.transactionType === 'LOAN_GUARANTEE_RELEASE') return acc - Number(e.amountVes) * (e.isReversal ? -1 : 1);
      return acc;
    }, 0);
    await prisma.savingsAccount.update({
      where: { id: account.id },
      data: { blockedAmountVes: blocked.toFixed(4) },
    });
    console.log(`  ✅ Préstamo demo ${demo.cedula}: Bs. ${demo.principalVes}, cuota Bs. ${payment.toFixed(2)}`);
  }
  console.log('07-prestamos-prueba completado');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
