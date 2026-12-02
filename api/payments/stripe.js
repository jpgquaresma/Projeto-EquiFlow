// Vercel Serverless Function: /api/payments/stripe
// Gestão oficial de pagamentos e subscrições Stripe para Portugal, Espanha e Europa

export default async function handler(req, res) {
  // CORS & No-Cache Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  const isConfigured = Boolean(stripeKey);
  const isLiveMode = stripeKey.startsWith('sk_live_');

  // Status Check
  if (req.method === 'GET') {
    return res.status(200).json({
      service: 'EquiFlow Stripe Multi-Country Payment Gateway',
      isConfigured,
      isLive: isLiveMode,
      mode: isConfigured ? (isLiveMode ? 'live' : 'stripe_test') : 'sandbox',
      currency: 'EUR',
      supportedCountries: ['PT', 'ES', 'FR', 'DE', 'IT', 'UK', 'US', 'Worldwide'],
      supportedPaymentMethods: ['card', 'apple_pay', 'google_pay', 'link', 'multibanco', 'mb_way', 'bizum'],
      publishableKey: (process.env.STRIPE_PUBLISHABLE_KEY || '').trim() || null,
      message: isLiveMode
        ? 'Stripe em produção (dinheiro real) ativo na Europa.'
        : isConfigured
        ? 'Stripe ligado em modo de teste oficial (Checkout Stripe ativo).'
        : 'Stripe em modo sandbox. Para ligar pagamentos reais, configure STRIPE_SECRET_KEY na Vercel.'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'JSON inválido no corpo do pedido' });
      }
    }

    const {
      amount = 29,
      plan = 'team_vip',
      planName = 'EquiFlow Team VIP (Ilimitado)',
      isSubscription = true,
      bookingDetails = null,
      customerEmail = '',
      customerName = '',
      userId = '',
      returnUrl = 'https://equiflow-pt.vercel.app'
    } = body || {};

    const numericAmount = Number(amount) || 29;
    const amountInCents = Math.round(numericAmount * 100);
    const cleanReturnUrl = (returnUrl || 'https://equiflow-pt.vercel.app').replace(/\/$/, '');

    // 1. MODO PRODUÇÃO COM CHAVE STRIPE REAL
    if (stripeKey) {
      const params = new URLSearchParams();

      params.append('mode', isSubscription ? 'subscription' : 'payment');
      params.append('success_url', `${cleanReturnUrl}/?payment=success&session_id={CHECKOUT_SESSION_ID}&plan=${encodeURIComponent(plan)}`);
      params.append('cancel_url', `${cleanReturnUrl}/?payment=cancelled`);

      params.append('line_items[0][price_data][currency]', 'eur');
      params.append('line_items[0][price_data][unit_amount]', String(amountInCents));
      params.append('line_items[0][price_data][product_data][name]', planName);
      params.append(
        'line_items[0][price_data][product_data][description]',
        isSubscription
          ? `Subscrição mensal recorrente EquiFlow (${numericAmount} € / mês)`
          : `Reserva e prestação de serviço EquiFlow`
      );

      if (isSubscription) {
        params.append('line_items[0][price_data][recurring][interval]', 'month');
      }

      params.append('line_items[0][quantity]', '1');

      if (customerEmail && customerEmail.includes('@')) {
        params.append('customer_email', customerEmail.trim());
      }

      if (userId) {
        params.append('client_reference_id', userId);
        params.append('metadata[userId]', userId);
      }
      params.append('metadata[plan]', plan);
      params.append('metadata[customerName]', customerName || '');

      // Se for reserva com comissão de intermediação
      if (bookingDetails) {
        params.append('metadata[bookingId]', bookingDetails.bookingId || '');
        params.append('metadata[professionalId]', bookingDetails.professionalId || '');
        params.append('metadata[commissionAmount]', String(bookingDetails.commissionAmount || 0));
        params.append('metadata[serviceTotal]', String(numericAmount));
      }

      // Usa métodos de pagamento dinâmicos configurados na conta Stripe (Cartão, Apple Pay, Google Pay, MB WAY, Multibanco, Bizum)
      params.append('locale', 'auto');
      params.append('allow_promotion_codes', 'true');

      const stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
      });

      const session = await stripeResponse.json();

      if (!stripeResponse.ok || session.error) {
        console.error('Stripe API error:', session.error);
        return res.status(400).json({
          error: session.error?.message || 'Erro ao criar sessão de pagamento no Stripe.',
          details: session.error
        });
      }

      return res.status(200).json({
        success: true,
        isConfigured: true,
        isLive: isLiveMode,
        mode: isLiveMode ? 'live' : 'stripe_test',
        sessionId: session.id,
        url: session.url
      });
    }

    // 2. MODO SANDBOX / PRÉ-CONFIGURAÇÃO (Transição suave sem bloquear a app)
    const simulatedSuccessUrl = `${cleanReturnUrl}/?payment=success&session_id=cs_test_${Date.now()}&plan=${encodeURIComponent(plan)}&demo=stripe`;

    return res.status(200).json({
      success: true,
      isLive: false,
      mode: 'sandbox',
      sessionId: `cs_simulated_${Date.now()}`,
      url: simulatedSuccessUrl,
      message: 'Sessão Stripe simulada com sucesso (chave real aguarda configuração na Vercel).'
    });
  } catch (err) {
    console.error('Stripe handler error:', err);
    return res.status(500).json({ error: err.message || 'Erro interno no gateway Stripe.' });
  }
}
