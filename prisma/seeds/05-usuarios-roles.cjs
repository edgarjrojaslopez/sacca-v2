// SEED OFICIAL: administrador inicial (y auditor opcional) desde variables
// de entorno. Sin credenciales hardcodeadas: si no defines
// SACCA_ADMIN_EMAIL / SACCA_ADMIN_PASSWORD, no se crea ningún usuario.
// Idempotente: upsert por email; la clave solo se aplica si la defines.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

// La tabla legacy `usuarios.Usuario` es VarChar(20): un email más largo se
// truncaba al guardar y el upsert de la segunda corrida no lo encontraba,
// chocando con uk_usuario. El usuario legacy se deriva de forma determinista
// y nunca pasa de 20 caracteres.
function legacyUsuario(email) {
  if (email.length <= 20) return email;
  const hash = crypto.createHash('sha256').update(email).digest('hex').slice(0, 6);
  return `${email.slice(0, 13)}-${hash}`;
}

async function upsertUsuario({ email, nombre, password, rol }) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: { fullName: nombre, passwordHash, internalRole: rol, status: 'ACTIVE' },
    create: { email, fullName: nombre, passwordHash, internalRole: rol, status: 'ACTIVE' },
  });

  // Sincroniza la tabla legacy Usuario (FK de Permisologia) con el mismo hash.
  // Busca también la fila truncada que pudo dejar una corrida anterior con el
  // email completo, para reutilizarla en vez de chocar con uk_usuario.
  const usuarioLegacy = legacyUsuario(email);
  const existente = await prisma.usuario.findFirst({
    where: { usuario: { in: [usuarioLegacy, email.slice(0, 20)] } },
  });
  const datosLegacy = {
    usuario: usuarioLegacy,
    nombreUsuario: nombre,
    contrasena: passwordHash,
    administrador: rol === 'super_admin' ? 'S' : 'N',
    permisos: 'S',
  };
  if (existente) {
    await prisma.usuario.update({ where: { codigo: existente.codigo }, data: datosLegacy });
  } else {
    try {
      await prisma.usuario.create({ data: datosLegacy });
    } catch (e) {
      // Si la fila ya existía con el email truncado y la búsqueda no la vio
      // (colación/truncamiento de MySQL), se actualiza esa fila en su lugar.
      if (e.code !== 'P2002') throw e;
      const { usuario: _omitido, ...resto } = datosLegacy;
      await prisma.usuario.updateMany({
        where: { usuario: { in: [usuarioLegacy, email.slice(0, 20)] } },
        data: resto,
      });
    }
  }

  const modulos = ['socios', 'prestamos', 'contabilidad', 'tesoreria', 'reportes', 'configuracion', 'usuarios'];
  const perms =
    rol === 'auditor'
      ? { incluir: false, modificar: false, eliminar: false, consultar: true, reportes: true }
      : { incluir: true, modificar: true, eliminar: true, consultar: true, reportes: true };
  for (const modulo of modulos) {
    await prisma.permisologia.upsert({
      where: { usuario_modulo: { usuario: usuarioLegacy, modulo } },
      update: perms,
      create: { usuario: usuarioLegacy, modulo, ...perms },
    });
  }
  console.log(`  ✅ Usuario ${rol}: ${user.email}`);
}

async function main() {
  const adminEmail = (process.env.SACCA_ADMIN_EMAIL || '').trim();
  const adminPassword = process.env.SACCA_ADMIN_PASSWORD || '';
  const auditorEmail = (process.env.SACCA_AUDITOR_EMAIL || '').trim();
  const auditorPassword = process.env.SACCA_AUDITOR_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    const existentes = await prisma.user.count({ where: { internalRole: 'super_admin' } });
    if (existentes === 0) {
      console.warn('⚠️  Sin SACCA_ADMIN_EMAIL/SACCA_ADMIN_PASSWORD no se crea administrador.');
      console.warn('   Define ambas variables en tu sesión y vuelve a correr npm run db:seed.');
    } else {
      console.log('ℹ️  Ya existe un super_admin; no se toca sin variables de entorno.');
    }
  } else {
    if (adminPassword.length < 12) {
      console.error('❌ SACCA_ADMIN_PASSWORD debe tener al menos 12 caracteres.');
      process.exit(1);
    }
    await upsertUsuario({
      email: adminEmail,
      nombre: process.env.SACCA_ADMIN_NAME || 'Administrador SACCA',
      password: adminPassword,
      rol: 'super_admin',
    });
  }

  if (auditorEmail && auditorPassword) {
    if (auditorPassword.length < 12) {
      console.error('❌ SACCA_AUDITOR_PASSWORD debe tener al menos 12 caracteres.');
      process.exit(1);
    }
    await upsertUsuario({
      email: auditorEmail,
      nombre: 'Auditor (solo lectura)',
      password: auditorPassword,
      rol: 'auditor',
    });
  }

  console.log('✅ 05-usuarios-roles completado');
}

main()
  .catch((e) => { console.error('💥', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
