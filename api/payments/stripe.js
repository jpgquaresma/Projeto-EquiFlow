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

    // 0. VERIFICAÇÃO OFICIAL DE PAGAMENTO STRIPE -> ATIVAÇÃO VIP NA UPSTASH REDIS
    if (body?.action === 'verify_session' && body?.sessionId) {
      const sessionId = String(body.sessionId).trim();
      const reqUserId = String(body.userId || '').trim();
      const reqEmail = String(body.email || '').trim().toLowerCase();
      const reqPlan = String(body.plan || 'vip').trim();

      let paymentConfirmed = false;
      let stripeSession = null;

      if (stripeKey && !sessionId.startsWith('cs_simulated_')) {
        const verifyRes = await fetch(
          `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${stripeKey}`
            }
          }
        );
        stripeSession = await verifyRes.json();
        if (
          verifyRes.ok &&
          stripeSession &&
          !stripeSession.error &&
          (stripeSession.payment_status === 'paid' || stripeSession.status === 'complete')
        ) {
          paymentConfirmed = true;
        }
      } else if (!stripeKey) {
        paymentConfirmed = true;
      }

      if (!paymentConfirmed) {
        return res.status(402).json({
          success: false,
          verified: false,
          error: 'Pagamento ainda não confirmado pela Stripe.',
          paymentStatus: stripeSession?.payment_status || 'unknown'
        });
      }

      const isVipPlan = reqPlan !== 'service_fee' && reqPlan !== 'transport_fee';
      let updatedUser = null;

      // Persistir isVip: true diretamente na Upstash Redis (sem precisar de PIN de admin porque a Stripe validou!)
      const kvUrl = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
      const kvToken = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();

      if (isVipPlan && kvUrl && kvToken) {
        try {
          const HASH_KEY = 'equiflow:registrations:v1';
          const upstashCmd = async (command) => {
            const r = await fetch(kvUrl, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${kvToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(command)
            });
            return r.json();
          };

          const allRes = await upstashCmd(['HVALS', HASH_KEY]);
          const rawList = Array.isArray(allRes?.result) ? allRes.result : [];
          const users = rawList
            .map((raw) => {
              try {
                return typeof raw === 'string' ? JSON.parse(raw) : raw;
              } catch {
                return null;
              }
            })
            .filter(Boolean);

          const metaUserId = stripeSession?.metadata?.userId || stripeSession?.client_reference_id || '';
          const metaEmail = (
            stripeSession?.customer_email ||
            stripeSession?.customer_details?.email ||
            ''
          ).trim().toLowerCase();

          const target = users.find(
            (u) =>
              (reqUserId && u.id === reqUserId) ||
              (metaUserId && u.id === metaUserId) ||
              (reqEmail && u.email?.trim().toLowerCase() === reqEmail) ||
              (metaEmail && u.email?.trim().toLowerCase() === metaEmail)
          );

          if (target) {
            updatedUser = {
              ...target,
              isVip: true,
              paymentVerified: true,
              updatedAtIso: new Date().toISOString()
            };
            await upstashCmd(['HSET', HASH_KEY, target.id, JSON.stringify(updatedUser)]);
          }
        } catch (redisErr) {
          console.error('Upstash VIP activation error:', redisErr);
        }
      }

      return res.status(200).json({
        success: true,
        verified: true,
        isVip: isVipPlan,
        plan: reqPlan,
        user: updatedUser
      });
    }

    const {
      amount = 29,
      plan = 'team_vip',
      planName = 'EquiFlow Team VIP (Ilimitado)',
      isSubscription = true,
      preferredMethod = 'auto',
      bookingDetails = null,
      customerEmail = '',
      customerName = '',
      userId = '',
      returnUrl = 'https://equiflow-pt.vercel.app'
    } = body || {};

    const numericAmount = Number(amount) || 29;
    const amountInCents = Math.round(numericAmount * 100);
    const cleanReturnUrl = (returnUrl || 'https://equiflow-pt.vercel.app').replace(/\/$/, '');

    // MB WAY na Stripe só funciona em modo pagamento único ('payment') em EUR
    const useSubscriptionMode = preferredMethod === 'mb_way' ? false : Boolean(isSubscription);

    // 1. MODO PRODUÇÃO / TESTE COM CHAVE STRIPE
    if (stripeKey) {
      const buildParams = (explicitMethods) => {
        const params = new URLSearchParams();

        params.append('mode', useSubscriptionMode ? 'subscription' : 'payment');
        params.append('success_url', `${cleanReturnUrl}/?payment=success&session_id={CHECKOUT_SESSION_ID}&plan=${encodeURIComponent(plan)}`);
        params.append('cancel_url', `${cleanReturnUrl}/?payment=cancelled`);

        params.append('line_items[0][price_data][currency]', 'eur');
        params.append('line_items[0][price_data][unit_amount]', String(amountInCents));
        params.append('line_items[0][price_data][product_data][name]', planName);
        params.append(
          'line_items[0][price_data][product_data][description]',
          useSubscriptionMode
            ? `Subscrição mensal recorrente EquiFlow (${numericAmount} € / mês)`
            : preferredMethod === 'mb_way' && (plan === 'team_vip' || plan === 'pro_vip')
            ? `Acesso VIP EquiFlow por 30 dias via MB WAY (${numericAmount.toFixed(2).replace('.', ',')} €)`
            : `Taxa de serviço e proteção EquiFlow (${numericAmount.toFixed(2).replace('.', ',')} €)`
        );

        if (useSubscriptionMode) {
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
        params.append('metadata[preferredMethod]', preferredMethod || 'auto');

        // Se for reserva com comissão de intermediação
        if (bookingDetails) {
          params.append('metadata[bookingId]', bookingDetails.bookingId || '');
          params.append('metadata[professionalId]', bookingDetails.professionalId || '');
          params.append('metadata[commissionAmount]', String(bookingDetails.commissionAmount || 0));
          params.append('metadata[serviceTotal]', String(numericAmount));
        }

        if (Array.isArray(explicitMethods) && explicitMethods.length > 0) {
          explicitMethods.forEach((m, idx) => {
            params.append(`allowed_payment_method_types[${idx}]`, m);
          });
        }

        params.append('locale', 'pt');
        params.append('allow_promotion_codes', 'true');
        return params;
      };

      const callStripe = async (params) => {
        const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params.toString()
        });
        const data = await response.json();
        return { ok: response.ok, data };
      };

      let mbWayEnabled = false;
      let result;

      if (preferredMethod === 'mb_way') {
        // Tenta abrir especificamente com MB WAY + Cartão (se MB WAY estiver ativo no Dashboard Stripe)
        result = await callStripe(buildParams(['mb_way', 'card']));
        if (result.ok && !result.data.error) {
          mbWayEnabled = true;
        } else {
          // Fallback automático para métodos dinâmicos caso MB WAY ainda não tenha sido ativado no Dashboard Stripe
          console.warn('Stripe mb_way fallback:', result.data?.error?.message);
          result = await callStripe(buildParams(null));
        }
      } else {
        result = await callStripe(buildParams(null));
      }

      const session = result.data;

      if (!result.ok || session.error) {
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
        mbWayEnabled,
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
