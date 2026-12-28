import { NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const supabase = createSupabaseAdmin();

    const { data: project, error } = await supabase
      .from('projects')
      .select('*')
      .eq('access_token', token)
      .single();

    if (error || !project) {
      return NextResponse.json({ error: 'Portal no encontrado.' }, { status: 404 });
    }

    const [instRes, delRes] = await Promise.all([
      supabase
        .from('installments')
        .select('*')
        .eq('project_id', project.id)
        .order('sequence', { ascending: true }),
      supabase
        .from('deliverables')
        .select('*')
        .eq('project_id', project.id)
        .order('created_at', { ascending: false }),
    ]);

    return NextResponse.json({
      project,
      installments: instRes.data ?? [],
      deliverables: delRes.data ?? [],
    });
  } catch (err) {
    console.error('GET portal:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}