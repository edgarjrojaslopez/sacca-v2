import Link from 'next/link';
import { BalancesView } from '../../../components/balances-view';
import { LedgerDisplay } from '../../../components/ledger-display';

// Placeholder member identifier until real member context/RBAC is wired.
const MEMBER_ID = 'member-operational-001';

export default function InternalBalancesPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-blue-950">Saldos y Haberes</h1>
        <p className="mt-1 text-sm text-slate-500">
          Consulta y gestión de balances individuales de socios, aportes acumulados y retiros.
        </p>
      </div>
      <div>
        <BalancesView />
      </div>
      <div>
        <LedgerDisplay memberId={MEMBER_ID} />
      </div>
      <Link href="/internal" className="inline-flex items-center text-xs font-semibold text-blue-900 hover:underline">
        ← Volver al panel principal
      </Link>
    </div>
  );
}
