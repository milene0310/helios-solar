import { NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

export async function GET() {
  try {
    const supabase = createSupabaseAdmin();

    const [leadsRes, projectsRes, installmentsRes] = await Promise.all([
      supabase.from('leads').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('installments').select('*').order('sequence', { ascending: true }),
    ]);

    if (leadsRes.error || projectsRes.error || installmentsRes.error) {
      return NextResponse.json(
        {
          error: 'No se pudieron leer los datos de Supabase.',
          leadsError: leadsRes.error?.message,
          projectsError: projectsRes.error?.message,
          installmentsError: installmentsRes.error?.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      leads: leadsRes.data ?? [],
      projects: projectsRes.data ?? [],
      installments: installmentsRes.data ?? [],
    });
  } catch (err) {
    console.error('GET /api/admin/overview:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}