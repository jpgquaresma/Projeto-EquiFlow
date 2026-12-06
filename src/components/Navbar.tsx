import React, { useState } from 'react';
import {
  Search,
  CalendarDays,
  Scale,
  MessageSquare,
  Briefcase,
  AlertCircle,
  Sparkles,
  Trophy,
  Users,
  UserPlus,
  LogIn,
  LogOut,
  Crown,
  ChevronDown,
  Globe,
  Calendar,
  FileText,
  Star,
  GraduationCap,
  Building,
  Plus,
  Truck,
  Compass,
  Boxes,
  ShieldCheck,
  Lock,
  Bell,
} from 'lucide-react';
import type { UserSession, AppLanguage, TransportSubTab } from '../types/equiflow';
import { TRANSLATIONS } from '../i18n/translations';
import type { TeamSubTab } from './EquiFlowTeamView';
import type { SocialSubTab } from './EquiFlowSocialView';
import type { WorkSubTab } from './EquiFlowWorkView';

export type ActiveTab =
  | 'discover'
  | 'requests'
  | 'compare'
  | 'bookings'
  | 'pro-area'
  | 'landing'
  | 'admin'
  | 'groom-jobs'
  | 'instagram'
  | 'team'
  | 'social'
  | 'work'
  | 'transport';

interface NavbarProps {
  userSession: UserSession;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  compareCount: number;
  bookingsCount: number;
  onEmergencyClick: () => void;
  onOpenRegister: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  lang: AppLanguage;
  onChangeLang: (l: AppLanguage) => void;

  // Sector Sub-Tabs
  activeTeamSubTab?: TeamSubTab;
  onSelectTeamSubTab?: (subTab: TeamSubTab) => void;
  activeSocialSubTab?: SocialSubTab;
  onSelectSocialSubTab?: (subTab: SocialSubTab) => void;
  activeWorkSubTab?: WorkSubTab;
  onSelectWorkSubTab?: (subTab: WorkSubTab) => void;
  activeTransportSubTab?: TransportSubTab;
  onSelectTransportSubTab?: (subTab: TransportSubTab) => void;
  horsesCount?: number;
  postsCount?: number;
  reelsCount?: number;
  reviewsCount?: number;
  jobsCount?: number;
  transportRidesCount?: number;
  transportRequestsCount?: number;
  notificationsCount?: number;
  onOpenCreateJob?: () => void;
  onOpenVipModal?: () => void;
  onOpenProfileModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userSession,
  activeTab,
  onSelectTab,
  compareCount,
  bookingsCount,
  onEmergencyClick,
  onOpenRegister,
  onOpenLogin,
  onLogout,
  lang,
  onChangeLang,
  activeTeamSubTab = 'weekly',
  onSelectTeamSubTab,
  activeSocialSubTab = 'feed',
  onSelectSocialSubTab,
  activeWorkSubTab = 'all',
  onSelectWorkSubTab,
  activeTransportSubTab = 'rides',
  onSelectTransportSubTab,
  horsesCount = 0,
  postsCount = 0,
  reelsCount = 0,
  reviewsCount = 0,
  jobsCount = 0,
  transportRidesCount = 0,
  transportRequestsCount = 0,
  notificationsCount = 0,
  onOpenCreateJob,
  onOpenVipModal,
  onOpenProfileModal,
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const t = TRANSLATIONS[lang];
  const hasVip =
    userSession.isVip === true ||
    userSession.vipSubscription?.active === true ||
    userSession.role === 'admin' ||
    (userSession.role === 'tratador' && Boolean(userSession.teamCodeJoined));

  // Determine current active main sector
  const currentSector: 'grooms' | 'team' | 'social' | 'work' | 'transport' =
    activeTab === 'team'
      ? 'team'
      : activeTab === 'social'
      ? 'social'
      : activeTab === 'work'
      ? 'work'
      : activeTab === 'transport'
      ? 'transport'
      : 'grooms';

  // 1. EQUFLOW GROOMS NAV ITEMS
  const getGroomsNavItems = (): { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number }[] => {
    if (userSession.role === 'admin') {
      return [
        { id: 'discover', label: t.navAllPros, icon: <Search className="w-4 h-4" /> },
        { id: 'requests', label: t.navRequests, icon: <CalendarDays className="w-4 h-4" /> },
        {
          id: 'bookings',
          label: t.navBookings,
          icon: <MessageSquare className="w-4 h-4" />,
          badge: bookingsCount > 0 ? bookingsCount : undefined,
        },
      ];
    }

    if (userSession.role === 'tratador') {
      return [
        { id: 'groom-jobs', label: t.navGroomJobs, icon: <Briefcase className="w-4 h-4" /> },
        { id: 'pro-area', label: t.navProArea, icon: <Users className="w-4 h-4" /> },
        {
          id: 'bookings',
          label: t.navBookings,
          icon: <MessageSquare className="w-4 h-4" />,
          badge: bookingsCount > 0 ? bookingsCount : undefined,
        },
        { id: 'requests', label: t.navRequests, icon: <CalendarDays className="w-4 h-4" /> },
        { id: 'discover', label: t.navDiscover, icon: <Search className="w-4 h-4" /> },
      ];
    }

    if (userSession.role === 'cavaleiro') {
      return [
        { id: 'discover', label: t.navDiscover, icon: <Search className="w-4 h-4" /> },
        { id: 'requests', label: t.navRequests, icon: <CalendarDays className="w-4 h-4" /> },
        {
          id: 'compare',
          label: t.navCompare,
          icon: <Scale className="w-4 h-4" />,
          badge: compareCount > 0 ? compareCount : undefined,
        },
        {
          id: 'bookings',
          label: t.navBookings,
          icon: <MessageSquare className="w-4 h-4" />,
          badge: bookingsCount > 0 ? bookingsCount : undefined,
        },
      ];
    }

    // Visitante (Guest)
    return [
      { id: 'discover', label: '🔒 Acesso Exclusivo', icon: <Lock className="w-4 h-4 text-[#d4af37]" /> },
      { id: 'landing', label: 'Conhecer o Projeto', icon: <Sparkles className="w-4 h-4" /> },
    ];
  };

  // 2. EQUFLOW TEAM NAV ITEMS
  const getTeamNavItems = (): { id: TeamSubTab; label: string; icon: React.ReactNode; badge?: string | number }[] => {
    return [
      { id: 'weekly', label: 'Planeador Semanal', icon: <CalendarDays className="w-4 h-4" /> },
      { id: 'horses', label: 'Os Meus Cavalos', icon: <span>🐴</span>, badge: horsesCount },
      { id: 'daily', label: 'Diário de Trabalho', icon: <FileText className="w-4 h-4" /> },
      { id: 'stock', label: 'Stock & Fardos / Ração', icon: <Boxes className="w-4 h-4" /> },
      { id: 'competitions', label: 'Competition Hub', icon: <Trophy className="w-4 h-4" /> },
      { id: 'team', label: 'A Minha Equipa', icon: <Users className="w-4 h-4" /> },
      { id: 'calendar', label: 'Calendário Geral', icon: <Calendar className="w-4 h-4" /> },
    ];
  };

  // 3. EQUFLOW SOCIAL NAV ITEMS
  const getSocialNavItems = (): { id: SocialSubTab; label: string; icon: React.ReactNode; badge?: string | number }[] => {
    return [
      { id: 'feed', label: 'Feed & Fotos', icon: <Sparkles className="w-4 h-4" />, badge: postsCount },
      { id: 'reels', label: '🎬 Reels Equestres', icon: <span>🎬</span>, badge: reelsCount },
      { id: 'reviews', label: 'Avaliações da Comunidade', icon: <Star className="w-4 h-4 fill-amber-500 text-amber-500" />, badge: reviewsCount },
    ];
  };

  // 4. EQUFLOW WORK NAV ITEMS
  const getWorkNavItems = (): { id: WorkSubTab; label: string; icon: React.ReactNode; badge?: string | number }[] => {
    return [
      { id: 'all', label: 'Todas as Vagas & Estágios', icon: <Briefcase className="w-4 h-4" />, badge: jobsCount },
      { id: 'internships', label: '🎓 Estágios & Working Students', icon: <GraduationCap className="w-4 h-4" /> },
      { id: 'jobs', label: '⚡ Emprego Full-Time', icon: <Building className="w-4 h-4" /> },
    ];
  };

  // 5. EQUIFLOW TRANSPORT NAV ITEMS
  const getTransportNavItems = (): { id: TransportSubTab; label: string; icon: React.ReactNode; badge?: string | number }[] => {
    return [
      { id: 'rides', label: '🚐 Vagas em Camião & Vans', icon: <Truck className="w-4 h-4 text-[#154332]" />, badge: transportRidesCount },
      { id: 'requests', label: '📋 Pedidos dos Cavaleiros', icon: <Compass className="w-4 h-4 text-[#9a5b32]" />, badge: transportRequestsCount },
      { id: 'carriers', label: '🛡️ Transportadores DGAV', icon: <ShieldCheck className="w-4 h-4 text-emerald-600" /> },
      { id: 'info', label: '💡 Como Funciona', icon: <span>💡</span> },
    ];
  };

  const groomsNavItems = getGroomsNavItems();
  const teamNavItems = getTeamNavItems();
  const socialNavItems = getSocialNavItems();
  const workNavItems = getWorkNavItems();
  const transportNavItems = getTransportNavItems();

  return (
    <header className="sticky top-0 z-40 bg-[#f9f7f2]/95 backdrop-blur-md border-b border-[#e5dfd3] shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ========================================================= */}
        {/* TOP TIER: LOGO + 4-PILLAR SWITCHER + USER & SYSTEM TOOLS  */}
        {/* ========================================================= */}
        <div className="flex items-center justify-between h-14 sm:h-16 gap-3 sm:gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onSelectTab(userSession.role === 'admin' ? 'admin' : userSession.role === 'tratador' ? 'groom-jobs' : 'discover')}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
          >
            <img
              src="/images/equiflow-logo.png"
              alt="EquiFlow"
              className="w-10 h-10 rounded-xl object-cover shadow-sm border border-emerald-950/20 group-hover:scale-105 transition-transform shrink-0"
            />
            <div>
              <span className="font-display font-semibold text-xl tracking-tight text-[#1e2420] block leading-none">
                EquiFlow
              </span>
              <span className="text-[10px] uppercase tracking-widest text-[#5c645e] font-semibold block mt-0.5">
                {currentSector === 'team'
                  ? hasVip
                    ? '🏆 EquiFlow Team'
                    : '🏆 EquiFlow Team (VIP)'
                  : currentSector === 'social'
                  ? '📱 EquiFlow Social'
                  : currentSector === 'work'
                  ? '💼 EquiFlow Work'
                  : currentSector === 'transport'
                  ? '🚛 EquiFlow Transport'
                  : '🐴 EquiFlow Grooms'}
              </span>
            </div>
          </button>

          {/* MAIN 4-PILLAR SWITCHER (SEPARATED & ORGANIZED) */}
          <div className="hidden md:flex items-center p-0.5 bg-[#ede8dc] rounded-xl border border-[#ded8cb] shrink-0 shadow-2xs">
            {/* Pilar 1: EquiFlow Grooms */}
            <button
              type="button"
              onClick={() => {
                if (currentSector !== 'grooms') {
                  onSelectTab(
                    userSession.role === 'admin'
                      ? 'admin'
                      : userSession.role === 'tratador'
                      ? 'groom-jobs'
                      : 'discover'
                  );
                }
              }}
              className={`flex items-center gap-1 px-2 2xl:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentSector === 'grooms'
                  ? 'bg-[#1c3a2d] text-white shadow-xs'
                  : 'text-[#5c645e] hover:text-[#1e2420]'
              }`}
              title="EquiFlow Grooms: Mercado de contratação de profissionais"
            >
              <span>🐴</span>
              <span className="hidden 2xl:inline">EquiFlow Grooms</span>
              <span className="2xl:hidden">Grooms</span>
            </button>

            {/* Pilar 2: EquiFlow Team */}
            <button
              type="button"
              onClick={() => onSelectTab('team')}
              className={`flex items-center gap-1 px-2 2xl:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentSector === 'team'
                  ? 'bg-[#9a5b32] text-white shadow-xs'
                  : 'text-[#5c645e] hover:text-[#1e2420]'
              }`}
              title="EquiFlow Team: Gestão de cavalos, equipa, diário e concursos"
            >
              <span>🏆</span>
              <span className="hidden 2xl:inline">EquiFlow Team</span>
              <span className="2xl:hidden">Team</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </button>

            {/* Pilar 3: EquiFlow Social */}
            <button
              type="button"
              onClick={() => onSelectTab('social')}
              className={`flex items-center gap-1 px-2 2xl:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentSector === 'social'
                  ? 'bg-[#4c329a] text-white shadow-xs'
                  : 'text-[#5c645e] hover:text-[#1e2420]'
              }`}
              title="EquiFlow Social: Rede social equestre e zona de avaliações"
            >
              <span>📱</span>
              <span className="hidden 2xl:inline">EquiFlow Social</span>
              <span className="2xl:hidden">Social</span>
            </button>

            {/* Pilar 4: EquiFlow Work */}
            <button
              type="button"
              onClick={() => onSelectTab('work')}
              className={`flex items-center gap-1 px-2 2xl:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentSector === 'work'
                  ? 'bg-[#1e3a47] text-white shadow-xs'
                  : 'text-[#5c645e] hover:text-[#1e2420]'
              }`}
              title="EquiFlow Work: Emprego e estágios com centros hípicos, veterinários e ferradores"
            >
              <span>💼</span>
              <span className="hidden 2xl:inline">EquiFlow Work</span>
              <span className="2xl:hidden">Work</span>
            </button>

            {/* Pilar 5: EquiFlow Transport */}
            <button
              type="button"
              onClick={() => onSelectTab('transport')}
              className={`flex items-center gap-1 px-2 2xl:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentSector === 'transport'
                  ? 'bg-[#154332] text-white shadow-xs'
                  : 'text-[#5c645e] hover:text-[#1e2420]'
              }`}
              title="EquiFlow Transport: Partilha de vagas em camiões e logística de cavalos"
            >
              <span>🚛</span>
              <span className="hidden 2xl:inline">EquiFlow Transport</span>
              <span className="2xl:hidden">Transport</span>
              <span className="px-1 py-0.2 bg-[#d4af37] text-[#1c3a2d] text-[9px] rounded font-extrabold uppercase">
                Novo
              </span>
            </button>
          </div>

          {/* Right Tools: Session / Profile + Language + Urgência 24h */}
          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            {/* Live Team Notifications Bell */}
            {(userSession.role === 'cavaleiro' || userSession.role === 'tratador' || userSession.role === 'admin') && (
              <button
                type="button"
                onClick={() => {
                  onSelectTab('team');
                  onSelectTeamSubTab?.('daily');
                }}
                className="relative p-1.5 sm:p-2 rounded-xl text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer border border-white/20 bg-white/5"
                title="Central de Notificações de Maneio (Cavaleiro ➔ Tratador)"
              >
                <Bell className="w-4 h-4 text-[#d4af37]" />
                {notificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white font-extrabold text-[9px] flex items-center justify-center animate-pulse shadow-md">
                    {notificationsCount}
                  </span>
                )}
              </button>
            )}

            {/* If Logged In */}
            {userSession.role !== 'visitante' ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowUserMenu((v) => !v)}
                  className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                    userSession.role === 'admin'
                      ? 'bg-gradient-to-r from-[#1c3a2d] to-[#274839] text-white border-[#1c3a2d]'
                      : 'bg-white border-[#e5dfd3] text-[#1e2420] hover:bg-[#f9f7f2]'
                  }`}
                >
                  {userSession.avatar ? (
                    <img
                      src={userSession.avatar}
                      alt={userSession.name}
                      className="w-5 h-5 rounded-full object-cover border border-[#e5dfd3] shrink-0"
                    />
                  ) : userSession.role === 'admin' ? (
                    <Crown className="w-3.5 h-3.5 text-[#b98b48]" />
                  ) : userSession.role === 'tratador' ? (
                    <span>🧰</span>
                  ) : (
                    <span>🏇</span>
                  )}
                  <span className="hidden md:inline max-w-[75px] 2xl:max-w-[125px] truncate">{userSession.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-[#e5dfd3] py-1.5 z-50 text-xs">
                    <div className="px-3 py-2 border-b border-[#f1ede4] flex items-center gap-2.5">
                      {userSession.avatar ? (
                        <img
                          src={userSession.avatar}
                          alt={userSession.name}
                          className="w-9 h-9 rounded-full object-cover border border-[#e5dfd3] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#1c3a2d] text-[#f9f7f2] flex items-center justify-center font-bold text-sm shrink-0">
                          {(userSession.name || 'E').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-bold text-[#5c645e] block">
                          {t.sessionActive}
                        </span>
                        <p className="font-semibold text-[#1e2420] truncate">{userSession.name}</p>
                        <p className="text-[11px] text-[#9a5b32] font-medium capitalize">
                          {userSession.role === 'admin'
                            ? t.roleOwner
                            : userSession.role === 'tratador'
                            ? t.roleGroom
                            : userSession.role === 'cavaleiro'
                            ? t.roleRider
                            : t.roleGuest}
                        </p>
                      </div>
                    </div>

                    {onOpenProfileModal && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenProfileModal();
                        }}
                        className="w-full text-left px-3 py-2 text-[#1c3a2d] hover:bg-[#f9f7f2] flex items-center gap-2 cursor-pointer font-bold border-b border-[#f1ede4]"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#1c3a2d]" />
                        <span>O Meu Perfil (Foto & Competências)</span>
                      </button>
                    )}


                    {!hasVip && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenVipModal?.();
                        }}
                        className="w-full text-left px-3 py-2 text-amber-950 bg-amber-50 hover:bg-amber-100 flex items-center justify-between cursor-pointer font-bold border-b border-amber-200/60"
                      >
                        <div className="flex items-center gap-2">
                          <Crown className="w-3.5 h-3.5 text-amber-700 fill-amber-600" />
                          <span>Destaque VIP</span>
                        </div>
                        <span className="text-[10px] bg-amber-500 text-white font-extrabold px-1.5 py-0.2 rounded">
                          25€/mês
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onOpenLogin();
                      }}
                      className="w-full text-left px-3 py-2 text-[#1e2420] hover:bg-[#f9f7f2] flex items-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 text-[#5c645e]" />
                      <span>{t.changeProfile}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-2 text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t.logout}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* If Not Logged In */
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e5dfd3] bg-white hover:bg-[#f1ede4] text-[#1e2420] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#5c645e]" />
                  <span className="hidden sm:inline">{t.login}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.register}</span>
                </button>
              </div>
            )}

            {/* Language Switcher — visible on all screen sizes */}
            <div className="flex items-center gap-0.5 bg-white rounded-xl p-0.5 border border-[#e5dfd3] shadow-2xs shrink-0">
              <Globe className="w-3.5 h-3.5 text-[#1c3a2d] ml-1 hidden md:inline" />
              {[
                { code: 'pt' as AppLanguage, flag: '🇵🇹', label: 'PT' },
                { code: 'es' as AppLanguage, flag: '🇪🇸', label: 'ES' },
                { code: 'en' as AppLanguage, flag: '🇬🇧', label: 'EN' },
              ].map(({ code, flag, label }) => {
                const isActive = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLang(code)}
                    aria-label={label}
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#1c3a2d] text-white shadow-xs'
                        : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
                    }`}
                  >
                    <span className="text-xs leading-none">{flag}</span>
                    <span className="text-[10px] uppercase">{label}</span>
                  </button>
                );
              })}
            </div>


            {/* VIP Visibility Button (25€/mês) — hidden once user already has VIP */}
            {!hasVip && (
              <button
                type="button"
                onClick={onOpenVipModal}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border border-amber-400/80 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-amber-950 font-extrabold text-xs transition-all cursor-pointer shadow-xs shrink-0"
                title="Ativar Destaque VIP (25 € / mês): mais visibilidade no Grooms e Work"
              >
                <Crown className="w-3.5 h-3.5 fill-amber-950 text-amber-950 shrink-0" />
                <span className="hidden 2xl:inline">Destaque VIP</span>
                <span className="px-1 py-0.2 bg-amber-950 text-amber-200 text-[9px] rounded font-extrabold uppercase">
                  25€
                </span>
              </button>
            )}

            {/* Emergency Vet 24h Action (Desktop/Tablet - on mobile handled by floating action button) */}
            <button
              type="button"
              id="btn-emergency-vet"
              onClick={onEmergencyClick}
              className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#9a5b32]/40 bg-[#9a5b32]/10 text-[#9a5b32] hover:bg-[#9a5b32] hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              title="Apoio veterinário de urgência 24h"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden 2xl:inline">Urgência Vet</span>
              <span className="2xl:hidden">SOS Vet</span>
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MOBILE 5-PILLAR SECTOR BAR (VISIBLE ON PHONES < md)       */}
        {/* Work, Transporte, Grooms & Social open to all; Team = VIP */}
        {/* ========================================================= */}
        {userSession.role !== 'visitante' && (
          <div
            aria-label="Setores EquiFlow"
            className="flex md:hidden items-center gap-1.5 py-2 border-t border-[#ede8dc] overflow-x-auto -mx-1 px-1"
          >
            <button
              type="button"
              onClick={() =>
                onSelectTab(
                  userSession.role === 'admin'
                    ? 'admin'
                    : userSession.role === 'tratador'
                    ? 'groom-jobs'
                    : 'discover'
                )
              }
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                currentSector === 'grooms'
                  ? 'bg-[#1c3a2d] text-white shadow-xs'
                  : 'bg-[#ede8dc]/70 text-[#5c645e] hover:text-[#1e2420]'
              }`}
            >
              <span>🐴</span>
              <span>Grooms</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('work')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                currentSector === 'work'
                  ? 'bg-[#1e3a47] text-white shadow-xs'
                  : 'bg-[#ede8dc]/70 text-[#5c645e] hover:text-[#1e2420]'
              }`}
            >
              <span>💼</span>
              <span>Work</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('transport')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                currentSector === 'transport'
                  ? 'bg-[#154332] text-white shadow-xs'
                  : 'bg-[#ede8dc]/70 text-[#5c645e] hover:text-[#1e2420]'
              }`}
            >
              <span>🚛</span>
              <span>Transporte</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('social')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                currentSector === 'social'
                  ? 'bg-[#4c329a] text-white shadow-xs'
                  : 'bg-[#ede8dc]/70 text-[#5c645e] hover:text-[#1e2420]'
              }`}
            >
              <span>📱</span>
              <span>Social</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('team')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                currentSector === 'team'
                  ? 'bg-[#9a5b32] text-white shadow-xs'
                  : 'bg-[#ede8dc]/70 text-[#5c645e] hover:text-[#1e2420]'
              }`}
            >
              <span>🏆</span>
              <span>Team</span>
              {!hasVip && (
                <span className="px-1 py-0.2 bg-amber-400 text-amber-950 text-[9px] rounded font-extrabold uppercase">
                  VIP
                </span>
              )}
            </button>

            {userSession.role === 'tratador' && (
              <button
                type="button"
                onClick={() => onSelectTab('pro-area')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  activeTab === 'pro-area'
                    ? 'bg-[#1c3a2d] text-white shadow-xs'
                    : 'bg-[#ede8dc]/70 text-[#5c645e] hover:text-[#1e2420]'
                }`}
              >
                <span>🧰</span>
                <span>Área Pro</span>
              </button>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* BOTTOM TIER: CONTEXTUAL SUB-BAR (DESKTOP & TABLET ONLY)   */}
        {/* ========================================================= */}
        <div className="hidden md:flex py-2 border-t border-[#ede8dc] items-center justify-between gap-3 overflow-x-auto -mx-1 px-1">
          {/* SECTOR 1: EQUFLOW GROOMS CONTEXTUAL NAVIGATION */}
          {currentSector === 'grooms' && (
            <div className="flex items-center gap-1.5 w-full">
              <span className="text-[11px] font-bold text-[#1c3a2d] bg-[#1c3a2d]/10 px-2.5 py-1 rounded-md shrink-0 flex items-center gap-1 mr-1">
                <span>🐴</span>
                <span className="hidden sm:inline">Mercado Grooms</span>
              </span>

              <div className="flex items-center gap-1 overflow-x-auto">
                {groomsNavItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1c3a2d] text-[#f9f7f2] shadow-xs'
                          : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                            isActive ? 'bg-[#f9f7f2] text-[#1c3a2d]' : 'bg-[#9a5b32] text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTOR 2: EQUFLOW TEAM CONTEXTUAL NAVIGATION (ONLY WHEN VIP OR JOINED VIA CODE) */}
          {currentSector === 'team' && hasVip && (
            <div className="flex items-center gap-1.5 w-full">
              <span className="text-[11px] font-bold text-[#9a5b32] bg-[#9a5b32]/10 px-2.5 py-1 rounded-md shrink-0 flex items-center gap-1 mr-1">
                <span>🏆</span>
                <span className="hidden sm:inline">Gestão de Estábulo</span>
              </span>

              <div className="flex items-center gap-1 overflow-x-auto">
                {teamNavItems.map((item) => {
                  const isActive = activeTeamSubTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (onSelectTeamSubTab) {
                          onSelectTeamSubTab(item.id);
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#9a5b32] text-white shadow-xs'
                          : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                            isActive ? 'bg-white text-[#9a5b32]' : 'bg-[#9a5b32]/20 text-[#9a5b32]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTOR 3: EQUFLOW SOCIAL CONTEXTUAL NAVIGATION */}
          {currentSector === 'social' && (
            <div className="flex items-center gap-1.5 w-full">
              <span className="text-[11px] font-bold text-[#4c329a] bg-[#4c329a]/10 px-2.5 py-1 rounded-md shrink-0 flex items-center gap-1 mr-1">
                <span>📱</span>
                <span className="hidden sm:inline">Rede Equestre</span>
              </span>

              <div className="flex items-center gap-1 overflow-x-auto">
                {socialNavItems.map((item) => {
                  const isActive = activeSocialSubTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (onSelectSocialSubTab) {
                          onSelectSocialSubTab(item.id);
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#4c329a] text-white shadow-xs'
                          : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                            isActive ? 'bg-white text-[#4c329a]' : 'bg-[#4c329a]/20 text-[#4c329a]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTOR 4: EQUFLOW WORK CONTEXTUAL NAVIGATION */}
          {currentSector === 'work' && (
            <div className="flex items-center gap-1.5 w-full">
              <span className="text-[11px] font-bold text-[#1e3a47] bg-[#1e3a47]/10 px-2.5 py-1 rounded-md shrink-0 flex items-center gap-1 mr-1">
                <span>💼</span>
                <span className="hidden sm:inline">Carreiras & Estágios</span>
              </span>

              <div className="flex items-center gap-1 overflow-x-auto">
                {workNavItems.map((item) => {
                  const isActive = activeWorkSubTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (onSelectWorkSubTab) {
                          onSelectWorkSubTab(item.id);
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1e3a47] text-white shadow-xs'
                          : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                            isActive ? 'bg-white text-[#1e3a47]' : 'bg-[#1e3a47]/20 text-[#1e3a47]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {onOpenCreateJob && (
                <button
                  type="button"
                  onClick={onOpenCreateJob}
                  className="ml-auto px-3.5 py-1.5 rounded-lg bg-[#1e3a47] text-white hover:bg-[#152730] text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Publicar Vaga (Grátis)</span>
                </button>
              )}
            </div>
          )}

          {/* SECTOR 5: EQUIFLOW TRANSPORT CONTEXTUAL NAVIGATION */}
          {currentSector === 'transport' && (
            <div className="flex items-center gap-1.5 w-full">
              <span className="text-[11px] font-bold text-[#154332] bg-[#154332]/10 px-2.5 py-1 rounded-md shrink-0 flex items-center gap-1 mr-1">
                <span>🚛</span>
                <span className="hidden sm:inline">Logística & Camiões</span>
              </span>

              <div className="flex items-center gap-1 overflow-x-auto">
                {transportNavItems.map((item) => {
                  const isActive = activeTransportSubTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (onSelectTransportSubTab) {
                          onSelectTransportSubTab(item.id);
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#154332] text-white shadow-xs'
                          : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                            isActive ? 'bg-white text-[#154332]' : 'bg-[#154332]/20 text-[#154332]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
