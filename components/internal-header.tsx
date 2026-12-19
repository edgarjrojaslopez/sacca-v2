'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { fetchLatestExchangeRate } from '../lib/api-client';

export function InternalHeader({
  onOpenSidebar,
}: {
  onOpenSidebar: () => void;
}) {
  const { data: exchangeRate, isLoading: loadingRate } = useQuery({
    queryKey: ['exchangeRate', 'latest'],
    queryFn: fetchLatestExchangeRate,
    staleTime: 60 * 1000,
  });

  const today = new Intl.DateTimeFormat('es-VE', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 md:px-8 backdrop-blur shadow-xs">
      {/* Botón de apertura lateral en móviles + Título contextual */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden focus:outline-none focus:ring-2 focus:ring-blue-900"
          aria-label="Abrir menú de navegación"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="hidden sm:block">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Panel de Operaciones
          </span>
          <p className="text-sm font-medium text-slate-700 capitalize">{today}</p>
        </div>
      </div>

      {/* Indicadores financieros y estatus */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Widget Tasa Oficial BCV */}
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 shadow-xs">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/15 text-amber-700">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33" />
            </svg>
          </div>
          <div className="text-right leading-tight">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Tasa BCV Oficial
            </div>
            <div className="text-xs font-bold text-slate-900 tabular-nums">
              {loadingRate ? (
                <span className="text-slate-400">Consultando...</span>
              ) : exchangeRate?.rate ? (
                <span>{Number(exchangeRate.rate).toFixed(2)} VES/USD</span>
              ) : (
                <span className="text-slate-500">Al día</span>
              )}
            </div>
          </div>
        </div>

        {/* Badge Institucional */}
        <div className="hidden md:flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>SUDECA / CAPRES</span>
        </div>

        {/* Enlace rápido al portal público de la caja */}
        <a
          href="http://capres.com.ve"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Portal
        </a>
      </div>
    </header>
  );
}
