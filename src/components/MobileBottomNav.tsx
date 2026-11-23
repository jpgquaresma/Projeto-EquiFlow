import React from 'react';
import {
  Compass,
  CalendarDays,
  MessageSquare,
  Users,
  Briefcase,
  AlertTriangle,
} from 'lucide-react';
import type { ActiveTab } from './Navbar';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  bookingsCount: number;
  onEmergencyClick?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  bookingsCount,
  onEmergencyClick,
}) => {
  const navItems = [
    {
      id: 'discover' as ActiveTab,
      label: 'Explorar',
      icon: <Compass className="w-5 h-5" />,
    },
    {
      id: 'requests' as ActiveTab,
      label: 'Concursos',
      icon: <CalendarDays className="w-5 h-5" />,
    },
    {
      id: 'bookings' as ActiveTab,
      label: 'Mensagens',
      icon: <MessageSquare className="w-5 h-5" />,
      badge: bookingsCount > 0 ? bookingsCount : undefined,
    },
    {
      id: 'social' as ActiveTab,
      label: 'Comunidade',
      icon: <Users className="w-5 h-5" />,
    },
    {
      id: 'pro-area' as ActiveTab,
      label: 'Área Pro',
      icon: <Briefcase className="w-5 h-5" />,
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

      {/* Floating SOS Emergency Button on Mobile */}
      {onEmergencyClick && (
        <button
          type="button"
          onClick={onEmergencyClick}
          className="md:hidden fixed bottom-20 right-3.5 z-40 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-full shadow-lg border-2 border-white flex items-center gap-1.5 active:scale-95 transition-all text-xs font-bold"
          title="SOS Emergência Veterinária"
        >
          <AlertTriangle className="w-4 h-4 animate-pulse text-amber-200" />
          <span className="text-[11px] font-bold">SOS Vet</span>
        </button>
      )}

      <nav
        aria-label="Navegação Móvel"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#ffffff]/95 backdrop-blur-md border-t border-[#e5dfd3] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom, 8px))' }}
      >
        <div className="grid grid-cols-5 items-center px-1 pt-1.5 pb-1">
          {navItems.map((item) => {
            const isActive =
              activeTab === item.id ||
              (item.id === 'social' &&
                (activeTab === 'team' ||
                  activeTab === 'groom-jobs' ||
                  activeTab === 'work' ||
                  activeTab === 'transport'));

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-1 px-1 transition-all relative ${
                  isActive
                    ? 'text-[#1c3a2d] font-bold scale-105'
                    : 'text-[#76817a] hover:text-[#1c3a2d] font-medium'
                }`}
              >
                <div className="relative">
                  <span
                    className={`flex items-center justify-center p-1 rounded-xl transition-colors ${
                      isActive ? 'bg-[#1c3a2d]/10 text-[#1c3a2d]' : ''
                    }`}
                  >
                    {item.icon}
                  </span>

                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-1 bg-[#9a5b32] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">
                  {item.label}
                </span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1c3a2d] mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
