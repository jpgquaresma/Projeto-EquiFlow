import React, { useState, useEffect } from 'react';
import {
  MessageCircle,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Share2,
  Calendar,
  AlertCircle,
  Check,
  Star,
  MapPin,
  Trophy,
  UserCheck,
  Phone,
  Mail,
  User,
} from 'lucide-react';
import type { AppLanguage } from '../types/equiflow';
import { fetchPromoCampaignStatus, type CloudSyncResult } from '../services/cloudRegistrations';
import { validateIberianNif } from '../utils/nifValidator';
import { hashPassword } from '../utils/passwordHash';

interface InstagramBioPageViewProps {
  onGoToDiscover: () => void;
  onOpenRegister: () => void;
  onGoToCompetitions: () => void;
  onEmergencyClick: () => void;
  lang: AppLanguage;
  onChangeLang: (l: AppLanguage) => void;
  onDirectRegisterLead?: (lead: {
    name: string;
    phone: string;
    email: string;
    nif?: string;
    passwordHash?: string;
    gdprConsentAt?: string;
    role: 'Cavaleiro' | 'Groom' | 'Ferrador' | 'Veterinário' | 'Centro Hípico' | 'Transportador';
    region: string;
    city: string;
    notes?: string;
  }) => Promise<CloudSyncResult | void> | void;
  onOpenLegal?: (tab: 'privacy' | 'terms' | 'cookies') => void;
}

export const InstagramBioPageView: React.FC<InstagramBioPageViewProps> = ({
  onGoToDiscover: _onGoToDiscover,
  onOpenRegister: _onOpenRegister,
  onGoToCompetitions: _onGoToCompetitions,
  onEmergencyClick: _onEmergencyClick,
  lang,
  onChangeLang,
  onDirectRegisterLead,
  onOpenLegal,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [promoActive, setPromoActive] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchPromoCampaignStatus().then((status) => {
      if (mounted) setPromoActive(status.activeNow);
    });
    return () => {
      mounted = false;
    };
  }, []);
  const [syncResult, setSyncResult] = useState<{
    status: 'synced' | 'queued' | 'error';
    error?: string;
  } | null>(null);

  // High Conversion Registration Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nif, setNif] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gdprAccepted, setGdprAccepted] = useState(false);
  const [role, setRole] = useState<'Cavaleiro' | 'Groom' | 'Ferrador' | 'Veterinário' | 'Centro Hípico' | 'Transportador'>('Cavaleiro');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('Lisboa & Tejo');
  const [interestNote, setInterestNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Groom-Specific Availability State
  const [groomAvailabilityType, setGroomAvailabilityType] = useState('Fins de Semana / Concursos');
  const [groomDays, setGroomDays] = useState<string[]>(['Sex', 'Sáb', 'Dom']);
  const [groomHasCar, setGroomHasCar] = useState(true);
  const [groomTravelSpain, setGroomTravelSpain] = useState(true);

  const handleCopyLink = () => {
    const url = window.location.origin + '?view=instagram';
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    if (!name.trim() || !phone.trim() || !email.trim()) {
      setFormError('Por favor preenche Nome, Telemóvel e Email.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Por favor introduz um endereço de email válido.');
      return;
    }

    const nifCheck = validateIberianNif(nif);
    if (!nifCheck.valid) {
      setFormError(nifCheck.reason || 'Por favor introduz um NIF português (9 dígitos) ou DNI/NIE espanhol válido.');
      return;
    }

    if (password.length < 6) {
      setFormError('Por favor cria uma palavra-passe com pelo menos 6 caracteres para acederes à app.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('As duas palavras-passe não coincidem. Verifica e tenta novamente.');
      return;
    }

    if (!gdprAccepted) {
      setFormError('Tens de aceitar a Política de Privacidade (RGPD) e os Termos e Condições para concluir o cadastro.');
      return;
    }

    const groomDetails =
      role === 'Groom'
        ? `Disponibilidade: ${groomAvailabilityType} (Dias: ${groomDays.join(', ') || 'Flexível'}) • Viatura Própria: ${
            groomHasCar ? 'Sim' : 'Não'
          } • Concursos Espanha: ${groomTravelSpain ? 'Sim' : 'Não'}`
        : '';

    const combinedNotes =
      [interestNote.trim(), groomDetails].filter(Boolean).join(' • ') ||
      `Registo efetuado através da página de Instagram (@equiflow.pt)`;

    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password);
      const gdprConsentAt = new Date().toISOString();
      if (onDirectRegisterLead) {
        const res = await onDirectRegisterLead({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          nif: nifCheck.normalized,
          passwordHash,
          gdprConsentAt,
          role,
          region,
          city: city.trim() || region,
          notes: combinedNotes,
        });

        if (res && !res.ok) {
          setSyncResult({
            status: res.queued ? 'queued' : 'error',
            error: res.error,
          });
        } else {
          setSyncResult({ status: 'synced' });
        }
      } else {
        setSyncResult({ status: 'synced' });
      }
      setFormSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateWhatsAppMessage = () => {
    const groomText =
      role === 'Groom'
        ? `\n• Disponibilidade: ${groomAvailabilityType} (${groomDays.join(', ')})\n• Viatura: ${
            groomHasCar ? 'Sim' : 'Não'
          } | Espanha: ${groomTravelSpain ? 'Sim' : 'Não'}`
        : '';

    const text = `Olá EquiFlow! Acabei de fazer a minha inscrição através do Instagram:
• Nome: ${name}
• Função: ${role}${groomText}
• Contacto: ${phone}
• Email: ${email}
• Localidade: ${city || region}
${interestNote ? `• Nota: ${interestNote}` : ''}
Gostaria de garantir a minha vaga de Fundador no lançamento oficial.`;
    return `https://wa.me/351939210794?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#10241b] via-[#173326] to-[#0d1a14] text-[#f9f7f2] py-8 px-4 sm:px-6 flex flex-col items-center">
      <div className="max-w-md w-full mx-auto space-y-6">
        
        {/* Top Header: Idioma & Botão de Copiar Link da Bio */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 bg-white/10 backdrop-blur-md rounded-xl p-1 border border-white/15">
            {[
              { code: 'pt' as AppLanguage, flag: '🇵🇹', label: 'PT' },
              { code: 'es' as AppLanguage, flag: '🇪🇸', label: 'ES' },
              { code: 'en' as AppLanguage, flag: '🇬🇧', label: 'EN' },
            ].map(({ code, flag, label }) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lang === code
                    ? 'bg-white text-[#1c3a2d] shadow-sm'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                <span>{flag}</span> <span className="text-[10px] uppercase">{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-all cursor-pointer"
            title="Copiar este link para colocar na Bio do Instagram"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-bold">Link Copiado!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Copiar Link da Bio</span>
              </>
            )}
          </button>
        </div>

        {/* Profile Branding Header */}
        <div className="text-center pt-2">
          {/* Avatar with Instagram Gradient Ring */}
          <div className="relative inline-block mx-auto mb-3">
            <div className="p-1 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 shadow-xl">
              <div className="w-24 h-24 rounded-full bg-[#1c3a2d] border-2 border-white flex flex-col items-center justify-center overflow-hidden shadow-inner">
                <img
                  src="/images/equiflow-logo.png"
                  alt="EquiFlow Oficial"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="absolute bottom-0 right-1 bg-white text-[#1c3a2d] p-1.5 rounded-full shadow-md border border-[#e5dfd3]">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5">
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              EquiFlow Oficial
            </h1>
            <span className="bg-emerald-500/30 text-emerald-300 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border border-emerald-400/30">
              ✓ Verificado
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-white/70 mt-1 font-medium">
            <svg className="w-3.5 h-3.5 text-pink-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
            </svg>
            <span>@equiflow.pt</span>
            <span>•</span>
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>Portugal & Espanha</span>
          </div>

          <p className="text-sm text-white/90 mt-3 leading-relaxed max-w-sm mx-auto font-medium">
            A plataforma equestre exclusiva para <strong>Cavaleiros, Grooms, Ferradores e Veterinários</strong>. Faz a tua inscrição abaixo para fazeres parte da comunidade oficial.
          </p>

          {/* Social Proof Stats */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10 text-center">
            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
              <span className="block font-bold text-base text-white">100%</span>
              <span className="text-[10px] text-white/70">Profissionais Reais</span>
            </div>
            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
              <span className="block font-bold text-base text-amber-400">Verificado</span>
              <span className="text-[10px] text-white/70">Cartão Cidadão</span>
            </div>
            <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
              <span className="block font-bold text-base text-emerald-400">FEP / FEI</span>
              <span className="text-[10px] text-white/70">Concursos 2026</span>
            </div>
          </div>

          {/* EU RGPD Trust Pill */}
          <button
            type="button"
            onClick={() => onOpenLegal?.('privacy')}
            className="mt-3 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>🇪🇺 Dados protegidos segundo as normas da União Europeia (RGPD)</span>
          </button>
        </div>

        {/* 👑 EXCLUSIVE FOUNDERS CLUB & EARLY ACCESS VIP BADGE (auto-hidden when promo is OFF or full) */}
        {promoActive && (
        <div className="bg-gradient-to-r from-[#d4af37]/25 via-amber-500/20 to-amber-600/20 border-2 border-[#d4af37] rounded-3xl p-5 text-white shadow-xl backdrop-blur-md relative overflow-hidden animate-fade-in">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">👑</span>
            <span className="text-xs font-black uppercase tracking-wider text-[#f5e1a4] bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-[#d4af37]/60">
              Oferta Especial de Pré-Lançamento
            </span>
          </div>

          <h3 className="font-display font-black text-lg text-white leading-tight">
            Garante 1 Mês VIP 100% Grátis no Lançamento Oficial!
          </h3>
          <p className="text-xs text-white/90 mt-1 leading-relaxed">
            Inscreve-te agora para teres <strong>Acesso Prioritário</strong> antes de toda a gente e receberes oferta de membro fundador exclusiva:
          </p>

          {/* Slots remaining counters */}
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-200">🐴 Cavaleiros</span>
                <span className="text-[10px] bg-amber-500 text-black font-black px-1.5 py-0.2 rounded">10 VAGAS</span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5">1 Mês EquiFlow Team VIP Grátis</p>
              <div className="w-full bg-white/20 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div className="bg-amber-400 h-full w-[40%]" />
              </div>
              <span className="text-[9px] text-amber-300 mt-1 block">Restam apenas 6 vagas</span>
            </div>

            <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-200">🧰 Grooms</span>
                <span className="text-[10px] bg-amber-500 text-black font-black px-1.5 py-0.2 rounded">10 VAGAS</span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5">1 Mês Destaque VIP no Catálogo</p>
              <div className="w-full bg-white/20 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div className="bg-amber-400 h-full w-[60%]" />
              </div>
              <span className="text-[9px] text-amber-300 mt-1 block">Restam apenas 4 vagas</span>
            </div>

            <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-200">🔨 Ferradores</span>
                <span className="text-[10px] bg-amber-500 text-black font-black px-1.5 py-0.2 rounded">5 VAGAS</span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5">Perfil Verificado Prioritário</p>
              <div className="w-full bg-white/20 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div className="bg-amber-400 h-full w-[60%]" />
              </div>
              <span className="text-[9px] text-amber-300 mt-1 block">Restam apenas 2 vagas</span>
            </div>

            <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-200">🩺 Veterinários</span>
                <span className="text-[10px] bg-amber-500 text-black font-black px-1.5 py-0.2 rounded">5 VAGAS</span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5">Selo SOS Emergência 24h Grátis</p>
              <div className="w-full bg-white/20 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div className="bg-amber-400 h-full w-[60%]" />
              </div>
              <span className="text-[9px] text-amber-300 mt-1 block">Restam apenas 2 vagas</span>
            </div>
          </div>
        </div>
        )}

        {/* 🌟 DIRECT CADASTRO / REGISTRATION FORM (THE MAIN CONVERTER) */}
        <div className="bg-white rounded-3xl p-6 text-[#1e2420] shadow-2xl border border-white/30 relative overflow-hidden">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9a5b32] mb-1">
            <Sparkles className="w-4 h-4 text-[#b98b48]" />
            <span>{promoActive ? 'Lista de Espera VIP • 1º Mês Grátis' : 'Registo Oficial EquiFlow'}</span>
          </div>

          <h2 className="font-display font-bold text-xl text-[#142a20] leading-tight">
            {promoActive ? 'Garante a tua Vaga de Fundador' : 'Faz o teu Registo na EquiFlow'}
          </h2>
          <p className="text-xs text-[#5c645e] mt-1 mb-4 leading-relaxed">
            {promoActive
              ? 'Preenche os teus dados abaixo. Assim que a tua conta for validada terás o teu 1º mês VIP garantido de graça!'
              : 'Preenche os teus dados abaixo para entrares na comunidade equestre EquiFlow em Portugal e Espanha.'}
          </p>

          {formSubmitted ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-900 text-center space-y-4 animate-fade-in">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
                <Check className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-emerald-950">
                  {promoActive
                    ? 'Concluiu o seu cadastro — 1º Mês VIP Garantido! 👑'
                    : 'Cadastro Concluído com Sucesso! 🛡️'}
                </h3>
                <p className="text-xs text-emerald-800 mt-1 max-w-xs mx-auto leading-relaxed">
                  {promoActive ? (
                    <>
                      Obrigado, <strong>{name}</strong>! O teu cadastro como <strong>{role}</strong> foi concluído com sucesso e <strong>terás o teu 1º mês VIP garantido</strong> assim que a conta for validada. Enviámos a confirmação para <strong>{email}</strong>.
                    </>
                  ) : (
                    <>
                      Obrigado, <strong>{name}</strong>! O teu cadastro como <strong>{role}</strong> foi concluído com sucesso e está em validação. Enviámos a confirmação para <strong>{email}</strong>.
                    </>
                  )}
                </p>
                {syncResult?.status === 'queued' && (
                  <p className="text-[11px] text-amber-800 bg-amber-100 border border-amber-300 rounded-lg px-2.5 py-1.5 mt-2">
                    Guardado localmente em fila de sincronização automática — será enviado ao painel assim que houver ligação.
                  </p>
                )}
                {syncResult?.status === 'error' && (
                  <p className="text-[11px] text-rose-800 bg-rose-100 border border-rose-300 rounded-lg px-2.5 py-1.5 mt-2">
                    Não foi possível sincronizar automaticamente com o servidor ({syncResult.error || 'erro de rede'}). Envia o comprovativo por WhatsApp abaixo.
                  </p>
                )}
              </div>

              {/* Direct WhatsApp Confirmation Link */}
              <div className="pt-2 space-y-2">
                <a
                  href={generateWhatsAppMessage()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Avisar o Gestor no WhatsApp (Ativação Mais Rápida)</span>
                </a>
                <p className="text-[11px] text-[#5c645e]">
                  Envia uma mensagem direta para acelerar a aprovação da tua conta!
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFormSubmitted(false);
                  setName('');
                  setPhone('');
                  setEmail('');
                  setCity('');
                  setInterestNote('');
                }}
                className="text-xs text-emerald-800 underline font-semibold cursor-pointer pt-2 block mx-auto"
              >
                + Fazer outra inscrição
              </button>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="space-y-3.5">
              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#1e2420] mb-1">
                  Nome Completo *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: João Pereira"
                    className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1e2420] mb-1">
                    Telemóvel / WhatsApp *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ex: 912 345 678"
                      className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1e2420] mb-1">
                    Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="exemplo@email.com"
                      className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                    />
                  </div>
                </div>
              </div>

              {/* NIF com Validação Automática */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#1e2420]">
                    NIF (Portugal) ou DNI/NIE (Espanha) *
                  </label>
                  {nif.trim().length > 0 && (() => {
                    const check = validateIberianNif(nif);
                    return check.valid ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        ✓ Válido • {check.typeLabel}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                        ✗ NIF inválido
                      </span>
                    );
                  })()}
                </div>
                <input
                  type="text"
                  required
                  value={nif}
                  onChange={(e) => setNif(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 11))}
                  placeholder="Ex: 245678910 (9 dígitos PT)"
                  className={`w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border focus:outline-none font-mono ${
                    nif.trim().length === 0
                      ? 'border-[#e5dfd3] focus:border-[#1c3a2d] bg-[#fdfcf9]'
                      : validateIberianNif(nif).valid
                      ? 'border-emerald-500 bg-emerald-50/30 focus:border-emerald-600'
                      : 'border-rose-400 bg-rose-50/30 focus:border-rose-600'
                  }`}
                />
                {nif.trim().length > 0 && !validateIberianNif(nif).valid && (
                  <p className="text-[11px] text-rose-700 mt-1 font-medium">
                    {validateIberianNif(nif).reason}
                  </p>
                )}
              </div>

              {/* Criar Palavra-passe para aceder à App */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1e2420] mb-1">
                    Criar Palavra-passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1e2420] mb-1">
                    Confirmar Palavra-passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repete a palavra-passe"
                    className={`w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border focus:outline-none ${
                      confirmPassword.length === 0
                        ? 'border-[#e5dfd3] focus:border-[#1c3a2d] bg-[#fdfcf9]'
                        : password === confirmPassword && password.length >= 6
                        ? 'border-emerald-500 bg-emerald-50/30'
                        : 'border-rose-400 bg-rose-50/30'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1e2420] mb-1">
                    Qual é o teu Perfil? *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-[#1c3a2d] font-semibold text-[#1e2420]"
                  >
                    <option value="Cavaleiro">🏇 Cavaleiro / Proprietário</option>
                    <option value="Groom">🧰 Groom / Tratador de Concurso</option>
                    <option value="Ferrador">🔨 Ferrador</option>
                    <option value="Veterinário">🩺 Médico Veterinário</option>
                    <option value="Transportador">🚛 Transporte de Cavalos (DGAV)</option>
                    <option value="Centro Hípico">🏡 Centro Hípico / Coudelaria</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1e2420] mb-1">
                    Região Principal *
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-[#1c3a2d] text-[#1e2420]"
                  >
                    <option value="Lisboa & Tejo">Lisboa & Tejo / Cascais / SHP</option>
                    <option value="Ribatejo / Golegã">Ribatejo / Santarém / Golegã</option>
                    <option value="Algarve / Vilamoura">Algarve / Vilamoura Equestrian Centre</option>
                    <option value="Porto & Norte">Porto & Norte</option>
                    <option value="Centro / Coimbra & Leiria">Centro / Coimbra & Leiria</option>
                    <option value="Alentejo">Alentejo</option>
                    <option value="Madeira & Açores">Madeira & Açores</option>
                    <option value="Espanha — Andaluzia (Vejer / Sunshine Tour)">Espanha (Vejer / Sunshine Tour)</option>
                    <option value="Espanha — Madrid & Centro">Espanha (Madrid & Centro)</option>
                    <option value="Espanha — Valência (Oliva Nova)">Espanha (Oliva Nova)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1e2420] mb-1">
                  Cidade ou Centro Equestre
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex: Cascais, Vilamoura, Golegã..."
                  className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              {/* GROOM-SPECIFIC AVAILABILITY FIELDS */}
              {role === 'Groom' && (
                <div className="bg-amber-50/70 border-2 border-amber-300 rounded-2xl p-4 space-y-3 animate-fade-in">
                  <div className="flex items-center gap-2">
                    <span className="text-base">📅</span>
                    <div>
                      <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                        Disponibilidade do Groom / Tratador
                      </h4>
                      <p className="text-[11px] text-amber-800">
                        Indica os dias e horários em que podes trabalhar.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                      Tipo de Disponibilidade:
                    </label>
                    <select
                      value={groomAvailabilityType}
                      onChange={(e) => setGroomAvailabilityType(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-amber-300 bg-white font-semibold text-[#1e2420]"
                    >
                      <option value="Fins de Semana / Concursos">⚡ Fins de Semana / Concursos (Sex a Dom)</option>
                      <option value="Dias Úteis (Segunda a Sexta)">📅 Dias Úteis (Segunda a Sexta)</option>
                      <option value="Toda a Semana (Flexível)">🏇 Toda a Semana (Flexível / Concursos)</option>
                      <option value="Época Completa (Vilamoura / Vejer)">🏆 Época Completa (Vilamoura / Vejer / Oliva)</option>
                      <option value="Diárias Pontuais / Urgências">🕒 Diárias Pontuais / Substituições</option>
                      <option value="Full-Time Permanente">🏡 Full-Time Fixo em Coudelaria</option>
                    </select>
                  </div>

                  {/* Day Picker Pills */}
                  <div>
                    <label className="block text-[11px] font-bold text-[#1e2420] mb-1.5">
                      Dias da semana em que tens disponibilidade:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((day) => {
                        const isSelected = groomDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setGroomDays((prev) => prev.filter((d) => d !== day));
                              } else {
                                setGroomDays((prev) => [...prev, day]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#1c3a2d] text-white shadow-xs'
                                : 'bg-white text-[#5c645e] border border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mobility Checkboxes */}
                  <div className="pt-2 border-t border-amber-200/80 space-y-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-[#1e2420]">
                      <input
                        type="checkbox"
                        checked={groomHasCar}
                        onChange={(e) => setGroomHasCar(e.target.checked)}
                        className="rounded text-[#1c3a2d] focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span>Tenho carta de condução e viatura própria</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-medium text-[#1e2420]">
                      <input
                        type="checkbox"
                        checked={groomTravelSpain}
                        onChange={(e) => setGroomTravelSpain(e.target.checked)}
                        className="rounded text-[#1c3a2d] focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span>Disponível para viajar para concursos em Espanha (Vejer / Oliva)</span>
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#1e2420] mb-1">
                  Notas ou o que procuras (opcional)
                </label>
                <input
                  type="text"
                  value={interestNote}
                  onChange={(e) => setInterestNote(e.target.value)}
                  placeholder="Ex: Procuro groom para CSN de Vilamoura / Tenho disponibilidade para fins de semana"
                  className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              {/* RGPD Consent Checkbox (Mandatory — Art. 6.º e 7.º RGPD) */}
              <div className="p-3 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3]">
                <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-[#353d37] leading-relaxed">
                  <input
                    type="checkbox"
                    checked={gdprAccepted}
                    onChange={(e) => setGdprAccepted(e.target.checked)}
                    required
                    className="mt-0.5 w-4 h-4 rounded border-[#c7bfb0] accent-[#1c3a2d] shrink-0 cursor-pointer"
                  />
                  <span>
                    Li e aceito a{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal?.('privacy')}
                      className="font-bold text-[#1c3a2d] underline hover:text-[#9a5b32] cursor-pointer"
                    >
                      Política de Privacidade (RGPD)
                    </button>{' '}
                    e os{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal?.('terms')}
                      className="font-bold text-[#1c3a2d] underline hover:text-[#9a5b32] cursor-pointer"
                    >
                      Termos e Condições
                    </button>{' '}
                    da EquiFlow (dados alojados na União Europeia). *
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#1c3a2d] to-[#274839] hover:from-[#142a20] hover:to-[#1e3b2e] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01]"
              >
                <UserCheck className="w-5 h-5 text-[#d4af37]" />
                <span>{isSubmitting ? 'A submeter cadastro...' : 'Submeter Cadastro Oficial (Gratuito)'}</span>
              </button>

              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-2.5 text-[11px] text-emerald-950 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-emerald-900">
                    🇪🇺 Dados protegidos segundo as normas da União Europeia (RGPD)
                  </strong>
                  Os teus dados pessoais e NIF ficam encriptados e alojados na União Europeia, nunca são expostos publicamente e podes exportá-los ou eliminá-los a qualquer momento.
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Informative App Preview Cards (No direct app entry from Instagram pre-launch page) */}
        <div className="space-y-3 pt-1">
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300/90">
              ✨ O que vais encontrar dentro da App EquiFlow
            </span>
          </div>

          {/* Info Card: Urgência Veterinária 24h (Informative Only) */}
          <div className="w-full p-4 rounded-2xl bg-rose-900/35 border border-rose-500/40 text-white text-left shadow-md space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-inner">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-bold block leading-tight text-white flex items-center gap-1.5">
                    <span>🚨</span>
                    <span>Urgência Veterinária 24h</span>
                  </span>
                  <span className="text-[11px] text-rose-200 font-normal block mt-0.5">
                    Veterinários e clínicas de serviço em Portugal e Espanha
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/30 border border-rose-400/40 text-[10px] font-bold text-rose-100 whitespace-nowrap shrink-0">
                Na App
              </span>
            </div>
            <p className="text-[11px] text-rose-100/85 leading-relaxed pl-13">
              Acesso direto a veterinários equinos de urgência 24h por região, disponível assim que a tua conta for aprovada na plataforma.
            </p>
          </div>

          {/* Info Card: Próximos Concursos (Informative Only) */}
          <div className="w-full p-4 rounded-2xl bg-white/10 border border-white/15 text-white text-left space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs sm:text-sm font-bold block text-white">
                    Concursos FEP / FEI (Vilamoura, SHP, Vejer)
                  </span>
                  <span className="text-[11px] text-white/75 block mt-0.5">
                    Datas oficiais, contratação de grooms, transporte e vagas Work
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-[10px] font-bold text-amber-200 whitespace-nowrap shrink-0 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>Na App</span>
              </span>
            </div>
            <p className="text-[11px] text-white/75 leading-relaxed pl-13">
              Consulta o calendário de provas em Portugal e Espanha, encontra tratadores por cavalo, partilha vagas em camião e gere a tua equipa.
            </p>
          </div>

          {/* Action: WhatsApp Direct Support */}
          <a
            href="https://wa.me/351939210794?text=Ol%C3%A1%20EquiFlow!%20Vim%20atrav%C3%A9s%20do%20Instagram%20da%20EquiFlow%20e%20gostaria%20de%20esclarecer%20uma%20d%C3%BAvida."
            target="_blank"
            rel="noopener noreferrer"
            className="w-full group p-3.5 rounded-2xl bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/40 text-white font-medium text-left transition-all duration-200 flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold block text-white">
                  Falar no WhatsApp com o Gestor
                </span>
                <span className="text-[11px] text-emerald-200 block">
                  Dúvidas, parcerias e apoio direto aos membros
                </span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-emerald-300 shrink-0" />
          </a>
        </div>

        {/* Official Community Highlight */}
        <div className="pt-2 text-center space-y-2">
          <div className="flex items-center justify-center gap-1 text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-3.5 h-3.5 fill-current" />
            ))}
          </div>
          <p className="text-xs text-white/80 max-w-xs mx-auto">
            Rede equestre verificada em Portugal e Espanha — apenas profissionais, cavaleiros e transportadores reais validados pela EquiFlow.
          </p>
        </div>

        {/* Footer */}
        <div className="pt-6 pb-4 text-center text-xs text-white/50 border-t border-white/10 space-y-3">
          <p className="font-semibold text-white/70">EquiFlow © 2026</p>
          <p className="text-[11px]">Plataforma Equestre Portugal &amp; Espanha</p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => onOpenLegal?.('privacy')}
              className="text-white/75 hover:text-white underline cursor-pointer"
            >
              Política de Privacidade (RGPD)
            </button>
            <span className="text-white/30">•</span>
            <button
              type="button"
              onClick={() => onOpenLegal?.('terms')}
              className="text-white/75 hover:text-white underline cursor-pointer"
            >
              Termos
            </button>
            <span className="text-white/30">•</span>
            <a
              href="https://www.livroreclamacoes.pt/Inicio/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition-colors"
            >
              <span aria-hidden="true">📕</span>
              <span>Livro de Reclamações Eletrónico</span>
            </a>
          </div>
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 text-white/80 max-w-sm mx-auto">
            <span className="text-[11px] block font-semibold text-amber-300 mb-1">
              Link para colocares na Bio do Instagram:
            </span>
            <code className="text-white font-mono text-[11px] select-all bg-white/10 px-2 py-1 rounded block">
              https://equiflow-pt.vercel.app?view=instagram
            </code>
          </div>
        </div>

      </div>
    </div>
  );
};
