'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface SocioFormValues {
  nationalId: string;
  fullName: string;
  email: string;
  phone: string;
  employeeCode: string;
  employer: string;
  jobTitle: string;
  hireDate: string;
  membershipDate: string;
  status: string;
  bankAccount: string;
  monthlySalaryVes: string;
  beneficiariesText: string;
}

export const emptySocio: SocioFormValues = {
  nationalId: '',
  fullName: '',
  email: '',
  phone: '',
  employeeCode: '',
  employer: '',
  jobTitle: '',
  hireDate: '',
  membershipDate: '',
  status: 'ACTIVE',
  bankAccount: '',
  monthlySalaryVes: '0',
  beneficiariesText: '',
};

function parseBeneficiaries(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name = '', nationalId = '', relationship = '', percentage = ''] = line
        .split('|')
        .map((p) => p.trim());
      return {
        name,
        nationalId,
        relationship,
        ...(percentage ? { percentage: Number(percentage) } : {}),
      };
    });
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700';
const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function SocioForm({
  initial,
  socioId,
}: {
  initial: SocioFormValues;
  socioId?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function set<K extends keyof SocioFormValues>(key: K, value: SocioFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      nationalId: values.nationalId,
      fullName: values.fullName,
      email: values.email,
      phone: values.phone || null,
      employeeCode: values.employeeCode || null,
      employer: values.employer || null,
      jobTitle: values.jobTitle || null,
      hireDate: values.hireDate || null,
      membershipDate: values.membershipDate || null,
      status: values.status,
      bankAccount: values.bankAccount || null,
      monthlySalaryVes: values.monthlySalaryVes || '0',
      beneficiaries: parseBeneficiaries(values.beneficiariesText),
    };
    try {
      const res = await fetch(
        socioId ? `/api/v1/internal/socios/${socioId}` : '/api/v1/internal/socios',
        {
          method: socioId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.details ? `${data.error}: ${data.details.join(', ')}` : data.error ?? 'Error al guardar',
        );
      }
      router.push(`/internal/socios/${data.socio.id}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="nationalId">Cédula *</label>
          <input id="nationalId" required className={inputClass} value={values.nationalId}
            onChange={(e) => set('nationalId', e.target.value)} placeholder="V-12345678" />
        </div>
        <div>
          <label className={labelClass} htmlFor="fullName">Nombre completo *</label>
          <input id="fullName" required className={inputClass} value={values.fullName}
            onChange={(e) => set('fullName', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="email">Correo *</label>
          <input id="email" required type="email" className={inputClass} value={values.email}
            onChange={(e) => set('email', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="phone">Teléfono</label>
          <input id="phone" className={inputClass} value={values.phone}
            onChange={(e) => set('phone', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="employeeCode">Código de empleado</label>
          <input id="employeeCode" className={inputClass} value={values.employeeCode}
            onChange={(e) => set('employeeCode', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="employer">Empleador</label>
          <input id="employer" className={inputClass} value={values.employer}
            onChange={(e) => set('employer', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="jobTitle">Cargo</label>
          <input id="jobTitle" className={inputClass} value={values.jobTitle}
            onChange={(e) => set('jobTitle', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="status">Estado</label>
          <select id="status" className={inputClass} value={values.status}
            onChange={(e) => set('status', e.target.value)}>
            <option value="ACTIVE">Activo</option>
            <option value="SUSPENDED">Suspendido</option>
            <option value="RETIRED">Retirado</option>
            <option value="DECEASED">Fallecido</option>
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="hireDate">Fecha de ingreso laboral</label>
          <input id="hireDate" type="date" className={inputClass} value={values.hireDate}
            onChange={(e) => set('hireDate', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="membershipDate">Fecha de ingreso a la caja</label>
          <input id="membershipDate" type="date" className={inputClass} value={values.membershipDate}
            onChange={(e) => set('membershipDate', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="monthlySalaryVes">Salario mensual (Bs.)</label>
          <input id="monthlySalaryVes" inputMode="decimal" className={inputClass} value={values.monthlySalaryVes}
            onChange={(e) => set('monthlySalaryVes', e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="bankAccount">Cuenta bancaria</label>
          <input id="bankAccount" className={inputClass} value={values.bankAccount}
            onChange={(e) => set('bankAccount', e.target.value)} />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="beneficiaries">
          Beneficiarios (uno por línea: nombre | cédula | parentesco | %)
        </label>
        <textarea id="beneficiaries" rows={3} className={inputClass} value={values.beneficiariesText}
          onChange={(e) => set('beneficiariesText', e.target.value)}
          placeholder="María Pérez | V-87654321 | Cónyuge | 100" />
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving}
          className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
          {saving ? 'Guardando...' : socioId ? 'Guardar cambios' : 'Crear socio'}
        </button>
        <button type="button" onClick={() => router.back()}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Cancelar
        </button>
      </div>
    </form>
  );
}
