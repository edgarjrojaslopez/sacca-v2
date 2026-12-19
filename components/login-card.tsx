'use client';

import { signIn } from 'next-auth/react';

export function LoginCard() {
  return (
    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-lg">
      <h2 className="text-2xl font-semibold text-blue-900">Acceso interno</h2>
      <p className="mt-2 text-sm text-slate-600">Inicia sesión para acceder al panel operativo.</p>
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const params = new URLSearchParams(window.location.search);
          const callbackUrl = params.get('callbackUrl');
          const redirectTo =
            callbackUrl && callbackUrl.startsWith('/') && !callbackUrl.startsWith('//')
              ? callbackUrl
              : '/internal';
          signIn('credentials', {
            email: String(fd.get('email')),
            password: String(fd.get('password')),
            redirectTo,
          });
        }}
      >
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-md bg-blue-900 px-4 py-2 font-semibold text-white hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring:amber-500 focus:ring-offset-2"
        >
          Ingresar
        </button>
      </form>
    </div>
  );
}
