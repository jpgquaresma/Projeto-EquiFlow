import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  UserPlus,
  LogIn,
  Clock,
  Sparkles,
  Truck,
  HeartHandshake,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import type { RegisteredUser } from '../types/equiflow';

interface AccessGateViewProps {
  onOpenRegister: () => void;
  onOpenLogin: () => void;
  pendingUser?: RegisteredUser | null;
  onCheckPendingStatus?: () => void | Promise<void>;
}

export const AccessGateView: React.FC<AccessGateViewProps> = ({
  onOpenRegister,
  onOpenLogin,
  pendingUser,
  onCheckPendingStatus,
}) => {
  const [isChecking, setIsChecking] = useState(false);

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
    <div className="min-h-[85vh] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      {/* PENDING APPROVAL ALERT BANNER (If user just submitted registration) */}
      {pendingUser && pendingUser.accessStatus === 'pendente' && (
        <div className="mb-8 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 border-2 border-amber-400/80 rounded-3xl p-6 sm:p-8 shadow-xl backdrop-blur-sm animate-fade-in text-[#1e2420]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider mb-1">
                  <span>⏳ Cadastro Sob Análise</span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#142a20]">
                  Olá, {pendingUser.name}! O teu pedido foi recebido.
                </h3>
                <p className="text-sm text-[#4a554f] mt-1 max-w-xl leading-relaxed">
                  Por motivos de segurança e integridade do setor equestre em Portugal e Espanha, 
                  <strong> todos os novos membros são validados pelo Gestor da Plataforma</strong> antes de terem acesso total.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#5c645e]">
                  <span className="font-medium">📧 {pendingUser.email}</span>
                  <span>•</span>
                  <span className="font-medium">📍 {pendingUser.region}</span>
                  <span>•</span>
                  <span className="font-semibold text-amber-800">Função: {pendingUser.role}</span>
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
                <span>{isChecking ? 'A verificar...' : 'Verificar Aprovação'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* MAIN ACCESS CARD */}
      <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-xl overflow-hidden">
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-[#142a20] via-[#1c3a2d] to-[#254d3a] p-8 sm:p-12 text-white text-center relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-[#b98b48]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-emerald-300 text-xs font-bold uppercase tracking-wider border border-white/15 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Acesso Reservado • Comunidade Equestre Verificada</span>
            </div>

            <div className="pt-2">
              <img
                src="/images/equiflow-logo.png"
                alt="EquiFlow Oficial"
                className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl shadow-2xl border-2 border-[#d4af37]/50 object-cover"
              />
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Equi<span className="text-[#d4af37]">Flow</span>
            </h1>

            <p className="text-white/85 text-sm sm:text-base leading-relaxed">
              A plataforma oficial de contratação e gestão para <strong>Cavaleiros, Grooms, Ferradores, Veterinários e Transporte</strong> em Portugal & Espanha.
            </p>

            <div className="p-3 bg-white/10 rounded-2xl border border-white/15 text-xs text-white/90 max-w-lg mx-auto flex items-center justify-center gap-2">
              <Lock className="w-4 h-4 text-[#d4af37] shrink-0" />
              <span>Para proteger os dados, contactos e valores da comunidade, o acesso ao catálogo exige cadastro prévio.</span>
            </div>
          </div>
        </div>

        {/* Action Buttons Section */}
        <div className="p-6 sm:p-10 bg-[#fdfcf9]">
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Founders Club VIP Banner */}
            <div className="bg-gradient-to-r from-amber-500/15 via-[#d4af37]/15 to-emerald-500/10 border-2 border-[#d4af37] rounded-2xl p-4 text-[#1e2420] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#9a5b32] to-[#c5a880] text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
                  👑
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-black text-sm text-[#142a20]">
                      Oferta Fundadores: 1 Mês VIP 100% Grátis!
                    </span>
                    <span className="text-[9px] bg-amber-500 text-black font-extrabold px-1.5 py-0.2 rounded uppercase">
                      Vagas Limitadas
                    </span>
                  </div>
                  <p className="text-xs text-[#5c645e] mt-0.5">
                    Para os 1ºs 10 Cavaleiros, 10 Grooms, 5 Ferradores e 5 Veterinários inscritos.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300 shrink-0">
                ⚡ Prioridade no Lançamento
              </span>
            </div>

            {/* Primary Action: Cadastro */}
            <button
              type="button"
              onClick={onOpenRegister}
              className="w-full group p-5 rounded-2xl bg-gradient-to-r from-[#1c3a2d] to-[#274839] hover:from-[#142a20] hover:to-[#1e3b2e] text-white shadow-lg transition-all duration-200 cursor-pointer flex items-center justify-between border border-emerald-600/30 hover:scale-[1.01]"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0 group-hover:bg-white/25 transition-colors">
                  <UserPlus className="w-6 h-6 text-[#d4af37]" />
                </div>
                <div>
                  <div className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
                    <span>Fazer Cadastro / Criar Conta</span>
                    <span className="text-[10px] bg-[#b98b48] text-white px-2 py-0.5 rounded-full font-extrabold uppercase">
                      Gratuito
                    </span>
                  </div>
                  <p className="text-xs text-white/75 mt-0.5">
                    Registo para Cavaleiros, Tratadores, Veterinários, Ferradores e Coudelarias
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-white/80 group-hover:translate-x-1 transition-transform shrink-0 ml-2" />
            </button>

            {/* Secondary Action: Login */}
            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full group p-4 rounded-2xl bg-white hover:bg-[#f5f2eb] text-[#1e2420] border-2 border-[#e5dfd3] shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-between hover:scale-[1.005]"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-10 h-10 rounded-xl bg-[#f1ede4] flex items-center justify-center shrink-0 text-[#1c3a2d]">
                  <LogIn className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm sm:text-base text-[#1e2420]">
                    Já tenho conta / Iniciar Sessão
                  </div>
                  <p className="text-xs text-[#5c645e]">
                    Entra com o teu email e palavra-passe para acederes à plataforma
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#5c645e] group-hover:translate-x-1 transition-transform shrink-0 ml-2" />
            </button>
          </div>
        </div>

        {/* Value Proposition Highlights */}
        <div className="border-t border-[#e5dfd3] bg-white p-6 sm:p-8">
          <h2 className="text-center font-display font-bold text-sm uppercase tracking-wider text-[#5c645e] mb-6">
            Porquê fazer parte da EquiFlow?
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center sm:text-left">
            <div className="p-4 rounded-2xl bg-[#fdfcf9] border border-[#e5dfd3]/70 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto sm:mx-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs text-[#1e2420]">100% Verificado</h3>
              <p className="text-[11px] text-[#5c645e] leading-relaxed">
                Cartão de Cidadão, referências e seguro validados pela administração.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#fdfcf9] border border-[#e5dfd3]/70 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center mx-auto sm:mx-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs text-[#1e2420]">Profissionais de Elite</h3>
              <p className="text-[11px] text-[#5c645e] leading-relaxed">
                Grooms de concurso, ferradores a quente e ortopédicos, veterinários 24h.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#fdfcf9] border border-[#e5dfd3]/70 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center mx-auto sm:mx-0">
                <Truck className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs text-[#1e2420]">Transporte & DGAV</h3>
              <p className="text-[11px] text-[#5c645e] leading-relaxed">
                Partilha de vagas em camiões para Vilamoura, Golegã, Vejer e Madrid.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#fdfcf9] border border-[#e5dfd3]/70 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center mx-auto sm:mx-0">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs text-[#1e2420]">Pagamento Protegido</h3>
              <p className="text-[11px] text-[#5c645e] leading-relaxed">
                Sistema seguro com garantia de serviço executado antes da libertação.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
