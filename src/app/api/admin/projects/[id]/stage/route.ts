import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

const stageSchema = z.object({
  stage: z.number().int().min(1).max(5),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = stageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Etapa inválida (debe ser 1 a 5).' }, { status: 400 });
    }

    const supabase = createSupabaseAdmin();
    const updateData: Record<string, unknown> = {
      current_stage: parsed.data.stage,
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.stage === 5) {
      updateData.status = 'completed';
    }

    const { data, error } = await supabase
      .from('projects')
      .update(updateData)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: 'No se pudo actualizar la etapa.' }, { status: 500 });
    }

    return NextResponse.json({ project: data });
  } catch (err) {
    console.error('PATCH stage:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}