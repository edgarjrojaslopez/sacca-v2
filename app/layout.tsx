import type { Metadata } from 'next';
import { AuthSessionProvider } from '../components/providers';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'SACCA',
  description: 'Sistema Administrativo y Contable para Cajas de Ahorro',
  icons: {
    icon: [
      { url: '/favicon.ico', rel: 'icon', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml', rel: 'icon' },
    ],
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
