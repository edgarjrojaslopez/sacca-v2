// Seed DEMO (opt-in SACCA_SEED_DEMO=1): socios con aportes de los 3 tipos.
// Idempotente: upsert por email y por (cuenta, referencia) en el ledger.
// El resumen SavingsAccount se recalcula desde el ledger, igual que la API.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const SOCIOS = [
  {
    nationalId: 'V-12345678', employeeCode: 'EMP-001', fullName: 'Juan Pérez García',
    email: 'juan.perez@empresa.com', phone: '+58-412-1111111',
    employer: 'Empresa Demo C.A.', jobTitle: 'Analista',
    hireDate: new Date('2020-01-15'), membershipDate: new Date('2020-02-01'),
    monthlySalaryVes: '15000',
    beneficiaries: [{ name: 'María Pérez', nationalId: 'V-87654321', relationship: 'Cónyuge', percentage: 100 }],
    aportes: [['MEMBER_CONTRIBUTION', '5000'], ['EMPLOYER_CONTRIBUTION', '7500'], ['VOLUNTARY_DEPOSIT', '1000']],
  },
  {
    nationalId: 'V-23456789', employeeCode: 'EMP-002', fullName: 'María González López',
    email: 'maria.gonzalez@empresa.com', phone: '+58-414-2222222',
    employer: 'Empresa Demo C.A.', jobTitle: 'Supervisora',
    hireDate: new Date('2019-03-10'), membershipDate: new Date('2019-04-01'),
    monthlySalaryVes: '18000', beneficiaries: [],
    aportes: [['MEMBER_CONTRIBUTION', '6000'], ['EMPLOYER_CONTRIBUTION', '9000'], ['VOLUNTARY_DEPOSIT', '500']],
  },
  {
    nationalId: 'V-34567890', employeeCode: 'EMP-003', fullName: 'Carlos Rodríguez Martínez',
    email: 'carlos.rodriguez@empresa.com', phone: '+58-416-3333333',
    employer: 'Empresa Demo C.A.', jobTitle: 'Técnico',
    hireDate: new Date('2021-06-01'), membershipDate: new Date('2021-07-01'),
    monthlySalaryVes: '12000', beneficiaries: [],
    aportes: [['MEMBER_CONTRIBUTION', '4000'], ['EMPLOYER_CONTRIBUTION', '6000']],
  },
];

const REF = {
  MEMBER_CONTRIBUTION: 'DEMO-APORTE-SOCIO',
  EMPLOYER_CONTRIBUTION: 'DEMO-APORTE-PATRONAL',
  VOLUNTARY_DEPOSIT: 'DEMO-APORTE-VOLUNTARIO',
};

async function refreshSummary(accountId) {
  const entries = await prisma.savingsLedger.findMany({ where: { accountId } });
  const sum = (type) =>
    entries
      .filter((e) => e.transactionType === type)
      .reduce((acc, e) => acc + Number(e.amountVes) * (e.isReversal ? -1 : 1), 0);
  await prisma.savingsAccount.update({
    where: { id: accountId },
    data: {
      memberContributionVes: sum('MEMBER_CONTRIBUTION').toFixed(4),
      employerContributionVes: sum('EMPLOYER_CONTRIBUTION').toFixed(4),
      voluntarySavingsVes: sum('VOLUNTARY_DEPOSIT').toFixed(4),
      dividendsVes: sum('DIVIDEND_CREDIT').toFixed(4),
    },
  });
}

async function main() {
  console.log('06-socios-prueba: socios demo con aportes (idempotente)...');
  for (const { aportes, ...socio } of SOCIOS) {
    const user = await prisma.user.upsert({
      where: { email: socio.email },
      update: { ...socio, internalRole: 'member', status: 'ACTIVE' },
      create: { ...socio, internalRole: 'member', status: 'ACTIVE', passwordHash: null },
    });
    const account = await prisma.savingsAccount.upsert({
      where: { memberId: user.id },
      update: {},
      create: { memberId: user.id },
    });
    for (const [transactionType, amountVes] of aportes) {
      const referenceCode = REF[transactionType];
      await prisma.savingsLedger.upsert({
        where: { accountId_referenceCode: { accountId: account.id, referenceCode } },
        update: {},
        create: {
          accountId: account.id,
          transactionType,
          amountVes,
          referenceCode,
          description: 'Aporte demo inicial',
          transactionDate: new Date(),
        },
      });
    }
    await refreshSummary(account.id);
  }
  console.log(`  Socios demo (${SOCIOS.length}) con haberes derivados del ledger`);
  console.log('06-socios-prueba completado');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
