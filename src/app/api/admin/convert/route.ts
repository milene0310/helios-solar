import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { selectInverterModel } from '@/lib/solar';

const convertSchema = z.object({
  leadId: z.string().uuid(),
});

function addDaysIso(days: number): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = convertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'ID de lead inválido.' }, { status: 400 });
    }

    const supabase = createSupabaseAdmin();

    const { data: lead, error: leadErr } = await supabase
      .from('leads')
      .select('*')
      .eq('id', parsed.data.leadId)
      .single();

    if (leadErr || !lead) {
      return NextResponse.json({ error: 'Lead no encontrado.' }, { status: 404 });
    }

    const totalPrice = Number(lead.estimated_investment);
    const sena = Math.round(totalPrice * 0.3);
    const equipos = Math.round(totalPrice * 0.4);
    const saldo = totalPrice - sena - equipos;

    const { data: project, error: projErr } = await supabase
      .from('projects')
      .insert({
        lead_id: lead.id,
        client_name: lead.full_name,
        client_email: lead.email,
        address: lead.address,
        system_summary: {
          panelsCount: lead.recommended_panels,
          panelModel: 'LONGi Hi-MO 6 550W',
          inverterModel: selectInverterModel(Number(lead.system_kwp), lead.property_type),
          systemKwp: Number(lead.system_kwp),
          roofAreaSqm: Math.ceil(Number(lead.recommended_panels) * 2.55),
          coveragePct: lead.coverage_pct,
        },
        total_price: totalPrice,
        currency: 'USD',
        status: 'proposal',
        current_stage: 1,
      })
      .select('*')
      .single();

    if (projErr || !project) {
      console.error(projErr);
      return NextResponse.json({ error: 'No se pudo crear el proyecto.' }, { status: 500 });
    }

    const { error: instErr } = await supabase.from('installments').insert([
      {
        project_id: project.id,
        sequence: 1,
        title: 'Seña de ingeniería',
        percentage: 30,
        amount: sena,
        due_date: addDaysIso(10),
        status: 'locked',
      },
      {
        project_id: project.id,
        sequence: 2,
        title: 'Compra de equipos',
        percentage: 40,
        amount: equipos,
        due_date: addDaysIso(30),
        status: 'locked',
      },
      {
        project_id: project.id,
        sequence: 3,
        title: 'Fin de obra y encendido',
        percentage: 30,
        amount: saldo,
        due_date: addDaysIso(55),
        status: 'locked',
      },
    ]);

    if (instErr) {
      console.error(instErr);
      return NextResponse.json({ error: 'No se pudieron crear las cuotas.' }, { status: 500 });
    }

    await supabase.from('leads').update({ status: 'converted' }).eq('id', lead.id);

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/convert:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}