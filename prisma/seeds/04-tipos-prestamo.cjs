const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📖 04-tipos-prestamo: Cargando tipos de préstamo SUDECA...');

  const tipos = [
    {
      name: 'Préstamo Ordinario (Garantía Haberes)',
      maxInstallments: 60,
      annualInterestRate: 12.00,
      maxHaberesPercentage: 80.00,
      isIndexedToUsd: false,
      requiresGuarantors: false,
    },
    {
      name: 'Préstamo Especial (Garantía Haberes Otros Asociados)',
      maxInstallments: 60,
      annualInterestRate: 12.00,
      maxHaberesPercentage: 80.00,
      isIndexedToUsd: false,
      requiresGuarantors: true,
    },
    {
      name: 'Préstamo con Reserva de Dominio (Vehículo)',
      maxInstallments: 48,
      annualInterestRate: 14.00,
      maxHaberesPercentage: 80.00,
      isIndexedToUsd: false,
      requiresGuarantors: false,
    },
    {
      name: 'Préstamo Hipotecario (Vivienda)',
      maxInstallments: 180,
      annualInterestRate: 10.00,
      maxHaberesPercentage: 80.00,
      isIndexedToUsd: true,
      requiresGuarantors: false,
    },
    {
      name: 'Préstamo Ex-Asociado (Reclasificado)',
      maxInstallments: 60,
      annualInterestRate: 12.00,
      maxHaberesPercentage: 0.00,
      isIndexedToUsd: false,
      requiresGuarantors: false,
    },
    {
      name: 'Préstamo Libre Inversión',
      maxInstallments: 36,
      annualInterestRate: 18.00,
      maxHaberesPercentage: 50.00,
      isIndexedToUsd: false,
      requiresGuarantors: true,
    },
  ];

  for (const t of tipos) {
    await prisma.loanType.upsert({
      where: { name: t.name },  // ← name, no nombre
      update: t,
      create: t,
    });
  }
  console.log(`  ✅ TipoPrestamo (${tipos.length})`);

  console.log('\n✅ 04-tipos-prestamo completado');
  await prisma.$disconnect();
}

main().catch(e => { console.error('💥', e); process.exit(1); });