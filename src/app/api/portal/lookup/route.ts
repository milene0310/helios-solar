import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

const lookupSchema = z.object({
  query: z.string().trim().min(3),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = lookupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ingresá tu código de obra o correo electrónico.' },
        { status: 400 }
      );
    }

    const q = parsed.data.query.toLowerCase();
    const supabase = createSupabaseAdmin();

    const { data, error } = await supabase
      .from('projects')
      .select('access_token, client_name')
      .or(`access_token.eq.${q},client_email.ilike.${q}`)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { error: 'No encontramos una obra con ese código o correo.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ token: data.access_token, clientName: data.client_name });
  } catch (err) {
    console.error('POST /api/portal/lookup:', err);
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 });
  }
}