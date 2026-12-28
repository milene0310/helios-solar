import { NextResponse } from 'next/server';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

const checkoutSchema = z.object({
  installmentId: z.string().uuid(),
  token: z.string().min(4),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
    }

    const accessToken = process.env.MP_ACCESS_TOKEN;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    if (!accessToken || accessToken.includes('tu-access-token')) {
      return NextResponse.json(
        { error: 'Falta pegar tu Access Token real (TEST-...) en MP_ACCESS_TOKEN dentro de .env.local.' },
        { status: 500 }
      );
    }

    const supabase = createSupabaseAdmin();
    const { data: project } = await supabase
      .from('projects')
      .select('id, client_name, client_email, access_token')
      .eq('access_token', parsed.data.token)
      .single();

    if (!project) {
      return NextResponse.json({ error: 'Portal inválido.' }, { status: 404 });
    }

    const { data: inst } = await supabase
      .from('installments')
      .select('*')
      .eq('id', parsed.data.installmentId)
      .eq('project_id', project.id)
      .single();

    if (!inst || (inst.status !== 'pending' && inst.status !== 'overdue')) {
      return NextResponse.json(
        { error: 'Esta cuota no está disponible para pago.' },
        { status: 400 }
      );
    }

    const client = new MercadoPagoConfig({ accessToken });
    const preference = new Preference(client);
    const isHttps = appUrl.startsWith('https://');

    const created = await preference.create({
      body: {
        items: [
          {
            id: inst.id,
            title: `Helios Solar — Cuota ${inst.sequence}: ${inst.title}`,
            quantity: 1,
            currency_id: 'USD',
            unit_price: Number(inst.amount),
          },
        ],
        payer: {
          name: project.client_name,
          email: project.client_email,
        },
        external_reference: inst.id,
        back_urls: {
          success: `${appUrl}/p/${project.access_token}?pago=ok`,
          failure: `${appUrl}/p/${project.access_token}?pago=error`,
          pending: `${appUrl}/p/${project.access_token}?pago=pendiente`,
        },
        ...(isHttps ? { notification_url: `${appUrl}/api/mp/webhook` } : {}),
      },
    });

    await supabase
      .from('installments')
      .update({ mp_preference_id: created.id ?? null })
      .eq('id', inst.id);

    return NextResponse.json({
      url: created.sandbox_init_point ?? created.init_point,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido de Mercado Pago';
    console.error('POST /api/mp/checkout:', err);
    return NextResponse.json({ error: `Mercado Pago: ${message}` }, { status: 500 });
  }
}