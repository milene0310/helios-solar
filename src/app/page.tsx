'use client';

import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { SolarCalculator } from '@/components/SolarCalculator';
import { calculateSolarSystem, formatUsd } from '@/lib/solar';
import type { SolarCalculationInput } from '@/types/solar';

export default function HomePage() {
  const [calcInput, setCalcInput] = useState<SolarCalculationInput>({
    monthlyBillUsd: 240,
    propertyType: 'house',
    coveragePct: 80,
  });

  const calcResult = calculateSolarSystem(calcInput);
  const contactRef = useRef<HTMLElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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

    const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    // En Fase 2 conectaremos este envío a POST /api/leads (Supabase)
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-bone text-graphite">
      <header className="sticky top-0 z-30 bg-bone/95 backdrop-blur-sm border-b border-bone-border">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a href="#inicio" className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            Helios Solar
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-graphite-soft">
            <a href="#calculadora" className="hover:text-graphite transition-colors">
              Calculadora
            </a>
            <a href="#contacto" className="hover:text-graphite transition-colors">
              Presupuesto
            </a>
          </nav>
          <a
            href="#calculadora"
            className="px-4 py-2 bg-graphite text-white text-sm font-medium rounded-md hover:bg-zinc-800 transition-colors whitespace-nowrap"
          >
            Calcular ahorro
          </a>
        </div>
      </header>

      <section id="inicio" className="py-16 sm:py-24">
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
              el avance de tu instalación, entregables en PDF y pagos en 3 cuotas desde un portal
              privado.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#calculadora"
                className="px-6 py-3 bg-graphite text-white text-sm font-medium rounded-md hover:bg-zinc-800 transition-colors inline-flex items-center gap-2"
              >
                <span>Ir a la calculadora</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 border-y border-bone-border divide-y lg:divide-y-0 lg:divide-x divide-bone-border">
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

      <SolarCalculator
        input={calcInput}
        result={calcResult}
        onChangeInput={setCalcInput}
        onRequestQuote={scrollToContact}
      />

      <section id="contacto" ref={contactRef} className="py-20 sm:py-24 border-t border-bone-border">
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
              <div className="py-8 space-y-3">
                <div className="inline-flex items-center gap-2 text-emerald-700 font-medium text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Solicitud lista</span>
                </div>
                <h3 className="text-xl font-semibold">
                  ¡Gracias, {fullName}! En la Fase 2 guardaremos este lead en Supabase.
                </h3>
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
                    className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Correo electrónico *"
                    className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm"
                  />
                </div>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Teléfono o WhatsApp"
                  className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm"
                />
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas sobre tu techo o consumo (opcional)"
                  className="w-full px-3.5 py-2.5 border border-bone-border rounded-md text-sm resize-none"
                />
                {formError && <p className="text-sm text-red-700">{formError}</p>}
                <button
                  type="submit"
                  className="px-6 py-3 bg-graphite text-white text-sm font-medium rounded-md hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Enviar solicitud de presupuesto
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}