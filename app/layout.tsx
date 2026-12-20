import type { Metadata } from 'next';
import { AuthSessionProvider } from '../components/providers';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'SACCA',
  description: 'Sistema Administrativo y Contable para Cajas de Ahorro',
  icons: {
    icon: [{ url: '/logo.png', type: 'image/png', rel: 'icon' }],
    apple: [{ url: '/logo.png', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
