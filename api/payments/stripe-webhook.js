// Vercel Serverless Function: /api/payments/stripe-webhook
// Webhook oficial para confirmação automática de pagamentos Stripe

import { put, list } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    let event = req.body;
    if (typeof event === 'string') {
      try {
        event = JSON.parse(event);
      } catch {
        return res.status(400).send('Webhook payload malformado');
      }
    }

    const type = event?.type;
    const session = event?.data?.object;

    console.log('[Stripe Webhook] Recebido evento:', type, session?.id);

    // Eventos de sucesso no Checkout ou Subscrição
    if (type === 'checkout.session.completed' || type === 'invoice.payment_succeeded') {
      const metadata = session?.metadata || {};
      const userId = metadata.userId || session?.client_reference_id;
      const customerEmail = session?.customer_email || session?.customer_details?.email;
      const plan = metadata.plan || 'vip';
      const amount = (session?.amount_total || 2900) / 100;

      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (blobToken && (userId || customerEmail)) {
        try {
          const { blobs } = await list({ token: blobToken, prefix: 'registrations/' });

          for (const b of blobs) {
            const matchesId = userId && b.pathname.includes(userId);
            const matchesEmail = customerEmail && b.pathname.toLowerCase().includes(customerEmail.toLowerCase().replace(/[^a-z0-9]/g, '_'));

            if (matchesId || matchesEmail) {
              const resBlob = await fetch(b.url);
              const user = await resBlob.json();

              user.isVip = true;
              user.vipSubscription = {
                active: true,
                planName: plan === 'team_vip' ? 'EquiFlow Team VIP (Ilimitado)' : 'Destaque VIP EquiFlow',
                monthlyPrice: amount,
                status: 'Ativa',
                subscribedAt: new Date().toISOString(),
                nextRenewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                paymentMethod: 'Cartão / Multibanco',
                stripeCustomerId: session?.customer || '',
                stripeSubscriptionId: session?.subscription || ''
              };

              await put(b.pathname, JSON.stringify(user, null, 2), {
                token: blobToken,
                access: 'public',
                contentType: 'application/json',
                addRandomSuffix: false
              });

              console.log(`[Stripe Webhook] Utilizador ${user.name} (${user.email}) atualizado para VIP.`);
              break;
            }
          }
        } catch (blobErr) {
          console.error('[Stripe Webhook] Erro ao atualizar utilizador no Blob:', blobErr);
        }
      }

      return res.status(200).json({ received: true, status: 'processed', plan, userId });
    }

    return res.status(200).json({ received: true, status: 'ignored_event_type', type });
  } catch (err) {
    console.error('[Stripe Webhook] Erro de processamento:', err);
    return res.status(500).json({ error: err.message });
  }
}
