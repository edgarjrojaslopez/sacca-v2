import React from 'react';
import Link from 'next/link';
import prisma from '../../lib/prisma';
import { dec, formatVes, sumDec, vesToUsdRef } from '../../lib/money';

export const dynamic = 'force-dynamic';

// Fase 0: el dashboard muestra SOLO datos reales de esta instalación.
// Sin datos muestra ceros; si la base de datos falla muestra un aviso de
// error. Nunca cifras de ejemplo.
async function getDashboardMetrics() {
  try {
    const [
      totalSocios,
      totalPrestamos,
      prestamosLegacy,
      totalProveedores,
      comprobantesPendientes,
      ultimaTasa,
      carteraLoans,
      fondosAhorro,
    ] = await Promise.all([
      prisma.socio.count(),
      prisma.loan.count(),
      prisma.prestamo.count(),
      prisma.proveedor.count(),
      prisma.comprobanteContable.count({ where: { estado: 'BORRADOR' } }),
      prisma.exchangeRate.findFirst({ orderBy: { effectiveDate: 'desc' } }),
      prisma.loan.aggregate({ _sum: { principalVes: true } }),
      prisma.savingsAccount.aggregate({
        _sum: {
          memberContributionVes: true,
          employerContributionVes: true,
          voluntarySavingsVes: true,
          dividendsVes: true,
        },
      }),
    ]);

    return {
      error: false,
      totalSocios,
      totalPrestamos: totalPrestamos + prestamosLegacy,
      carteraTotalVes: dec(carteraLoans._sum.principalVes?.toString()),
      totalHaberesVes: sumDec([
        fondosAhorro._sum.memberContributionVes?.toString(),
        fondosAhorro._sum.employerContributionVes?.toString(),
        fondosAhorro._sum.voluntarySavingsVes?.toString(),
        fondosAhorro._sum.dividendsVes?.toString(),
      ]),
      totalProveedores,
      comprobantesPendientes,
      tasaBcv: ultimaTasa ? dec(ultimaTasa.rate.toString()) : null,
    };
  } catch (error) {
    console.error('[dashboard] No se pudieron leer las métricas:', error);
    return {
      error: true,
      totalSocios: 0,
      totalPrestamos: 0,
      carteraTotalVes: dec(0),
      totalHaberesVes: dec(0),
      totalProveedores: 0,
      comprobantesPendientes: 0,
      tasaBcv: null,
    };
  }
}

export default async function InternalDashboardPage() {
  const metrics = await getDashboardMetrics();

  const haberesUsd = vesToUsdRef(metrics.totalHaberesVes, metrics.tasaBcv);
  const carteraUsd = vesToUsdRef(metrics.carteraTotalVes, metrics.tasaBcv);

  return (
    <div className="space-y-8">
      {/* Encabezado Principal / Saludo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-blue-950">
            Control de Mando Operativo y Financiero
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Supervisión integral de haberes, colocación de créditos, contabilidad y normativa SUDECA.
          </p>
        </div>

        {/* Acciones Rápidas Primarias */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/internal/loans"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-800 transition-colors focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Nuevo Préstamo
          </Link>

          <Link
            href="/internal/contabilidad/comprobantes"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
            Nuevo Comprobante
          </Link>
        </div>
      </div>

      {metrics.error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          No se pudieron leer los datos de la base de datos. Las cifras se
          muestran en cero; revisa la conexión (MySQL/XAMPP) y el archivo .env.
        </div>
      )}
      {!metrics.error && metrics.totalSocios === 0 && metrics.totalHaberesVes.isZero() && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Instalación sin datos todavía: aún no hay socios ni haberes registrados.
        </div>
      )}

      {/* Grid de Métricas Financieras (KPI Cards) */}
      <section aria-labelledby="kpis-financieros">
        <h2 id="kpis-financieros" className="sr-only">Indicadores Financieros Principales</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Haberes Totales en Custodia */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Haberes en Custodia
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
                </svg>
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
                Bs. {formatVes(metrics.totalHaberesVes)}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Ref. USD:</span>
                <span className="font-semibold text-slate-700 tabular-nums">
                  ${formatVes(haberesUsd)}
                </span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                Garantía 100%
              </span>
              <Link href="/internal/balances" className="text-blue-900 font-semibold hover:underline">
                Ver detalle →
              </Link>
            </div>
          </div>

          {/* Card 2: Cartera de Préstamos */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Cartera de Préstamos
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
                Bs. {formatVes(metrics.carteraTotalVes)}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>{metrics.totalPrestamos} Créditos activos</span>
                <span className="font-semibold text-slate-700 tabular-nums">
                  ${formatVes(carteraUsd)}
                </span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-blue-800 font-semibold bg-blue-50 px-2 py-0.5 rounded">
                Tasa fijada anual
              </span>
              <Link href="/internal/loans" className="text-blue-900 font-semibold hover:underline">
                Gestionar →
              </Link>
            </div>
          </div>

          {/* Card 3: Padrón de Socios */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Padrón de Socios
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
                {metrics.totalSocios}
              </div>
              <p className="mt-1 text-xs text-slate-500 font-medium">
                Afiliados activos en nómina
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Capitanías e INEA</span>
              <Link href="/internal/balances" className="text-blue-900 font-semibold hover:underline">
                Consultar →
              </Link>
            </div>
          </div>

          {/* Card 4: Contabilidad y Comprobantes */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Libros y Asientos
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                </svg>
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
                {metrics.comprobantesPendientes}
              </div>
              <p className="mt-1 text-xs text-amber-700 font-medium flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Comprobantes por contabilizar
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">PUC SUDECA</span>
              <Link href="/internal/contabilidad/comprobantes" className="text-blue-900 font-semibold hover:underline">
                Revisar →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Módulos Principales de la Aplicación */}
      <section aria-labelledby="modulos-sistema" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="modulos-sistema" className="text-lg font-bold text-slate-900">
            Módulos del Sistema SACCA
          </h2>
          <span className="text-xs text-slate-500 font-medium">Seleccione un área para gestionar</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Módulo 1: Haberes y Aportes */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Gestión de Haberes</h3>
                  <p className="text-xs text-slate-500">Ahorro regular, patronal y voluntario</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Control de saldos individuales, aportes por nómina, retiros parciales (máximo 80%) y liquidación total por egreso.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Módulo Operativo</span>
              <Link
                href="/internal/balances"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Abrir Haberes →
              </Link>
            </div>
          </div>

          {/* Módulo 2: Créditos y Fianzas */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Préstamos y Amortización</h3>
                  <p className="text-xs text-slate-500">Corto, mediano y especial</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Evaluación de capacidad de pago, asignación de fiadores, tabla de amortización por cuotas, y retención por nómina.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Créditos Activos</span>
              <Link
                href="/internal/loans"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Ver Cartera →
              </Link>
            </div>
          </div>

          {/* Módulo 3: Contabilidad SUDECA */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-900">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Contabilidad Oficial</h3>
                  <p className="text-xs text-slate-500">Plan Único de Cuentas</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Catálogo de cuentas contables, emisión de comprobantes de ingreso/egreso, libro diario y balance de comprobación.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Auditoría y Cierre</span>
              <Link
                href="/internal/contabilidad"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Ir a Contabilidad →
              </Link>
            </div>
          </div>

          {/* Módulo 4: Proveedores y Cuentas por Pagar */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Proveedores y Pagos</h3>
                  <p className="text-xs text-slate-500">Cuentas por pagar y órdenes</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Registro de facturas recibidas, retenciones de IVA/ISLR, programación de pagos por transferencia o cheque bancario.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Tesorero / Caja</span>
              <Link
                href="/internal/proveedores"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Ver Proveedores →
              </Link>
            </div>
          </div>

          {/* Módulo 5: Configuración y Mantenimiento */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Parámetros del Sistema</h3>
                  <p className="text-xs text-slate-500">Límites y reglas de negocio</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Porcentaje máximo sobre haberes (80%), plazos mínimos de antigüedad, tasa de interés base y correlativos fiscales.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Seguridad</span>
              <Link
                href="/internal/sistema/configuracion"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Configuración →
              </Link>
            </div>
          </div>

          {/* Módulo 6: Tesorería y Bancos */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} d="M12 15v-4m-3 4h6M6 10a6 6 0 0112 0v4a6 6 0 01-12 0v-4z" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Gestión Bancaria</h3>
                  <p className="text-xs text-slate-500">Bancos y saldos institucionales</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Registro de cuentas bancarias, saldos en Bs. y USD, y conciliación con movimientos contables.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Reservas y Liquidez</span>
              <Link
                href="/internal/bancos"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Ver Bancos →
              </Link>
            </div>
          </div>

          {/* Módulo 7: Estado de Cuenta y Reportes */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:border-blue-300 transition-all">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Reportes y Estados de Cuenta</h3>
                  <p className="text-xs text-slate-500">PDF certificado para socios</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Emisión de estados de cuenta individuales con histórico de aportes, cuotas canceladas y dividendos acreditados.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Formatos Oficiales</span>
              <Link
                href="/internal/balances"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700"
              >
                Generar Reporte →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Franja Informativa de Normativa SUDECA */}
      <div className="rounded-xl border border-amber-200/90 bg-gradient-to-r from-amber-50 to-orange-50/50 p-4 md:p-5 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-800">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <h4 className="text-sm font-bold text-amber-900">Cumplimiento Regulatorio SUDECA</h4>
            <p className="text-xs text-amber-800/90 mt-0.5">
              Toda operación de crédito y retiro de haberes está sujeta al límite del 80% de disponibilidad según la Ley de Cajas de Ahorro.
            </p>
          </div>
        </div>
        <Link
          href="/internal/sistema/configuracion"
          className="self-start sm:self-center flex-shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition-colors"
        >
          Ver Parámetros
        </Link>
      </div>
    </div>
  );
}

