'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Clock, Mail, MapPin, Phone, X } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { HeliosLogo } from '@/components/HeliosLogo';
import { SolarCalculator } from '@/components/SolarCalculator';
import { calculateSolarSystem, formatUsd } from '@/lib/solar';
import type { SolarCalculationInput } from '@/types/solar';

export default function HomePage() {
  const router = useRouter();
  const [calcInput, setCalcInput] = useState<SolarCalculationInput>({
    monthlyBillUsd: 240,
    propertyType: 'house',
    coveragePct: 80,
  });

  const calcResult = calculateSolarSystem(calcInput);
  const contactRef = useRef<HTMLElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Lead form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Portal clientes modal
  const [showAccess, setShowAccess] = useState(false);
  const [accessQuery, setAccessQuery] = useState('');
  const [accessError, setAccessError] = useState<string | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(false);

  const scrollToContact = () => {
    setSubmitted(false);
    setFormError(null);
    contactRef.current?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => nameInputRef.current?.focus(), 400);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSending(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          notes,
          monthlyBillUsd: calcResult.monthlyBillUsd,
          propertyType: calcResult.propertyType,
          coveragePct: calcResult.coveragePct,
          recommendedPanels: calcResult.recommendedPanels,
          systemKwp: calcResult.systemKwp,
          estimatedInvestmentUsd: calcResult.estimatedInvestmentUsd,
          estimatedMonthlySavingsUsd: calcResult.estimatedMonthlySavingsUsd,
          estimatedRoiYears: calcResult.roiYears,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFormError(data.error ?? 'Error al enviar la solicitud.');
        return;
      }
      setSubmitted(true);
    } catch {
      setFormError('No se pudo conectar con el servidor.');
    } finally {
      setSending(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setAccessError(null);
    setCheckingAccess(true);
    try {
      const res = await fetch('/api/portal/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: accessQuery }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAccessError(data.error ?? 'No encontramos una obra con ese dato.');
        return;
      }
      setShowAccess(false);
      router.push(`/p/${data.token}`);
    } catch {
      setAccessError('Error al consultar el portal.');
    } finally {
      setCheckingAccess(false);
    }
  };

  return (
    <div className="min-h-screen bg-bone text-graphite">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-bone-border">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a href="#inicio" aria-label="Helios Solar inicio">
            <HeliosLogo size={26} />
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-graphite-soft">
            <a href="#proceso" className="hover:text-graphite transition-colors">
              Proceso
            </a>
            <a href="#calculadora" className="hover:text-graphite transition-colors">
              Calculadora
            </a>
            <a href="#contacto" className="hover:text-graphite transition-colors">
              Presupuesto
            </a>
            <button
              type="button"
              onClick={() => {
                setAccessError(null);
                setShowAccess(true);
              }}
              className="hover:text-energy transition-colors cursor-pointer"
            >
              Portal clientes
            </button>
            <Link href="/admin" className="hover:text-graphite transition-colors">
              Panel equipo
            </Link>
          </nav>
          <a
            href="#calculadora"
            className="px-4 py-2 bg-graphite text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Calcular ahorro
          </a>
        </div>
      </header>

      <section id="inicio" className="bg-white py-16 sm:py-22 border-b border-bone-border">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-solar mb-4">
              Ingeniería solar residencial y comercial
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] tracking-tight text-balance">
              Reducí hasta el 95% de tu factura eléctrica con control total de obra
            </h1>
            <p className="mt-6 text-base sm:text-lg text-graphite-muted leading-relaxed max-w-2xl">
              Calculá tu inversión en dólares en tiempo real, recibí una propuesta formal y seguí
              el avance de tu instalación y pagos en 3 cuotas desde tu portal privado.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#calculadora"
                className="px-6 py-3 bg-graphite text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors inline-flex items-center gap-2"
              >
                <span>Ir a la calculadora</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setAccessError(null);
                  setShowAccess(true);
                }}
                className="px-5 py-3 text-sm font-medium text-energy hover:text-sky-800 underline underline-offset-4 cursor-pointer"
              >
                Portal clientes
              </button>
            </div>
          </div>

          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 border-y border-bone-border divide-y lg:divide-y-0 lg:divide-x divide-bone-border">
            <div className="py-6 lg:pr-8">
              <p className="text-2xl font-mono font-semibold tabular-nums">4.1 – 5.2 años</p>
              <p className="mt-1 text-xs text-graphite-muted">Retorno promedio en USD</p>
            </div>
            <div className="py-6 pl-6 lg:px-8">
              <p className="text-2xl font-mono font-semibold tabular-nums">25 años</p>
              <p className="mt-1 text-xs text-graphite-muted">Garantía lineal de generación</p>
            </div>
            <div className="py-6 lg:px-8">
              <p className="text-2xl font-mono font-semibold tabular-nums">30 / 40 / 30</p>
              <p className="mt-1 text-xs text-graphite-muted">Esquema de pago por hitos</p>
            </div>
            <div className="py-6 pl-6 lg:pl-8">
              <p className="text-2xl font-mono font-semibold tabular-nums">5 etapas</p>
              <p className="mt-1 text-xs text-graphite-muted">Seguimiento digital de obra</p>
            </div>
          </div>
        </div>
      </section>

      <section id="proceso" className="py-16 sm:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-medium text-solar mb-2">Cómo trabajamos</p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-10">
            Tres pasos claros desde la consulta hasta el encendido
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-bone-border rounded-lg p-6">
              <p className="font-mono text-xs text-solar font-semibold mb-2">01</p>
              <h3 className="text-base font-semibold">Relevamiento técnico</h3>
              <p className="mt-2 text-sm text-graphite-muted leading-relaxed">
                Visitamos tu propiedad, medimos sombras y orientación, y definimos la potencia real
                sin sobredimensionar tu inversión.
              </p>
            </div>
            <div className="bg-white border border-bone-border rounded-lg p-6">
              <p className="font-mono text-xs text-solar font-semibold mb-2">02</p>
              <h3 className="text-base font-semibold">Ingeniería e instalación</h3>
              <p className="mt-2 text-sm text-graphite-muted leading-relaxed">
                Aprobás la propuesta en el Portal clientes, gestionamos trámites ante distribuidora
                y ejecutamos el montaje certificado.
              </p>
            </div>
            <div className="bg-white border border-bone-border rounded-lg p-6">
              <p className="font-mono text-xs text-solar font-semibold mb-2">03</p>
              <h3 className="text-base font-semibold">Encendido y garantía</h3>
              <p className="mt-2 text-sm text-graphite-muted leading-relaxed">
                Pruebas de generación, conexión del medidor bidireccional y 25 años de respaldo
                lineal de producción.
              </p>
            </div>
          </div>
        </div>
      </section>

      <SolarCalculator
        input={calcInput}
        result={calcResult}
        onChangeInput={setCalcInput}
        onRequestQuote={scrollToContact}
      />

      <section id="contacto" ref={contactRef} className="py-20 border-t border-bone-border">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-medium text-solar">Presupuesto formal</p>
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
              Tu cálculo queda precargado automáticamente
            </h2>
            <div className="bg-bone-subtle border border-bone-border rounded-lg p-6 text-sm divide-y divide-bone-border">
              <div className="py-2.5 flex justify-between">
                <span className="text-graphite-muted">Sistema</span>
                <span className="font-mono tabular-nums">
                  {calcResult.recommendedPanels} paneles ({calcResult.systemKwp} kWp)
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-graphite-muted">Inversión est.</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatUsd(calcResult.estimatedInvestmentUsd)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-graphite-muted">Ahorro mensual</span>
                <span className="font-mono tabular-nums text-solar">
                  {formatUsd(calcResult.estimatedMonthlySavingsUsd)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-graphite-muted">ROI estimado</span>
                <span className="font-mono tabular-nums">{calcResult.roiYears} años</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-bone-border rounded-lg p-6 sm:p-8">
            {submitted ? (
              <div className="py-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-emerald-700 font-medium text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Solicitud registrada</span>
                </div>
                <h3 className="text-xl font-semibold">
                  ¡Gracias, {fullName}! Recibimos tu solicitud de presupuesto.
                </h3>
                <p className="text-sm text-graphite-muted">
                  Nuestro equipo técnico te contactará en menos de 24 h hábiles con la propuesta
                  detallada.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-4 py-2 border border-bone-border rounded-md text-xs font-medium hover:bg-bone-subtle cursor-pointer"
                >
                  Enviar otra consulta
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    ref={nameInputRef}
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nombre y apellido *"
                    className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm bg-bone/30 focus:bg-white focus:border-graphite focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Correo electrónico *"
                    className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm bg-bone/30 focus:bg-white focus:border-graphite focus:outline-none"
                  />
                </div>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Teléfono o WhatsApp"
                  className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm bg-bone/30 focus:bg-white focus:border-graphite focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas sobre tu techo o consumo (opcional)"
                  className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm bg-bone/30 focus:bg-white focus:border-graphite focus:outline-none resize-none"
                />
                {formError && <p className="text-sm text-red-700">{formError}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="px-6 py-3 bg-graphite text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {sending ? 'Enviando...' : 'Solicitar presupuesto formal'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-300 pt-14 pb-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-800">
            <div className="md:col-span-5 space-y-3">
              <HeliosLogo size={24} inverted />
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                Ingeniería, provisión e instalación de sistemas solares fotovoltaicos residenciales
                y comerciales con seguimiento digital de obra.
              </p>
            </div>
            <div className="md:col-span-4 space-y-2.5 text-xs">
              <p className="text-sm font-semibold text-white mb-3">Contacto</p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Av. Italia 4215, Oficina 302 — Montevideo</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>+598 99 480 210 (WhatsApp y llamadas)</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>hola@heliossolar.uy</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Lunes a viernes · 09:00 a 18:00 hs</span>
              </p>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-xs">
              <p className="text-sm font-semibold text-white mb-3">Accesos</p>
              <ul className="space-y-2">
                <li>
                  <a href="#calculadora" className="hover:text-amber-400 transition-colors">
                    Calculadora solar
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setShowAccess(true)}
                    className="hover:text-amber-400 transition-colors cursor-pointer"
                  >
                    Portal clientes
                  </button>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-amber-400 transition-colors">
                    Panel equipo
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>© 2025 Helios Solar. Todos los derechos reservados.</span>
            <span>Precios expresados en dólares estadounidenses (USD).</span>
          </div>
        </div>
      </footer>

      {showAccess && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAccess(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Portal clientes</h2>
                <p className="mt-1 text-xs text-graphite-muted">
                  Ingresá tu código de obra o correo electrónico para ver tu avance y cuotas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAccess(false)}
                aria-label="Cerrar"
                className="p-1.5 text-slate-400 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLookup} className="space-y-3">
              <input
                type="text"
                autoFocus
                required
                value={accessQuery}
                onChange={(e) => setAccessQuery(e.target.value)}
                placeholder="Ej. helios-mendez-2026 o tu correo"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-md text-sm focus:border-slate-900 focus:outline-none"
              />
              {accessError && <p className="text-xs text-red-700">{accessError}</p>}
              <button
                type="submit"
                disabled={checkingAccess}
                className="w-full py-2.5 bg-graphite text-white text-sm font-medium rounded-md hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {checkingAccess ? 'Buscando...' : 'Ingresar al portal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}