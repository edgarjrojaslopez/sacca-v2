// Crea/actualiza el super_admin desde variables de entorno.
// Uso (PowerShell): define SACCA_ADMIN_EMAIL y SACCA_ADMIN_PASSWORD en tu
// sesión y corre: node scripts/create-super-admin.js
// Nunca escribas la contraseña en este archivo ni la compartas en chats.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SACCA_ADMIN_EMAIL || '').trim();
  const password = process.env.SACCA_ADMIN_PASSWORD || '';
  if (!email || password.length < 12) {
    console.error('❌ Define SACCA_ADMIN_EMAIL y SACCA_ADMIN_PASSWORD (mínimo 12 caracteres).');
    process.exit(1);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, internalRole: 'super_admin', status: 'ACTIVE' },
    create: {
      fullName: process.env.SACCA_ADMIN_NAME || 'Administrador SACCA',
      email,
      passwordHash,
      internalRole: 'super_admin',
      status: 'ACTIVE',
    },
  });
  console.log(`✅ super_admin listo: ${user.email} (la contraseña no se imprime)`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
