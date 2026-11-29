// Vercel Serverless Function: /api/payments/webhook
// Recebe a confirmação da SIBS/Ifthenpay quando o cliente introduz o PIN do MB WAY

import { put, list } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'GET' || req.method === 'POST') {
    const query = req.query || {};
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    // Ifthenpay envia parâmetros via GET ou POST (chave, id, valor, estado)
    const estado = query.estado || body.estado || body.status;
    const orderId = query.id || body.orderId || body.id;
    const valor = query.valor || body.amount || body.valor;

    console.log('[MB WAY Webhook] Recebida confirmação de pagamento:', { estado, orderId, valor });

    if (estado === '0' || estado === 'PAID' || estado === 'PAGO' || estado === 'success') {
      // Atualizar o estado do registo na cloud se tiver token Vercel Blob
      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (blobToken && orderId) {
        try {
          const { blobs } = await list({ token: blobToken, prefix: 'registrations/' });
          for (const b of blobs) {
            if (b.pathname.includes(orderId)) {
              const resBlob = await fetch(b.url);
              const user = await resBlob.json();
              user.isVip = true;
              user.vipSubscription = {
                active: true,
                planName: 'EquiFlow VIP',
                monthlyPrice: Number(valor) || 25,
                status: 'Ativa',
                subscribedAt: new Date().toISOString()
              };
              await put(b.pathname, JSON.stringify(user, null, 2), {
                token: blobToken,
                access: 'public',
                contentType: 'application/json',
                addRandomSuffix: false
              });
              break;
            }
          }
        } catch (e) {
          console.error('[MB WAY Webhook] Erro ao gravar VIP no blob:', e);
        }
      }

      return res.status(200).send('OK');
    }

    return res.status(200).json({ received: true, status: estado || 'unknown' });
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
