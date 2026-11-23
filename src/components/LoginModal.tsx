import React, { useState } from 'react';
import {
  X,
} from 'lucide-react';
import type { UserSession, RegisteredUser } from '../types/equiflow';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (session: UserSession) => void;
  onOpenRegister: () => void;
  registeredUsers?: RegisteredUser[];
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onOpenRegister,
  registeredUsers = [],
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Quick preset logins for easy testing
  const handleQuickLogin = (role: 'admin' | 'cavaleiro' | 'tratador' | 'vet') => {
    setError(null);
    if (role === 'admin') {
      onLogin({
        id: 'admin-owner',
        name: 'Administração EquiFlow',
        role: 'admin',
        email: 'admin@equiflow.pt',
        isOwner: true,
      });
      onClose();
      return;
    }

    if (role === 'cavaleiro') {
      onLogin({
        id: 'user-cavaleiro',
        name: 'Rodrigo Almeida',
        role: 'cavaleiro',
        email: 'rodrigo.almeida@equiflow.pt',
        vipSubscription: {
          active: true,
          planName: 'EquiFlow Team VIP (Ilimitado)',
          monthlyPrice: 29,
          status: 'Ativa',
          subscribedAt: '2026-11-01',
          nextRenewalDate: '2026-12-01',
          paymentMethod: 'MB WAY',
          mbWayPhone: '918 765 432',
          invitesCount: 4,
        },
      });
      onClose();
      return;
    }

    if (role === 'tratador') {
      onLogin({
        id: 'user-pro-1',
        name: 'Inês Magalhães',
        role: 'tratador',
        category: 'Groom / Tratador',
        email: 'ines.groom@equiflow.pt',
        teamCodeJoined: 'EF-TEAM-94',
      });
      onClose();
      return;
    }

    if (role === 'vet') {
      onLogin({
        id: 'user-pro-3',
        name: 'Dra. Sofia Albergaria',
        role: 'tratador',
        category: 'Veterinário / Emergência',
        email: 'sofia.vet@equiflow.pt',
      });
      onClose();
      return;
    }
  };

  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault();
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

    // Check registered users list for approval status
    const existing = registeredUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      if (existing.accessStatus === 'pendente') {
        setError('⏳ O teu registo foi submetido com sucesso mas ainda está a aguardar aprovação pelo Gestor da EquiFlow. Assim que o Gestor validar o teu perfil, terás acesso imediato.');
        return;
      }
      if (existing.accessStatus === 'bloqueado') {
        setError('🔒 O acesso a esta conta foi suspenso pela administração da EquiFlow.');
        return;
      }

      onLogin({
        id: existing.id,
        name: existing.name,
        role: existing.role === 'Cavaleiro' ? 'cavaleiro' : 'tratador',
        category: existing.role === 'Groom' ? 'Groom / Tratador' : existing.role === 'Ferrador' ? 'Ferrador' : existing.role === 'Veterinário' ? 'Veterinário / Emergência' : undefined,
        email: existing.email,
        isVip: existing.isVip,
        accessStatus: 'aprovado',
      });
      onClose();
      return;
    }

    // New unknown user email without registration
    setError('Este email ainda não tem conta criada na EquiFlow. Por favor faz primeiro o teu cadastro no botão abaixo.');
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
                Iniciar Sessão
              </h3>
              <p className="text-xs text-[#5c645e]">
                Acede à tua área correspondente ao teu perfil.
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

        {/* Other Profiles Quick Access */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5c645e] block">
            Ou entrar com perfil de teste:
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickLogin('cavaleiro')}
              className="p-2.5 rounded-lg border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left text-xs font-semibold text-[#1e2420] flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>🏇</span>
              <span>Cavaleiro</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('tratador')}
              className="p-2.5 rounded-lg border border-[#e5dfd3] hover:border-[#1c3a2d] hover:bg-[#f9f7f2] text-left text-xs font-semibold text-[#1e2420] flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>🧰</span>
              <span>Tratador / Groom</span>
            </button>
          </div>
        </div>

        {/* Regular Login Form */}
        <form onSubmit={handleCustomLogin} className="space-y-3 pt-2 border-t border-[#f1ede4]">
          <div>
            <label className="block text-xs font-semibold text-[#1e2420] mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teu.email@exemplo.pt"
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1e2420] mb-1">
              Palavra-passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Entrar na Conta
          </button>
        </form>

        <div className="text-center pt-2 text-xs text-[#5c645e]">
          Ainda não tens perfil?{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRegister();
            }}
            className="font-semibold text-[#1c3a2d] hover:underline cursor-pointer"
          >
            Fazer Novo Cadastro aqui
          </button>
        </div>
      </div>
    </div>
  );
};
