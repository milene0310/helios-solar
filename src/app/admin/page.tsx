'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  RefreshCw,
  Users,
} from 'lucide-react';
import { HeliosLogo } from '@/components/HeliosLogo';

type AdminTab = 'overview' | 'leads' | 'projects';

interface LeadRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  property_type: 'house' | 'business';
  monthly_bill_usd: number;
  coverage_pct: number;
  recommended_panels: number;
  system_kwp: number;
  estimated_investment_usd: number;
  estimated_roi_years: number;
  status: 'new' | 'contacted' | 'converted' | 'archived';
  created_at: string;
}

interface ProjectRow {
  id: string;
  lead_id: string | null;
  client_name: string;
  client_email: string;
  address: string | null;
  access_token: string;
  status: string;
  current_stage: number;
  total_price_usd: number;
  panels_count: number | null;
  system_kwp: number | null;
  proposal_accepted_at: string | null;
  created_at: string;
}

interface InstallmentRow {
  id: string;
  project_id: string;
  sequence: number;
  title: string;
  percentage: number;
  amount_usd: number;
  status: 'paid' | 'pending' | 'locked' | 'overdue';
  due_date: string | null;
  paid_at: string | null;
  mp_payment_id: string | null;
}

const STAGE_LABELS: Record<number, string> = {
  1: 'Relevamiento',
  2: 'Ingeniería',
  3: 'Equipos',
  4: 'Instalación',
  5: 'Encendido',
};

const LEAD_STATUS_LABELS: Record<LeadRow['status'], string> = {
  new: 'Nuevo',
  contacted: 'Contactado',
  converted: 'Convertido',
  archived: 'Archivado',
};

const INSTALLMENT_STATUS_LABELS: Record<InstallmentRow['status'], string> = {
  paid: 'Pagada',
  pending: 'Pendiente',
  locked: 'Bloqueada',
  overdue: 'Vencida',
};

function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function formatDate(iso: string | null) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-UY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

async function parseJsonSafe(res: Response) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [installments, setInstallments] = useState<InstallmentRow[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || 'No se pudieron cargar los datos.');
      }

      const nextLeads: LeadRow[] = Array.isArray(data.leads) ? data.leads : [];
      const nextProjects: ProjectRow[] = Array.isArray(data.projects) ? data.projects : [];
      const nextInstallments: InstallmentRow[] = Array.isArray(data.installments)
        ? data.installments
        : [];

      setLeads(nextLeads);
      setProjects(nextProjects);
      setInstallments(nextInstallments);
      setSelectedProjectId((prev) => {
        if (prev && nextProjects.some((p) => p.id === prev)) return prev;
        return nextProjects[0]?.id ?? '';
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConvertLead = async (leadId: string) => {
    setBusyId(leadId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo convertir el lead.');
      }
      setNotice('Lead convertido en proyecto con sus 3 cuotas.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir el lead.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateStage = async (projectId: string, nextStage: number) => {
    if (nextStage < 1 || nextStage > 5) return;
    setBusyId(projectId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_stage: nextStage }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo actualizar la etapa.');
      }
      setNotice(`Etapa actualizada a ${nextStage}/5 · ${STAGE_LABELS[nextStage]}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar la etapa.');
    } finally {
      setBusyId(null);
    }
  };

  const activeProjectsCount = projects.filter(
    (p) => p.status === 'active' || p.status === 'proposal'
  ).length;
  const newLeadsCount = leads.filter((l) => l.status === 'new').length;
  const pendingQuotesCount =
    leads.filter((l) => l.status === 'new' || l.status === 'contacted').length +
    projects.filter((p) => p.status === 'proposal').length;
  const totalCollectedUsd = installments
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount_usd || 0), 0);
  const upcomingDueUsd = installments
    .filter((i) => i.status === 'pending' || i.status === 'overdue')
    .reduce((sum, i) => sum + Number(i.amount_usd || 0), 0);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;
  const selectedInstallments = selectedProject
    ? installments
        .filter((i) => i.project_id === selectedProject.id)
        .sort((a, b) => a.sequence - b.sequence)
    : [];

  return (
    <div className="min-h-screen bg-bone flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-60 bg-white border-b lg:border-b-0 lg:border-r border-bone-border shrink-0">
        <div className="px-5 py-5 border-b border-bone-border hidden lg:block">
          <Link href="/" className="inline-flex">
            <HeliosLogo size={22} />
          </Link>
          <p className="text-xs text-graphite-muted mt-1">Panel equipo</p>
        </div>

        <nav className="flex lg:flex-col gap-1 p-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-bone-subtle text-graphite'
                : 'text-graphite-muted hover:text-graphite hover:bg-bone/60'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Resumen</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'leads'
                ? 'bg-bone-subtle text-graphite'
                : 'text-graphite-muted hover:text-graphite hover:bg-bone/60'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Leads</span>
            </span>
            {newLeadsCount > 0 && (
              <span className="font-mono text-xs tabular-nums text-solar">{newLeadsCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('projects')}
            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'projects'
                ? 'bg-bone-subtle text-graphite'
                : 'text-graphite-muted hover:text-graphite hover:bg-bone/60'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <FolderKanban className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Proyectos</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-graphite-muted">
              {projects.length}
            </span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-bone-border px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-graphite-muted">
            <Link href="/" className="lg:hidden inline-flex">
              <HeliosLogo size={20} showWordmark={false} />
            </Link>
            <span className="hidden sm:inline">Equipo Helios</span>
            <span className="hidden sm:inline" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-graphite">
              {activeTab === 'overview'
                ? 'Resumen ejecutivo'
                : activeTab === 'leads'
                  ? 'Bandeja de leads'
                  : 'Gestión de proyectos'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3 py-1.5 border border-bone-border bg-white text-graphite text-xs font-medium rounded-md hover:bg-bone-subtle transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Actualizar</span>
            </button>
            <Link
              href="/"
              className="px-3 py-1.5 bg-bone-subtle text-graphite text-xs font-medium rounded-md hover:bg-slate-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Inicio</span>
            </Link>
          </div>
        </header>

        <div className="max-w-[1140px] px-4 sm:px-8 py-8 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          {notice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg px-4 py-3 inline-flex items-center gap-2 w-full">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-bone-border rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-bone-border">
            <div className="p-5">
              <p className="text-xs text-graphite-muted">Proyectos activos</p>
              <p className="mt-2 text-2xl sm:text-3xl font-mono font-semibold text-graphite tabular-nums">
                {activeProjectsCount}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-graphite-muted">Presupuestos pendientes</p>
              <p className="mt-2 text-2xl sm:text-3xl font-mono font-semibold text-solar tabular-nums">
                {pendingQuotesCount}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-graphite-muted">Total cobrado</p>
              <p className="mt-2 text-2xl sm:text-3xl font-mono font-semibold text-emerald-700 tabular-nums">
                {formatUsd(totalCollectedUsd)}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-graphite-muted">Cuotas por cobrar</p>
              <p className="mt-2 text-2xl sm:text-3xl font-mono font-semibold text-graphite tabular-nums">
                {formatUsd(upcomingDueUsd)}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-bone-border rounded-lg p-10 text-center text-sm text-graphite-muted">
              Cargando datos de Helios Solar...
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === 'overview' && (
                <section className="bg-white border border-bone-border rounded-lg overflow-hidden">
                  <div className="px-6 py-4 border-b border-bone-border flex items-center justify-between gap-4">
                    <h2 className="text-base font-semibold text-graphite">
                      Proyectos en seguimiento
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('leads')}
                      className="text-xs font-medium text-solar hover:underline cursor-pointer"
                    >
                      Ver bandeja de leads
                    </button>
                  </div>

                  {projects.length === 0 ? (
                    <p className="p-8 text-sm text-graphite-muted text-center">
                      Todavía no hay proyectos cargados.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-bone text-xs text-graphite-muted border-b border-bone-border">
                          <tr>
                            <th className="py-3 px-6 font-medium">Cliente</th>
                            <th className="py-3 px-4 font-medium">Etapa</th>
                            <th className="py-3 px-4 font-medium text-right">Cobrado</th>
                            <th className="py-3 px-4 font-medium text-right">Total</th>
                            <th className="py-3 px-6 font-medium text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-bone-border">
                          {projects.map((p) => {
                            const paidUsd = installments
                              .filter((i) => i.project_id === p.id && i.status === 'paid')
                              .reduce((sum, i) => sum + Number(i.amount_usd || 0), 0);
                            return (
                              <tr key={p.id} className="hover:bg-bone/60 transition-colors">
                                <td className="py-3.5 px-6 whitespace-nowrap">
                                  <p className="font-medium text-graphite">{p.client_name}</p>
                                  <p className="text-xs text-graphite-muted">{p.client_email}</p>
                                </td>
                                <td className="py-3.5 px-4 text-xs text-graphite whitespace-nowrap">
                                  {p.current_stage}/5 · {STAGE_LABELS[p.current_stage] ?? 'Etapa'}
                                </td>
                                <td className="py-3.5 px-4 font-mono text-xs text-right text-emerald-700 tabular-nums whitespace-nowrap">
                                  {formatUsd(paidUsd)}
                                </td>
                                <td className="py-3.5 px-4 font-mono text-xs text-right text-graphite tabular-nums whitespace-nowrap">
                                  {formatUsd(p.total_price_usd)}
                                </td>
                                <td className="py-3.5 px-6 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProjectId(p.id);
                                      setActiveTab('projects');
                                    }}
                                    className="text-xs font-medium text-graphite hover:text-solar underline underline-offset-4 cursor-pointer"
                                  >
                                    Gestionar
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* LEADS */}
              {activeTab === 'leads' && (
                <section className="bg-white border border-bone-border rounded-lg overflow-hidden">
                  <div className="px-6 py-4 border-b border-bone-border">
                    <h2 className="text-base font-semibold text-graphite">
                      Solicitudes desde la calculadora
                    </h2>
                    <p className="text-xs text-graphite-muted mt-0.5">
                      Convertí un lead en proyecto para crear automáticamente sus 3 cuotas y su
                      enlace privado.
                    </p>
                  </div>

                  {leads.length === 0 ? (
                    <p className="p-8 text-sm text-graphite-muted text-center">
                      No hay solicitudes todavía.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-bone text-xs text-graphite-muted border-b border-bone-border">
                          <tr>
                            <th className="py-3 px-6 font-medium">Lead</th>
                            <th className="py-3 px-4 font-medium">Sistema</th>
                            <th className="py-3 px-4 font-medium text-right">Inversión est.</th>
                            <th className="py-3 px-4 font-medium">Estado</th>
                            <th className="py-3 px-6 font-medium text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-bone-border">
                          {leads.map((lead) => {
                            const existingProject = projects.find((p) => p.lead_id === lead.id);
                            return (
                              <tr key={lead.id} className="hover:bg-bone/60 transition-colors">
                                <td className="py-4 px-6">
                                  <p className="font-medium text-graphite">{lead.full_name}</p>
                                  <p className="text-xs text-graphite-muted">
                                    {lead.email} · {formatDate(lead.created_at)}
                                  </p>
                                </td>
                                <td className="py-4 px-4 text-xs text-graphite whitespace-nowrap">
                                  <p className="font-mono tabular-nums">
                                    {lead.recommended_panels} paneles ({lead.system_kwp} kWp)
                                  </p>
                                  <p className="text-graphite-muted">
                                    {lead.property_type === 'house' ? 'Casa' : 'Comercio'} ·{' '}
                                    {lead.coverage_pct}% · ROI {lead.estimated_roi_years}a
                                  </p>
                                </td>
                                <td className="py-4 px-4 text-right font-mono text-xs text-graphite tabular-nums whitespace-nowrap">
                                  {formatUsd(lead.estimated_investment_usd)}
                                </td>
                                <td className="py-4 px-4 text-xs whitespace-nowrap">
                                  <span
                                    className={
                                      lead.status === 'converted'
                                        ? 'font-medium text-emerald-700'
                                        : lead.status === 'new'
                                          ? 'font-medium text-solar'
                                          : 'text-graphite-muted'
                                    }
                                  >
                                    {LEAD_STATUS_LABELS[lead.status]}
                                  </span>
                                </td>
                                <td className="py-4 px-6 text-right whitespace-nowrap">
                                  {existingProject ? (
                                    <Link
                                      href={`/p/${existingProject.access_token}`}
                                      className="px-3 py-1.5 border border-bone-border rounded-md text-xs font-medium text-graphite hover:bg-bone-subtle transition-colors inline-flex items-center gap-1.5"
                                    >
                                      <span>Abrir portal</span>
                                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    </Link>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={busyId === lead.id}
                                      onClick={() => handleConvertLead(lead.id)}
                                      className="px-3.5 py-1.5 bg-graphite text-white text-xs font-medium rounded-md hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      {busyId === lead.id
                                        ? 'Convirtiendo...'
                                        : 'Convertir en proyecto'}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* PROJECTS */}
              {activeTab === 'projects' && (
                <div className="space-y-6">
                  {projects.length === 0 ? (
                    <div className="bg-white border border-bone-border rounded-lg p-8 text-center text-sm text-graphite-muted">
                      Todavía no hay proyectos para gestionar.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        {projects.map((p) => {
                          const active = selectedProject?.id === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setSelectedProjectId(p.id)}
                              className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-graphite text-white border-graphite'
                                  : 'bg-white text-graphite border-bone-border hover:bg-bone-subtle'
                              }`}
                            >
                              {p.client_name}
                            </button>
                          );
                        })}
                      </div>

                      {selectedProject && (
                        <div className="space-y-6">
                          <section className="bg-white border border-bone-border rounded-lg p-6 space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-bone-border">
                              <div>
                                <h2 className="text-xl font-semibold text-graphite">
                                  {selectedProject.client_name}
                                </h2>
                                <p className="mt-1 text-xs text-graphite-muted">
                                  {selectedProject.client_email}
                                  {selectedProject.address ? ` · ${selectedProject.address}` : ''}
                                </p>
                                <p className="mt-1 text-xs font-mono text-graphite-muted">
                                  Código de acceso: {selectedProject.access_token}
                                </p>
                              </div>

                              <Link
                                href={`/p/${selectedProject.access_token}`}
                                className="px-3.5 py-1.5 border border-bone-border rounded-md text-xs font-medium text-graphite hover:bg-bone-subtle inline-flex items-center gap-1.5 whitespace-nowrap self-start"
                              >
                                <span>Abrir portal cliente</span>
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>

                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm font-medium text-graphite">
                                  Etapa actual: {selectedProject.current_stage}/5 ·{' '}
                                  {STAGE_LABELS[selectedProject.current_stage] ?? 'En curso'}
                                </p>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={
                                      selectedProject.current_stage <= 1 ||
                                      busyId === selectedProject.id
                                    }
                                    onClick={() =>
                                      handleUpdateStage(
                                        selectedProject.id,
                                        selectedProject.current_stage - 1
                                      )
                                    }
                                    className="px-3 py-1.5 border border-bone-border rounded-md text-xs font-medium text-graphite hover:bg-bone-subtle disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                  >
                                    Retroceder
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      selectedProject.current_stage >= 5 ||
                                      busyId === selectedProject.id
                                    }
                                    onClick={() =>
                                      handleUpdateStage(
                                        selectedProject.id,
                                        selectedProject.current_stage + 1
                                      )
                                    }
                                    className="px-3.5 py-1.5 bg-solar-bright text-graphite font-semibold rounded-md text-xs hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                  >
                                    Avanzar etapa
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                {[1, 2, 3, 4, 5].map((stage) => {
                                  const isDone = stage < selectedProject.current_stage;
                                  const isCurrent = stage === selectedProject.current_stage;
                                  return (
                                    <button
                                      key={stage}
                                      type="button"
                                      disabled={busyId === selectedProject.id}
                                      onClick={() => handleUpdateStage(selectedProject.id, stage)}
                                      className={`px-3 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                                        isCurrent
                                          ? 'border-solar-bright bg-solar-soft/70 text-graphite'
                                          : isDone
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                            : 'border-bone-border bg-bone/50 text-graphite-muted hover:text-graphite'
                                      }`}
                                    >
                                      <p className="font-mono text-xs tabular-nums">Etapa {stage}</p>
                                      <p className="text-xs font-medium mt-0.5">
                                        {STAGE_LABELS[stage]}
                                      </p>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </section>

                          <section className="bg-white border border-bone-border rounded-lg p-6">
                            <h3 className="text-base font-semibold text-graphite pb-3 border-b border-bone-border">
                              Plan de cuotas ({formatUsd(selectedProject.total_price_usd)})
                            </h3>
                            <div className="divide-y divide-bone-border">
                              {selectedInstallments.length === 0 ? (
                                <p className="py-4 text-sm text-graphite-muted">
                                  No hay cuotas asociadas a este proyecto.
                                </p>
                              ) : (
                                selectedInstallments.map((inst) => (
                                  <div
                                    key={inst.id}
                                    className="py-3.5 flex items-center justify-between gap-4"
                                  >
                                    <div>
                                      <p className="text-sm font-medium text-graphite">
                                        {inst.sequence}. {inst.title} ({inst.percentage}%)
                                      </p>
                                      <p className="text-xs text-graphite-muted font-mono tabular-nums">
                                        {INSTALLMENT_STATUS_LABELS[inst.status]}
                                        {inst.mp_payment_id
                                          ? ` · ${inst.mp_payment_id}`
                                          : inst.due_date
                                            ? ` · Vence ${formatDate(inst.due_date)}`
                                            : ''}
                                      </p>
                                    </div>
                                    <span className="text-sm font-mono font-semibold text-graphite tabular-nums">
                                      {formatUsd(inst.amount_usd)}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </section>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}