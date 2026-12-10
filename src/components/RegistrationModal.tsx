import React, { useState } from 'react';
import {
  X,
  AlertCircle,
  Stethoscope,
  Hammer,
  CreditCard,
  Smartphone,
  Building,
  ShieldCheck,
} from 'lucide-react';
import type {
  AccountType,
  Professional,
  RateUnit,
  Region,
  RiderProfile,
  ServiceCategory,
  AppLanguage,
  RegistrationPaymentType,
  UserPaymentMethod,
} from '../types/equiflow';
import { TRANSLATIONS } from '../i18n/translations';
import { validateIberianNif } from '../utils/nifValidator';
import { hashPassword } from '../utils/passwordHash';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegisterRider: (rider: RiderProfile) => void | Promise<void>;
  onRegisterPro: (pro: Professional) => void | Promise<void>;
  lang?: AppLanguage;
  onOpenLegal?: (tab: 'privacy' | 'terms' | 'cookies') => void;
}

const REGIONS: Region[] = [
  'Lisboa & Tejo',
  'Ribatejo / Golegã',
  'Algarve / Vilamoura',
  'Porto & Norte',
  'Centro / Coimbra & Leiria',
  'Alentejo',
  'Madeira & Açores',
  'Espanha — Andaluzia (Vejer / Sunshine Tour)',
  'Espanha — Madrid & Centro',
  'Espanha — Catalunha (Barcelona)',
  'Espanha — Valência (Oliva Nova)',
  'Espanha — Galiza & Norte',
  'França / Centro Equestre',
  'Outro Internacional',
];

const LANGUAGES_OPTIONS = [
  { code: 'pt', label: '🇵🇹 Português' },
  { code: 'es', label: '🇪🇸 Espanhol / Español' },
  { code: 'en', label: '🇬🇧 Inglês / English' },
  { code: 'fr', label: '🇫🇷 Francês / Français' },
  { code: 'de', label: '🇩🇪 Alemão / Deutsch' },
];

const GROOM_SPECIALTIES = [
  'Trançagem de Concurso',
  'Paddock & Boxes',
  'Cuidados Pós-Prova & Crioterapia',
  'Tosquia & Apresentação',
  'Preparação de Arreios',
  'Gestão de 3+ Cavalos',
  'Acompanhamento em Camião',
];

const FERRADOR_SPECIALTIES = [
  'Ferração a Quente',
  'Ferração a Frio',
  'Ferração Ortopédica & Corretiva',
  'Reparação Urgente em Concurso',
  'Aprumos e Desbaste de Poldros',
  'Palmilhas e Resinas Especiais',
];

const VET_SPECIALTIES = [
  'Urgências 24h & Cólicas',
  'Medicina Desportiva & Claudicações',
  'Fisioterapia & Osteopatia Equina',
  'Reabilitação & Massagem Desportiva',
  'Odontologia Equina',
  'Suturas & Tratamento de Feridas',
  'Apoio Veterinário Oficial em Provas',
];

const COACH_SPECIALTIES = [
  'Saltos de Obstáculos',
  'Dressage / Ensino',
  'Concurso Completo (CCE)',
  'Acompanhamento em Concursos',
  'Cavalos Novos & Formação',
  'Coaching Mental & Performance',
];

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  onClose,
  onRegisterRider,
  onRegisterPro,
  lang = 'pt',
  onOpenLegal,
}) => {
  const t = TRANSLATIONS[lang];
  const [selectedType, setSelectedType] = useState<AccountType>('cavaleiro');
  const [step, setStep] = useState<'type' | 'form'>('type');

  // Common Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nif, setNif] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gdprAccepted, setGdprAccepted] = useState(false);
  const [region, setRegion] = useState<Region>('Lisboa & Tejo');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['pt']);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cavaleiro Specific Fields
  const [riderType, setRiderType] = useState<'Amador' | 'Profissional' | 'Proprietário' | 'Centro Hípico'>('Amador');
  const [discipline, setDiscipline] = useState('Salto de Obstáculos');
  const [horsesCount, setHorsesCount] = useState(2);

  // Pro Specific Fields (Groom, Ferrador, Vet)
  const [headline, setHeadline] = useState('');
  const [dailyRate, setDailyRate] = useState<number>(80);
  const [rateUnit, setRateUnit] = useState<RateUnit>('dia');
  const [experienceYears, setExperienceYears] = useState<number>(5);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [availableNow, setAvailableNow] = useState(true);
  const [groomAvailableDays, setGroomAvailableDays] = useState<string[]>(['Sex', 'Sáb', 'Dom']);

  // Vet Specific
  const [omvNumber, setOmvNumber] = useState('');
  const [emergencyReady, setEmergencyReady] = useState(true);

  // Mandatory Payment Method Fields (MB WAY / Multibanco / Cartão)
  const [paymentType, setPaymentType] = useState<RegistrationPaymentType>('mbway');
  const [mbWayPhone, setMbWayPhone] = useState('');
  const [taxId, setTaxId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  if (!isOpen) return null;

  const handleSelectType = (type: AccountType) => {
    setSelectedType(type);
    setFormError(null);

    // Set smart defaults according to type
    if (type === 'cavaleiro') {
      setDiscipline('Salto de Obstáculos');
    } else if (type === 'groom') {
      setRateUnit('cavalo');
      setDailyRate(35);
      setHeadline('Groom de Concurso & Tratador (Tarifa por Cavalo)');
      setSelectedSpecialties(['Trançagem de Concurso', 'Maneio & Boxes', 'Apoio em Paddock']);
    } else if (type === 'ferrador') {
      setRateUnit('serviço');
      setDailyRate(90);
      setHeadline('Ferrador Certificado • Ferração a Quente e Ortopédica');
      setSelectedSpecialties(['Ferração a Quente', 'Reparação Urgente em Concurso']);
    } else if (type === 'veterinario') {
      setRateUnit('serviço');
      setDailyRate(100);
      setHeadline('Veterinário(a) / Fisioterapeuta Equino(a) • Clínica, Reabilitação & Urgências');
      setSelectedSpecialties(['Urgências 24h & Cólicas', 'Fisioterapia & Osteopatia Equina']);
    } else if (type === 'coach') {
      setRateUnit('hora');
      setDailyRate(45);
      setHeadline('Coach Equestre • Treino Técnico, Mental & Acompanhamento em Provas');
      setSelectedSpecialties(['Saltos de Obstáculos', 'Acompanhamento em Concursos']);
    }

    setStep('form');
  };

  const toggleSpecialty = (item: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item]
    );
  };

  const toggleLanguage = (code: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    if (!name.trim()) {
      setFormError('Por favor introduz o teu nome completo.');
      return;
    }

    if (!phone.trim()) {
      setFormError('Por favor introduz o teu número de telefone / WhatsApp.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Por favor introduz um endereço de email válido.');
      return;
    }

    const nifCheck = validateIberianNif(nif);
    if (!nifCheck.valid) {
      setFormError(nifCheck.reason || 'Por favor introduz um NIF português (9 dígitos) ou DNI/NIE espanhol válido.');
      return;
    }

    if (password.length < 6) {
      setFormError('Por favor cria uma palavra-passe com pelo menos 6 caracteres para poderes entrar na app.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('As duas palavras-passe não coincidem. Verifica e tenta novamente.');
      return;
    }

    if (!gdprAccepted) {
      setFormError('Para concluir o registo tens de aceitar a Política de Privacidade (RGPD) e os Termos e Condições.');
      return;
    }

    // Validate Mandatory Payment Method
    if (paymentType === 'mbway') {
      const cleanPhone = (mbWayPhone || phone).replace(/[^0-9]/g, '');
      if (cleanPhone.length < 9) {
        setFormError('Por favor introduz um número de telemóvel MB WAY válido com pelo menos 9 dígitos.');
        return;
      }
    } else if (paymentType === 'multibanco') {
      const cleanTax = taxId.replace(/[^0-9]/g, '');
      if (cleanTax.length < 9) {
        setFormError('Por favor introduz um NIF válido de 9 dígitos para faturação e emissão Multibanco.');
        return;
      }
    } else if (paymentType === 'cartao') {
      const cleanCard = cardNumber.replace(/[^0-9]/g, '');
      if (cleanCard.length < 13 || !cardExpiry.trim()) {
        setFormError('Por favor introduz os dados completos do cartão de crédito (número e validade).');
        return;
      }
    }

    if (selectedType === 'veterinario' && !omvNumber.trim()) {
      setFormError('Por favor introduz o teu número de cédula OMV.');
      return;
    }

    const paymentMethodData: UserPaymentMethod = {
      type: paymentType,
      label:
        paymentType === 'mbway'
          ? `MB WAY (+351 ${(mbWayPhone || phone).trim() || '912 345 678'})`
          : paymentType === 'multibanco'
          ? `Multibanco (NIF ${taxId.trim() || '999999990'})`
          : `Cartão de Crédito •••• ${cardNumber.replace(/[^0-9]/g, '').slice(-4) || '4242'}`,
      mbWayPhone: paymentType === 'mbway' ? (mbWayPhone || phone).trim() : undefined,
      taxId: paymentType === 'multibanco' ? taxId.trim() : undefined,
      cardNumberMasked:
        paymentType === 'cartao'
          ? `•••• •••• •••• ${cardNumber.replace(/[^0-9]/g, '').slice(-4) || '4242'}`
          : undefined,
      cardExpiry: paymentType === 'cartao' ? cardExpiry.trim() : undefined,
      verifiedAt: 'Hoje',
    };

    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password);
      const gdprConsentAt = new Date().toISOString();
      if (selectedType === 'cavaleiro') {
        await onRegisterRider({
          name: name.trim(),
          email: trimmedEmail,
          phone: phone.trim(),
          nif: nifCheck.normalized,
          passwordHash,
          gdprConsentAt,
          riderType,
          discipline,
          region,
          city: city.trim() || region,
          horsesCount,
          languages: selectedLanguages,
          paymentMethod: paymentMethodData,
        });
        onClose();
        return;
      }

      // Professional Registration (Groom, Ferrador, Veterinario)
      let category: ServiceCategory = 'Groom / Tratador';
      let defaultAvatar = '/images/groom1.jpg';

      if (selectedType === 'ferrador') {
        category = 'Ferrador';
        defaultAvatar = '/images/groom2.jpg';
      } else if (selectedType === 'veterinario') {
        category = 'Veterinário / Fisioterapeuta';
        defaultAvatar = '/images/groom3.jpg';
      } else if (selectedType === 'coach') {
        category = 'Coach Equestre';
        defaultAvatar = '/images/groom4.jpg';
      }

      const newProfessional: Professional = {
        id: `pro-new-${Date.now()}`,
        name: name.trim(),
        email: trimmedEmail,
        phone: phone.trim(),
        nif: nifCheck.normalized,
        passwordHash,
        gdprConsentAt,
        category,
        headline: headline.trim() || `${category} na zona de ${region}`,
        region,
        city: city.trim() || region,
        coordinates: { x: 30 + Math.random() * 20, y: 35 + Math.random() * 30 },
        avatar: defaultAvatar,
        dailyRate: Number(dailyRate) || 80,
        rateUnit,
        experienceYears: Number(experienceYears) || 3,
        verifiedIdentity: true,
        verifiedExperience: false, // will be verified by admin
        acceptingNewClients: true,
        availableNow,
        emergencyReady: selectedType === 'veterinario' ? emergencyReady : undefined,
        rating: 5.0,
        reviewCount: 0,
        completedJobs: 0,
        responseTime: '< 30 min',
        disciplines: [discipline || 'Obstáculos'],
        specialties: selectedSpecialties.length > 0 ? selectedSpecialties : ['Maneio Geral'],
        bio:
          bio.trim() ||
          `${name.trim()}, profissional dedicado ao setor equestre na região de ${region}.`,
        availabilityDays: [
          { day: 'Sex', label: 'Sex', available: groomAvailableDays.includes('Sex') },
          { day: 'Sáb', label: 'Sáb', available: groomAvailableDays.includes('Sáb') },
          { day: 'Dom', label: 'Dom', available: groomAvailableDays.includes('Dom') },
          { day: 'Seg', label: 'Seg', available: groomAvailableDays.includes('Seg') },
          { day: 'Ter', label: 'Ter', available: groomAvailableDays.includes('Ter') },
          { day: 'Qua', label: 'Qua', available: groomAvailableDays.includes('Qua') },
          { day: 'Qui', label: 'Qui', available: groomAvailableDays.includes('Qui') },
        ],
        languages: selectedLanguages,
        reviews: [],
        paymentMethod: paymentMethodData,
      };

      await onRegisterPro(newProfessional);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-[#e5dfd3] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/images/equiflow-logo.png"
              alt="EquiFlow"
              className="w-11 h-11 rounded-xl object-cover shadow-sm border border-[#1c3a2d]/20 shrink-0"
            />
            <div>
              <h2 className="font-display font-semibold text-xl text-[#1e2420]">
                {step === 'type' ? t.registerTitle : `Registo de ${selectedType.toUpperCase()}`}
              </h2>
              <p className="text-xs text-[#5c645e]">
                {step === 'type'
                  ? t.registerSubtitle
                  : 'Preenche os teus dados para personalizar o teu painel'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5c645e] hover:text-[#1e2420] rounded-lg hover:bg-[#f1ede4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: Select Profile Type */}
        {step === 'type' && (
          <div className="p-6 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9a5b32] block mb-1">
              {t.chooseProfilePrompt}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Cavaleiro Card */}
              <button
                type="button"
                onClick={() => handleSelectType('cavaleiro')}
                className="p-4 rounded-xl border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#f1ede4] text-[#1c3a2d] group-hover:bg-[#1c3a2d] group-hover:text-white flex items-center justify-center text-xl transition-colors">
                    🏇
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420] mt-3">
                    {t.roleRider}
                  </h3>
                  <p className="text-xs text-[#5c645e] mt-1 leading-relaxed">
                    {t.riderDesc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#1c3a2d] mt-3 block group-hover:underline">
                  {t.register} →
                </span>
              </button>

              {/* Tratador Card */}
              <button
                type="button"
                onClick={() => handleSelectType('groom')}
                className="p-4 rounded-xl border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#f1ede4] text-[#9a5b32] group-hover:bg-[#9a5b32] group-hover:text-white flex items-center justify-center text-xl transition-colors">
                    🧰
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420] mt-3">
                    {t.roleGroom}
                  </h3>
                  <p className="text-xs text-[#5c645e] mt-1 leading-relaxed">
                    {t.groomDesc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#9a5b32] mt-3 block group-hover:underline">
                  {t.register} →
                </span>
              </button>

              {/* Ferrador Card */}
              <button
                type="button"
                onClick={() => handleSelectType('ferrador')}
                className="p-4 rounded-xl border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#f1ede4] text-[#1c3a2d] group-hover:bg-[#1c3a2d] group-hover:text-white flex items-center justify-center transition-colors">
                    <Hammer className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420] mt-3">
                    {t.roleFarrier}
                  </h3>
                  <p className="text-xs text-[#5c645e] mt-1 leading-relaxed">
                    {t.farrierDesc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#1c3a2d] mt-3 block group-hover:underline">
                  {t.register} →
                </span>
              </button>

              {/* Veterinário / Fisioterapeuta Card */}
              <button
                type="button"
                onClick={() => handleSelectType('veterinario')}
                className="p-4 rounded-xl border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#f1ede4] text-rose-700 group-hover:bg-rose-700 group-hover:text-white flex items-center justify-center transition-colors">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420] mt-3">
                    {t.roleVet}
                  </h3>
                  <p className="text-xs text-[#5c645e] mt-1 leading-relaxed">
                    {t.vetDesc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-rose-700 mt-3 block group-hover:underline">
                  {t.register} →
                </span>
              </button>

              {/* Coach Equestre Card */}
              <button
                type="button"
                onClick={() => handleSelectType('coach')}
                className="p-4 rounded-xl border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left transition-all cursor-pointer group flex flex-col justify-between sm:col-span-2"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#f1ede4] text-[#9a5b32] group-hover:bg-[#9a5b32] group-hover:text-white flex items-center justify-center text-xl transition-colors">
                    🏆
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420] mt-3">
                    {t.roleCoach}
                  </h3>
                  <p className="text-xs text-[#5c645e] mt-1 leading-relaxed">
                    {t.coachDesc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#9a5b32] mt-3 block group-hover:underline">
                  {t.register} →
                </span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Adapted Form */}
        {step === 'form' && (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#f1ede4]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1c3a2d] flex items-center gap-1.5">
                {selectedType === 'cavaleiro' && '🏇 Perfil de Cavaleiro / Contratante'}
                {selectedType === 'groom' && '🧰 Perfil de Tratador / Groom'}
                {selectedType === 'ferrador' && '🔨 Perfil de Ferrador'}
                {selectedType === 'veterinario' && '🩺 Perfil de Veterinário / Fisioterapeuta'}
                {selectedType === 'coach' && '🏆 Perfil de Coach Equestre'}
              </span>

              <button
                type="button"
                onClick={() => setStep('type')}
                className="text-xs text-[#9a5b32] hover:underline font-semibold cursor-pointer"
              >
                ← Mudar Perfil
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}

            {/* General Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Maria João Silva"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Telefone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex: 912 345 678"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ex: utilizador@equiflow.pt"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
              />
            </div>

            {/* NIF (Validação Automática PT / ES) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#1e2420]">
                  NIF (Portugal) ou DNI/NIE (Espanha) *
                </label>
                {nif.trim().length > 0 && (() => {
                  const check = validateIberianNif(nif);
                  return check.valid ? (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      ✓ Válido • {check.typeLabel}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                      ✗ NIF inválido
                    </span>
                  );
                })()}
              </div>
              <input
                type="text"
                required
                value={nif}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 11);
                  setNif(val);
                  if (taxId !== val) setTaxId(val);
                }}
                placeholder="Ex: 245678910 (9 dígitos PT) ou 12345678Z (ES)"
                className={`w-full px-3.5 py-2 text-sm rounded-lg border focus:outline-none font-mono ${
                  nif.trim().length === 0
                    ? 'border-[#e5dfd3] focus:border-[#1c3a2d]'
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

            {/* Palavra-passe para aceder à App */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Criar Palavra-passe *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Confirmar Palavra-passe *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repete a palavra-passe"
                  className={`w-full px-3.5 py-2 text-sm rounded-lg border focus:outline-none ${
                    confirmPassword.length === 0
                      ? 'border-[#e5dfd3] focus:border-[#1c3a2d]'
                      : password === confirmPassword && password.length >= 6
                      ? 'border-emerald-500 bg-emerald-50/30'
                      : 'border-rose-400 bg-rose-50/30'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Região Principal *
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as Region)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Cidade / Concelho
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex: Cascais, Golegã, Vilamoura..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
            </div>

            {/* ADAPTED FIELDS FOR CAVALEIRO */}
            {selectedType === 'cavaleiro' && (
              <div className="space-y-3 pt-2 border-t border-[#f1ede4]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Tipo de Cavaleiro / Contratante
                    </label>
                    <select
                      value={riderType}
                      onChange={(e) => setRiderType(e.target.value as any)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
                    >
                      <option value="Amador">Cavaleiro Amador</option>
                      <option value="Profissional">Cavaleiro de Competição</option>
                      <option value="Proprietário">Proprietário de Cavalos</option>
                      <option value="Centro Hípico">Centro Hípico / Coudelaria</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Número de Cavalos
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={horsesCount}
                      onChange={(e) => setHorsesCount(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Disciplina Equestre Praticada
                  </label>
                  <input
                    type="text"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    placeholder="Ex: Salto de Obstáculos (1.20m), Dressage, CCE..."
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>
            )}

            {/* ADAPTED FIELDS FOR TRATADOR (GROOM) */}
            {selectedType === 'groom' && (
              <div className="space-y-3 pt-2 border-t border-[#f1ede4]">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Título Profissional (Headline)
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Ex: Groom de Concurso CSI/CSN • Trançagem & Maneio de Boxes"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Tarifa por Cavalo (€ / cavalo)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={dailyRate}
                      onChange={(e) => setDailyRate(Number(e.target.value))}
                      placeholder="Ex: 35 € / cavalo"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Anos de Experiência
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Especialidades de Maneio
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-1">
                    {GROOM_SPECIALTIES.map((spec) => (
                      <label key={spec} className="flex items-center gap-2 text-xs text-[#1e2420] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedSpecialties.includes(spec)}
                          onChange={() => toggleSpecialty(spec)}
                          className="rounded text-[#1c3a2d]"
                        />
                        <span>{spec}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Dias de Disponibilidade do Tratador */}
                <div className="pt-2 border-t border-[#f1ede4]">
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    📅 Dias da Semana com Disponibilidade:
                  </label>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => {
                      const isSel = groomAvailableDays.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            if (isSel) {
                              setGroomAvailableDays(groomAvailableDays.filter((x) => x !== d));
                            } else {
                              setGroomAvailableDays([...groomAvailableDays, d]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? 'bg-[#1c3a2d] text-white shadow-xs'
                              : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:bg-[#ede8dc]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ADAPTED FIELDS FOR FERRADOR */}
            {selectedType === 'ferrador' && (
              <div className="space-y-3 pt-2 border-t border-[#f1ede4]">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Título Profissional
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Ex: Ferrador Certificado • Ferração a Quente e Ortopédica"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Tarifa Base (€ / serviço ou cavalo)
                    </label>
                    <input
                      type="number"
                      min={30}
                      value={dailyRate}
                      onChange={(e) => setDailyRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Anos de Atividade
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Competências de Ferração
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-1">
                    {FERRADOR_SPECIALTIES.map((spec) => (
                      <label key={spec} className="flex items-center gap-2 text-xs text-[#1e2420] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedSpecialties.includes(spec)}
                          onChange={() => toggleSpecialty(spec)}
                          className="rounded text-[#1c3a2d]"
                        />
                        <span>{spec}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Dias de Disponibilidade do Tratador */}
                <div className="pt-2 border-t border-[#f1ede4]">
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    📅 Dias da Semana com Disponibilidade:
                  </label>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => {
                      const isSel = groomAvailableDays.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            if (isSel) {
                              setGroomAvailableDays(groomAvailableDays.filter((x) => x !== d));
                            } else {
                              setGroomAvailableDays([...groomAvailableDays, d]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? 'bg-[#1c3a2d] text-white shadow-xs'
                              : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:bg-[#ede8dc]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ADAPTED FIELDS FOR VETERINARIO */}
            {selectedType === 'veterinario' && (
              <div className="space-y-3 pt-2 border-t border-[#f1ede4]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Nº Cédula Profissional (OMV / Fisioterapia)
                    </label>
                    <input
                      type="text"
                      value={omvNumber}
                      onChange={(e) => setOmvNumber(e.target.value)}
                      placeholder="Ex: OMV 5421 ou Cédula Fisio"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Consulta Base / Urgência (€)
                    </label>
                    <input
                      type="number"
                      min={50}
                      value={dailyRate}
                      onChange={(e) => setDailyRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Áreas de Atuação Clínica
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-1">
                    {VET_SPECIALTIES.map((spec) => (
                      <label key={spec} className="flex items-center gap-2 text-xs text-[#1e2420] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedSpecialties.includes(spec)}
                          onChange={() => toggleSpecialty(spec)}
                          className="rounded text-[#1c3a2d]"
                        />
                        <span>{spec}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    id="emergency-ready-checkbox"
                    type="checkbox"
                    checked={emergencyReady}
                    onChange={(e) => setEmergencyReady(e.target.checked)}
                    className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer"
                  />
                  <label htmlFor="emergency-ready-checkbox" className="text-xs font-medium text-[#1e2420] cursor-pointer">
                    🚨 Disponível para o botão de Apoio Veterinário de Urgência 24h na zona
                  </label>
                </div>
              </div>
            )}

            {/* ADAPTED FIELDS FOR COACH EQUESTRE */}
            {selectedType === 'coach' && (
              <div className="space-y-3 pt-2 border-t border-[#f1ede4]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Tarifa por Hora / Sessão (€)
                    </label>
                    <input
                      type="number"
                      min={15}
                      value={dailyRate}
                      onChange={(e) => setDailyRate(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      Anos de Experiência
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1.5">
                    Especialidades de Coaching
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {COACH_SPECIALTIES.map((spec) => {
                      const isSel = selectedSpecialties.includes(spec);
                      return (
                        <button
                          key={spec}
                          type="button"
                          onClick={() => toggleSpecialty(spec)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                            isSel
                              ? 'bg-[#1c3a2d] text-white'
                              : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:border-[#1c3a2d]'
                          }`}
                        >
                          {spec}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {selectedType !== 'cavaleiro' && (
              <div className="flex items-center gap-2 pt-1 pb-1">
                <input
                  id="pro-available-now-checkbox"
                  type="checkbox"
                  checked={availableNow}
                  onChange={(e) => setAvailableNow(e.target.checked)}
                  className="w-4 h-4 rounded text-[#1c3a2d] focus:ring-[#1c3a2d] cursor-pointer"
                />
                <label htmlFor="pro-available-now-checkbox" className="text-xs font-medium text-[#1e2420] cursor-pointer">
                  Disponível Imediatamente para aceitar novos clientes / concursos
                </label>
              </div>
            )}

            {/* Idiomas / Language Selection */}
            <div className="pt-2 border-t border-[#f1ede4]">
              <label className="block text-xs font-semibold text-[#1e2420] mb-1.5">
                🗣️ Idiomas de Comunicação (seleciona os que dominas)
              </label>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES_OPTIONS.map((lng) => {
                  const isChecked = selectedLanguages.includes(lng.code);
                  return (
                    <button
                      key={lng.code}
                      type="button"
                      onClick={() => toggleLanguage(lng.code)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-[#1c3a2d] text-white border-[#1c3a2d] shadow-2xs'
                          : 'bg-[#f9f7f2] text-[#5c645e] border-[#e5dfd3] hover:border-[#1c3a2d]'
                      }`}
                    >
                      <span>{lng.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bio Field */}
            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Bio / Apresentação
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Breve descrição da tua experiência ou cavalos..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
              />
            </div>

            {/* MEIO DE PAGAMENTO OBRIGATÓRIO (Cavaleiros & Profissionais) */}
            <div className="pt-3 border-t-2 border-[#1c3a2d]/15 bg-gradient-to-br from-[#f8f6f0] to-[#f0ece1] p-4 rounded-2xl border">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-7 h-7 rounded-lg bg-[#1c3a2d] text-[#c5a880] flex items-center justify-center shadow-xs">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1e2420]">
                    💳 Meio de Pagamento Obrigatório
                  </h4>
                  <p className="text-[11px] text-[#5c645e]">
                    Associa o teu método preferido para validação de conta, reservas e transferências protegidas.
                  </p>
                </div>
              </div>

              {/* Selector Tabs */}
              <div className="grid grid-cols-3 gap-2 mt-3 mb-3">
                <button
                  type="button"
                  onClick={() => setPaymentType('mbway')}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                    paymentType === 'mbway'
                      ? 'bg-[#1c3a2d] text-white border-[#1c3a2d] shadow-sm'
                      : 'bg-white text-[#1e2420] border-[#e5dfd3] hover:border-[#1c3a2d]'
                  }`}
                >
                  <Smartphone className="w-4 h-4 mb-1" />
                  <span>MB WAY</span>
                  <span className={`text-[9px] ${paymentType === 'mbway' ? 'text-[#c5a880]' : 'text-stone-500'}`}>Telemóvel</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('multibanco')}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                    paymentType === 'multibanco'
                      ? 'bg-[#1c3a2d] text-white border-[#1c3a2d] shadow-sm'
                      : 'bg-white text-[#1e2420] border-[#e5dfd3] hover:border-[#1c3a2d]'
                  }`}
                >
                  <Building className="w-4 h-4 mb-1" />
                  <span>Multibanco</span>
                  <span className={`text-[9px] ${paymentType === 'multibanco' ? 'text-[#c5a880]' : 'text-stone-500'}`}>NIF / Ref.</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('cartao')}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                    paymentType === 'cartao'
                      ? 'bg-[#1c3a2d] text-white border-[#1c3a2d] shadow-sm'
                      : 'bg-white text-[#1e2420] border-[#e5dfd3] hover:border-[#1c3a2d]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mb-1" />
                  <span>Cartão</span>
                  <span className={`text-[9px] ${paymentType === 'cartao' ? 'text-[#c5a880]' : 'text-stone-500'}`}>Visa / MC</span>
                </button>
              </div>

              {/* MB WAY Fields */}
              {paymentType === 'mbway' && (
                <div className="bg-white p-3 rounded-xl border border-[#e5dfd3] space-y-2">
                  <label className="block text-xs font-semibold text-[#1e2420]">
                    📱 Número de Telemóvel MB WAY (+351) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-[#5c645e] font-mono font-medium">
                      +351
                    </span>
                    <input
                      type="tel"
                      required
                      placeholder="912 345 678"
                      value={mbWayPhone || phone}
                      onChange={(e) => setMbWayPhone(e.target.value)}
                      className="w-full pl-14 pr-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-[#5c645e] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Receberás um pedido de validação seguro na tua app MB WAY.
                  </p>
                </div>
              )}

              {/* Multibanco Fields */}
              {paymentType === 'multibanco' && (
                <div className="bg-white p-3 rounded-xl border border-[#e5dfd3] space-y-2">
                  <label className="block text-xs font-semibold text-[#1e2420]">
                    🏦 NIF / Número de Contribuinte para Faturação e Multibanco *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={9}
                    placeholder="Ex: 234567890"
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] font-mono"
                  />
                  <p className="text-[11px] text-[#5c645e] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Emissão automática de Entidade & Referência Multibanco e recibo fiscal.
                  </p>
                </div>
              )}

              {/* Cartão de Crédito Fields */}
              {paymentType === 'cartao' && (
                <div className="bg-white p-3 rounded-xl border border-[#e5dfd3] space-y-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                      💳 Número do Cartão de Crédito / Débito *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={19}
                      placeholder="4532 •••• •••• 4242"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                        Validade (MM/AA) *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={5}
                        placeholder="12/28"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                        CVC / CVV *
                      </label>
                      <input
                        type="password"
                        required
                        maxLength={4}
                        placeholder="•••"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] font-mono text-center"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#5c645e] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Encriptação bancária SSL 256-bit com autenticação 3D Secure.
                  </p>
                </div>
              )}

              <div className="mt-2.5 flex items-start gap-2 bg-[#f0ece1]/70 p-2 rounded-lg border border-[#e5dfd3] text-[11px] text-[#5c645e]">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Validação Obrigatória:</strong> Nenhuma cobrança é efetuada no ato do registo. O método é guardado com segurança para faturas, caução e reservas na rede EquiFlow.
                </span>
              </div>
            </div>

            {/* RGPD Consent Checkbox (Mandatory — Art. 6.º e 7.º RGPD) */}
            <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3]">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#353d37] leading-relaxed">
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
                    className="font-semibold text-[#1c3a2d] underline hover:text-[#9a5b32] cursor-pointer"
                  >
                    Política de Privacidade (RGPD)
                  </button>{' '}
                  e os{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('terms')}
                    className="font-semibold text-[#1c3a2d] underline hover:text-[#9a5b32] cursor-pointer"
                  >
                    Termos e Condições
                  </button>{' '}
                  da EquiFlow, autorizando o tratamento dos meus dados (incluindo NIF/DNI) alojados na União Europeia para gestão da minha conta. *
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e5dfd3]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                {isSubmitting ? 'A guardar registo...' : t.completeRegister}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
