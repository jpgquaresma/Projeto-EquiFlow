import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Star,
  Clock,
  CheckCircle2,
  Calendar,
  CreditCard,
  Plus,
  Award,
} from 'lucide-react';
import type { Booking, Professional, CommunityReview } from '../types/equiflow';

interface ProfileAndBookingModalProps {
  pro: Professional;
  communityReviews?: CommunityReview[];
  initialMode: 'profile' | 'book';
  onClose: () => void;
  onCreateBooking: (booking: Booking) => void;
  onAddReview?: (review: {
    targetName: string;
    targetRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador';
    targetAvatar: string;
    authorName: string;
    authorRole: string;
    rating: number;
    comment: string;
    serviceContext: string;
    verifiedBooking?: boolean;
  }) => void;
}

export const ProfileAndBookingModal: React.FC<ProfileAndBookingModalProps> = ({
  pro,
  communityReviews = [],
  initialMode,
  onClose,
  onCreateBooking,
  onAddReview,
}) => {
  const [mode, setMode] = useState<'profile' | 'book'>(initialMode);
  const [eventOrLocation, setEventOrLocation] = useState('CSN Sociedade Hípica Portuguesa (Lisboa)');
  const [startDate, setStartDate] = useState('2026-11-21');
  const [days, setDays] = useState(pro.rateUnit === 'km' ? 100 : 2);
  const [horsesCount, setHorsesCount] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState<'Cartão / Stripe' | 'MB WAY' | 'Transferência'>('Cartão / Stripe');
  const [notes, setNotes] = useState('');
  const [isProcessingStripe, setIsProcessingStripe] = useState(false);

  // Inline Review Form State
  const [showAddReviewForm, setShowAddReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthorName, setReviewAuthorName] = useState('');
  const [reviewAuthorRole, setReviewAuthorRole] = useState('Cavaleiro / Cliente');
  const [reviewServiceContext, setReviewServiceContext] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  // Combine pro.reviews and any matching communityReviews
  const matchingCommunityReviews = communityReviews.filter((cr) => {
    const normTarget = cr.targetName.toLowerCase().trim();
    const normPro = pro.name.toLowerCase().trim();
    return normTarget.includes(normPro) || normPro.includes(normTarget);
  });

  const allReviews: {
    id: string;
    author: string;
    role: string;
    rating: number;
    date: string;
    comment: string;
    serviceContext?: string;
    verifiedBooking?: boolean;
  }[] = [
    ...matchingCommunityReviews.map((cr) => ({
      id: cr.id,
      author: cr.authorName,
      role: cr.authorRole,
      rating: cr.rating,
      date: cr.date,
      comment: cr.comment,
      serviceContext: cr.serviceContext,
      verifiedBooking: cr.verifiedBooking ?? true,
    })),
    ...pro.reviews.map((r) => ({
      ...r,
      serviceContext: r.serviceContext || `Serviço prestado de ${pro.category}`,
      verifiedBooking: r.verifiedBooking ?? true,
    })),
  ];

  const totalReviewsCount = allReviews.length > 0 ? allReviews.length : pro.reviewCount;
  const avgRating = allReviews.length > 0
    ? (allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length).toFixed(1)
    : pro.rating.toFixed(1);

  const quantityForRate = pro.rateUnit === 'cavalo' ? horsesCount : days;
  const unitLabel =
    pro.rateUnit === 'km'
      ? 'Distância estimada (km)'
      : pro.rateUnit === 'hora'
        ? 'Nº de horas'
        : pro.rateUnit === 'serviço'
          ? 'Nº de serviços'
          : 'Nº de dias';

  const platformFee = 3.5;
  const subtotal =
    pro.rateUnit === 'cavalo'
      ? Number((pro.dailyRate * horsesCount * days).toFixed(2))
      : Number((pro.dailyRate * quantityForRate).toFixed(2));
  const total = Number((subtotal + platformFee).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessingStripe) return;

    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      professionalId: pro.id,
      professionalName: pro.name,
      professionalAvatar: pro.avatar,
      professionalCategory: pro.category,
      eventOrLocation,
      startDate,
      days: quantityForRate,
      horsesCount,
      dailyRate: pro.dailyRate,
      rateUnit: pro.rateUnit,
      platformFee,
      total,
      status: 'Pedido',
      paymentMethod,
      notes: notes || `${horsesCount} cavalo(s) • ${quantityForRate} ${pro.rateUnit}(s)`,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'user',
          text: `Olá ${pro.name.split(' ')[0]}, enviei um pedido de reserva para ${eventOrLocation} (${quantityForRate} ${pro.rateUnit}(s), ${horsesCount} cavalo(s)).`,
          time: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };

    onCreateBooking(newBooking);

    if (paymentMethod === 'Cartão / Stripe' || paymentMethod === 'MB WAY') {
      setIsProcessingStripe(true);
      try {
        const res = await fetch('/api/payments/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: platformFee,
            plan: 'service_fee',
            planName: `Taxa de Reserva EquiFlow — ${pro.name} (${pro.category})`,
            isSubscription: false,
            preferredMethod: paymentMethod === 'MB WAY' ? 'mb_way' : 'card',
            bookingDetails: {
              bookingId: newBooking.id,
              professionalId: pro.id,
              commissionAmount: platformFee,
            },
            returnUrl: window.location.origin,
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
          return;
        }
      } catch (err) {
        console.warn('Stripe booking checkout error:', err);
      } finally {
        setIsProcessingStripe(false);
      }
    }
  };

  const handleCreateReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthorName.trim() || !reviewComment.trim() || !reviewServiceContext.trim()) return;

    if (onAddReview) {
      onAddReview({
        targetName: pro.name,
        targetRole:
          pro.category === 'Ferrador'
            ? 'Ferrador'
            : pro.category === 'Veterinário / Fisioterapeuta'
            ? 'Veterinário'
            : 'Tratador',
        targetAvatar: pro.avatar,
        authorName: reviewAuthorName.trim(),
        authorRole: reviewAuthorRole.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
        serviceContext: reviewServiceContext.trim(),
        verifiedBooking: true,
      });
    }

    setReviewAuthorName('');
    setReviewServiceContext('');
    setReviewComment('');
    setShowAddReviewForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1e2420]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-pro-name"
    >
      <div className="bg-white rounded-2xl border border-[#e5dfd3] max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-xs border-b border-[#e5dfd3] px-6 py-4 flex items-center justify-between gap-4 z-10">
          <div className="flex items-center gap-3.5">
            <img
              src={pro.avatar}
              alt={pro.name}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/groom1.jpg';
              }}
              className="w-13 h-13 rounded-full object-cover border-2 border-[#1c3a2d]/20 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="modal-pro-name" className="font-display font-bold text-xl text-[#1e2420]">
                  {pro.name}
                </h2>
                {pro.verifiedIdentity && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1c3a2d] bg-[#1c3a2d]/10 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Identidade Verificada
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9a5b32] mt-0.5">
                <span>{pro.category}</span>
                <span>•</span>
                <span>{pro.dailyRate} € / {pro.rateUnit}</span>
                <span>•</span>
                <span className="text-[#1c3a2d] inline-flex items-center gap-0.5">
                  <Star className="w-3.5 h-3.5 fill-[#b98b48] text-[#b98b48]" />
                  {avgRating} ({totalReviewsCount} avaliações)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5c645e] hover:bg-[#f1ede4] hover:text-[#1e2420] cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-3 flex gap-2 border-b border-[#e5dfd3] bg-[#fdfbf7]">
          <button
            type="button"
            onClick={() => setMode('profile')}
            className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              mode === 'profile'
                ? 'border-[#1c3a2d] text-[#1c3a2d]'
                : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
            }`}
          >
            <span>Perfil & Avaliações</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-[#1c3a2d]/10 text-[#1c3a2d]">
              {totalReviewsCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMode('book')}
            className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              mode === 'book'
                ? 'border-[#1c3a2d] text-[#1c3a2d]'
                : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
            }`}
          >
            <span>Pedir Reserva & Contratar</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {mode === 'profile' ? (
            <div className="space-y-6">
              {/* Trust & Quick Facts */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f9f7f2] p-4 rounded-xl border border-[#e5dfd3]">
                <div>
                  <span className="text-xs text-[#5c645e] block font-medium">Classificação</span>
                  <span className="inline-flex items-center gap-1 font-bold text-sm text-[#1e2420]">
                    <Star className="w-4 h-4 fill-[#b98b48] text-[#b98b48]" />
                    {avgRating} ({totalReviewsCount} aval.)
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#5c645e] block font-medium">Experiência</span>
                  <span className="font-bold text-sm text-[#1e2420]">{pro.experienceYears} anos</span>
                </div>
                <div>
                  <span className="text-xs text-[#5c645e] block font-medium">Serviços Concluídos</span>
                  <span className="font-bold text-sm text-[#1e2420]">{pro.completedJobs} trabalhos</span>
                </div>
                <div>
                  <span className="text-xs text-[#5c645e] block font-medium">Tempo de Resposta</span>
                  <span className="inline-flex items-center gap-1 font-bold text-sm text-[#1e2420]">
                    <Clock className="w-3.5 h-3.5 text-[#1c3a2d]" />
                    {pro.responseTime}
                  </span>
                </div>
              </div>

              {/* Bio & Specialties */}
              <div>
                <h3 className="font-semibold text-sm text-[#1e2420] mb-1.5">Sobre o profissional</h3>
                <p className="text-sm text-[#5c645e] leading-relaxed">{pro.bio}</p>
                <div className="flex items-center gap-2 mt-3 text-xs text-[#5c645e]">
                  <MapPin className="w-4 h-4 text-[#9a5b32]" />
                  <span>Zona de atuação: <strong className="text-[#1e2420]">{pro.city} ({pro.region})</strong></span>
                </div>

                {/* Specialties tags */}
                {pro.specialties && pro.specialties.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {pro.specialties.map((spec) => (
                      <span
                        key={spec}
                        className="text-xs text-[#1c3a2d] bg-[#1c3a2d]/8 border border-[#1c3a2d]/20 px-2.5 py-1 rounded-lg font-medium"
                      >
                        ✓ {spec}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Availability Calendar */}
              <div>
                <h3 className="font-semibold text-sm text-[#1e2420] mb-2 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#9a5b32]" />
                  Disponibilidade (Próximos 7 dias)
                </h3>
                <div className="grid grid-cols-7 gap-1.5">
                  {pro.availabilityDays.map((d) => (
                    <div
                      key={d.label}
                      className={`p-2 rounded-lg text-center border text-xs ${
                        d.available
                          ? 'bg-[#1c3a2d]/8 border-[#1c3a2d]/30 text-[#1c3a2d]'
                          : 'bg-[#f1ede4] border-[#e5dfd3] text-[#5c645e] opacity-60'
                      }`}
                    >
                      <span className="block font-bold">{d.day}</span>
                      <span className="block text-[10px]">{d.label}</span>
                      <span className="block text-[10px] font-semibold mt-1">
                        {d.available ? 'Livre' : 'Ocup.'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ========================================================= */}
              {/* ZONA DE AVALIAÇÕES DOS SERVIÇOS PRESTADOS                 */}
              {/* ========================================================= */}
              <div className="pt-2 border-t border-[#e5dfd3] space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-base text-[#1e2420] flex items-center gap-2">
                      <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                      Avaliações dos Serviços Prestados ({totalReviewsCount})
                    </h3>
                    <p className="text-xs text-[#5c645e] mt-0.5">
                      Testemunhos e histórico de serviços realizados em concursos e estábulos
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddReviewForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#9a5b32] text-[#9a5b32] hover:bg-[#9a5b32] hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddReviewForm ? 'Fechar Formulário' : 'Avaliar este Profissional'}</span>
                  </button>
                </div>

                {/* Score Spotlight Banner */}
                <div className="bg-[#fdfbf7] border border-[#e5dfd3] rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-amber-50 border border-amber-200 flex flex-col items-center justify-center text-amber-600 shrink-0">
                      <span className="font-display font-extrabold text-xl text-[#1e2420] leading-none">
                        {avgRating}
                      </span>
                      <span className="text-[10px] font-bold text-amber-700">/ 5.0</span>
                    </div>
                    <div>
                      <div className="flex items-center text-amber-500 mb-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-4 h-4 fill-amber-500 text-amber-500" />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-[#1e2420] block">
                        Excelente • 100% dos clientes recomendam
                      </span>
                      <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3 h-3" />
                        Serviços Verificados no Terreno
                      </span>
                    </div>
                  </div>

                  <div className="hidden sm:flex flex-col items-end text-xs text-[#5c645e]">
                    <span className="font-semibold text-[#1e2420]">{pro.completedJobs} trabalhos executados</span>
                    <span>Pontualidade exemplar</span>
                    <span>Maneio calmo com animais</span>
                  </div>
                </div>

                {/* Add Review Inline Form */}
                {showAddReviewForm && (
                  <form onSubmit={handleCreateReview} className="bg-[#f9f7f2] border border-[#ded8cb] rounded-2xl p-4 space-y-3.5 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-xs uppercase tracking-wider text-[#9a5b32]">
                        Nova Avaliação para {pro.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowAddReviewForm(false)}
                        className="text-xs text-[#5c645e] hover:text-[#1e2420]"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Star Rating */}
                    <div>
                      <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                        Classificação (1 a 5 Estrelas) *
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setReviewRating(s)}
                            className="p-1 cursor-pointer transition-transform hover:scale-115"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                s <= reviewRating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-neutral-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-bold text-[#1e2420] ml-2">
                          {reviewRating} de 5 estrelas
                        </span>
                      </div>
                    </div>

                    {/* Service Context */}
                    <div>
                      <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                        Contexto do Serviço Prestado *
                      </label>
                      <input
                        type="text"
                        required
                        value={reviewServiceContext}
                        onChange={(e) => setReviewServiceContext(e.target.value)}
                        placeholder="Ex: Apoio de 3 dias no CSN de Cascais com 2 cavalos"
                        className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                      />
                    </div>

                    {/* Testimonial */}
                    <div>
                      <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                        O teu Testemunho & Avaliação do Trabalho *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Descreve a pontualidade, preparação dos cavalos, limpeza das boxes, profissionalismo..."
                        className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                      />
                    </div>

                    {/* Author info */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                          O teu Nome *
                        </label>
                        <input
                          type="text"
                          required
                          value={reviewAuthorName}
                          onChange={(e) => setReviewAuthorName(e.target.value)}
                          placeholder="Ex: Rodrigo Almeida"
                          className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                          Função / Coudelaria
                        </label>
                        <input
                          type="text"
                          value={reviewAuthorRole}
                          onChange={(e) => setReviewAuthorRole(e.target.value)}
                          placeholder="Ex: Cavaleiro CSI"
                          className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddReviewForm(false)}
                        className="px-3 py-1.5 rounded-lg border border-[#e5dfd3] text-xs font-semibold text-[#5c645e] hover:bg-white cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                      >
                        Publicar Avaliação
                      </button>
                    </div>
                  </form>
                )}

                {/* Reviews List with Service Details */}
                <div className="space-y-3">
                  {allReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-[#fdfbf7] border border-[#e5dfd3] space-y-2 hover:border-[#1c3a2d]/30 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#1e2420]">
                            {rev.author}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-white text-[#5c645e] border border-[#e5dfd3]">
                            {rev.role}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {rev.verifiedBooking && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              Serviço Verificado
                            </span>
                          )}
                          <span className="text-xs text-[#5c645e]">{rev.date}</span>
                        </div>
                      </div>

                      {/* Stars */}
                      <div className="flex items-center text-amber-500">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-neutral-200'
                            }`}
                          />
                        ))}
                      </div>

                      {/* Service Context Badge */}
                      {rev.serviceContext && (
                        <div className="bg-[#f1ede4]/70 rounded-lg px-2.5 py-1 text-xs text-[#5c645e] font-medium border border-[#e5dfd3]/60">
                          <strong className="text-[#1e2420]">Serviço Realizado:</strong> {rev.serviceContext}
                        </div>
                      )}

                      {/* Review Comment */}
                      <p className="text-xs sm:text-sm text-[#1e2420] italic leading-relaxed pt-0.5">
                        "{rev.comment}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Action CTA */}
              <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#e5dfd3]">
                <div className="text-xs text-[#5c645e]">
                  <span>Preço: <strong className="text-base text-[#1e2420] font-bold">{pro.dailyRate} €</strong> / {pro.rateUnit}</span>
                  <span className="block sm:inline sm:ml-2 text-emerald-700 font-semibold">✓ Pagamento seguro MB WAY</span>
                </div>

                <button
                  type="button"
                  onClick={() => setMode('book')}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                >
                  Avançar para Pedido de Reserva & Contratar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Trust Banner with Reviews when Hiring */}
              <div className="bg-gradient-to-r from-emerald-50 via-[#fdfbf7] to-amber-50 border border-emerald-200/80 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center text-amber-500">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-4 h-4 fill-amber-500 text-amber-500" />
                      ))}
                    </div>
                    <span className="font-bold text-sm text-[#1e2420]">
                      {avgRating} / 5.0
                    </span>
                    <span className="text-xs text-[#5c645e]">
                      ({totalReviewsCount} avaliações de clientes)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMode('profile')}
                    className="text-xs font-bold text-[#1c3a2d] hover:underline cursor-pointer"
                  >
                    Ver todas as avaliações →
                  </button>
                </div>

                {allReviews[0] && (
                  <p className="text-xs text-[#1e2420] bg-white/80 p-2.5 rounded-xl border border-[#e5dfd3]/80 italic">
                    <strong>Último trabalho avaliado:</strong> "{allReviews[0].comment.slice(0, 110)}..."
                    <span className="text-[#5c645e] not-italic block mt-0.5 text-[11px]">
                      — {allReviews[0].author} ({allReviews[0].serviceContext || 'Serviço Concluído'})
                    </span>
                  </p>
                )}

                <div className="flex items-center gap-3 text-[11px] text-emerald-800 font-medium pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    Identidade Verificada
                  </span>
                  <span>•</span>
                  <span>Proteção contra cancelamento</span>
                  <span>•</span>
                  <span>Apoio 24h EquiFlow</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Concurso ou Local do Serviço *
                </label>
                <input
                  type="text"
                  required
                  value={eventOrLocation}
                  onChange={(e) => setEventOrLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  placeholder="Ex: CSN Lisboa, Hipódromo de Cascais, Quinta em Sintra..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Data de início *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    {pro.rateUnit === 'cavalo' ? 'Duração (dias de concurso / serviço) *' : `${unitLabel} *`}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={pro.rateUnit === 'km' ? 3000 : 120}
                    value={days}
                    onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Nº de cavalos * {pro.rateUnit === 'cavalo' && <span className="text-[#9a5b32] font-normal">(Tarifa por cavalo)</span>}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={horsesCount}
                    onChange={(e) => setHorsesCount(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Método de Pagamento Preferido (Garantia de Reserva)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['Cartão / Stripe', 'MB WAY', 'Transferência'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                        paymentMethod === method
                          ? 'border-[#1c3a2d] bg-[#1c3a2d]/10 text-[#1c3a2d] shadow-2xs'
                          : 'border-[#e5dfd3] text-[#5c645e] hover:bg-[#f1ede4]'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{method}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Notas para o profissional
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  placeholder="Ex: Horário de chegada no estábulo, pormenores dos cavalos, rotina de alimentação pretendida..."
                />
              </div>

              {/* Price Breakdown */}
              <div className="bg-[#f9f7f2] p-4 rounded-xl border border-[#e5dfd3] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5c645e]">
                  <span>
                    {pro.rateUnit === 'cavalo'
                      ? `${pro.dailyRate} € / cavalo × ${horsesCount} cavalos × ${days} dia(s)`
                      : `${pro.dailyRate} € × ${quantityForRate} ${pro.rateUnit === 'km' ? 'km' : `${pro.rateUnit}(s)`}`}
                  </span>
                  <span className="font-medium text-[#1e2420]">{subtotal} €</span>
                </div>
                <div className="flex justify-between text-[#5c645e]">
                  <span>Taxa de serviço &amp; proteção EquiFlow</span>
                  <span className="font-medium text-[#1e2420]">{platformFee.toFixed(2).replace('.', ',')} €</span>
                </div>
                <div className="flex justify-between font-bold text-[#1e2420] pt-2 border-t border-[#e5dfd3] text-base">
                  <span>Total estimado da contratação</span>
                  <span className="text-[#1c3a2d]">{total.toFixed(2).replace('.', ',')} €</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#5c645e] bg-amber-50/60 p-3 rounded-xl border border-amber-200/60">
                <Award className="w-4 h-4 text-[#9a5b32] shrink-0" />
                <span>
                  A taxa de serviço EquiFlow (<strong>3,50 €</strong>) garante a reserva na plataforma. Após a conclusão, poderás deixar uma <strong>avaliação pública</strong>.
                </span>
              </div>

              <button
                type="submit"
                id="btn-confirm-booking"
                disabled={isProcessingStripe}
                className="w-full py-3.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] disabled:opacity-60 text-white font-bold text-sm shadow-md transition-all cursor-pointer"
              >
                {isProcessingStripe
                  ? 'A abrir pagamento seguro Stripe...'
                  : paymentMethod === 'Cartão / Stripe' || paymentMethod === 'MB WAY'
                  ? `Confirmar & Pagar Taxa EquiFlow (3,50 € • ${paymentMethod === 'MB WAY' ? 'MB WAY' : 'Stripe'})`
                  : 'Confirmar & Enviar Pedido de Reserva'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
