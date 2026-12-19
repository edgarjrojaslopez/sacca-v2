import { NominaView } from '@/components/nomina-view';

export default function NominaPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Nómina de aportes</h1>
      <NominaView />
    </div>
  );
}
