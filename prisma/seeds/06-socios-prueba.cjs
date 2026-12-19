const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();


async function main() {
  console.log('📖 06-socios-prueba: Creando socios de prueba...');

  // Usuarios socios (internalRole = null o 'member')
  const socios = [
    {
      nationalId: 'V-12345678',
      employeeCode: 'EMP-001',
      fullName: 'Juan Pérez García',
      email: 'juan.perez@empresa.com',
      passwordHash: null, // socio demo sin acceso interno
      phone: '+58-412-1111111',
      hireDate: new Date('2020-01-15'),
      membershipDate: new Date('2020-02-01'),
      monthlySalaryVes: 15000000,
      internalRole: 'member',
    },
    {
      nationalId: 'V-23456789',
      employeeCode: 'EMP-002',
      fullName: 'María González López',
      email: 'maria.gonzalez@empresa.com',
      passwordHash: null, // socio demo sin acceso interno
      phone: '+58-414-2222222',
      hireDate: new Date('2019-03-10'),
      membershipDate: new Date('2019-04-01'),
      monthlySalaryVes: 18000000,
      internalRole: 'member',
    },
    {
      nationalId: 'V-34567890',
      employeeCode: 'EMP-003',
      fullName: 'Carlos Rodríguez Martínez',
      email: 'carlos.rodriguez@empresa.com',
      passwordHash: null, // socio demo sin acceso interno
      phone: '+58-416-3333333',
      hireDate: new Date('2021-06-01'),
      membershipDate: new Date('2021-07-01'),
      monthlySalaryVes: 12000000,
      internalRole: 'member',
    },
    {
      nationalId: 'V-45678901',
      employeeCode: 'EMP-004',
      fullName: 'Ana Fernández Torres',
      email: 'ana.fernandez@empresa.com',
      passwordHash: null, // socio demo sin acceso interno
      phone: '+58-424-4444444',
      hireDate: new Date('2018-09-15'),
      membershipDate: new Date('2018-10-01'),
      monthlySalaryVes: 22000000,
      internalRole: 'member',
    },
    {
      nationalId: 'V-56789012',
      employeeCode: 'EMP-005',
      fullName: 'Luis Sánchez Ramírez',
      email: 'luis.sanchez@empresa.com',
      passwordHash: null, // socio demo sin acceso interno
      phone: '+58-412-5555555',
      hireDate: new Date('2022-01-20'),
      membershipDate: new Date('2022-02-15'),
      monthlySalaryVes: 10000000,
      internalRole: 'member',
    },
  ];

  for (const s of socios) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: s,
      create: s,
    });

    // SavingsAccount inicial (algunos aportes base)
    await prisma.savingsAccount.upsert({
      where: { memberId: user.id },
      update: {},
      create: {
        memberId: user.id,
        memberContributionVes: 500000,
        employerContributionVes: 750000,
        voluntarySavingsVes: 100000,
        dividendsVes: 0,
        blockedAmountVes: 0,
      },
    });

    // SavingsLedger: aportes iniciales (idempotente por referenceCode)
    const yaTieneLedger = await prisma.savingsLedger.findFirst({
      where: { accountId: user.id, referenceCode: 'DEMO-APORTE-INICIAL' },
    });
    if (yaTieneLedger) continue;
    await prisma.savingsLedger.create({
      data: {
        accountId: user.id,
        transactionType: 'MEMBER_CONTRIBUTION',
        amountVes: 500000,
        referenceCode: 'DEMO-APORTE-INICIAL',
        description: 'Aporte inicial del socio (demo)',
        transactionDate: new Date(),
      },
    });
    await prisma.savingsLedger.create({
      data: {
        accountId: user.id,
        transactionType: 'EMPLOYER_CONTRIBUTION',
        amountVes: 750000,
        referenceCode: 'DEMO-APORTE-PATRONAL',
        description: 'Aporte patronal inicial (demo)',
        transactionDate: new Date(),
      },
    });
  }
  console.log(`  ✅ Socios de prueba (${socios.length}) con cuentas y ledger`);

  console.log('\n✅ 06-socios-prueba completado');
  await prisma.$disconnect();
}

main().catch(e => { console.error('💥', e); process.exit(1); });