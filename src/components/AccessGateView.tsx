import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  UserPlus,
  LogIn,
  Clock,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import type { AppLanguage, RegisteredUser } from '../types/equiflow';
import { ACCESS_GATE_COPY } from '../i18n/pageCopy';

interface AccessGateViewProps {
  onOpenRegister: () => void;
  onOpenLogin: () => void;
  pendingUser?: RegisteredUser | null;
  onCheckPendingStatus?: () => void | Promise<void>;
  lang?: AppLanguage;
}

type RoleShowcaseId = 'cavaleiro' | 'tratador' | 'ferrador' | 'veterinario' | 'coach';

interface RoleShowcaseItem {
  id: RoleShowcaseId;
  emoji: string;
  label: string;
  shortLabel: string;
  image: string;
  tagline: string;
  description: string;
  highlights: string[];
  accentBg: string;
}

const ROLE_SHOWCASES: RoleShowcaseItem[] = [
  {
    id: 'cavaleiro',
    emoji: '🏇',
    label: 'Cavaleiros & Proprietários',
    shortLabel: 'Cavaleiro',
    image: '/images/rider-jumping.jpg',
    tagline: 'Encontra a equipa certa e gere todos os teus cavalos',
    description:
      'Pesquisa tratadores, ferradores, veterinários, fisioterapeutas e coaches verificados em Portugal e Espanha, e acompanha toda a gestão dos teus cavalos no EquiFlow Team.',
    highlights: [
      'Calendário Oficial FEP & Espanha 2027 com tratadores disponíveis em cada prova',
      'EquiFlow Team: ficha completa de cada cavalo (vacinas, ferragens, concursos, ração)',
      'Partilha de código de equipa com o teu tratador com notificações em tempo real',
      'Transporte partilhado de cavalos e pedidos abertos num só lugar',
    ],
    accentBg: 'bg-[#1c3a2d]',
  },
  {
    id: 'tratador',
    emoji: '🧰',
    label: 'Tratadores / Grooms',
    shortLabel: 'Tratador',
    image: '/images/groom1.jpg',
    tagline: 'Encontra oportunidades e publica a tua disponibilidade',
    description:
      'Define o teu preço por cavalo, candidata-te diretamente aos concursos da FEP 2027 e recebe propostas de cavaleiros e centros hípicos de toda a Península Ibérica.',
    highlights: [
      'Tarifa transparente por cavalo (€ / cavalo) definida por ti',
      'Candidatura direta aos concursos oficiais FEP & FEI 2027',
      'Publica o teu trabalho e disponibilidade para cavaleiros te encontrarem',
      'Acesso ao EquiFlow Team com código da equipa do cavaleiro',
    ],
    accentBg: 'bg-[#9a5b32]',
  },
  {
    id: 'ferrador',
    emoji: '🔨',
    label: 'Ferradores',
    shortLabel: 'Ferrador',
    image: '/images/farrier.jpg',
    tagline: 'Gere clientes, ferrações e ciclos de 6 semanas',
    description:
      'Espaço dedicado a ferradores para divulgar o seu trabalho, registar cada ferração e estado dos cascos, controlar a próxima visita e enviar resumos por WhatsApp.',
    highlights: [
      'Lista privada de ferrações dos cavalos com alerta de próxima visita (6 semanas)',
      'Lista de clientes com contactos, estábulos e cavalos acompanhados',
      'Envio de resumo da ferração por WhatsApp em 1 clique',
      'Acesso a vagas em Work e visibilidade na rede Social EquiFlow',
    ],
    accentBg: 'bg-[#1e3a47]',
  },
  {
    id: 'veterinario',
    emoji: '🩺',
    label: 'Veterinários & Fisioterapeutas',
    shortLabel: 'Vet / Fisio',
    image: '/images/vet-equine.jpg',
    tagline: 'Gestão clínica de tratamentos, clientes e urgências 24h',
    description:
      'Área clínica desenhada para médicos veterinários e fisioterapeutas equinos acompanharem tratamentos, planos de reabilitação e clientes com total privacidade.',
    highlights: [
      'Lista privada de tratamentos dos cavalos (consultas, fisioterapia, vacinas, urgências)',
      'Lista de clientes com histórico, contactos diretos e envio de resumo por WhatsApp',
      'Presença no botão SOS Vet 24h para emergências na tua região',
      'Divulgação profissional, Work e comunidade Social EquiFlow',
    ],
    accentBg: 'bg-rose-700',
  },
  {
    id: 'coach',
    emoji: '🏆',
    label: 'Coach Equestre',
    shortLabel: 'Coach',
    image: '/images/groom4.jpg',
    tagline: 'Divulga aulas, treinos e acompanhamento em provas',
    description:
      'Perfil focado para coaches e treinadores equestres promoverem os seus serviços, encontrarem cavaleiros e partilharem o seu trabalho na comunidade.',
    highlights: [
      'Secção dedicada para divulgar aulas, tarifas por hora e especialidades',
      'Pesquisa direta de cavaleiros, profissionais e concursos',
      'Acesso completo ao EquiFlow Work e EquiFlow Social (Feed & Reels)',
      'Controlo total de disponibilidade (Ativo / Pausado) a qualquer momento',
    ],
    accentBg: 'bg-[#4c329a]',
  },
];

export const AccessGateView: React.FC<AccessGateViewProps> = ({
  onOpenRegister,
  onOpenLogin,
  pendingUser,
  onCheckPendingStatus,
  lang = 'pt',
}) => {
  const c = ACCESS_GATE_COPY[lang] || ACCESS_GATE_COPY.pt;
  const [isChecking, setIsChecking] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleShowcaseId>('cavaleiro');

  const activeShowcase =
    ROLE_SHOWCASES.find((r) => r.id === selectedRole) || ROLE_SHOWCASES[0];

  const handleCheckClick = async () => {
    if (!onCheckPendingStatus || isChecking) return;
    setIsChecking(true);
    try {
      await onCheckPendingStatus();
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8">
      {/* PENDING APPROVAL ALERT BANNER (If user just submitted registration) */}
      {pendingUser && pendingUser.accessStatus === 'pendente' && (
        <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 border-2 border-amber-400/80 rounded-3xl p-6 sm:p-7 shadow-xl backdrop-blur-sm animate-fade-in text-[#1e2420]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider mb-1">
                  <span>{c.pendingBadge}</span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#142a20]">
                  {c.pendingTitle(pendingUser.name)}
                </h3>
                <p className="text-sm text-[#4a554f] mt-1 max-w-xl leading-relaxed">
                  {c.pendingBodyPrefix}
                  <strong>{c.pendingBodyBold}</strong>
                  {c.pendingBodySuffix}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#5c645e]">
                  <span className="font-medium">📧 {pendingUser.email}</span>
                  <span>•</span>
                  <span className="font-medium">📍 {pendingUser.region}</span>
                  <span>•</span>
                  <span className="font-semibold text-amber-800">
                    {c.roleLabel}: {pendingUser.role}
                  </span>
                </div>
              </div>
            </div>

            {onCheckPendingStatus && (
              <button
                type="button"
                disabled={isChecking}
                onClick={handleCheckClick}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer whitespace-nowrap self-start sm:self-center"
              >
                <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
                <span>{isChecking ? c.checkingBtn : c.checkApprovalBtn}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. HERO EDITORIAL ORGANIZADO (TEXTO + CTAs À ESQUERDA | FOTO EQUESTRE À DIREITA) */}
      <section className="bg-white rounded-3xl border border-[#e5dfd3] shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Brand, Headline & Clear CTAs */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-[#142a20] via-[#1c3a2d] to-[#234837] text-white relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-[#d4af37]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-3">
                <img
                  src="/images/equiflow-logo.png"
                  alt="EquiFlow Oficial"
                  className="w-12 h-12 rounded-2xl shadow-lg border border-[#d4af37]/50 object-cover"
                />
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-none">
                    Equi<span className="text-[#d4af37]">Flow</span>
                  </h1>
                  <span className="text-[10px] uppercase tracking-widest text-emerald-200/90 font-bold">
                    Portugal &amp; Espanha
                  </span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-[11px] font-bold border border-white/15">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>{c.reservedBadge}</span>
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold leading-tight">
                A plataforma que liga <span className="text-[#d4af37]">cavaleiros, tratadores, ferradores, vets e coaches</span>.
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">
                {c.heroPrefix}
                <strong>{c.heroBold}</strong>
                {c.heroSuffix}
              </p>
            </div>

            {/* Founders Club VIP Compact Banner */}
            <div className="bg-white/10 border border-[#d4af37]/50 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xl shrink-0">👑</span>
                <div>
                  <div className="text-xs font-extrabold text-[#f3d479] flex items-center gap-1.5">
                    <span>{c.foundersTitle}</span>
                    <span className="text-[9px] bg-[#d4af37] text-[#142a20] px-1.5 py-0.2 rounded uppercase font-black">
                      {c.foundersTag}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/80 mt-0.5">{c.foundersSub}</p>
                </div>
              </div>
            </div>

            {/* Clean Primary & Secondary Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenRegister}
                className="group px-5 py-3.5 rounded-2xl bg-[#d4af37] hover:bg-[#c59f2c] text-[#142a20] font-extrabold text-sm shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>{c.registerBtnTitle}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenLogin}
                className="px-5 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 text-white border border-white/25 font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <LogIn className="w-4 h-4 shrink-0 text-[#d4af37]" />
                <span>{c.loginBtnTitle}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-white/75 pt-1">
              <Lock className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
              <span>{c.lockNote}</span>
            </div>
          </div>
        </div>

        {/* Right: Real Equestrian Hero Photo with Live App Preview Pills */}
        <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[380px] bg-[#142a20]">
          <img
            src="/images/hero.jpg"
            alt="EquiFlow Comunidade Equestre"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#142a20]/85 via-[#142a20]/20 to-transparent" />

          {/* Floating Feature Pills */}
          <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-xs text-[#1c3a2d] text-xs font-bold shadow-md inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#9a5b32]" />
              Calendário FEP &amp; Espanha 2027
            </span>
            <span className="px-3 py-1.5 rounded-full bg-[#1c3a2d]/90 backdrop-blur-xs text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
              RGPD • União Europeia
            </span>
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#d4af37]">
              Tudo numa só aplicação equestre
            </p>
            <p className="font-display text-lg sm:text-xl font-bold leading-snug">
              Grooms • Team • Work • Transporte • Clínica Vet &amp; Ferradores • Social
            </p>
          </div>
        </div>
      </section>

      {/* 2. EXPLORADOR INTERATIVO DA APP POR PERFIL */}
      <section className="bg-white rounded-3xl border border-[#e5dfd3] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a5b32]">
              ✨ Vê a App por Dentro
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1e2420] mt-0.5">
              Escolhe o teu perfil e descobre como funciona
            </h2>
          </div>
          <p className="text-xs text-[#5c645e] max-w-sm">
            Clica em cada função abaixo para ver as ferramentas exclusivas dentro da EquiFlow.
          </p>
        </div>

        {/* Interactive Role Tabs */}
        <div className="flex flex-wrap gap-2">
          {ROLE_SHOWCASES.map((item) => {
            const isSelected = item.id === selectedRole;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedRole(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  isSelected
                    ? `${item.accentBg} text-white shadow-md scale-[1.02]`
                    : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:border-[#1c3a2d] hover:text-[#1e2420]'
                }`}
              >
                <span className="text-base">{item.emoji}</span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Interactive Preview Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#f9f7f2] rounded-2xl border border-[#e5dfd3] p-4 sm:p-6">
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden h-64 sm:h-72 shadow-md">
            <img
              src={activeShowcase.image}
              alt={activeShowcase.label}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/hero.jpg';
              }}
              className="w-full h-full object-cover transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-bold">
                <span>{activeShowcase.emoji}</span>
                <span>{activeShowcase.label}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1e2420]">
                {activeShowcase.tagline}
              </h3>
              <p className="text-xs sm:text-sm text-[#5c645e] mt-1.5 leading-relaxed">
                {activeShowcase.description}
              </p>
            </div>

            <ul className="space-y-2">
              {activeShowcase.highlights.map((hl) => (
                <li key={hl} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#1e2420]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{hl}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenRegister}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ${activeShowcase.accentBg} hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Criar Conta ({activeShowcase.shortLabel})</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#e5dfd3] hover:border-[#1c3a2d] text-[#1c3a2d] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Já tenho conta</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. GALERIA VISUAL: CAVALEIRO, TRATADOR, FERRADOR & VETERINÁRIO */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1e2420]">
              Profissionais &amp; Cavaleiros na EquiFlow
            </h2>
            <p className="text-xs sm:text-sm text-[#5c645e]">
              Toca numa área para explorar como cada profissional trabalha na plataforma.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { id: 'cavaleiro' as RoleShowcaseId, title: 'Cavaleiros', sub: 'Team, Cavalos & Provas', img: '/images/rider-jumping.jpg', emoji: '🏇' },
            { id: 'tratador' as RoleShowcaseId, title: 'Tratadores', sub: 'Concursos & Tarifa/Cavalo', img: '/images/groom1.jpg', emoji: '🧰' },
            { id: 'ferrador' as RoleShowcaseId, title: 'Ferradores', sub: 'Ferrações & Clientes', img: '/images/farrier.jpg', emoji: '🔨' },
            { id: 'veterinario' as RoleShowcaseId, title: 'Vets & Fisio', sub: 'Tratamentos & SOS 24h', img: '/images/vet-equine.jpg', emoji: '🩺' },
          ].map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setSelectedRole(card.id);
                window.scrollTo({ top: 420, behavior: 'smooth' });
              }}
              className={`group relative rounded-2xl overflow-hidden h-48 sm:h-56 text-left shadow-sm border-2 transition-all cursor-pointer ${
                selectedRole === card.id
                  ? 'border-[#1c3a2d] ring-2 ring-[#1c3a2d]/20'
                  : 'border-transparent hover:border-[#d4af37]'
              }`}
            >
              <img
                src={card.img}
                alt={card.title}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/hero.jpg';
                }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <div className="font-display font-bold text-sm sm:text-base flex items-center gap-1.5">
                  <span>{card.emoji}</span>
                  <span>{card.title}</span>
                </div>
                <p className="text-[11px] text-white/80 mt-0.5">{card.sub}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
