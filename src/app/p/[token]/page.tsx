'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check, CheckCircle2, Clock, CreditCard, Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { formatUsd } from '@/lib/solar';

interface ProjectData {
  id: string;
  access_token: string;
  client_name: string;
  address: string | null;
  system_summary: {
    panelsCount?: number;
    panelModel?: string;
    inverterModel?: string;
    systemKwp?: number;
  };
  total_price: number;
  current_stage: number;
  proposal_accepted_at: string | null;
}

interface InstallmentData {
  id: string;
  sequence: number;
  title: string;
  percentage: number;
  amount: number;
  status: 'locked' | 'pending' | 'paid' | 'overdue';
  mp_payment_id: string | null;
}

const STAGES = [
  'Relevamiento de techo',
  'Ingeniería y planos',
  'Compra de equipos',
  'Instalación',
  'Conexión y encendido',
];

export default function ClientPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [project, setProject] = useState<ProjectData | null>(null);
  const [installments, setInstallments] = useState<InstallmentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/${token}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se encontró el portal.');
        return;
      }
      setProject(data.project);
      setInstallments(data.installments ?? []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const handleAccept = async () => {
    setBusy('accept');
    try {
      await fetch(`/api/portal/${token}/accept`, { method: 'POST' });
      await loadPortal();
    } finally {
      setBusy(null);
    }
  };

  const handlePay = async (installmentId: string) => {
    setBusy(installmentId);
    setError(null);
    try {
      const res = await fetch('/api/mp/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ installmentId, token }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Falta configurar Mercado Pago (siguiente paso).');
        return;
      }
      window.location.href = data.url;
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-bone p-12 text-center text-sm">Cargando portal...</div>;
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-bone p-12 text-center space-y-4">
        <p className="text-base">{error ?? 'Portal no encontrado.'}</p>
        <Link href="/admin" className="text-sm underline">
          Volver a Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone text-graphite pb-16">
      <header className="bg-white border-b border-bone-border">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-graphite-muted">Helios Solar / Portal Privado</p>
            <h1 className="text-2xl font-semibold tracking-tight">{project.client_name}</h1>
            {project.address && <p className="text-xs text-graphite-muted">{project.address}</p>}
          </div>
          <Link href="/admin" className="text-xs text-graphite-muted hover:text-graphite underline">
            Ir a Admin
          </Link>
        </div>
      </header>

      <main className="max-w-[1100px] mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {error && (
          <div className="bg-white border border-red-300 rounded-md px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="bg-white border border-bone-border rounded-lg p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-solar">Propuesta económica</p>
              <h2 className="text-xl font-semibold mt-1">
                {project.system_summary.systemKwp} kWp — {project.system_summary.panelsCount} paneles
              </h2>
              <p className="text-xs text-graphite-muted mt-1">
                {project.system_summary.panelModel} · {project.system_summary.inverterModel}
              </p>
            </div>
            <p className="text-3xl font-mono font-semibold tabular-nums">
              {formatUsd(Number(project.total_price))}
            </p>
          </div>

          <div className="pt-4 border-t border-bone-border">
            {project.proposal_accepted_at ? (
              <span className="inline-flex items-center gap-2 text-sm text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Propuesta aceptada el{' '}
                {new Date(project.proposal_accepted_at).toLocaleDateString('es-UY')}
              </span>
            ) : (
              <button
                type="button"
                disabled={busy === 'accept'}
                onClick={handleAccept}
                className="px-5 py-2.5 bg-graphite text-white text-sm font-medium rounded-md hover:bg-zinc-800 cursor-pointer"
              >
                {busy === 'accept' ? 'Confirmando...' : 'Aceptar propuesta'}
              </button>
            )}
          </div>
        </section>

        <section className="bg-white border border-bone-border rounded-lg p-6 sm:p-8 space-y-5">
          <h2 className="text-lg font-semibold">Progreso de obra (Etapa {project.current_stage}/5)</h2>
          <ol className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {STAGES.map((label, idx) => {
              const stage = idx + 1;
              const done = stage < project.current_stage;
              const active = stage === project.current_stage;
              return (
                <li
                  key={label}
                  className={`border rounded-md p-4 ${
                    active ? 'border-solar-bright bg-solar-soft/20' : 'border-bone-border'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full text-xs font-mono font-semibold flex items-center justify-center mb-2 ${
                      done
                        ? 'bg-graphite text-white'
                        : active
                          ? 'bg-solar-bright text-white'
                          : 'bg-bone-subtle text-graphite-muted'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : stage}
                  </div>
                  <p className="text-xs font-medium">{label}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="bg-white border border-bone-border rounded-lg p-6 sm:p-8">
          <h2 className="text-lg font-semibold pb-4 border-b border-bone-border">
            Pagos en 3 cuotas (Mercado Pago)
          </h2>
          <div className="divide-y divide-bone-border">
            {installments.map((inst) => (
              <div
                key={inst.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {inst.sequence}. {inst.title} ({inst.percentage}%)
                  </p>
                  <p className="text-xs text-graphite-muted inline-flex items-center gap-1.5 mt-1">
                    {inst.status === 'paid' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                    {inst.status === 'pending' && <Clock className="w-3.5 h-3.5 text-solar" />}
                    {inst.status === 'locked' && <Lock className="w-3.5 h-3.5" />}
                    <span>
                      {inst.status === 'paid'
                        ? `Pagada · Ref ${inst.mp_payment_id ?? 'OK'}`
                        : inst.status === 'pending'
                          ? 'Pendiente de pago'
                          : 'Bloqueada'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-lg font-mono font-semibold tabular-nums">
                    {formatUsd(Number(inst.amount))}
                  </span>
                  {inst.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy === inst.id}
                      onClick={() => handlePay(inst.id)}
                      className="px-4 py-2 bg-sky-600 text-white text-xs font-semibold rounded-md hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{busy === inst.id ? 'Abriendo...' : 'Pagar con Mercado Pago'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}