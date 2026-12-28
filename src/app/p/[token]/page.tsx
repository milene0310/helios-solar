'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, CheckCircle2, Clock, CreditCard, Lock } from 'lucide-react';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { HeliosLogo } from '@/components/HeliosLogo';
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

const STAGES = ['Relevamiento', 'Ingeniería', 'Equipos', 'Instalación', 'Encendido'];

function ClientPortalContent() {
  const { token } = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const paymentParam = searchParams.get('pago');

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
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (!res.ok || !data.url) {
        setError(data.error ?? `Error ${res.status}: verificá PowerShell.`);
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo conectar con /api/mp/checkout.');
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-bone p-8 text-center text-sm">Cargando portal...</div>;
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-bone p-8 text-center space-y-3">
        <p className="text-sm">{error ?? 'Portal no encontrado.'}</p>
        <Link href="/" className="text-xs underline">
          ← Volver al inicio
        </Link>
      </div>
    );
  }

  const paidTotal = installments
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);

  return (
    <div className="min-h-screen bg-bone text-graphite pb-10">
      <header className="bg-white border-b border-bone-border">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" aria-label="Inicio">
              <HeliosLogo size={20} showWordmark={false} />
            </Link>
            <h1 className="text-lg font-semibold tracking-tight truncate">{project.client_name}</h1>
            {project.address && (
              <span className="hidden sm:inline text-xs text-graphite-muted truncate">
                · {project.address}
              </span>
            )}
          </div>
          <Link
            href="/"
            className="px-3 py-1.5 bg-bone-subtle text-graphite rounded-md text-xs font-medium hover:bg-slate-200 transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Inicio</span>
          </Link>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {paymentParam === 'ok' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 text-xs text-emerald-800 inline-flex w-full items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Pago recibido correctamente. El estado de tu cuota se actualiza al confirmar el webhook.</span>
          </div>
        )}
        {paymentParam === 'error' && (
          <div className="bg-white border border-red-300 rounded-md px-4 py-2.5 text-xs text-red-700">
            No se pudo completar el pago. Podés reintentar cuando quieras.
          </div>
        )}
        {error && (
          <div className="bg-white border border-red-300 rounded-md px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <section className="bg-white border border-bone-border rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-bone-border">
            <div className="min-w-0">
              <p className="text-xs text-graphite-muted">
                <span className="font-medium text-solar">Propuesta</span> ·{' '}
                {project.system_summary.panelsCount} × {project.system_summary.panelModel}
              </p>
              <h2 className="text-base sm:text-lg font-semibold mt-0.5">
                {project.system_summary.systemKwp} kWp · {project.system_summary.inverterModel}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <div className="sm:text-right">
                <p className="text-2xl font-mono font-semibold tabular-nums leading-none">
                  {formatUsd(Number(project.total_price))}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-graphite-muted mt-1">
                  Abonado {formatUsd(paidTotal)}
                </p>
              </div>
              {project.proposal_accepted_at ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  Aceptada {new Date(project.proposal_accepted_at).toLocaleDateString('es-UY')}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy === 'accept'}
                  onClick={handleAccept}
                  className="px-4 py-2 bg-graphite text-white text-xs font-medium rounded-md hover:bg-slate-800 cursor-pointer"
                >
                  {busy === 'accept' ? 'Confirmando...' : 'Aceptar propuesta'}
                </button>
              )}
            </div>
          </div>

          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {STAGES.map((label, idx) => {
              const stage = idx + 1;
              const done = stage < project.current_stage;
              const active = stage === project.current_stage;
              return (
                <li
                  key={label}
                  className={`border rounded-md px-3 py-2 flex items-center gap-2 ${
                    active ? 'border-solar-bright bg-solar-soft/20' : 'border-bone-border'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-graphite text-white'
                        : active
                          ? 'bg-solar-bright text-white'
                          : 'bg-bone-subtle text-graphite-muted'
                    }`}
                  >
                    {done ? <Check className="w-3 h-3" /> : stage}
                  </div>
                  <span className="text-xs font-medium truncate">{label}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="bg-white border border-bone-border rounded-lg p-5">
          <div className="flex items-baseline justify-between pb-3 border-b border-bone-border">
            <h2 className="text-base font-semibold">Pagos en 3 cuotas (Mercado Pago)</h2>
            <span className="text-xs font-mono text-graphite-muted">30% / 40% / 30%</span>
          </div>
          <div className="divide-y divide-bone-border">
            {installments.map((inst) => (
              <div key={inst.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {inst.sequence}. {inst.title} ({inst.percentage}%)
                  </p>
                  <p className="text-xs text-graphite-muted inline-flex items-center gap-1 mt-0.5">
                    {inst.status === 'paid' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                    {inst.status === 'pending' && <Clock className="w-3.5 h-3.5 text-solar" />}
                    {inst.status === 'locked' && <Lock className="w-3.5 h-3.5" />}
                    <span>
                      {inst.status === 'paid'
                        ? `Pagada${inst.mp_payment_id ? ` · ${inst.mp_payment_id}` : ''}`
                        : inst.status === 'pending'
                          ? 'Pendiente'
                          : inst.status === 'overdue'
                            ? 'Vencida'
                            : 'Bloqueada'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-base font-mono font-semibold tabular-nums">
                    {formatUsd(Number(inst.amount))}
                  </span>
                  {(inst.status === 'pending' || inst.status === 'overdue') && (
                    <button
                      type="button"
                      disabled={busy === inst.id}
                      onClick={() => handlePay(inst.id)}
                      className="px-3.5 py-2 bg-energy text-white text-xs font-semibold rounded-md hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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

export default function ClientPortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bone p-8 text-center text-sm">Cargando...</div>}>
      <ClientPortalContent />
    </Suspense>
  );
}