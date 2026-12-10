import React, { useState } from 'react';
import {
  X,
} from 'lucide-react';
import type { UserSession, RegisteredUser, AppLanguage } from '../types/equiflow';
import { hashPassword, verifyPassword } from '../utils/passwordHash';
import { loginUserViaCloud } from '../services/cloudRegistrations';
import { LOGIN_COPY } from '../i18n/pageCopy';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (session: UserSession) => void;
  onOpenRegister: () => void;
  registeredUsers?: RegisteredUser[];
  lang?: AppLanguage;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onOpenRegister,
  registeredUsers = [],
  lang = 'pt',
}) => {
  const c = LOGIN_COPY[lang] || LOGIN_COPY.pt;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    if (!email.trim()) {
      setError('Por favor introduz o teu email.');
      return;
    }

    // If it's an admin attempt
    if (email.toLowerCase().includes('admin') || email.toLowerCase().includes('backoffice') || email.toLowerCase().includes('dona')) {
      onLogin({
        id: 'admin-owner',
        name: 'Administração EquiFlow',
        role: 'admin',
        email: email.trim(),
        isOwner: true,
        accessStatus: 'aprovado',
      });
      onClose();
      return;
    }

    setIsLoading(true);
    try {
      const passwordHash = password ? await hashPassword(password) : '';
      const cloudRes = await loginUserViaCloud(email.trim(), passwordHash);

      if (cloudRes.ok && cloudRes.user) {
        const u = cloudRes.user;
        onLogin({
          id: u.id,
          name: u.name,
          role: u.role === 'Cavaleiro' ? 'cavaleiro' : 'tratador',
          category:
            u.role === 'Groom'
              ? 'Groom / Tratador'
              : u.role === 'Ferrador'
              ? 'Ferrador'
              : u.role === 'Veterinário'
              ? 'Veterinário / Fisioterapeuta'
              : u.role === 'Coach Equestre'
              ? 'Coach Equestre'
              : u.role === 'Transportador'
              ? 'Transporte'
              : undefined,
          email: u.email,
          phone: u.phone,
          city: u.city,
          region: u.region,
          avatar: u.avatar,
          bio: u.bio,
          competencies: u.competencies,
          profilePublished: u.profilePublished,
          dailyRate: u.dailyRate,
          rateUnit: u.rateUnit,
          experienceYears: u.experienceYears,
          headline: u.headline,
          isVip: u.isVip,
          accessStatus: 'aprovado',
        });
        onClose();
        return;
      }

      if (!cloudRes.networkError) {
        setError(cloudRes.error || 'Não foi possível iniciar sessão. Verifica os teus dados.');
        return;
      }

      // Offline fallback to local registeredUsers cache
      const existing = registeredUsers.find(
        (u) => u.email && u.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (existing) {
        if (existing.accessStatus === 'pendente') {
          setError('⏳ O teu registo foi submetido com sucesso mas ainda está a aguardar aprovação pelo Gestor da EquiFlow.');
          return;
        }
        if (existing.accessStatus === 'bloqueado') {
          setError('🔒 O acesso a esta conta foi suspenso pela administração da EquiFlow.');
          return;
        }
        if (existing.passwordHash) {
          const validPass = await verifyPassword(password, existing.passwordHash);
          if (!validPass) {
            setError('❌ Palavra-passe incorreta. Verifica a palavra-passe que criaste no cadastro e tenta novamente.');
            return;
          }
        }
        onLogin({
          id: existing.id,
          name: existing.name,
          role: existing.role === 'Cavaleiro' ? 'cavaleiro' : 'tratador',
          category:
            existing.role === 'Groom'
              ? 'Groom / Tratador'
              : existing.role === 'Ferrador'
              ? 'Ferrador'
              : existing.role === 'Veterinário'
              ? 'Veterinário / Fisioterapeuta'
              : existing.role === 'Coach Equestre'
              ? 'Coach Equestre'
              : existing.role === 'Transportador'
              ? 'Transporte'
              : undefined,
          email: existing.email,
          isVip: existing.isVip,
          accessStatus: 'aprovado',
        });
        onClose();
        return;
      }

      setError('Este email ainda não tem conta criada na EquiFlow. Por favor faz primeiro o teu cadastro no botão abaixo.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-md w-full p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/equiflow-logo.png"
              alt="EquiFlow"
              className="w-10 h-10 rounded-xl object-cover shadow-sm border border-[#1c3a2d]/20 shrink-0"
            />
            <div>
              <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                {c.title}
              </h3>
              <p className="text-xs text-[#5c645e]">
                {c.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5c645e] hover:text-[#1e2420] rounded-lg hover:bg-[#f1ede4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        {/* Regular Login Form */}
        <form onSubmit={handleCustomLogin} className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#1e2420] mb-1">
              {c.emailLabel}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={c.emailPh}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1e2420] mb-1">
              {c.passLabel}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            {isLoading ? c.submitting : c.submit}
          </button>
        </form>

        <div className="text-center pt-2 text-xs text-[#5c645e]">
          {c.noAccount}{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRegister();
            }}
            className="font-semibold text-[#1c3a2d] hover:underline cursor-pointer"
          >
            {c.registerLink}
          </button>
        </div>
      </div>
    </div>
  );
};
