import { NextResponse } from 'next/server';
import { MercadoPagoConfig, Payment } from 'mercadopago';
import { createSupabaseAdmin } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const accessToken = process.env.MP_ACCESS_TOKEN;
    if (!accessToken) {
      return NextResponse.json({ ok: true });
    }

    const url = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const paymentId =
      body?.data?.id ?? url.searchParams.get('data.id') ?? url.searchParams.get('id');

    if (!paymentId) {
      return NextResponse.json({ ok: true });
    }

    const client = new MercadoPagoConfig({ accessToken });
    const paymentApi = new Payment(client);
    const payment = await paymentApi.get({ id: String(paymentId) });

    if (payment.status !== 'approved' || !payment.external_reference) {
      return NextResponse.json({ ok: true, status: payment.status });
    }

    const supabase = createSupabaseAdmin();
    const { data: inst } = await supabase
      .from('installments')
      .select('id, project_id, sequence, status')
      .eq('id', String(payment.external_reference))
      .single();

    if (!inst || inst.status === 'paid') {
      return NextResponse.json({ ok: true, idempotent: true });
    }

    await supabase
      .from('installments')
      .update({
        status: 'paid',
        mp_payment_id: String(payment.id),
        paid_at: new Date().toISOString(),
      })
      .eq('id', inst.id);

    await supabase
      .from('installments')
      .update({ status: 'pending' })
      .eq('project_id', inst.project_id)
      .eq('sequence', inst.sequence + 1)
      .eq('status', 'locked');

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/mp/webhook:', err);
    return NextResponse.json({ error: 'Webhook error' }, { status: 500 });
  }
}