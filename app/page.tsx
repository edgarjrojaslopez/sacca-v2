import { LoginCard } from '../components/login-card';

function LogoMark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="Logo SACCA"
      className="h-24 w-24 rounded-3xl object-cover shadow-lg md:h-28 md:w-28"
    />
  );
}

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <section className="flex flex-1 flex-col items-center justify-center bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 px-6 py-16 text-center text-white md:flex-1">
        <div className="flex flex-col items-center gap-6">
          <LogoMark />
          <h1 className="text-5xl font-extrabold tracking-tight text-white md:text-6xl">SACCA</h1>
          <div className="h-1 w-16 rounded-full bg-amber-500" aria-hidden="true" />
          <p className="max-w-md text-lg text-blue-100 md:text-xl">
            Sistema Administrativo y Contable para Cajas de Ahorro
          </p>
        </div>
      </section>
      <section className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12 md:flex-1">
        <LoginCard />
      </section>
    </main>
  );
}
