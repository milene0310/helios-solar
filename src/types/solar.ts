export type PropertyType = 'house' | 'business';
export type CoveragePct = 50 | 80 | 100;

export interface SolarCalculationInput {
  monthlyBillUsd: number;
  propertyType: PropertyType;
  coveragePct: CoveragePct;
}

export interface SavingsPoint {
  year: number;
  label: string;
  annualSavingsUsd: number;
  cumulativeSavingsUsd: number;
  netPositionUsd: number;
}

export interface SolarCalculationResult {
  monthlyBillUsd: number;
  propertyType: PropertyType;
  coveragePct: CoveragePct;
  recommendedPanels: number;
  panelWattage: number;
  systemKwp: number;
  roofAreaSqm: number;
  inverterModel: string;
  estimatedAnnualKwh: number;
  estimatedInvestmentUsd: number;
  estimatedMonthlySavingsUsd: number;
  estimatedAnnualSavingsUsd: number;
  roiYears: number;
  netSavings15YearsUsd: number;
  annualCo2SavedTons: number;
  projection: SavingsPoint[];
}