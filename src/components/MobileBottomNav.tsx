import React from 'react';
import {
  Briefcase,
  Truck,
  Sparkles,
  Trophy,
  Wrench,
  CalendarDays,
  Compass,
} from 'lucide-react';
import type { ActiveTab } from './Navbar';
import type { ServiceCategory, UserRole } from '../types/equiflow';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  bookingsCount: number;
  userRole?: UserRole;
  userCategory?: ServiceCategory;
  hasVip?: boolean;
  onEmergencyClick?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  bookingsCount,
  userRole = 'cavaleiro',
  userCategory,
  hasVip = false,
  onEmergencyClick: _onEmergencyClick,
}) => {
  const isCoach = userCategory === 'Coach Equestre';
  const isVet = userCategory === 'Veterinário / Fisioterapeuta';
  const isFarrier = userCategory === 'Ferrador';
  const isSpecialistOnly = isCoach || isVet || isFarrier;
  const groomsTarget: ActiveTab =
    userRole === 'admin'
      ? 'admin'
      : isSpecialistOnly
      ? 'discover'
      : userRole === 'tratador'
      ? 'groom-jobs'
      : 'discover';

  const currentSector = isSpecialistOnly
    ? activeTab === 'work'
      ? 'work'
      : activeTab === 'social'
      ? 'social'
      : activeTab === 'pro-area'
      ? 'pro-area'
      : 'discover'
    : activeTab === 'team'
    ? 'team'
    : activeTab === 'social'
    ? 'social'
    : activeTab === 'work'
    ? 'work'
    : activeTab === 'transport'
    ? 'transport'
    : activeTab === 'pro-area'
    ? 'pro-area'
    : activeTab === 'requests' && userRole !== 'tratador'
    ? 'requests'
    : 'grooms';

  const navItems: Array<{
    key: string;
    targetTab: ActiveTab;
    label: string;
    icon: React.ReactNode;
    activeBg: string;
    activeText: string;
    dotColor: string;
    badge?: number;
    vipTag?: boolean;
  }> = isSpecialistOnly
    ? [
        {
          key: 'pro-area',
          targetTab: 'pro-area',
          label: isVet ? 'Clínica' : isFarrier ? 'Ferração' : 'Divulgar',
          icon: <Wrench className="w-4 h-4" />,
          activeBg: 'bg-[#1c3a2d]/12',
          activeText: 'text-[#1c3a2d]',
          dotColor: 'bg-[#1c3a2d]',
        },
        {
          key: 'discover',
          targetTab: 'discover',
          label: 'Procurar',
          icon: <Compass className="w-4 h-4" />,
          activeBg: 'bg-[#1c3a2d]/12',
          activeText: 'text-[#1c3a2d]',
          dotColor: 'bg-[#1c3a2d]',
          badge: bookingsCount > 0 ? bookingsCount : undefined,
        },
        {
          key: 'work',
          targetTab: 'work',
          label: 'Work',
          icon: <Briefcase className="w-4 h-4" />,
          activeBg: 'bg-[#1e3a47]/12',
          activeText: 'text-[#1e3a47]',
          dotColor: 'bg-[#1e3a47]',
        },
        {
          key: 'social',
          targetTab: 'social',
          label: 'Social',
          icon: <Sparkles className="w-4 h-4" />,
          activeBg: 'bg-[#4c329a]/12',
          activeText: 'text-[#4c329a]',
          dotColor: 'bg-[#4c329a]',
        },
      ]
    : [
    {
      key: 'grooms',
      targetTab: groomsTarget,
      label: 'Grooms',
      icon: <Compass className="w-4 h-4" />,
      activeBg: 'bg-[#1c3a2d]/12',
      activeText: 'text-[#1c3a2d]',
      dotColor: 'bg-[#1c3a2d]',
      badge: bookingsCount > 0 ? bookingsCount : undefined,
    },
    {
      key: 'work',
      targetTab: 'work',
      label: 'Work',
      icon: <Briefcase className="w-4 h-4" />,
      activeBg: 'bg-[#1e3a47]/12',
      activeText: 'text-[#1e3a47]',
      dotColor: 'bg-[#1e3a47]',
    },
    {
      key: 'transport',
      targetTab: 'transport',
      label: 'Transporte',
      icon: <Truck className="w-4 h-4" />,
      activeBg: 'bg-[#154332]/12',
      activeText: 'text-[#154332]',
      dotColor: 'bg-[#154332]',
    },
    {
      key: 'social',
      targetTab: 'social',
      label: 'Social',
      icon: <Sparkles className="w-4 h-4" />,
      activeBg: 'bg-[#4c329a]/12',
      activeText: 'text-[#4c329a]',
      dotColor: 'bg-[#4c329a]',
    },
    {
      key: 'team',
      targetTab: 'team',
      label: 'Team',
      icon: <Trophy className="w-4 h-4" />,
      activeBg: 'bg-[#9a5b32]/12',
      activeText: 'text-[#9a5b32]',
      dotColor: 'bg-[#9a5b32]',
      vipTag: !hasVip,
    },
    userRole === 'tratador'
      ? {
          key: 'pro-area',
          targetTab: 'pro-area',
          label: 'Área Pro',
          icon: <Wrench className="w-4 h-4" />,
          activeBg: 'bg-[#1c3a2d]/12',
          activeText: 'text-[#1c3a2d]',
          dotColor: 'bg-[#1c3a2d]',
        }
      : {
          key: 'requests',
          targetTab: 'requests',
          label: 'Concursos',
          icon: <CalendarDays className="w-4 h-4" />,
          activeBg: 'bg-[#1c3a2d]/12',
          activeText: 'text-[#1c3a2d]',
          dotColor: 'bg-[#1c3a2d]',
        },
  ];

  return (
    <>
      {/* Floating Manager / Admin Toggle on Mobile - Only visible when already in Admin to return */}
      {activeTab === 'admin' && (
        <button
          type="button"
          onClick={() => onSelectTab('discover')}
          className="md:hidden fixed bottom-20 left-3.5 z-40 px-3 py-2 rounded-full shadow-lg border-2 border-white flex items-center gap-1.5 active:scale-95 transition-all text-xs font-bold bg-[#1c3a2d] text-white"
          title="Voltar ao Modo Aplicação"
        >
          <span>🏇</span>
          <span className="text-[11px] font-bold">Ver App</span>
        </button>
      )}

      {/* Floating SOS button moved to prominent sticky top header in Navbar.tsx */}

      <nav
        aria-label="Navegação Móvel"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#ffffff]/95 backdrop-blur-md border-t border-[#e5dfd3] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom, 8px))' }}
      >
        <div className={`grid ${isSpecialistOnly ? 'grid-cols-4' : 'grid-cols-6'} items-center px-0.5 pt-1.5 pb-1`}>
          {navItems.map((item) => {
            const isActive = currentSector === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.targetTab)}
                className={`flex flex-col items-center justify-center py-1 px-0.5 transition-all relative cursor-pointer ${
                  isActive
                    ? `${item.activeText} font-bold`
                    : 'text-[#76817a] hover:text-[#1c3a2d] font-medium'
                }`}
              >
                <div className="relative">
                  <span
                    className={`flex items-center justify-center p-1.5 rounded-xl transition-colors ${
                      isActive ? `${item.activeBg} ${item.activeText}` : ''
                    }`}
                  >
                    {item.icon}
                  </span>

                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-1 bg-[#9a5b32] text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                      {item.badge}
                    </span>
                  )}

                  {item.vipTag && (
                    <span className="absolute -top-1 -right-2 bg-amber-400 text-amber-950 text-[8px] font-extrabold rounded px-1 leading-tight border border-white">
                      VIP
                    </span>
                  )}
                </div>
                <span className="text-[9.5px] tracking-tight mt-0.5 whitespace-nowrap leading-none">
                  {item.label}
                </span>
                {isActive && (
                  <span className={`w-1.5 h-1.5 rounded-full ${item.dotColor} mt-0.5`} />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
