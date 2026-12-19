import type { Metadata } from 'next';
import { InternalShell } from '../../components/internal-shell';

export const metadata: Metadata = {
  title: 'Panel Operativo | SACCA',
  description: 'Sistema Administrativo y Contable para Cajas de Ahorro',
};

export default function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <InternalShell>{children}</InternalShell>;
}
