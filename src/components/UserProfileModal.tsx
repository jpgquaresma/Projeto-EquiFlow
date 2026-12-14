import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  Plus,
  Save,
  CheckCircle2,
  User,
  MapPin,
  Phone,
  Award,
  FileText,
  Trash2,
  Download,
  ShieldCheck,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';
import type { RateUnit, Region, UserSession } from '../types/equiflow';
import {
  exportUserDataFromCloud,
  deleteOwnAccountFromCloud,
  changeUserPasswordInCloud,
} from '../services/cloudRegistrations';
import { hashPassword } from '../utils/passwordHash';

export interface UserProfileUpdates {
  name: string;
  avatar: string;
  bio: string;
  competencies: string[];
  phone: string;
  city: string;
  region: Region;
  profilePublished?: boolean;
  dailyRate?: number;
  rateUnit?: RateUnit;
  experienceYears?: number;
  headline?: string;
}

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userSession: UserSession;
  initialProfile?: {
    name?: string;
    avatar?: string;
    bio?: string;
    competencies?: string[];
    phone?: string;
    city?: string;
    region?: Region;
    profilePublished?: boolean;
    dailyRate?: number;
    rateUnit?: RateUnit;
    experienceYears?: number;
    headline?: string;
  };
  onSaveProfile: (updates: UserProfileUpdates) => Promise<void> | void;
  onAccountDeleted?: () => void;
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

const RIDER_SUGGESTED_COMPETENCIES = [
  'Saltos de Obstáculos',
  'Dressage',
  'Concurso Completo (CCE)',
  'Cavalos Novos',
  'Ensino & Preparação',
  'Competições CSI / CSN',
  'Equitação de Trabalho',
];

const PRO_SUGGESTED_COMPETENCIES = [
  'Tranças de Concurso',
  'Preparação CSI / CSN',
  'Maneio de Garanhões',
  'Condução de Camião',
  'Primeiros Socorros Equinos',
  'Ferração Ortopédica',
  'Urgências Veterinárias 24h',
  'Trabalho à Guia & Paddock',
  'Tosquia & Estética',
];

async function compressImageToDataUrl(file: File, maxSize = 320, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o ficheiro de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida ou formato não suportado.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao processar imagem no navegador.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  userSession,
  initialProfile,
  onSaveProfile,
  onAccountDeleted,
  onOpenLegal,
}) => {
  const [name, setName] = useState(initialProfile?.name || userSession.name || '');
  const [avatar, setAvatar] = useState(initialProfile?.avatar || userSession.avatar || '');
  const [bio, setBio] = useState(initialProfile?.bio || userSession.bio || '');
  const [competencies, setCompetencies] = useState<string[]>(
    initialProfile?.competencies || userSession.competencies || []
  );
  const [newCompetency, setNewCompetency] = useState('');
  const [phone, setPhone] = useState(initialProfile?.phone || userSession.phone || '');
  const [city, setCity] = useState(initialProfile?.city || userSession.city || '');
  const [region, setRegion] = useState<Region>(
    initialProfile?.region || userSession.region || 'Lisboa & Tejo'
  );
  const isProRole = userSession.role === 'tratador';
  const defaultRateUnit: RateUnit =
    userSession.category === 'Ferrador' || userSession.category === 'Veterinário / Fisioterapeuta'
      ? 'serviço'
      : 'cavalo';
  const [profilePublished, setProfilePublished] = useState<boolean>(
    Boolean(initialProfile?.profilePublished ?? userSession.profilePublished ?? false)
  );
  const [dailyRate, setDailyRate] = useState<number>(
    initialProfile?.dailyRate ?? userSession.dailyRate ?? (defaultRateUnit === 'cavalo' ? 40 : 80)
  );
  const [rateUnit, setRateUnit] = useState<RateUnit>(
    initialProfile?.rateUnit ?? userSession.rateUnit ?? defaultRateUnit
  );
  const [experienceYears, setExperienceYears] = useState<number>(
    initialProfile?.experienceYears ?? userSession.experienceYears ?? 3
  );
  const [headline, setHeadline] = useState<string>(
    initialProfile?.headline ?? userSession.headline ?? ''
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [gdprPassword, setGdprPassword] = useState('');
  const [gdprMessage, setGdprMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [gdprBusy, setGdprBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [currPassInput, setCurrPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [passMessage, setPassMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleChangePassword = async () => {
    setPassMessage(null);
    if (!currPassInput.trim()) {
      setPassMessage({ type: 'err', text: 'Introduz a tua palavra-passe atual (ou temporária).' });
      return;
    }
    if (newPassInput.trim().length < 6) {
      setPassMessage({ type: 'err', text: 'A nova palavra-passe deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (newPassInput !== confirmPassInput) {
      setPassMessage({ type: 'err', text: 'As novas palavras-passe não coincidem.' });
      return;
    }
    setPassBusy(true);
    try {
      const currentHash = await hashPassword(currPassInput);
      const nextHash = await hashPassword(newPassInput);
      const res = await changeUserPasswordInCloud({
        userId: userSession.id,
        email: userSession.email,
        passwordHash: currentHash,
        newPasswordHash: nextHash,
      });
      if (res.ok) {
        setCurrPassInput('');
        setNewPassInput('');
        setConfirmPassInput('');
        setPassMessage({
          type: 'ok',
          text: 'Palavra-passe alterada com sucesso! Da próxima vez já podes entrar com a nova palavra-passe.',
        });
      } else {
        setPassMessage({ type: 'err', text: res.error || 'Não foi possível alterar a palavra-passe.' });
      }
    } finally {
      setPassBusy(false);
    }
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setName(initialProfile?.name || userSession.name || '');
      setAvatar(initialProfile?.avatar || userSession.avatar || '');
      setBio(initialProfile?.bio || userSession.bio || '');
      setCompetencies(initialProfile?.competencies || userSession.competencies || []);
      setPhone(initialProfile?.phone || userSession.phone || '');
      setCity(initialProfile?.city || userSession.city || '');
      setRegion(initialProfile?.region || userSession.region || 'Lisboa & Tejo');
      setProfilePublished(Boolean(initialProfile?.profilePublished ?? userSession.profilePublished ?? false));
      setDailyRate(
        initialProfile?.dailyRate ?? userSession.dailyRate ?? (defaultRateUnit === 'cavalo' ? 40 : 80)
      );
      setRateUnit(initialProfile?.rateUnit ?? userSession.rateUnit ?? defaultRateUnit);
      setExperienceYears(initialProfile?.experienceYears ?? userSession.experienceYears ?? 3);
      setHeadline(initialProfile?.headline ?? userSession.headline ?? '');
      setPhotoError(null);
      setSavedNotice(false);
      setNewCompetency('');
      setGdprPassword('');
      setGdprMessage(null);
      setConfirmDeleteOpen(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialProfile, userSession, defaultRateUnit]);

  if (!isOpen) return null;

  const suggestedList =
    userSession.role === 'cavaleiro' ? RIDER_SUGGESTED_COMPETENCIES : PRO_SUGGESTED_COMPETENCIES;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Seleciona um ficheiro de imagem válido (JPG, PNG ou WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError('A fotografia excede 12 MB. Escolhe uma imagem mais pequena.');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, 320, 0.82);
      setAvatar(compressed);
      setPhotoError(null);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Erro ao carregar a fotografia.');
    }
  };

  const addCompetency = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (competencies.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setNewCompetency('');
      return;
    }
    if (competencies.length >= 20) return;
    setCompetencies((prev) => [...prev, clean.slice(0, 80)]);
    setNewCompetency('');
  };

  const removeCompetency = (target: string) => {
    setCompetencies((prev) => prev.filter((c) => c !== target));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        avatar,
        bio: bio.trim(),
        competencies,
        phone: phone.trim(),
        city: city.trim(),
        region,
        ...(isProRole
          ? {
              profilePublished,
              dailyRate: Math.max(0, Number(dailyRate) || 0),
              rateUnit,
              experienceYears: Math.max(0, Math.floor(Number(experienceYears) || 0)),
              headline: headline.trim(),
            }
          : {}),
      });
      setSavedNotice(true);
      setTimeout(() => {
        setSavedNotice(false);
        onClose();
      }, 900);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportMyData = async () => {
    setGdprBusy(true);
    setGdprMessage(null);
    try {
      const passwordHash = gdprPassword ? await hashPassword(gdprPassword) : '';
      const res = await exportUserDataFromCloud({
        userId: userSession.id,
        email: userSession.email,
        passwordHash,
      });
      if (!res.ok) {
        setGdprMessage({
          type: 'err',
          text: res.error || 'Confirma a tua palavra-passe abaixo para exportar os teus dados.',
        });
        return;
      }
      const blob = new Blob([JSON.stringify(res.payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `equiflow-dados-rgpd-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setGdprMessage({
        type: 'ok',
        text: 'Os teus dados pessoais foram descarregados em formato JSON (Art. 15.º e 20.º RGPD).',
      });
    } finally {
      setGdprBusy(false);
    }
  };

  const handleDeleteMyAccount = async () => {
    setGdprBusy(true);
    setGdprMessage(null);
    try {
      const passwordHash = gdprPassword ? await hashPassword(gdprPassword) : '';
      const res = await deleteOwnAccountFromCloud({
        userId: userSession.id,
        email: userSession.email,
        passwordHash,
      });
      if (!res.ok) {
        setGdprMessage({
          type: 'err',
          text: res.error || 'Não foi possível eliminar a conta. Confirma a tua palavra-passe.',
        });
        return;
      }
      onClose();
      onAccountDeleted?.();
    } finally {
      setGdprBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-2xl w-full max-w-xl my-auto overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1c3a2d] to-[#244b3a] px-5 sm:px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <User className="w-5 h-5 text-[#d4af37]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg leading-tight">O Meu Perfil</h2>
              <p className="text-[11px] text-white/75">
                Edita a tua foto, competências e apresentação
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* 1. Profile Photo Picker */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-[#f9f7f2] border border-[#e5dfd3]">
            <div className="relative shrink-0">
              {avatar ? (
                <img
                  src={avatar}
                  alt={name || 'Foto de perfil'}
                  className="w-22 h-22 rounded-full object-cover border-3 border-white shadow-md"
                />
              ) : (
                <div className="w-22 h-22 rounded-full bg-[#1c3a2d] text-[#f9f7f2] flex items-center justify-center text-2xl font-display font-bold border-3 border-white shadow-md">
                  {(name || userSession.name || 'E').charAt(0).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#1c3a2d] hover:bg-[#142a20] text-white flex items-center justify-center shadow-md border-2 border-white cursor-pointer"
                title="Mudar foto de perfil"
                aria-label="Mudar foto de perfil"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="text-xs font-bold text-[#1e2420]">Fotografia de Perfil</div>
              <p className="text-[11px] text-[#5c645e]">
                Carrega uma foto do teu telemóvel ou computador. É otimizada automaticamente.
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Mudar Foto</span>
                </button>
                {avatar && (
                  <button
                    type="button"
                    onClick={() => setAvatar('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#e5dfd3] text-[#5c645e] hover:text-rose-600 text-xs font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover</span>
                  </button>
                )}
              </div>
              {photoError && <p className="text-xs text-rose-600 font-medium">{photoError}</p>}
            </div>
          </div>

          {/* 2. Name & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#e5dfd3] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                placeholder="O teu nome"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Telemóvel / WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e5dfd3] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  placeholder="+351 9XX XXX XXX"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Região
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#9a5b32] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as Region)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                >
                  {REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Cidade / Concelho
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#e5dfd3] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                placeholder="Ex: Cascais, Golegã, Vilamoura..."
              />
            </div>
          </div>

          {/* 2.5 Visibilidade no Catálogo & Preço (Profissionais — Opt-in) */}
          {isProRole && (
            <div
              className={`p-4 rounded-2xl border-2 space-y-3.5 transition-colors ${
                profilePublished
                  ? 'bg-emerald-50/70 border-emerald-300'
                  : 'bg-[#f9f7f2] border-[#e5dfd3]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1e2420] flex items-center gap-1.5">
                    <span>{profilePublished ? '🟢' : '🔒'}</span>
                    <span>Publicar Perfil &amp; Disponibilidade na App</span>
                  </div>
                  <p className="text-[11px] text-[#5c645e] mt-0.5 leading-relaxed">
                    {profilePublished
                      ? 'O teu perfil está público no catálogo da EquiFlow com o preço que definiste abaixo.'
                      : 'O teu perfil está privado (oculto do catálogo). Ativa abaixo quando estiveres disponível para receber pedidos e aparecer na app.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profilePublished}
                  onClick={() => setProfilePublished((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                    profilePublished ? 'bg-emerald-600' : 'bg-[#c7bfb0]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                      profilePublished ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#1e2420] cursor-pointer">
                <input
                  type="checkbox"
                  checked={profilePublished}
                  onChange={(e) => setProfilePublished(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                />
                <span>Estou disponível — autorizo publicar o meu perfil na app EquiFlow</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                    O Teu Preço (€ / {defaultRateUnit === 'cavalo' ? 'cavalo' : rateUnit}) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={dailyRate}
                    onChange={(e) => setDailyRate(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-sm font-bold text-[#1c3a2d] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                    Cobrança
                  </label>
                  <select
                    value={rateUnit}
                    onChange={(e) => setRateUnit(e.target.value as RateUnit)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs font-semibold text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="cavalo">Por cavalo (€/cavalo)</option>
                    <option value="serviço">Por serviço (€/serviço)</option>
                    <option value="hora">Por hora (€/hora)</option>
                    <option value="dia">Por dia (€/dia)</option>
                    <option value="km">Por km (€/km)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                    Anos de Experiência
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                  Título / Especialidade no Catálogo
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  maxLength={140}
                  placeholder="Ex: Groom de Concurso CSI/CSN • Tranças e Preparação em Vilamoura"
                  className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
            </div>
          )}

          {/* 3. Competencies / Skills Editor */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-[#fdfcf9] border border-[#e5dfd3]">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#1e2420]">
                <Award className="w-4 h-4 text-[#9a5b32]" />
                <span>As Minhas Competências</span>
              </label>
              <span className="text-[11px] text-[#5c645e]">{competencies.length}/20</span>
            </div>

            {/* Active competency chips */}
            {competencies.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {competencies.map((comp) => (
                  <span
                    key={comp}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1c3a2d] text-white text-xs font-semibold"
                  >
                    <span>{comp}</span>
                    <button
                      type="button"
                      onClick={() => removeCompetency(comp)}
                      className="hover:text-amber-300 cursor-pointer ml-0.5"
                      aria-label={`Remover ${comp}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#5c645e]">
                Ainda não adicionaste competências. Escreve abaixo ou toca nas sugestões.
              </p>
            )}

            {/* Free-text custom competency input */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newCompetency}
                onChange={(e) => setNewCompetency(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCompetency(newCompetency);
                  }
                }}
                placeholder="Escreve uma competência (ex: Tranças CSI, Cavalos Novos...)"
                className="flex-1 px-3 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs sm:text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
              />
              <button
                type="button"
                onClick={() => addCompetency(newCompetency)}
                className="px-3 py-2 rounded-xl bg-[#9a5b32] hover:bg-[#824b28] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>

            {/* Quick 1-tap suggestions */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {suggestedList
                .filter((s) => !competencies.some((c) => c.toLowerCase() === s.toLowerCase()))
                .map((sugg) => (
                  <button
                    key={sugg}
                    type="button"
                    onClick={() => addCompetency(sugg)}
                    className="px-2.5 py-1 rounded-full bg-white border border-[#e5dfd3] hover:border-[#1c3a2d] text-[#5c645e] hover:text-[#1c3a2d] text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    + {sugg}
                  </button>
                ))}
            </div>
          </div>

          {/* 4. Bio / Presentation */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#1e2420] mb-1.5">
              <FileText className="w-3.5 h-3.5 text-[#1c3a2d]" />
              <span>Sobre Mim / Experiência</span>
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={1200}
              placeholder="Escreve sobre a tua experiência no mundo equestre, cavalos com que trabalhas, concursos ou disponibilidade..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] resize-none"
            />
          </div>

          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Perfil atualizado e guardado na cloud!</span>
            </div>
          )}

          {/* 4b. Alterar Palavra-passe */}
          {userSession.role !== 'admin' && (
            <div className="p-4 rounded-2xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e2420]">
                <KeyRound className="w-4 h-4 text-[#1c3a2d]" />
                <span>Alterar Palavra-passe</span>
              </div>
              <p className="text-[11px] text-[#5c645e]">
                Se entraste com uma palavra-passe temporária ou queres mudar a tua palavra-passe, atualiza-a aqui com segurança.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="password"
                  value={currPassInput}
                  onChange={(e) => setCurrPassInput(e.target.value)}
                  placeholder="Palavra-passe atual"
                  className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
                <input
                  type="password"
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  placeholder="Nova (mín. 6 caract.)"
                  className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
                <input
                  type="password"
                  value={confirmPassInput}
                  onChange={(e) => setConfirmPassInput(e.target.value)}
                  placeholder="Confirmar nova"
                  className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
              {passMessage && (
                <div
                  className={`p-2.5 rounded-xl text-[11px] font-medium ${
                    passMessage.type === 'ok'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
                  }`}
                >
                  {passMessage.text}
                </div>
              )}
              <button
                type="button"
                disabled={passBusy}
                onClick={handleChangePassword}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{passBusy ? 'A atualizar...' : 'Guardar Nova Palavra-passe'}</span>
              </button>
            </div>
          )}

          {/* 5. Privacidade & Direitos RGPD (UE) */}
          {userSession.role !== 'admin' && (
            <div className="p-4 rounded-2xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e2420]">
                  <ShieldCheck className="w-4 h-4 text-[#1c3a2d]" />
                  <span>Privacidade &amp; Direitos RGPD (União Europeia)</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLegal?.('privacy')}
                  className="text-[11px] font-semibold text-[#1c3a2d] underline hover:text-[#9a5b32] cursor-pointer"
                >
                  Ler Política RGPD
                </button>
              </div>
              <p className="text-[11px] text-[#5c645e] leading-relaxed">
                Ao abrigo do RGPD (UE 2016/679), podes descarregar uma cópia dos teus dados ou eliminar permanentemente a tua conta da base de dados.
              </p>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e2420] mb-1">
                  Confirma a tua palavra-passe (para exportar ou eliminar conta)
                </label>
                <input
                  type="password"
                  value={gdprPassword}
                  onChange={(e) => setGdprPassword(e.target.value)}
                  placeholder="Introduz a tua palavra-passe atual"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#e5dfd3] bg-white text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              {gdprMessage && (
                <div
                  className={`p-2.5 rounded-xl text-[11px] font-medium ${
                    gdprMessage.type === 'ok'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
                  }`}
                >
                  {gdprMessage.text}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={gdprBusy}
                  onClick={handleExportMyData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#1c3a2d]/30 text-[#1c3a2d] hover:bg-[#1c3a2d] hover:text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar os Meus Dados (JSON)</span>
                </button>

                {!confirmDeleteOpen ? (
                  <button
                    type="button"
                    disabled={gdprBusy}
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar a Minha Conta</span>
                  </button>
                ) : (
                  <div className="w-full p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                    <div className="flex items-start gap-2 text-[11px] text-rose-800">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Ação irreversível:</strong> a tua conta e dados pessoais serão apagados permanentemente da base de dados da EquiFlow.
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={gdprBusy}
                        onClick={handleDeleteMyAccount}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {gdprBusy ? 'A eliminar...' : 'Confirmar Eliminação Permanente'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(false)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#e5dfd3] text-[#5c645e] text-xs font-medium cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#f1ede4]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-[#5c645e] hover:bg-[#f9f7f2] text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="px-5 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'A guardar...' : 'Guardar Perfil'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
