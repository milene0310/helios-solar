import type {
  CoveragePct,
  PropertyType,
  SavingsPoint,
  SolarCalculationInput,
  SolarCalculationResult,
} from '@/types/solar';

const PANEL_WATTAGE = 550;
const PEAK_SUN_HOURS_PER_DAY = 4.6;
const SYSTEM_PERFORMANCE_RATIO = 0.81;
const KWH_PER_PANEL_PER_MONTH =
  (PANEL_WATTAGE / 1000) * PEAK_SUN_HOURS_PER_DAY * 30.4 * SYSTEM_PERFORMANCE_RATIO;

const TARIFF_USD_PER_KWH: Record<PropertyType, number> = {
  house: 0.21,
  business: 0.175,
};

const COST_PER_KWP_USD: Record<PropertyType, number> = {
  house: 1290,
  business: 1120,
};

const FIXED_ENGINEERING_USD: Record<PropertyType, number> = {
  house: 950,
  business: 1450,
};

export function selectInverterModel(systemKwp: number, propertyType: PropertyType): string {
  if (systemKwp <= 3.6) return 'Huawei SUN2000-3KTL-L1 (Monofásico)';
  if (systemKwp <= 5.5) return 'Huawei SUN2000-5KTL-L1 (Monofásico)';
  if (systemKwp <= 8.5) return 'Growatt MIN 6000TL-X (Híbrido listo)';
  if (systemKwp <= 12.5)
    return propertyType === 'business'
      ? 'Huawei SUN2000-10KTL-M1 (Trifásico)'
      : 'Fronius Primo GEN24 10.0 Plus';
  if (systemKwp <= 22) return 'Huawei SUN2000-20KTL-M2 (Trifásico)';
  return 'SMA Sunny Tripower CORE1 50-40 (Comercial)';
}

export function calculateSolarSystem(input: SolarCalculationInput): SolarCalculationResult {
  const monthlyBillUsd = Math.max(40, Math.min(8000, Math.round(input.monthlyBillUsd)));
  const tariff = TARIFF_USD_PER_KWH[input.propertyType];
  const estimatedMonthlyKwh = monthlyBillUsd / tariff;
  const targetMonthlyKwh = estimatedMonthlyKwh * (input.coveragePct / 100);

  const recommendedPanels = Math.max(4, Math.ceil(targetMonthlyKwh / KWH_PER_PANEL_PER_MONTH));
  const systemKwp = Number(((recommendedPanels * PANEL_WATTAGE) / 1000).toFixed(2));
  const roofAreaSqm = Math.ceil(recommendedPanels * 2.55);
  const estimatedAnnualKwh = Math.round(recommendedPanels * KWH_PER_PANEL_PER_MONTH * 12);

  const scaleDiscount = systemKwp > 10 ? 0.92 : systemKwp > 6 ? 0.96 : 1;
  const rawInvestment =
    (systemKwp * COST_PER_KWP_USD[input.propertyType] + FIXED_ENGINEERING_USD[input.propertyType]) *
    scaleDiscount;
  const estimatedInvestmentUsd = Math.round(rawInvestment / 50) * 50;

  const actualCoverageRatio = Math.min(
    1,
    (recommendedPanels * KWH_PER_PANEL_PER_MONTH) / Math.max(1, estimatedMonthlyKwh)
  );
  const effectiveOffset = Math.min(actualCoverageRatio, input.coveragePct / 100) * 0.96;
  const estimatedMonthlySavingsUsd = Math.round(monthlyBillUsd * effectiveOffset);
  const estimatedAnnualSavingsUsd = estimatedMonthlySavingsUsd * 12;

  const projection: SavingsPoint[] = [];
  let cumulativeSavingsUsd = 0;
  let exactRoiYears = 15;
  let roiFound = false;

  for (let year = 0; year <= 15; year++) {
    if (year === 0) {
      projection.push({
        year: 0,
        label: 'Año 0',
        annualSavingsUsd: 0,
        cumulativeSavingsUsd: 0,
        netPositionUsd: -estimatedInvestmentUsd,
      });
      continue;
    }

    const tariffFactor = Math.pow(1.03, year - 1);
    const generationFactor = Math.pow(0.995, year - 1);
    const annualSavings = Math.round(estimatedAnnualSavingsUsd * tariffFactor * generationFactor);
    const prevNet = cumulativeSavingsUsd - estimatedInvestmentUsd;
    cumulativeSavingsUsd += annualSavings;
    const netPositionUsd = cumulativeSavingsUsd - estimatedInvestmentUsd;

    if (!roiFound && netPositionUsd >= 0) {
      const fraction = annualSavings > 0 ? Math.abs(prevNet) / annualSavings : 0;
      exactRoiYears = Number((year - 1 + fraction).toFixed(1));
      roiFound = true;
    }

    projection.push({
      year,
      label: `Año ${year}`,
      annualSavingsUsd: annualSavings,
      cumulativeSavingsUsd,
      netPositionUsd,
    });
  }

  return {
    monthlyBillUsd,
    propertyType: input.propertyType,
    coveragePct: input.coveragePct,
    recommendedPanels,
    panelWattage: PANEL_WATTAGE,
    systemKwp,
    roofAreaSqm,
    inverterModel: selectInverterModel(systemKwp, input.propertyType),
    estimatedAnnualKwh,
    estimatedInvestmentUsd,
    estimatedMonthlySavingsUsd,
    estimatedAnnualSavingsUsd,
    roiYears: roiFound
      ? exactRoiYears
      : Number((estimatedInvestmentUsd / Math.max(1, estimatedAnnualSavingsUsd)).toFixed(1)),
    netSavings15YearsUsd: cumulativeSavingsUsd - estimatedInvestmentUsd,
    annualCo2SavedTons: Number(((estimatedAnnualKwh * 0.42) / 1000).toFixed(1)),
    projection,
  };
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildCoverageDescription(pct: CoveragePct): string {
  if (pct === 50) return 'Ahorro base en horas pico';
  if (pct === 80) return 'Equilibrio óptimo entre inversión y ROI';
  return 'Cobertura total estimada';
}