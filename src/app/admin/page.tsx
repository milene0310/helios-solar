'use client';

import Link from 'next/link';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { formatUsd } from '@/lib/solar';

interface LeadRow {
  id: string;
  full_name: string;
  email: string;
  property_type: 'house' | 'business';
  coverage_pct: number;
  recommended_panels: number;
  system_kwp: number;
  estimated_investment: number;
  estimated_roi_years: number;
  status: string;
}

interface ProjectRow {
  id: string;
  lead_id: string | null;
  access_token: string;
  client_name: string;
  system_summary: { systemKwp?: number; panelsCount?: number };
  total_price: number;
  status: string;
  current_stage: number;
}

interface InstallmentRow {
  id: string;
  project_id: string;
  sequence: number;
  amount: number;
  status: string;
}

const STAGE_LABELS = ['', 'Relevamiento', 'Ingeniería', 'Equipos', 'Instalación', 'Encendido'];

export default function AdminPage() {
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [installments, setInstallments] = useState<InstallmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const data = await res.json();
      setLeads(data.leads ?? []);
      setProjects(data.projects ?? []);
      setInstallments(data.installments ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConvert = async (leadId: string) => {
    setBusyId(leadId);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? 'Error al convertir lead.');
        return;
      }
      setNotice(`Proyecto creado. Portal: /p/${data.project.access_token}`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleStage = async (projectId: string, nextStage: number) => {
    if (nextStage < 1 || nextStage > 5) return;
    setBusyId(projectId);
    try {
      await fetch(`/api/admin/projects/${projectId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: nextStage }),
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const activeProjectsCount = projects.filter(
    (p) => p.status === 'active' || p.status === 'proposal'
  ).length;
  const pendingQuotesCount =
    leads.filter((l) => l.status === 'new' || l.status === 'contacted').length +
    projects.filter((p) => p.status === 'proposal').length;
  const totalCollected = installments
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const upcomingDue = installments
    .filter((i) => i.status === 'pending' || i.status === 'overdue')
    .reduce((sum, i) => sum + Number(i.amount), 0);

  return (
    <div className="min-h-screen bg-bone text-graphite pb-16">
      <header className="bg-white border-b border-bone-border">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="font-display font-bold text-base">
              Helios Solar
            </Link>
            <span className="text-stone-300">/</span>
            <span className="text-graphite-muted">Panel Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/p/helios-mendez-2026"
              className="text-xs font-medium text-graphite-muted hover:text-graphite"
            >
              Ver portal demo
            </Link>
            <button
              type="button"
              onClick={loadData}
              className="px-3 py-1.5 border border-bone-border rounded-md text-xs font-medium inline-flex items-center gap-1.5 hover:bg-bone-subtle cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-bone-border rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-bone-border">
          <div className="p-5">
            <p className="text-xs text-graphite-muted">Proyectos activos</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold tabular-nums">
              {activeProjectsCount}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-graphite-muted">Presupuestos pendientes</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold text-solar tabular-nums">
              {pendingQuotesCount}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-graphite-muted">Total cobrado</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold text-emerald-700 tabular-nums">
              {formatUsd(totalCollected)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-graphite-muted">Cuotas por vencer</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold tabular-nums">
              {formatUsd(upcomingDue)}
            </p>
          </div>
        </div>

        {notice && (
          <div className="bg-white border border-emerald-700/30 rounded-md px-4 py-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        <section className="bg-white border border-bone-border rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-bone-border">
            <h2 className="text-base font-semibold">Bandeja de leads</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-bone/60 text-xs text-graphite-muted border-b border-bone-border">
                <tr>
                  <th className="py-3 px-6 font-medium">Cliente</th>
                  <th className="py-3 px-4 font-medium">Sistema</th>
                  <th className="py-3 px-4 font-medium text-right">Inversión</th>
                  <th className="py-3 px-4 font-medium">Estado</th>
                  <th className="py-3 px-6 font-medium text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bone-border">
                {leads.map((lead) => {
                  const project = projects.find((p) => p.lead_id === lead.id);
                  return (
                    <tr key={lead.id}>
                      <td className="py-3.5 px-6">
                        <p className="font-medium">{lead.full_name}</p>
                        <p className="text-xs text-graphite-muted">{lead.email}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                        {lead.recommended_panels} paneles ({lead.system_kwp} kWp) · {lead.coverage_pct}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatUsd(Number(lead.estimated_investment))}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {lead.status === 'converted' ? 'Convertido' : 'Nuevo'}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {project ? (
                          <Link
                            href={`/p/${project.access_token}`}
                            className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4"
                          >
                            <span>Abrir portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === lead.id}
                            onClick={() => handleConvert(lead.id)}
                            className="px-3 py-1.5 bg-graphite text-white text-xs font-medium rounded-md hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                          >
                            {busyId === lead.id ? 'Creando...' : 'Convertir en Proyecto'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white border border-bone-border rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-bone-border">
            <h2 className="text-base font-semibold">Proyectos y progreso de obra</h2>
          </div>
          <div className="divide-y divide-bone-border">
            {projects.map((p) => (
              <div
                key={p.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-medium text-sm">{p.client_name}</p>
                  <p className="text-xs text-graphite-muted font-mono tabular-nums">
                    Etapa {p.current_stage}/5 ({STAGE_LABELS[p.current_stage]}) ·{' '}
                    {formatUsd(Number(p.total_price))} · /p/{p.access_token}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === p.id || p.current_stage <= 1}
                    onClick={() => handleStage(p.id, p.current_stage - 1)}
                    className="px-2.5 py-1.5 border border-bone-border rounded text-xs disabled:opacity-40 cursor-pointer"
                  >
                    − Etapa
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id || p.current_stage >= 5}
                    onClick={() => handleStage(p.id, p.current_stage + 1)}
                    className="px-3 py-1.5 bg-solar-bright text-white rounded text-xs font-medium disabled:opacity-40 cursor-pointer"
                  >
                    + Avanzar
                  </button>
                  <Link
                    href={`/p/${p.access_token}`}
                    className="px-2.5 py-1.5 border border-bone-border rounded text-xs hover:bg-bone-subtle"
                  >
                    Portal
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}