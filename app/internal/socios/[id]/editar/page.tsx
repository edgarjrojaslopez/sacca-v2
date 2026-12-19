'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { SocioForm, emptySocio, type SocioFormValues } from '@/components/socio-form';

export default function EditarSocioPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [initial, setInitial] = useState<SocioFormValues | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/v1/internal/socios/${id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Error al cargar el socio');
        const s = data.socio;
        setInitial({
          ...emptySocio,
          nationalId: s.nationalId ?? '',
          fullName: s.fullName ?? '',
          email: s.email ?? '',
          phone: s.phone ?? '',
          employeeCode: s.employeeCode ?? '',
          employer: s.employer ?? '',
          jobTitle: s.jobTitle ?? '',
          hireDate: s.hireDate ? s.hireDate.slice(0, 10) : '',
          membershipDate: s.membershipDate ? s.membershipDate.slice(0, 10) : '',
          status: s.status ?? 'ACTIVE',
          bankAccount: s.bankAccount ?? '',
          monthlySalaryVes: s.monthlySalaryVes ?? '0',
          beneficiariesText: (s.beneficiaries ?? [])
            .map(
              (b: { name: string; nationalId?: string; relationship?: string; percentage?: number }) =>
                `${b.name} | ${b.nationalId ?? ''} | ${b.relationship ?? ''} | ${b.percentage ?? ''}`,
            )
            .join('\n'),
        });
      })
      .catch((e) => setError((e as Error).message));
  }, [id]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Editar socio</h1>
        <p className="mt-1 text-sm text-slate-500">
          Los socios no se borran: para dar de baja, cambia el estado a retirado o suspendido.
        </p>
      </header>
      {error && <p className="text-sm text-rose-700">{error}</p>}
      {initial ? (
        <SocioForm initial={initial} socioId={id} />
      ) : (
        !error && <p className="text-sm text-slate-500">Cargando socio...</p>
      )}
    </main>
  );
}
