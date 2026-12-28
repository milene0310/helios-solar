import { NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

export async function POST(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const supabase = createSupabaseAdmin();

    const { data: project } = await supabase
      .from('projects')
      .select('id, proposal_accepted_at')
      .eq('access_token', token)
      .single();

    if (!project) {
      return NextResponse.json({ error: 'Proyecto no encontrado.' }, { status: 404 });
    }

    if (!project.proposal_accepted_at) {
      await supabase
        .from('projects')
        .update({ status: 'active', proposal_accepted_at: new Date().toISOString() })
        .eq('id', project.id);

      await supabase
        .from('installments')
        .update({ status: 'pending' })
        .eq('project_id', project.id)
        .eq('sequence', 1)
        .eq('status', 'locked');
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST accept:', err);
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 });
  }
}