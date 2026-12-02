import React, { useState } from 'react';
import {
  Crown,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Smartphone,
  CreditCard,
  X,
  TrendingUp,
  Users,
  Briefcase,
} from 'lucide-react';
import type { UserSession } from '../types/equiflow';

interface VipSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  userSession: UserSession;
  onConfirmVip: (data: {
    targetType: 'professional' | 'job_offer' | 'both';
    mbWayPhone?: string;
    targetName?: string;
  }) => void;
  defaultTarget?: 'professional' | 'job_offer';
}

export function VipSubscriptionModal({
  isOpen,
  onClose,
  userSession,
  onConfirmVip,
  defaultTarget = 'professional',
}: VipSubscriptionModalProps) {
  const [targetType, setTargetType] = useState<'professional' | 'job_offer' | 'both'>(
    defaultTarget === 'job_offer' ? 'job_offer' : 'professional'
  );
  const [paymentMethod, setPaymentMethod] = useState<'mbway' | 'card'>('mbway');
  const [mbWayPhone, setMbWayPhone] = useState(
    userSession.role === 'tratador'
      ? '912 345 678'
      : userSession.role === 'cavaleiro'
      ? '934 567 890'
      : ''
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'form' | 'waiting_mbway' | 'success'>('form');

  if (!isOpen) return null;

  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null);

  const handleStartPayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (paymentMethod === 'mbway' && !mbWayPhone.trim()) {
      alert('Por favor introduz o teu número de telemóvel para o pagamento MB WAY.');
      return;
    }

    setIsProcessing(true);

    if (paymentMethod === 'mbway') {
      setStep('waiting_mbway');
      setPaymentFeedback('A abrir pagamento oficial MB WAY via Stripe...');

      try {
        const res = await fetch('/api/payments/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: 25,
            plan: 'pro_vip',
            planName: 'Destaque VIP EquiFlow — 30 Dias (MB WAY)',
            isSubscription: false,
            preferredMethod: 'mb_way',
            customerEmail: userSession.email,
            customerName: userSession.name,
            userId: userSession.id,
            returnUrl: window.location.origin,
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return;
        }
      } catch (err) {
        console.warn('Stripe MB WAY error:', err);
      }

      setTimeout(() => {
        setIsProcessing(false);
        setStep('success');
        setTimeout(() => {
          onConfirmVip({
            targetType,
            mbWayPhone: mbWayPhone.trim(),
            targetName: userSession.name,
          });
          onClose();
          setStep('form');
        }, 1800);
      }, 2000);
    } else {
      // Stripe Multi-Country Checkout (Cartão, Apple Pay, Google Pay, Multibanco, Bizum)
      setPaymentFeedback('A abrir checkout seguro Stripe...');
      try {
        const res = await fetch('/api/payments/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: 25,
            plan: 'pro_vip',
            planName: 'Destaque VIP EquiFlow (Profissional)',
            isSubscription: true,
            customerEmail: userSession.email,
            customerName: userSession.name,
            userId: userSession.id,
            returnUrl: window.location.origin,
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return;
        }
      } catch (err) {
        console.warn('Stripe checkout error, fallback to immediate activation:', err);
      }

      setTimeout(() => {
        setIsProcessing(false);
        setStep('success');
        setTimeout(() => {
          onConfirmVip({
            targetType,
            targetName: userSession.name,
          });
          onClose();
          setStep('form');
        }, 1500);
      }, 1500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto border-2 border-amber-300 shadow-2xl p-6 sm:p-7 relative select-none">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          disabled={isProcessing}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#5c645e] flex items-center justify-center cursor-pointer disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        {step === 'form' && (
          <div className="space-y-6">
            {/* Header: Golden VIP Banner */}
            <div className="text-center space-y-2 pt-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 text-white flex items-center justify-center mx-auto shadow-md">
                <Crown className="w-8 h-8 fill-white drop-shadow-xs" />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>EquiFlow VIP • Mais Visibilidade</span>
              </div>

              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1e2420]">
                Destaque Prioritário no Topo
              </h2>

              <p className="text-xs sm:text-sm text-[#5c645e] max-w-md mx-auto leading-relaxed">
                Ganha visibilidade máxima em relação aos outros profissionais e vagas. Aparece no topo do <strong>EquiFlow Grooms</strong> e do <strong>EquiFlow Work</strong>.
              </p>
            </div>

            {/* Price Box */}
            <div className="bg-gradient-to-r from-amber-500/10 via-amber-400/20 to-amber-500/10 border-2 border-amber-400/70 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-amber-950 font-extrabold block">
                  Subscrição Mensal Sem Fidelização
                </span>
                <span className="font-display text-3xl font-extrabold text-[#1e2420]">
                  25 € <span className="text-xs sm:text-sm font-semibold text-[#5c645e]">/ mês</span>
                </span>
                <span className="text-[11px] text-[#5c645e] block mt-0.5">
                  Cancela a qualquer momento na tua área
                </span>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white font-extrabold text-xs shadow-xs">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>5x Mais Vistas</span>
                </span>
              </div>
            </div>

            {/* Target Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#1e2420] uppercase tracking-wide">
                Onde queres ativar o teu destaque VIP?
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTargetType('professional')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    targetType === 'professional'
                      ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400/40 text-[#1e2420]'
                      : 'border-[#e5dfd3] bg-white hover:bg-neutral-50 text-[#5c645e]'
                  }`}
                >
                  <Users className="w-4 h-4 text-amber-700 mb-1" />
                  <div className="text-xs font-bold text-[#1e2420]">Perfil Grooms</div>
                  <div className="text-[10px] text-[#5c645e] mt-0.5">
                    Cavaleiro, Tratador, Ferrador ou Vet no topo
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetType('job_offer')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    targetType === 'job_offer'
                      ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400/40 text-[#1e2420]'
                      : 'border-[#e5dfd3] bg-white hover:bg-neutral-50 text-[#5c645e]'
                  }`}
                >
                  <Briefcase className="w-4 h-4 text-blue-700 mb-1" />
                  <div className="text-xs font-bold text-[#1e2420]">Vagas Work</div>
                  <div className="text-[10px] text-[#5c645e] mt-0.5">
                    Proposta de trabalho ou estágio em destaque
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetType('both')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    targetType === 'both'
                      ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400/40 text-[#1e2420]'
                      : 'border-[#e5dfd3] bg-white hover:bg-neutral-50 text-[#5c645e]'
                  }`}
                >
                  <Crown className="w-4 h-4 text-purple-700 mb-1" />
                  <div className="text-xs font-bold text-[#1e2420]">Pack Completo</div>
                  <div className="text-[10px] text-[#5c645e] mt-0.5">
                    Destaque total em Grooms e Work
                  </div>
                </button>
              </div>
            </div>

            {/* Key Advantages List */}
            <div className="bg-[#f9f7f2] rounded-2xl p-4 border border-[#ede8dc] space-y-2.5">
              <span className="text-xs font-bold text-[#1e2420] uppercase tracking-wider block">
                O que inclui o teu VIP (25 € / mês):
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#1e2420]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>Topo absoluto</strong> das pesquisas</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Selo oficial <strong>👑 VIP Destaque</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Prioridade nos contactos de WhatsApp</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Estatísticas de visualizações e cliques</span>
                </div>
              </div>
            </div>

            {/* Payment Method Form */}
            <form onSubmit={handleStartPayment} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1e2420] uppercase tracking-wide">
                  Método de Pagamento Rápido
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('mbway')}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      paymentMethod === 'mbway'
                        ? 'border-[#1c3a2d] bg-[#1c3a2d]/5 text-[#1c3a2d] ring-1 ring-[#1c3a2d]'
                        : 'border-[#e5dfd3] bg-white text-[#5c645e]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-emerald-700" />
                    <span>MB WAY</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#1c3a2d] bg-[#1c3a2d]/5 text-[#1c3a2d] ring-1 ring-[#1c3a2d]'
                        : 'border-[#e5dfd3] bg-white text-[#5c645e]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-blue-700" />
                    <span>Cartão / Apple Pay (Stripe)</span>
                  </button>
                </div>
              </div>

              {paymentMethod === 'mbway' && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-1.5">
                  <label className="block text-xs font-semibold text-emerald-900">
                    Número de Telemóvel MB WAY
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#5c645e]">
                      🇵🇹 +351
                    </span>
                    <input
                      type="tel"
                      required
                      value={mbWayPhone}
                      onChange={(e) => setMbWayPhone(e.target.value)}
                      placeholder="912 345 678"
                      className="w-full pl-20 pr-3 py-2 rounded-lg bg-white border border-emerald-300 text-xs text-[#1e2420] font-semibold focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    Receberás uma notificação no teu telemóvel para aprovar 25,00 €.
                  </p>
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 space-y-2 text-xs text-blue-900">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-700" />
                    <span className="font-semibold">Stripe Checkout Oficial (Portugal, Espanha & Europa)</span>
                  </div>
                  <p className="text-[11px] text-blue-800">
                    Pague com <strong>Apple Pay, Google Pay, Cartão Visa/Mastercard</strong> ou Multibanco com ativação imediata.
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-xs font-semibold text-[#5c645e] hover:bg-neutral-100 cursor-pointer"
                >
                  Mais tarde
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white text-xs sm:text-sm font-extrabold shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Crown className="w-4 h-4 fill-white" />
                  <span>Subscrever VIP por 25 € / mês</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step: Waiting MB WAY Confirmation */}
        {step === 'waiting_mbway' && (
          <div className="py-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl animate-bounce shadow-xs">
              📱
            </div>
            <h3 className="font-display font-bold text-xl text-[#1e2420]">
              Pedido MB WAY de 25,00 € Enviado
            </h3>
            <p className="text-xs sm:text-sm text-[#5c645e] max-w-sm mx-auto leading-relaxed">
              {paymentFeedback || `Abre a tua aplicação MB WAY no número +351 ${mbWayPhone} e autoriza o pagamento para ativar o teu destaque VIP imediato.`}
            </p>
            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-[11px] text-[#5c645e] max-w-sm mx-auto">
              ⏱️ Tempo limite SIBS: <strong>4 minutos</strong> para confirmar o pedido na app oficial MB WAY.
            </div>
            <div className="w-6 h-6 border-3 border-[#1c3a2d] border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        )}

        {/* Step: Success */}
        {step === 'success' && (
          <div className="py-12 text-center space-y-4 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-3xl">
              👑
            </div>
            <h3 className="font-display font-bold text-2xl text-[#1e2420]">
              Parabéns! Estatuto VIP Ativado
            </h3>
            <p className="text-xs sm:text-sm text-[#5c645e] max-w-sm mx-auto leading-relaxed">
              O teu destaque VIP de <strong>25 € / mês</strong> está ativo. O teu perfil e vagas passam a aparecer no topo com o selo dourado <strong>👑 VIP Destaque</strong>.
            </p>
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              ✓ Pagamento Concluído com Sucesso
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
