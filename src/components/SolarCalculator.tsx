'use client';

import { ArrowRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { buildCoverageDescription, formatUsd } from '@/lib/solar';
import type {
  CoveragePct,
  PropertyType,
  SolarCalculationInput,
  SolarCalculationResult,
} from '@/types/solar';

interface SolarCalculatorProps {
  input: SolarCalculationInput;
  result: SolarCalculationResult;
  onChangeInput: (next: SolarCalculationInput) => void;
  onRequestQuote: () => void;
}

const COVERAGE_OPTIONS: CoveragePct[] = [50, 80, 100];

export function SolarCalculator({
  input,
  result,
  onChangeInput,
  onRequestQuote,
}: SolarCalculatorProps) {
  const roiRoundedYear = Math.min(15, Math.max(1, Math.round(result.roiYears)));

  return (
    <section
      id="calculadora"
      className="py-20 sm:py-24 border-t border-bone-border scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-solar mb-2">Calculadora interactiva</p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-graphite text-balance">
            Dimensioná tu sistema solar y proyectá tu ahorro a 15 años
          </h2>
          <p className="mt-3 text-base text-graphite-muted leading-relaxed">
            Ajustá tu factura mensual en dólares, el tipo de propiedad y la cobertura deseada. Los
            cálculos contemplan ajuste tarifario anual conservador del 3% y degradación del panel
            del 0,5%.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-5 bg-white border border-bone-border rounded-lg p-6 sm:p-8 space-y-8">
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <label htmlFor="monthly-bill-input" className="text-sm font-medium text-graphite">
                  Gasto mensual promedio de luz
                </label>
                <div className="flex items-center gap-1.5 border border-bone-border rounded-md px-3 py-1.5 bg-bone/50">
                  <span className="text-xs font-medium text-graphite-muted">USD</span>
                  <input
                    id="monthly-bill-input"
                    type="number"
                    min={40}
                    max={5000}
                    step={10}
                    value={input.monthlyBillUsd}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        onChangeInput({
                          ...input,
                          monthlyBillUsd: Math.max(40, Math.min(5000, val)),
                        });
                      }
                    }}
                    className="w-20 text-right font-mono text-sm font-medium text-graphite bg-transparent focus:outline-none tabular-nums"
                  />
                </div>
              </div>
              <input
                type="range"
                min={60}
                max={1500}
                step={10}
                value={Math.min(1500, input.monthlyBillUsd)}
                onChange={(e) =>
                  onChangeInput({ ...input, monthlyBillUsd: Number(e.target.value) })
                }
                className="w-full h-1.5 rounded-full appearance-none bg-bone-border accent-amber-600 cursor-pointer"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-graphite-muted font-mono tabular-nums">
                <span>USD 60</span>
                <span>USD 750</span>
                <span>USD 1,500+</span>
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-graphite mb-3">
                Tipo de propiedad
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-bone-subtle rounded-md">
                {(
                  [
                    { value: 'house', label: 'Casa' },
                    { value: 'business', label: 'Comercio' },
                  ] as { value: PropertyType; label: string }[]
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChangeInput({ ...input, propertyType: option.value })}
                    className={`py-2.5 px-4 text-sm font-medium rounded transition-colors cursor-pointer ${
                      input.propertyType === option.value
                        ? 'bg-white text-graphite shadow-xs'
                        : 'text-graphite-muted hover:text-graphite'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-graphite mb-3">
                Cobertura energética deseada
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-bone-subtle rounded-md">
                {COVERAGE_OPTIONS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => onChangeInput({ ...input, coveragePct: pct })}
                    className={`py-2.5 px-3 text-sm font-mono font-medium rounded transition-colors cursor-pointer tabular-nums ${
                      input.coveragePct === pct
                        ? 'bg-white text-graphite shadow-xs'
                        : 'text-graphite-muted hover:text-graphite'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-graphite-muted">
                {buildCoverageDescription(input.coveragePct)}.
              </p>
            </div>

            <div className="pt-5 border-t border-bone-border space-y-2 text-xs text-graphite-muted">
              <div className="flex justify-between gap-4">
                <span>Potencia del sistema</span>
                <span className="font-mono text-graphite tabular-nums">
                  {result.systemKwp} kWp ({result.recommendedPanels} × {result.panelWattage}W)
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Superficie estimada</span>
                <span className="font-mono text-graphite tabular-nums">{result.roofAreaSqm} m²</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Inversor sugerido</span>
                <span className="text-graphite text-right">{result.inverterModel}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>CO₂ evitado por año</span>
                <span className="font-mono text-graphite tabular-nums">
                  {result.annualCo2SavedTons} t
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onRequestQuote}
              className="w-full py-3 px-5 bg-graphite text-white text-sm font-medium rounded-md hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Solicitar presupuesto formal con este cálculo</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-bone-border rounded-lg bg-white divide-y sm:divide-y-0 sm:divide-x divide-bone-border">
              <div className="p-5">
                <p className="text-xs text-graphite-muted">Paneles</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold text-graphite tabular-nums">
                  {result.recommendedPanels}
                </p>
                <p className="mt-1 text-xs text-graphite-muted tabular-nums">
                  {result.systemKwp} kWp totales
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-graphite-muted">Inversión est.</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold text-graphite tabular-nums">
                  {formatUsd(result.estimatedInvestmentUsd)}
                </p>
                <p className="mt-1 text-xs text-graphite-muted">Llave en mano</p>
              </div>
              <div className="p-5">
                <p className="text-xs text-graphite-muted">Ahorro mensual</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold text-solar tabular-nums">
                  {formatUsd(result.estimatedMonthlySavingsUsd)}
                </p>
                <p className="mt-1 text-xs text-graphite-muted tabular-nums">
                  {formatUsd(result.estimatedAnnualSavingsUsd)} / año
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-graphite-muted">Retorno (ROI)</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold text-graphite tabular-nums">
                  {result.roiYears} años
                </p>
                <p className="mt-1 text-xs text-graphite-muted">Garantía 25 años</p>
              </div>
            </div>

            <div className="bg-white border border-bone-border rounded-lg p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-graphite tracking-tight">
                    Ahorro neto acumulado a 15 años
                  </h3>
                  <p className="mt-1 text-xs text-graphite-muted">
                    Punto de equilibrio estimado en el año{' '}
                    <span className="font-mono tabular-nums text-solar">{result.roiYears}</span>.
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-graphite-muted">Ganancia neta al año 15</p>
                  <p className="text-xl font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatUsd(result.netSavings15YearsUsd)}
                  </p>
                </div>
              </div>

              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={result.projection}
                    margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="heliosAmberFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#d97706" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd2" vertical={false} />
                    <XAxis
                      dataKey="year"
                      tickFormatter={(v) => `A${v}`}
                      tick={{ fontSize: 12, fill: '#66666e' }}
                      axisLine={{ stroke: '#e2ddd2' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) =>
                        v === 0 ? '$0' : `${v < 0 ? '-' : ''}$${Math.round(Math.abs(v) / 1000)}k`
                      }
                      tick={{ fontSize: 12, fill: '#66666e' }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const point = payload[0].payload;
                        return (
                          <div className="bg-zinc-950 text-white px-4 py-3 rounded-md text-xs shadow-lg space-y-1">
                            <p className="font-semibold text-amber-400">Año {point.year}</p>
                            <div className="flex justify-between gap-6 font-mono tabular-nums">
                              <span className="text-zinc-300">Balance neto:</span>
                              <span
                                className={
                                  point.netPositionUsd >= 0 ? 'text-emerald-400' : 'text-zinc-100'
                                }
                              >
                                {formatUsd(point.netPositionUsd)}
                              </span>
                            </div>
                            <div className="flex justify-between gap-6 font-mono tabular-nums">
                              <span className="text-zinc-300">Ahorro acumulado:</span>
                              <span>{formatUsd(point.cumulativeSavingsUsd)}</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine y={0} stroke="#18181b" strokeWidth={1} strokeOpacity={0.5} />
                    <ReferenceLine
                      x={roiRoundedYear}
                      stroke="#b45309"
                      strokeDasharray="4 4"
                      label={{
                        value: `ROI ~${result.roiYears}a`,
                        position: 'insideTopRight',
                        fill: '#b45309',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="netPositionUsd"
                      stroke="#b45309"
                      strokeWidth={2.5}
                      fill="url(#heliosAmberFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}