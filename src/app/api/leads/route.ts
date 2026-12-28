import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

const createLeadSchema = z.object({
  fullName: z.string().trim().min(2, 'Ingresá tu nombre completo'),
  email: z.string().trim().email('Ingresá un correo válido'),
  phone: z.string().trim().optional().default(''),
  address: z.string().trim().optional().default(''),
  notes: z.string().trim().optional().default(''),
  monthlyBillUsd: z.number().positive(),
  propertyType: z.enum(['house', 'business']),
  coveragePct: z.union([z.literal(50), z.literal(80), z.literal(100)]),
  recommendedPanels: z.number().int().positive(),
  systemKwp: z.number().positive(),
  estimatedInvestmentUsd: z.number().positive(),
  estimatedMonthlySavingsUsd: z.number().positive(),
  estimatedRoiYears: z.number().positive(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createLeadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = createSupabaseAdmin();

    const { data, error } = await supabase
      .from('leads')
      .insert({
        full_name: d.fullName,
        email: d.email,
        phone: d.phone || null,
        address: d.address || null,
        notes: d.notes || null,
        monthly_bill: d.monthlyBillUsd,
        property_type: d.propertyType,
        coverage_pct: d.coveragePct,
        recommended_panels: d.recommendedPanels,
        system_kwp: d.systemKwp,
        estimated_investment: d.estimatedInvestmentUsd,
        estimated_monthly_savings: d.estimatedMonthlySavingsUsd,
        estimated_roi_years: d.estimatedRoiYears,
        status: 'new',
      })
      .select('id, full_name, created_at')
      .single();

    if (error) {
      console.error('Error Supabase leads:', error);
      return NextResponse.json(
        { error: 'No se pudo guardar la solicitud en la base de datos.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ lead: data }, { status: 201 });
  } catch (err) {
    console.error('Error POST /api/leads:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}