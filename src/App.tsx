import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  LayoutGrid,
  Map as MapIcon,
  ShieldCheck,
  Clock,
  Sparkles,
  Scale,
  ArrowRight,
} from 'lucide-react';
import {
  COMPETITIONS,
  INITIAL_REGISTERED_USERS,
} from './data/mockData';
import type {
  Booking,
  BookingStatus,
  Competition,
  OpenRequest,
  Professional,
  ProfessionalProfileUpdate,
  RateUnit,
  Region,
  RegisteredUser,
  RiderProfile,
  ServiceCategory,
  UserSession,
  AppLanguage,
  Horse,
  DailyLogEntry,
  TeamMember,
  CompetitionHubEvent,
  ChecklistItem,
  SocialPost,
  SocialReel,
  CommunityReview,
  SocialComment,
  SocialPostCategory,
  JobOffer,
  TransportRide,
  TransportRequest,
  TransportSubTab,
  TeamNotification,
  StockItem,
} from './types/equiflow';
import { Navbar, type ActiveTab } from './components/Navbar';
import { TRANSLATIONS } from './i18n/translations';
import { FOOTER_COPY } from './i18n/pageCopy';
import { ProfessionalCard } from './components/ProfessionalCard';
import { MapExplorer } from './components/MapExplorer';
import { ProfileAndBookingModal } from './components/ProfileAndBookingModal';
import { CompareView } from './components/CompareView';
import { RequestsAndCompetitionsView } from './components/RequestsAndCompetitionsView';
import { BookingsAndChatView } from './components/BookingsAndChatView';
import { ProfessionalAreaView } from './components/ProfessionalAreaView';
import { LandingPageView } from './components/LandingPageView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AccessGateView } from './components/AccessGateView';
import { GroomJobBoardView } from './components/GroomJobBoardView';
import { RegistrationModal } from './components/RegistrationModal';
import { UserProfileModal, type UserProfileUpdates } from './components/UserProfileModal';
import { LegalPrivacyModal, type LegalTab } from './components/LegalPrivacyModal';
import {
  buildLocalFallbackTeamCode,
  fetchOrCreateRiderTeam,
  joinTeamByCode,
  rotateRiderTeamCode,
  saveTeamWorkspaceToCloud,
} from './services/cloudTeam';
import {
  fetchCompetitionsFromCloud,
  saveCompetitionsToCloud,
  isRaideCompetition,
} from './services/cloudCompetitions';
import {
  fetchAllStoreBucketsFromCloud,
  saveStoreBucketToCloud,
} from './services/cloudStore';
import {
  batchUpdateRegistrationStatusInCloud,
  updateSelfProfileInCloud,
  deleteRegistrationInCloud,
  fetchRegistrationsFromCloud,
  flushPendingSyncQueue,
  saveRegistrationToCloud,
  updateRegistrationFieldsInCloud,
  updateRegistrationStatusInCloud,
  type CloudFetchResult,
  type CloudSyncResult,
} from './services/cloudRegistrations';
import { LoginModal } from './components/LoginModal';
import { InstagramBioPageView } from './components/InstagramBioPageView';
import { EquiFlowTeamView, type TeamSubTab } from './components/EquiFlowTeamView';
import { EquiFlowSocialView, type SocialSubTab } from './components/EquiFlowSocialView';
import { EquiFlowWorkView, type WorkSubTab } from './components/EquiFlowWorkView';
import { EquiFlowTransportView } from './components/EquiFlowTransportView';
import { VipSubscriptionModal } from './components/VipSubscriptionModal';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { MobileBottomNav } from './components/MobileBottomNav';
import { InstallAppBanner } from './components/InstallAppBanner';

const CATEGORIES: ('Todas' | ServiceCategory)[] = [
  'Todas',
  'Groom / Tratador',
  'Ferrador',
  'Veterinário / Fisioterapeuta',
  'Coach Equestre',
  'Transporte',
];

const REGIONS: ('Todas' | Region)[] = [
  'Todas',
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

const SMART_EXAMPLES = [
  'Groom para concurso em Lisboa',
  'Ferrador urgente Golegã',
  'Veterinário 24h Vilamoura',
  'Transporte cavalos Norte',
];

function computeMatchScore(pro: Professional, query: string): number | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;

  let score = 62;
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);
  const haystack = [
    pro.name,
    pro.category,
    pro.headline,
    pro.region,
    pro.city,
    pro.bio,
    ...pro.specialties,
    ...pro.disciplines,
  ]
    .join(' ')
    .toLowerCase();

  let hits = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) {
      hits += 1;
    }
  }

  if (tokens.length > 0) {
    score += Math.round((hits / tokens.length) * 26);
  }
  if (pro.availableNow) score += 5;
  if (pro.verifiedExperience) score += 4;
  if (pro.rating >= 4.9) score += 2;

  return Math.min(99, score);
}

const MOCK_USER_IDS = new Set(INITIAL_REGISTERED_USERS.map((u) => u.id));

function registeredUserToProfessional(u: RegisteredUser): Professional | null {
  if (u.accessStatus !== 'aprovado') return null;
  if (u.role === 'Cavaleiro' || u.role === 'Centro Hípico') return null;
  // Opt-in publishing: ONLY show in the public catalog if the professional authorized it in their profile
  if (u.profilePublished !== true) return null;

  const category: ServiceCategory =
    u.role === 'Ferrador'
      ? 'Ferrador'
      : u.role === 'Veterinário'
      ? 'Veterinário / Fisioterapeuta'
      : u.role === 'Coach Equestre'
      ? 'Coach Equestre'
      : u.role === 'Transportador'
      ? 'Transporte'
      : 'Groom / Tratador';

  const defaultRateUnit: RateUnit =
    category === 'Groom / Tratador'
      ? 'cavalo'
      : category === 'Coach Equestre'
      ? 'hora'
      : category === 'Transporte'
      ? 'km'
      : 'serviço';

  const rateUnit: RateUnit = u.rateUnit || defaultRateUnit;

  const defaultDailyRate =
    category === 'Groom / Tratador'
      ? 40
      : category === 'Ferrador'
      ? 90
      : category === 'Veterinário / Fisioterapeuta'
      ? 120
      : category === 'Coach Equestre'
      ? 45
      : 1.5;

  const dailyRate =
    typeof u.dailyRate === 'number' && Number.isFinite(u.dailyRate) && u.dailyRate >= 0
      ? u.dailyRate
      : defaultDailyRate;

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    category,
    headline: u.headline || u.subTitle || `${category} Verificado EquiFlow`,
    region: u.region || 'Lisboa & Tejo',
    city: u.city || 'Lisboa',
    coordinates: { x: 45, y: 55 },
    avatar: u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    dailyRate,
    rateUnit,
    experienceYears:
      typeof u.experienceYears === 'number' && Number.isFinite(u.experienceYears)
        ? u.experienceYears
        : 2,
    verifiedIdentity: Boolean(u.identityVerified),
    verifiedExperience: Boolean(u.experienceVerified),
    acceptingNewClients: true,
    availableNow: true,
    emergencyReady: category === 'Veterinário / Fisioterapeuta',
    rating: 5.0,
    reviewCount: 0,
    completedJobs: 0,
    responseTime: '< 1 hora',
    disciplines: ['Saltos de Obstáculos', 'Ensino'],
    specialties:
      Array.isArray(u.competencies) && u.competencies.length > 0
        ? u.competencies
        : [category, 'Apoio em Concursos'],
    bio: u.bio || u.notes || `${u.name} — ${category} registado e aprovado na EquiFlow.`,
    languages: ['Português'],
    availabilityDays: [
      { day: 'seg', label: 'Seg', available: true },
      { day: 'ter', label: 'Ter', available: true },
      { day: 'qua', label: 'Qua', available: true },
      { day: 'qui', label: 'Qui', available: true },
      { day: 'sex', label: 'Sex', available: true },
      { day: 'sab', label: 'Sáb', available: true },
      { day: 'dom', label: 'Dom', available: false },
    ],
    reviews: [],
    isVip: Boolean(u.isVip),
    vipBadgeText: u.isVip ? '👑 VIP Destaque' : undefined,
  };
}

export function App() {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_lang');
      if (saved === 'pt' || saved === 'es' || saved === 'en') return saved;
    }
    return 'pt';
  });
  const setLang = (next: AppLanguage) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('equiflow_lang', next);
      } catch {
        // ignore storage errors
      }
    }
  };
  const t = TRANSLATIONS[lang];
  const [userSession, setUserSession] = useState<UserSession>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_session');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          // Purge legacy demo profiles so nobody is automatically locked into Rodrigo or Ines
          if (
            parsed?.id === 'usr-2' ||
            parsed?.id === 'user-cavaleiro' ||
            parsed?.id === 'user-pro-1' ||
            parsed?.name === 'Rodrigo Almeida' ||
            parsed?.name === 'Inês Magalhães'
          ) {
            localStorage.removeItem('equiflow_session');
          } else {
            return parsed;
          }
        } catch {}
      }
    }
    return {
      id: 'guest',
      name: 'Visitante',
      role: 'visitante',
      accessStatus: 'pendente',
    };
  });

  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_registered_users');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed.filter((u: RegisteredUser) => u && !MOCK_USER_IDS.has(u.id));
          }
        } catch {}
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_registered_users', JSON.stringify(registeredUsers));
    }
  }, [registeredUsers]);

  const [pendingUser, setPendingUser] = useState<RegisteredUser | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_pending_user');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return null;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (pendingUser) {
        localStorage.setItem('equiflow_pending_user', JSON.stringify(pendingUser));
      } else {
        localStorage.removeItem('equiflow_pending_user');
      }
    }
  }, [pendingUser]);

  const [showRegistrationSuccessModal, setShowRegistrationSuccessModal] = useState(false);
  const [registrationSyncState, setRegistrationSyncState] = useState<{
    status: 'synced' | 'queued' | 'error';
    error?: string;
  } | null>(null);

  const initialTab: ActiveTab =
    typeof window !== 'undefined' && (window.location.search.includes('instagram') || window.location.search.includes('bio'))
      ? 'instagram'
      : typeof window !== 'undefined' && (window.location.search.includes('admin') || window.location.search.includes('gestor') || window.location.pathname.toLowerCase().includes('/admin'))
      ? 'admin'
      : 'discover';
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  const pendingUserRef = useRef<RegisteredUser | null>(null);
  const userSessionRef = useRef<UserSession | null>(null);
  const showSuccessModalRef = useRef<boolean>(false);
  useEffect(() => {
    pendingUserRef.current = pendingUser;
  }, [pendingUser]);
  useEffect(() => {
    userSessionRef.current = userSession;
  }, [userSession]);
  useEffect(() => {
    showSuccessModalRef.current = showRegistrationSuccessModal;
  }, [showRegistrationSuccessModal]);

  // Synchronize registrations with Global Cloud API
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const lastProfileSaveAtRef = useRef<number>(0);
  const refreshCloudUsers = useCallback(async (): Promise<CloudFetchResult> => {
    setIsSyncingCloud(true);
    try {
      const result = await fetchRegistrationsFromCloud([]);
      const realUsers = result.users.filter((u) => !MOCK_USER_IDS.has(u.id));
      if (result.ok) {
        if (Date.now() - lastProfileSaveAtRef.current > 4000) {
          setRegisteredUsers(realUsers);
        }

        // Enforce real-time deletion, blocking, VIP, and cloud profile sync on active user session
        const activeSession = userSessionRef.current;
        if (
          activeSession &&
          (activeSession.role === 'cavaleiro' || activeSession.role === 'tratador') &&
          activeSession.id !== 'guest'
        ) {
          const sessionEmail = activeSession.email?.trim().toLowerCase() || '';
          const matchedCloudUser = realUsers.find(
            (u) =>
              u.id === activeSession.id ||
              (sessionEmail !== '' && u.email?.trim().toLowerCase() === sessionEmail)
          );

          if (!matchedCloudUser || matchedCloudUser.accessStatus === 'bloqueado') {
            const guestSession: UserSession = {
              id: 'guest',
              name: 'Visitante',
              role: 'visitante',
              accessStatus: 'pendente',
            };
            setUserSession(guestSession);
            if (typeof window !== 'undefined') {
              localStorage.removeItem('equiflow_session');
            }
            setActiveTab('discover');
          } else if (Date.now() - lastProfileSaveAtRef.current > 4000) {
            const cloudIsVip = Boolean(matchedCloudUser.isVip);
            const sessionIsVip = Boolean(activeSession.isVip || activeSession.vipSubscription?.active);
            const syncedName = matchedCloudUser.name || activeSession.name;
            const syncedAvatar = matchedCloudUser.avatar ?? activeSession.avatar;
            const syncedBio = matchedCloudUser.bio ?? activeSession.bio;
            const syncedCompetencies = Array.isArray(matchedCloudUser.competencies)
              ? matchedCloudUser.competencies
              : activeSession.competencies;
            const syncedPhone = matchedCloudUser.phone ?? activeSession.phone;
            const syncedCity = matchedCloudUser.city || activeSession.city;
            const syncedRegion = matchedCloudUser.region || activeSession.region;
            const syncedPublished =
              matchedCloudUser.profilePublished ?? activeSession.profilePublished;
            const syncedDailyRate = matchedCloudUser.dailyRate ?? activeSession.dailyRate;
            const syncedRateUnit = matchedCloudUser.rateUnit ?? activeSession.rateUnit;
            const syncedExpYears = matchedCloudUser.experienceYears ?? activeSession.experienceYears;
            const syncedHeadline = matchedCloudUser.headline ?? activeSession.headline;

            const hasChanges =
              cloudIsVip !== sessionIsVip ||
              syncedName !== activeSession.name ||
              syncedAvatar !== activeSession.avatar ||
              syncedBio !== activeSession.bio ||
              syncedPhone !== activeSession.phone ||
              syncedCity !== activeSession.city ||
              syncedRegion !== activeSession.region ||
              syncedPublished !== activeSession.profilePublished ||
              syncedDailyRate !== activeSession.dailyRate ||
              syncedRateUnit !== activeSession.rateUnit ||
              syncedExpYears !== activeSession.experienceYears ||
              syncedHeadline !== activeSession.headline ||
              JSON.stringify(syncedCompetencies || []) !== JSON.stringify(activeSession.competencies || []);

            if (hasChanges) {
              const syncedSession: UserSession = {
                ...activeSession,
                name: syncedName,
                avatar: syncedAvatar,
                bio: syncedBio,
                competencies: syncedCompetencies,
                phone: syncedPhone,
                city: syncedCity,
                region: syncedRegion,
                profilePublished: syncedPublished,
                dailyRate: syncedDailyRate,
                rateUnit: syncedRateUnit,
                experienceYears: syncedExpYears,
                headline: syncedHeadline,
                isVip: cloudIsVip,
                vipSubscription: cloudIsVip
                  ? activeSession.vipSubscription || {
                      active: true,
                      planName: activeSession.role === 'cavaleiro' ? 'EquiFlow Team VIP (Ilimitado)' : 'Destaque VIP EquiFlow',
                      monthlyPrice: activeSession.role === 'cavaleiro' ? 29 : 25,
                      status: 'Ativa',
                      subscribedAt: new Date().toLocaleDateString('pt-PT'),
                      nextRenewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-PT'),
                      paymentMethod: 'Cartão / Multibanco',
                      invitesCount: 5,
                    }
                  : undefined,
              };
              setUserSession(syncedSession);
              if (typeof window !== 'undefined') {
                localStorage.setItem('equiflow_session', JSON.stringify(syncedSession));
              }
            }
          }
        }
      } else if (realUsers.length > 0) {
        setRegisteredUsers(realUsers);
      }

      const currentPending = pendingUserRef.current;
      if (currentPending && currentPending.accessStatus === 'pendente' && result.users.length > 0) {
        const emailNorm = currentPending.email?.trim().toLowerCase() || '';
        const refreshed = result.users.find(
          (u) =>
            u.id === currentPending.id ||
            (emailNorm !== '' && u.email?.trim().toLowerCase() === emailNorm)
        );
        if (
          refreshed?.accessStatus === 'aprovado' &&
          userSessionRef.current?.role === 'visitante' &&
          !showSuccessModalRef.current
        ) {
          const nextSession: UserSession = {
            id: refreshed.id,
            name: refreshed.name,
            role: refreshed.role === 'Cavaleiro' ? 'cavaleiro' : 'tratador',
            category:
              refreshed.role === 'Groom'
                ? 'Groom / Tratador'
                : refreshed.role === 'Ferrador'
                ? 'Ferrador'
                : refreshed.role === 'Veterinário'
                ? 'Veterinário / Fisioterapeuta'
                : undefined,
            email: refreshed.email,
            isVip: refreshed.isVip,
            accessStatus: 'aprovado',
          };
          setUserSession(nextSession);
          if (typeof window !== 'undefined') {
            localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
          }
          setActiveTab(nextSession.role === 'tratador' ? 'groom-jobs' : 'discover');
          setPendingUser(null);
        } else if (refreshed?.accessStatus === 'bloqueado') {
          setPendingUser(refreshed);
        }
      }

      return result;
    } catch (err) {
      console.warn('[EquiFlow App] Erro ao sincronizar registos na cloud:', err);
      return {
        ok: false,
        users: [],
        error: err instanceof Error ? err.message : 'Erro ao sincronizar',
      };
    } finally {
      setIsSyncingCloud(false);
    }
  }, []);

  useEffect(() => {
    const runStartupAndStripeSync = async () => {
      // 1. Detect return from Stripe Checkout (?payment=success or ?payment=cancelled) BEFORE cloud refresh!
      if (typeof window !== 'undefined' && window.location.search) {
        const searchParams = new URLSearchParams(window.location.search);
        if (searchParams.get('payment') === 'success') {
          const plan = searchParams.get('plan') || 'vip';
          const sessionId = searchParams.get('session_id') || '';

          if (plan === 'service_fee') {
            setBookings((prev) =>
              prev.map((b, idx) => (idx === 0 ? { ...b, status: 'Confirmado' } : b))
            );
            setActiveTab('bookings');
            showToast('✅ Taxa de serviço EquiFlow (3,50 €) paga via Stripe! A sua reserva está confirmada.');
          } else if (plan === 'transport_fee') {
            setActiveTab('transport');
            showToast('✅ Taxa de serviço de transporte (3,50 €) paga via Stripe! A sua vaga está confirmada.');
          } else {
            const activeSess = userSessionRef.current;
            const isTeamPlan = plan === 'team_vip' || activeSess?.role === 'cavaleiro';
            const planName = isTeamPlan ? 'EquiFlow Team VIP (Ilimitado)' : 'Destaque VIP EquiFlow';
            const price = isTeamPlan ? 29 : 25;

            // Verify payment directly with Stripe server & persist isVip=true into Upstash Redis FIRST
            if (sessionId) {
              try {
                await fetch('/api/payments/stripe', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'verify_session',
                    sessionId,
                    userId: activeSess?.id || '',
                    email: activeSess?.email || '',
                    plan,
                  }),
                });
              } catch (verifyErr) {
                console.warn('Stripe verify_session error:', verifyErr);
              }
            }

            setUserSession((prev) => {
              const nextSession: UserSession = {
                ...prev,
                isVip: true,
                vipSubscription: {
                  active: true,
                  planName,
                  monthlyPrice: price,
                  status: 'Ativa',
                  subscribedAt: new Date().toLocaleDateString('pt-PT'),
                  nextRenewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-PT'),
                  paymentMethod: 'Cartão / Multibanco',
                  invitesCount: isTeamPlan ? 10 : 5,
                },
              };
              localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
              userSessionRef.current = nextSession;
              return nextSession;
            });

            if (activeSess?.id && activeSess.id !== 'guest') {
              setRegisteredUsers((prev) =>
                prev.map((u) => (u.id === activeSess.id ? { ...u, isVip: true } : u))
              );
            }

            if (isTeamPlan) {
              setActiveTab('team');
            }
            showToast(`👑 Pagamento Stripe confirmado com sucesso! Subscrição ${planName} ativada.`);
          }

          const cleanUrl = window.location.origin + window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);
        } else if (searchParams.get('payment') === 'cancelled') {
          showToast('Processo de pagamento Stripe cancelado.');
          const cleanUrl = window.location.origin + window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      }

      // 2. Now safely flush pending queue & sync cloud (Upstash Redis already has isVip: true!)
      await flushPendingSyncQueue();
      await refreshCloudUsers();
    };

    runStartupAndStripeSync();

    let lastSync = Date.now();
    const handleFocus = () => {
      if (Date.now() - lastSync > 60000) {
        lastSync = Date.now();
        refreshCloudUsers();
      }
    };
    const handleOnline = async () => {
      await flushPendingSyncQueue();
      await refreshCloudUsers();
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [refreshCloudUsers]);
  const [customProfessionals, setCustomProfessionals] = useState<Professional[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_professionals');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed.filter((p: Professional) => p && !/^pro-\d{1,2}$/.test(String(p.id)));
          }
        } catch {}
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_professionals', JSON.stringify(customProfessionals));
    }
  }, [customProfessionals]);

  // Build catalog strictly from approved, opt-in published cloud users (never resurrect deleted/local-only ghost profiles)
  const professionals = useMemo<Professional[]>(() => {
    const byId = new Map<string, Professional>();
    for (const u of registeredUsers) {
      const pro = registeredUserToProfessional(u);
      if (pro) {
        byId.set(pro.id, pro);
      }
    }
    for (const p of customProfessionals) {
      const existing = byId.get(p.id);
      if (existing) {
        byId.set(p.id, { ...existing, ...p });
      }
    }
    return Array.from(byId.values());
  }, [registeredUsers, customProfessionals]);

  const setProfessionals = (updater: React.SetStateAction<Professional[]>) => {
    setCustomProfessionals((prev) => {
      const base = prev.length > 0 ? prev : professionals;
      return typeof updater === 'function' ? updater(base) : updater;
    });
  };

  const [competitions, setCompetitions] = useState<Competition[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_competitions_v2');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed.filter((c: Competition) => !isRaideCompetition(c));
          }
        } catch {}
      }
    }
    return COMPETITIONS.filter((c) => !isRaideCompetition(c));
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_competitions_v2', JSON.stringify(competitions));
    }
  }, [competitions]);

  // Sync competitions from Upstash Redis cloud on load and when opening Concursos / Admin
  useEffect(() => {
    let active = true;
    fetchCompetitionsFromCloud().then((res) => {
      if (!active || !res.ok) return;
      if (res.initialized) {
        const cleaned = res.competitions.filter((c) => !isRaideCompetition(c));
        setCompetitions(cleaned);
      }
    });
    return () => {
      active = false;
    };
  }, [activeTab === 'requests' || activeTab === 'admin']);
  const [requests, setRequests] = useState<OpenRequest[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_requests');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_requests', JSON.stringify(requests));
    }
  }, [requests]);

  const [bookings, setBookings] = useState<Booking[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_bookings');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_bookings', JSON.stringify(bookings));
    }
  }, [bookings]);

  // EquiFlow Team State
  const [horses, setHorses] = useState<Horse[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_horses');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_horses', JSON.stringify(horses));
    }
  }, [horses]);

  const [dailyLogs, setDailyLogs] = useState<DailyLogEntry[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_daily_logs');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_daily_logs', JSON.stringify(dailyLogs));
    }
  }, [dailyLogs]);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_team_members');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_team_members', JSON.stringify(teamMembers));
    }
  }, [teamMembers]);

  const [competitionEvents, setCompetitionEvents] = useState<CompetitionHubEvent[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_competition_events');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_competition_events', JSON.stringify(competitionEvents));
    }
  }, [competitionEvents]);

  // EquiFlow Social & Community Reviews State (Zero fake posts/reviews)
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_social_posts');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_social_posts', JSON.stringify(socialPosts));
    }
  }, [socialPosts]);

  const [socialReels, setSocialReels] = useState<SocialReel[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_social_reels');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_social_reels', JSON.stringify(socialReels));
    }
  }, [socialReels]);

  const [communityReviews, setCommunityReviews] = useState<CommunityReview[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_community_reviews');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_community_reviews', JSON.stringify(communityReviews));
    }
  }, [communityReviews]);

  // EquiFlow Work State (Emprego & Estágios — zero fake offers)
  const [jobOffers, setJobOffers] = useState<JobOffer[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_job_offers');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_job_offers', JSON.stringify(jobOffers));
    }
  }, [jobOffers]);

  // EquiFlow Transport State (Partilha de Vagas em Camiões & Logística — zero fake drivers)
  const [transportRides, setTransportRides] = useState<TransportRide[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_transport_rides');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_transport_rides', JSON.stringify(transportRides));
    }
  }, [transportRides]);

  const [transportRequests, setTransportRequests] = useState<TransportRequest[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_transport_requests');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_transport_requests', JSON.stringify(transportRequests));
    }
  }, [transportRequests]);

  // Sub-Navigation State for Team, Social, Work & Transport
  const [teamSubTab, setTeamSubTab] = useState<TeamSubTab>('weekly');
  const [socialSubTab, setSocialSubTab] = useState<SocialSubTab>('feed');
  const [workSubTab, setWorkSubTab] = useState<WorkSubTab>('all');
  const [transportSubTab, setTransportSubTab] = useState<TransportSubTab>('rides');
  const [showWorkCreateModal, setShowWorkCreateModal] = useState(false);

  // Native Mobile Initialization (Capacitor)
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#173326' }).catch(() => {});
      SplashScreen.hide().catch(() => {});
    }
  }, []);

  // Coach Equestre, Veterinário/Fisioterapeuta & Ferrador access scope: Divulgar/Clínica/Ferração (pro-area), Procurar Pessoas (discover/bookings/requests), Work & Social
  useEffect(() => {
    if (
      (userSession.category === 'Coach Equestre' ||
        userSession.category === 'Veterinário / Fisioterapeuta' ||
        userSession.category === 'Ferrador') &&
      (activeTab === 'team' || activeTab === 'transport' || activeTab === 'groom-jobs')
    ) {
      setActiveTab('pro-area');
    }
  }, [userSession.category, activeTab]);

  // Discover filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ServiceCategory>('Todas');
  const [selectedRegion, setSelectedRegion] = useState<'Todas' | Region>('Todas');
  const [selectedLanguageFilter, setSelectedLanguageFilter] = useState<string>('Todos');
  const [onlyAvailableNow, setOnlyAvailableNow] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyEmergency, setOnlyEmergency] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  // Compare & Modal
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [modalState, setModalState] = useState<{
    pro: Professional;
    mode: 'profile' | 'book';
  } | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showVipModal, setShowVipModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);
  const [cookieNoticeDismissed, setCookieNoticeDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('equiflow_cookie_notice_ack') === '1';
    } catch {
      return false;
    }
  });

  // Cloud Store Hydration & Auto-Sync for ALL shared app collections (Upstash Redis)
  const cloudStoreReadyRef = useRef<boolean>(false);
  const lastCloudSnapshotsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    fetchAllStoreBucketsFromCloud().then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        if (Array.isArray(res.data.transportRides)) {
          lastCloudSnapshotsRef.current.transportRides = JSON.stringify(res.data.transportRides);
          setTransportRides(res.data.transportRides as TransportRide[]);
        }
        if (Array.isArray(res.data.transportRequests)) {
          lastCloudSnapshotsRef.current.transportRequests = JSON.stringify(res.data.transportRequests);
          setTransportRequests(res.data.transportRequests as TransportRequest[]);
        }
        if (Array.isArray(res.data.jobOffers)) {
          lastCloudSnapshotsRef.current.jobOffers = JSON.stringify(res.data.jobOffers);
          setJobOffers(res.data.jobOffers as JobOffer[]);
        }
        if (Array.isArray(res.data.requests)) {
          lastCloudSnapshotsRef.current.requests = JSON.stringify(res.data.requests);
          setRequests(res.data.requests as OpenRequest[]);
        }
        if (Array.isArray(res.data.bookings)) {
          lastCloudSnapshotsRef.current.bookings = JSON.stringify(res.data.bookings);
          setBookings(res.data.bookings as Booking[]);
        }
        if (Array.isArray(res.data.socialPosts)) {
          lastCloudSnapshotsRef.current.socialPosts = JSON.stringify(res.data.socialPosts);
          setSocialPosts(res.data.socialPosts as SocialPost[]);
        }
        if (Array.isArray(res.data.socialReels)) {
          lastCloudSnapshotsRef.current.socialReels = JSON.stringify(res.data.socialReels);
          setSocialReels(res.data.socialReels as SocialReel[]);
        }
        if (Array.isArray(res.data.communityReviews)) {
          lastCloudSnapshotsRef.current.communityReviews = JSON.stringify(res.data.communityReviews);
          setCommunityReviews(res.data.communityReviews as CommunityReview[]);
        }
      }
      cloudStoreReadyRef.current = true;
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-persist any change in shared collections to Upstash Redis (only when actually changed)
  useEffect(() => {
    if (!cloudStoreReadyRef.current) return;
    const buckets: Array<[Parameters<typeof saveStoreBucketToCloud>[0], unknown[]]> = [
      ['transportRides', transportRides],
      ['transportRequests', transportRequests],
      ['jobOffers', jobOffers],
      ['requests', requests],
      ['bookings', bookings],
      ['socialPosts', socialPosts],
      ['socialReels', socialReels],
      ['communityReviews', communityReviews],
    ];
    const timer = window.setTimeout(() => {
      for (const [bucket, items] of buckets) {
        const serialized = JSON.stringify(items);
        if (lastCloudSnapshotsRef.current[bucket] !== serialized) {
          void saveStoreBucketToCloud(bucket, items).then((res) => {
            if (res.ok) {
              lastCloudSnapshotsRef.current[bucket] = serialized;
            } else {
              window.setTimeout(() => {
                void saveStoreBucketToCloud(bucket, items).then((retryRes) => {
                  if (retryRes.ok) {
                    lastCloudSnapshotsRef.current[bucket] = serialized;
                  }
                });
              }, 2000);
            }
          });
        }
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    transportRides,
    transportRequests,
    jobOffers,
    requests,
    bookings,
    socialPosts,
    socialReels,
    communityReviews,
  ]);

  // Private per-team Stock items (synced in Upstash Redis inside each team's isolated workspace)
  const [teamStockItems, setTeamStockItems] = useState<StockItem[]>([]);

  // Live Team Notifications Engine (Cavaleiro -> Tratadores)
  const [teamNotifications, setTeamNotifications] = useState<TeamNotification[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_team_notifications');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_team_notifications', JSON.stringify(teamNotifications));
    }
  }, [teamNotifications]);

  // Per-Cavaleiro Isolated Team Code & Cloud Sync
  const [activeTeamCode, setActiveTeamCode] = useState<string>('');
  const [activeTeamOwnerName, setActiveTeamOwnerName] = useState<string>('');
  const teamSyncedReadyRef = useRef<boolean>(false);
  const lastLocalTeamMutationAtRef = useRef<number>(0);
  const seenTeamNotifIdsRef = useRef<Set<string>>(new Set());

  const notifyUserIfNewTeamUpdates = useCallback(
    (incomingNotifs: TeamNotification[]) => {
      if (!Array.isArray(incomingNotifs) || incomingNotifs.length === 0) return;
      const myTargetRole = userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro';
      const freshForMe = incomingNotifs.filter(
        (n) =>
          !n.isRead &&
          n.targetRole === myTargetRole &&
          !seenTeamNotifIdsRef.current.has(n.id)
      );
      incomingNotifs.forEach((n) => seenTeamNotifIdsRef.current.add(n.id));
      if (freshForMe.length === 0) return;

      const latest = freshForMe[0];
      showToast(`🔔 ${latest.authorName} (${latest.authorRole}): ${latest.title}`);

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(`EquiFlow Team • ${latest.title}`, {
            body: `${latest.authorName}: ${latest.message}`,
            icon: '/icons/icon-192x192.png',
          });
        } catch {
          // ignore notification API errors on restricted browsers
        }
      }
    },
    [userSession.role]
  );

  // Request browser/app notification permission gently when entering EquiFlow Team
  useEffect(() => {
    if (
      activeTab === 'team' &&
      userSession.role !== 'visitante' &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      window.Notification.requestPermission().catch(() => {});
    }
  }, [activeTab, userSession.role]);

  // Load isolated team workspace whenever logged-in user or joined code changes
  const lastSavedTeamSnapshotRef = useRef<string>('');

  useEffect(() => {
    let cancelled = false;
    teamSyncedReadyRef.current = false;

    const loadTeam = async () => {
      if (userSession.role === 'visitante') {
        setActiveTeamCode('');
        setActiveTeamOwnerName('');
        return;
      }

      // 1. If ANY user (Cavaleiro OR Tratador) joined a team via code, load that shared team
      const urlCode =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('code')?.trim().toUpperCase() || ''
          : '';
      const codeToJoin = (userSession.teamCodeJoined || urlCode || '').trim().toUpperCase();

      if (codeToJoin) {
        const res = await joinTeamByCode(codeToJoin);
        if (cancelled) return;
        if (res.ok && res.team && res.workspace) {
          const nextWorkspace = {
            horses: res.workspace.horses || [],
            dailyLogs: res.workspace.dailyLogs || [],
            teamMembers: res.workspace.teamMembers || [],
            competitionEvents: res.workspace.competitionEvents || [],
            teamNotifications: res.workspace.teamNotifications || [],
            stockItems: res.workspace.stockItems || [],
          };
          lastSavedTeamSnapshotRef.current = JSON.stringify(nextWorkspace);
          setActiveTeamCode(res.team.code);
          setActiveTeamOwnerName(res.team.ownerName);
          setHorses(nextWorkspace.horses);
          setDailyLogs(nextWorkspace.dailyLogs);
          setTeamMembers(nextWorkspace.teamMembers);
          setCompetitionEvents(nextWorkspace.competitionEvents);
          setTeamNotifications(nextWorkspace.teamNotifications);
          setTeamStockItems(nextWorkspace.stockItems);
          teamSyncedReadyRef.current = true;
          if (!userSession.teamCodeJoined && urlCode) {
            const updatedSession: UserSession = { ...userSession, teamCodeJoined: res.team.code };
            setUserSession(updatedSession);
            localStorage.setItem('equiflow_session', JSON.stringify(updatedSession));
          }
          return;
        }
      }

      // 2. Otherwise, ANY VIP user (Cavaleiro OR Tratador) or Admin gets their own unique personal code & isolated workspace
      const hasOwnVip =
        userSession.role === 'admin' ||
        userSession.isVip === true ||
        userSession.vipSubscription?.active === true;

      if (hasOwnVip) {
        const fallbackCode = buildLocalFallbackTeamCode(
          userSession.email || userSession.id,
          userSession.name
        );
        const res = await fetchOrCreateRiderTeam(
          userSession.id,
          userSession.email,
          userSession.name
        );
        if (cancelled) return;
        if (res.ok && res.team && res.workspace) {
          const nextWorkspace = {
            horses: res.workspace.horses || [],
            dailyLogs: res.workspace.dailyLogs || [],
            teamMembers: res.workspace.teamMembers || [],
            competitionEvents: res.workspace.competitionEvents || [],
            teamNotifications: res.workspace.teamNotifications || [],
            stockItems: res.workspace.stockItems || [],
          };
          lastSavedTeamSnapshotRef.current = JSON.stringify(nextWorkspace);
          setActiveTeamCode(res.team.code);
          setActiveTeamOwnerName(res.team.ownerName || userSession.name);
          setHorses(nextWorkspace.horses);
          setDailyLogs(nextWorkspace.dailyLogs);
          setTeamMembers(nextWorkspace.teamMembers);
          setCompetitionEvents(nextWorkspace.competitionEvents);
          setTeamNotifications(nextWorkspace.teamNotifications);
          setTeamStockItems(nextWorkspace.stockItems);
          teamSyncedReadyRef.current = true;
        } else {
          setActiveTeamCode(fallbackCode);
          setActiveTeamOwnerName(userSession.name);
          setHorses([]);
          setDailyLogs([]);
          setTeamMembers([]);
          setCompetitionEvents([]);
          setTeamNotifications([]);
          setTeamStockItems([]);
        }
        return;
      }

      // 3. Non-VIP user without a joined code yet
      setActiveTeamCode('');
      setActiveTeamOwnerName('');
      setHorses([]);
      setDailyLogs([]);
      setTeamMembers([]);
      setCompetitionEvents([]);
      setTeamNotifications([]);
      setTeamStockItems([]);
    };

    void loadTeam();
    return () => {
      cancelled = true;
    };
  }, [
    userSession.id,
    userSession.email,
    userSession.role,
    userSession.isVip,
    userSession.vipSubscription?.active,
    userSession.teamCodeJoined,
  ]);

  // Persist isolated team workspace changes to Upstash Redis (debounced 400ms, only when actually changed)
  useEffect(() => {
    if (!teamSyncedReadyRef.current || !activeTeamCode || userSession.role === 'visitante') return;
    const payload = {
      horses,
      dailyLogs,
      teamMembers,
      competitionEvents,
      teamNotifications,
      stockItems: teamStockItems,
    };
    const serialized = JSON.stringify(payload);
    if (lastSavedTeamSnapshotRef.current === serialized) return;
    const timer = window.setTimeout(() => {
      void saveTeamWorkspaceToCloud(
        {
          code: activeTeamCode,
          ownerId: userSession.teamCodeJoined ? undefined : userSession.id,
          ownerEmail: userSession.teamCodeJoined ? undefined : userSession.email,
        },
        payload
      ).then((res) => {
        if (res.ok) {
          lastSavedTeamSnapshotRef.current = serialized;
        }
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    horses,
    dailyLogs,
    teamMembers,
    competitionEvents,
    teamNotifications,
    teamStockItems,
    activeTeamCode,
    userSession.id,
    userSession.email,
    userSession.role,
  ]);

  // Periodic live sync for any logged-in user with an active team (notifies Cavaleiro <-> Tratador anywhere in the app)
  useEffect(() => {
    if (!activeTeamCode || userSession.role === 'visitante') return;
    const interval = window.setInterval(async () => {
      // Never overwrite a local write that just happened in the last 4 seconds
      if (Date.now() - lastLocalTeamMutationAtRef.current < 4000) return;
      const res = await joinTeamByCode(activeTeamCode);
      if (Date.now() - lastLocalTeamMutationAtRef.current < 4000) return;
      if (res.ok && res.workspace) {
        const nextWorkspace = {
          horses: res.workspace.horses || [],
          dailyLogs: res.workspace.dailyLogs || [],
          teamMembers: res.workspace.teamMembers || [],
          competitionEvents: res.workspace.competitionEvents || [],
          teamNotifications: res.workspace.teamNotifications || [],
          stockItems: res.workspace.stockItems || [],
        };
        const serialized = JSON.stringify(nextWorkspace);
        if (serialized === lastSavedTeamSnapshotRef.current) return;
        lastSavedTeamSnapshotRef.current = serialized;
        setHorses(nextWorkspace.horses);
        setDailyLogs(nextWorkspace.dailyLogs);
        setTeamMembers(nextWorkspace.teamMembers);
        setCompetitionEvents(nextWorkspace.competitionEvents);
        setTeamNotifications(nextWorkspace.teamNotifications);
        setTeamStockItems(nextWorkspace.stockItems);
        notifyUserIfNewTeamUpdates(nextWorkspace.teamNotifications);
      }
    }, 20000);
    return () => window.clearInterval(interval);
  }, [activeTeamCode, userSession.role, notifyUserIfNewTeamUpdates]);

  const handleRotateTeamCode = async () => {
    const res = await rotateRiderTeamCode(userSession.id, userSession.email, userSession.name);
    if (res.ok && res.team) {
      setActiveTeamCode(res.team.code);
      showToast(`Novo código único gerado: ${res.team.code} (o código anterior foi desativado).`);
    } else {
      showToast(`Não foi possível gerar novo código: ${res.error || 'tenta novamente.'}`);
    }
  };

  const handleJoinTeamWithCode = async (
    code: string
  ): Promise<{ ok: boolean; ownerName?: string; error?: string }> => {
    const res = await joinTeamByCode(code);
    if (!res.ok || !res.team || !res.workspace) {
      return { ok: false, error: res.error || 'Código inválido ou não encontrado.' };
    }
    const nextWorkspace = {
      horses: res.workspace.horses || [],
      dailyLogs: res.workspace.dailyLogs || [],
      teamMembers: res.workspace.teamMembers || [],
      competitionEvents: res.workspace.competitionEvents || [],
      teamNotifications: res.workspace.teamNotifications || [],
      stockItems: res.workspace.stockItems || [],
    };
    teamSyncedReadyRef.current = false;
    lastSavedTeamSnapshotRef.current = JSON.stringify(nextWorkspace);
    setActiveTeamCode(res.team.code);
    setActiveTeamOwnerName(res.team.ownerName);
    setHorses(nextWorkspace.horses);
    setDailyLogs(nextWorkspace.dailyLogs);
    setTeamMembers(nextWorkspace.teamMembers);
    setCompetitionEvents(nextWorkspace.competitionEvents);
    setTeamNotifications(nextWorkspace.teamNotifications);
    setTeamStockItems(nextWorkspace.stockItems);
    const nextSession: UserSession = {
      ...userSession,
      teamCodeJoined: res.team.code,
    };
    setUserSession(nextSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
    }
    teamSyncedReadyRef.current = true;
    showToast(`Associado à equipa privada de ${res.team.ownerName}!`);
    return { ok: true, ownerName: res.team.ownerName };
  };
  const [vipDefaultTarget, setVipDefaultTarget] = useState<'professional' | 'job_offer'>('professional');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleAddTeamNotification = (notif: TeamNotification) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextNotifs = [notif, ...teamNotifications];
    setTeamNotifications(nextNotifs);
    void persistTeamWorkspaceImmediately({ teamNotifications: nextNotifs });
    showToast(`🔔 Notificação de Maneio enviada para o Tratador (${notif.targetMemberName || 'Equipa'})!`);
  };

  const handleMarkNotificationRead = (notifId: string) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextNotifs = teamNotifications.map((n) => (n.id === notifId ? { ...n, isRead: true } : n));
    setTeamNotifications(nextNotifs);
    void persistTeamWorkspaceImmediately({ teamNotifications: nextNotifs });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered + Matched Professionals
  const filteredProfessionals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = professionals
      .filter((pro) => {
        if (onlyEmergency && !(pro.category === 'Veterinário / Fisioterapeuta' || pro.emergencyReady)) return false;
        if (selectedCategory !== 'Todas' && pro.category !== selectedCategory) return false;
        if (selectedRegion !== 'Todas' && pro.region !== selectedRegion) return false;
        if (onlyAvailableNow && !pro.availableNow) return false;
        if (onlyVerified && !(pro.verifiedIdentity && pro.verifiedExperience)) return false;
        if (selectedLanguageFilter !== 'Todos') {
          if (!pro.languages) return false;
          const matchLang = pro.languages.some(
            (l) => l.toLowerCase().includes(selectedLanguageFilter.toLowerCase()) ||
                   (selectedLanguageFilter === 'pt' && (l.toLowerCase().includes('port') || l === 'pt')) ||
                   (selectedLanguageFilter === 'es' && (l.toLowerCase().includes('espa') || l === 'es')) ||
                   (selectedLanguageFilter === 'en' && (l.toLowerCase().includes('ing') || l === 'en' || l.toLowerCase().includes('engl')))
          );
          if (!matchLang) return false;
        }

        if (q) {
          const tokens = q.split(/\s+/).filter((t) => t.length > 2);
          const haystack = [
            pro.name,
            pro.category,
            pro.headline,
            pro.region,
            pro.city,
            pro.bio,
            ...pro.specialties,
            ...pro.disciplines,
          ]
            .join(' ')
            .toLowerCase();
          // Match if at least one meaningful token matches
          if (tokens.length > 0 && !tokens.some((t) => haystack.includes(t))) {
            return false;
          }
        }
        return true;
      })
      .map((pro) => ({
        pro,
        matchScore: computeMatchScore(pro, searchQuery),
      }));

    list.sort((a, b) => {
      // VIP professionals always come first (giving them the promised top visibility)
      if (a.pro.isVip && !b.pro.isVip) return -1;
      if (!a.pro.isVip && b.pro.isVip) return 1;

      if (searchQuery.trim()) {
        return (b.matchScore ?? 0) - (a.matchScore ?? 0);
      }
      return 0;
    });

    return list;
  }, [professionals, searchQuery, selectedCategory, selectedRegion, selectedLanguageFilter, onlyAvailableNow, onlyVerified, onlyEmergency]);

  const comparedProfessionals = useMemo(
    () => professionals.filter((p) => compareIds.includes(p.id)),
    [professionals, compareIds]
  );

  const currentPro = useMemo<Professional | null>(() => {
    if (userSession.role === 'tratador' || userSession.role === 'admin') {
      const emailNorm = (userSession.email || '').trim().toLowerCase();
      const matchedReg = registeredUsers.find(
        (u) =>
          u.id === userSession.id ||
          (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm)
      );
      const isAvailable = Boolean(
        userSession.profilePublished ?? matchedReg?.profilePublished ?? false
      );

      const match = professionals.find(
        (p) =>
          p.id === userSession.id ||
          (emailNorm !== '' && p.email?.toLowerCase() === emailNorm) ||
          p.name.toLowerCase() === userSession.name.toLowerCase()
      );
      if (match) {
        return {
          ...match,
          availableNow: isAvailable,
          acceptingNewClients: isAvailable,
        };
      }

      if (userSession.role === 'tratador') {
        const fallback: Professional = {
          id: userSession.id,
          name: userSession.name || matchedReg?.name || 'Profissional',
          email: userSession.email || matchedReg?.email,
          phone: userSession.phone || matchedReg?.phone || '',
          category: (userSession.category as ServiceCategory) || 'Groom / Tratador',
          headline:
            userSession.headline ||
            matchedReg?.headline ||
            matchedReg?.subTitle ||
            'Profissional EquiFlow',
          region: (userSession.region || matchedReg?.region || 'Lisboa & Tejo') as Region,
          city: userSession.city || matchedReg?.city || 'Lisboa',
          coordinates: { x: 38.7, y: -9.1 },
          avatar:
            userSession.avatar ||
            matchedReg?.avatar ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          dailyRate: userSession.dailyRate ?? matchedReg?.dailyRate ?? 40,
          rateUnit: userSession.rateUnit ?? matchedReg?.rateUnit ?? 'cavalo',
          experienceYears: userSession.experienceYears ?? matchedReg?.experienceYears ?? 3,
          verifiedIdentity: Boolean(matchedReg?.identityVerified ?? true),
          verifiedExperience: Boolean(matchedReg?.experienceVerified ?? true),
          acceptingNewClients: isAvailable,
          availableNow: isAvailable,
          rating: 5.0,
          reviewCount: 0,
          completedJobs: 0,
          responseTime: '< 1 hora',
          disciplines: ['Saltos de Obstáculos', 'Ensino'],
          specialties:
            (userSession.competencies && userSession.competencies.length > 0
              ? userSession.competencies
              : matchedReg?.competencies && matchedReg.competencies.length > 0
              ? matchedReg.competencies
              : ['Maneio Geral', 'Preparação de Concurso']),
          bio:
            userSession.bio ||
            matchedReg?.bio ||
            'Perfil profissional criado na EquiFlow.',
          languages: ['Português'],
          availabilityDays: [
            { day: 'seg', label: 'Seg', available: true },
            { day: 'ter', label: 'Ter', available: true },
            { day: 'qua', label: 'Qua', available: true },
            { day: 'qui', label: 'Qui', available: true },
            { day: 'sex', label: 'Sex', available: true },
            { day: 'sab', label: 'Sáb', available: true },
            { day: 'dom', label: 'Dom', available: false },
          ],
          reviews: [],
        };
        return fallback;
      }
    }
    return null;
  }, [userSession, professionals, registeredUsers]);

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) {
        showToast('Podes comparar até 3 profissionais em simultâneo.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleCreateBooking = (newBooking: Booking) => {
    setBookings((prev) => [newBooking, ...prev]);
    setModalState(null);
    setActiveTab('bookings');
    showToast(`Pedido de reserva enviado para ${newBooking.professionalName}!`);
  };

  const handleSendMessage = (bookingId: string, text: string) => {
    const time = new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    setBookings((prev) =>
      prev.map((bk) =>
        bk.id === bookingId
          ? {
              ...bk,
              messages: [
                ...bk.messages,
                { id: `msg-${Date.now()}`, sender: 'user', text, time },
              ],
            }
          : bk
      )
    );
  };

  const handleUpdateBookingStatus = (bookingId: string, status: BookingStatus) => {
    setBookings((prev) =>
      prev.map((bk) => (bk.id === bookingId ? { ...bk, status } : bk))
    );
    showToast(`Estado da reserva atualizado para: ${status}`);
  };

  const handlePublishRequest = (req: OpenRequest) => {
    setRequests((prev) => [req, ...prev]);
    showToast('Pedido publicado! Os profissionais na zona serão notificados.');
  };

  // Groom applies to a request
  const handleApplyToRequest = (
    requestId: string,
    proposal: { rateProposed: string; message: string }
  ) => {
    const currentPro = professionals[0];
    const newProposal = {
      id: `prop-${Date.now()}`,
      professionalId: currentPro.id,
      professionalName: currentPro.name,
      professionalAvatar: currentPro.avatar,
      rateProposed: proposal.rateProposed,
      message: proposal.message,
      createdAt: 'Agora mesmo',
    };

    setRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? {
              ...req,
              responsesCount: req.responsesCount + 1,
              proposals: [...(req.proposals || []), newProposal],
            }
          : req
      )
    );
    showToast(`Candidatura enviada para o pedido! O cavaleiro recebeu a tua proposta.`);
  };

  // Admin Competition Handlers (persisted in Upstash Redis cloud so every user sees changes immediately)
  const handleCreateCompetition = (newComp: Competition) => {
    setCompetitions((prev) => {
      const next = [newComp, ...prev.filter((c) => c.id !== newComp.id)];
      void saveCompetitionsToCloud(next);
      return next;
    });
    showToast(`Concurso "${newComp.name}" publicado na cloud e visível na app!`);
  };

  const handleUpdateCompetition = (id: string, updates: Partial<Competition>) => {
    setCompetitions((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
      void saveCompetitionsToCloud(next);
      return next;
    });
    showToast('Concurso atualizado na cloud com sucesso.');
  };

  const handleDeleteCompetition = (id: string) => {
    setCompetitions((prev) => {
      const next = prev.filter((c) => c.id !== id);
      void saveCompetitionsToCloud(next);
      return next;
    });
    showToast('Concurso eliminado permanentemente da app!');
  };

  // Admin Verification Toggle
  const handleToggleVerification = (proId: string, type: 'identity' | 'experience') => {
    setProfessionals((prev) =>
      prev.map((p) => {
        if (p.id !== proId) return p;
        if (type === 'identity') {
          const next = !p.verifiedIdentity;
          showToast(`Selo de Identidade ${next ? 'concedido a' : 'removido de'} ${p.name}.`);
          return { ...p, verifiedIdentity: next };
        } else {
          const next = !p.verifiedExperience;
          showToast(`Selo de Experiência ${next ? 'concedido a' : 'removido de'} ${p.name}.`);
          return { ...p, verifiedExperience: next };
        }
      })
    );
  };

  const handleEmergencyClick = () => {
    setActiveTab('discover');
    setSelectedCategory('Veterinário / Fisioterapeuta');
    setSelectedRegion('Todas');
    setSearchQuery('');
    setOnlyEmergency(true);
    showToast('🚨 Apoio de Urgência 24h ativado: veterinários disponíveis a qualquer momento.');
  };

  const handleToggleProAvailability = async (proId: string) => {
    lastProfileSaveAtRef.current = Date.now();
    const emailNorm = (userSession.email || '').trim().toLowerCase();
    const matchedReg = registeredUsers.find(
      (u) =>
        u.id === proId ||
        u.id === userSession.id ||
        (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm)
    );
    const currentAvailable = Boolean(
      userSession.profilePublished ?? matchedReg?.profilePublished ?? false
    );
    const nextAvailable = !currentAvailable;

    const nextSession: UserSession = {
      ...userSession,
      profilePublished: nextAvailable,
    };
    setUserSession(nextSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
    }

    setRegisteredUsers((prev) =>
      prev.map((u) => {
        const match =
          u.id === proId ||
          u.id === userSession.id ||
          (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm);
        return match ? { ...u, profilePublished: nextAvailable } : u;
      })
    );

    setProfessionals((prev) =>
      prev.map((p) =>
        p.id === proId || p.id === userSession.id
          ? { ...p, availableNow: nextAvailable, acceptingNewClients: nextAvailable }
          : p
      )
    );

    const res = await updateSelfProfileInCloud(userSession.id, userSession.email, {
      profilePublished: nextAvailable,
    });
    if (res.ok) {
      showToast(
        nextAvailable
          ? 'Disponível agora! O teu perfil está ativo e visível na app.'
          : 'Marcado como Indisponível (perfil pausado e oculto do catálogo).'
      );
    } else {
      showToast(
        nextAvailable
          ? 'Disponível localmente (a sincronizar com a cloud...).'
          : 'Indisponível localmente (a sincronizar com a cloud...).'
      );
    }
  };

  const handleUpdateProProfile = async (proId: string, updates: ProfessionalProfileUpdate) => {
    lastProfileSaveAtRef.current = Date.now();
    const emailNorm = (userSession.email || '').trim().toLowerCase();
    setProfessionals((prev) =>
      prev.map((p) =>
        p.id === proId
          ? {
              ...p,
              ...updates,
              specialties: updates.specialties ?? p.specialties,
            }
          : p
      )
    );
    setBookings((prev) =>
      prev.map((bk) =>
        bk.professionalId === proId
          ? {
              ...bk,
              professionalName: updates.name,
              professionalAvatar: updates.avatar,
              professionalCategory: updates.category,
            }
          : bk
      )
    );
    // Sync to active session + registeredUsers + cloud registration
    const nextSession: UserSession = {
      ...userSession,
      name: updates.name,
      avatar: updates.avatar,
      bio: updates.bio,
      competencies: updates.specialties ?? userSession.competencies,
      city: updates.city,
      region: updates.region,
      dailyRate: updates.dailyRate,
      rateUnit: updates.rateUnit,
      experienceYears: updates.experienceYears,
    };
    setUserSession(nextSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
    }
    setRegisteredUsers((prev) =>
      prev.map((u) => {
        const match =
          u.id === userSession.id ||
          (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm);
        return match
          ? {
              ...u,
              name: updates.name,
              avatar: updates.avatar,
              bio: updates.bio,
              competencies: updates.specialties ?? u.competencies,
              city: updates.city,
              region: updates.region,
              dailyRate: updates.dailyRate,
              rateUnit: updates.rateUnit,
              experienceYears: updates.experienceYears,
            }
          : u;
      })
    );
    const res = await updateSelfProfileInCloud(userSession.id, userSession.email, {
      name: updates.name,
      avatar: updates.avatar,
      bio: updates.bio,
      competencies: updates.specialties,
      city: updates.city,
      region: updates.region,
      dailyRate: updates.dailyRate,
      rateUnit: updates.rateUnit,
      experienceYears: updates.experienceYears,
    });
    if (res.ok) {
      showToast('Perfil profissional guardado na base de dados!');
    } else {
      showToast(`Erro ao sincronizar na cloud (${res.error || 'tenta novamente'}). Guardado localmente.`);
    }
  };

  const handleSaveUserProfile = async (updates: UserProfileUpdates) => {
    lastProfileSaveAtRef.current = Date.now();
    const emailNorm = (userSession.email || '').trim().toLowerCase();
    const nextSession: UserSession = {
      ...userSession,
      name: updates.name,
      avatar: updates.avatar,
      bio: updates.bio,
      competencies: updates.competencies,
      phone: updates.phone,
      city: updates.city,
      region: updates.region,
      ...(updates.profilePublished !== undefined ? { profilePublished: updates.profilePublished } : {}),
      ...(updates.dailyRate !== undefined ? { dailyRate: updates.dailyRate } : {}),
      ...(updates.rateUnit !== undefined ? { rateUnit: updates.rateUnit } : {}),
      ...(updates.experienceYears !== undefined ? { experienceYears: updates.experienceYears } : {}),
      ...(updates.headline !== undefined ? { headline: updates.headline } : {}),
    };
    setUserSession(nextSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
    }

    setRegisteredUsers((prev) =>
      prev.map((u) => {
        const match =
          u.id === userSession.id ||
          (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm);
        return match
          ? {
              ...u,
              name: updates.name,
              avatar: updates.avatar,
              bio: updates.bio,
              competencies: updates.competencies,
              phone: updates.phone || u.phone,
              city: updates.city || u.city,
              region: updates.region || u.region,
              ...(updates.profilePublished !== undefined ? { profilePublished: updates.profilePublished } : {}),
              ...(updates.dailyRate !== undefined ? { dailyRate: updates.dailyRate } : {}),
              ...(updates.rateUnit !== undefined ? { rateUnit: updates.rateUnit } : {}),
              ...(updates.experienceYears !== undefined ? { experienceYears: updates.experienceYears } : {}),
              ...(updates.headline !== undefined ? { headline: updates.headline } : {}),
            }
          : u;
      })
    );

    setProfessionals((prev) => {
      if (updates.profilePublished === false) {
        return prev.filter(
          (p) =>
            p.id !== userSession.id &&
            !(emailNorm !== '' && (p.email || '').trim().toLowerCase() === emailNorm)
        );
      }
      return prev.map((p) => {
        const match =
          p.id === userSession.id ||
          (emailNorm !== '' && (p.email || '').trim().toLowerCase() === emailNorm) ||
          p.name.toLowerCase() === userSession.name.toLowerCase();
        return match
          ? {
              ...p,
              name: updates.name,
              avatar: updates.avatar || p.avatar,
              bio: updates.bio || p.bio,
              specialties: updates.competencies.length > 0 ? updates.competencies : p.specialties,
              phone: updates.phone || p.phone,
              city: updates.city || p.city,
              region: updates.region || p.region,
              ...(updates.dailyRate !== undefined ? { dailyRate: updates.dailyRate } : {}),
              ...(updates.rateUnit !== undefined ? { rateUnit: updates.rateUnit } : {}),
              ...(updates.experienceYears !== undefined ? { experienceYears: updates.experienceYears } : {}),
              ...(updates.headline ? { headline: updates.headline } : {}),
            }
          : p;
      });
    });

    const res = await updateSelfProfileInCloud(userSession.id, userSession.email, {
      name: updates.name,
      avatar: updates.avatar,
      bio: updates.bio,
      competencies: updates.competencies,
      phone: updates.phone,
      city: updates.city,
      region: updates.region,
      ...(updates.profilePublished !== undefined ? { profilePublished: updates.profilePublished } : {}),
      ...(updates.dailyRate !== undefined ? { dailyRate: updates.dailyRate } : {}),
      ...(updates.rateUnit !== undefined ? { rateUnit: updates.rateUnit } : {}),
      ...(updates.experienceYears !== undefined ? { experienceYears: updates.experienceYears } : {}),
      ...(updates.headline !== undefined ? { headline: updates.headline } : {}),
    });

    if (res.ok) {
      if (updates.profilePublished === true) {
        showToast('Perfil publicado na app e guardado na base de dados!');
      } else if (updates.profilePublished === false) {
        showToast('Perfil guardado como privado (oculto do catálogo da app).');
      } else {
        showToast('Perfil atualizado e sincronizado na cloud!');
      }
    } else {
      showToast(`Aviso: não foi possível gravar na cloud (${res.error || 'sem ligação'}). Guardado localmente.`);
    }
  };

  const handleRegisterRider = async (rider: RiderProfile) => {
    const newUser: RegisteredUser = {
      id: `usr-rider-${Date.now()}`,
      name: rider.name,
      role: 'Cavaleiro',
      subTitle: `${rider.riderType} • ${rider.horsesCount} Cavalo(s)`,
      email: rider.email,
      phone: rider.phone,
      nif: rider.nif,
      passwordHash: rider.passwordHash,
      gdprConsentAt: rider.gdprConsentAt,
      city: rider.city,
      region: rider.region,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      paymentMethod: rider.paymentMethod?.label || 'MB WAY Registado',
      paymentVerified: true,
      identityVerified: false,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Hoje (Recém-registado)',
      createdAtIso: new Date().toISOString(),
      horsesCount: rider.horsesCount,
      accessStatus: 'aprovado',
      registrationSource: 'official_site',
      notes: 'Conta criada no site oficial (acesso imediato)',
    };

    const syncRes = await saveRegistrationToCloud(newUser);
    if (!syncRes.ok && !syncRes.queued) {
      setRegistrationSyncState({ status: 'error', error: syncRes.error });
      showToast(`Erro ao submeter registo na cloud: ${syncRes.error || 'Verifica os dados e tenta novamente.'}`);
      return;
    }
    const savedUser = syncRes.data || newUser;
    setRegisteredUsers((prev) => [savedUser, ...prev.filter((u) => u.id !== savedUser.id)]);
    setRegistrationSyncState(
      syncRes.ok
        ? { status: 'synced' }
        : { status: 'queued', error: syncRes.error }
    );
    setPendingUser(null);
    setShowRegisterModal(false);
    handleLogin({
      id: savedUser.id,
      name: savedUser.name,
      role: 'cavaleiro',
      email: savedUser.email,
      avatar: savedUser.avatar,
      phone: savedUser.phone,
      city: savedUser.city,
      region: savedUser.region,
      accessStatus: 'aprovado',
      isVip: Boolean(savedUser.isVip),
      languages: rider.languages,
      paymentMethod: rider.paymentMethod,
    });
    showToast(`Conta criada com sucesso! Bem-vindo(a) à EquiFlow, ${savedUser.name}!`);
  };

  const handleRegisterPro = async (pro: Professional) => {
    const groomAvail =
      pro.availabilityDays
        ?.filter((d) => d.available)
        .map((d) => d.day)
        .join(', ') || 'Flexível';

    const mappedSessionRole: UserSession['role'] = 'tratador';

    const newUser: RegisteredUser = {
      id: pro.id,
      name: pro.name,
      role:
        pro.category === 'Ferrador'
          ? 'Ferrador'
          : pro.category === 'Veterinário / Fisioterapeuta'
          ? 'Veterinário'
          : pro.category === 'Coach Equestre'
          ? 'Coach Equestre'
          : pro.category === 'Transporte'
          ? 'Transportador'
          : 'Groom',
      subTitle: pro.headline,
      email: pro.email || `${pro.name.toLowerCase().replace(/\s+/g, '.')}@equiflow.pt`,
      phone: pro.phone || '+351 912 000 111',
      nif: pro.nif,
      passwordHash: pro.passwordHash,
      gdprConsentAt: pro.gdprConsentAt,
      city: pro.city,
      region: pro.region,
      avatar: pro.avatar,
      paymentMethod: pro.paymentMethod?.label || 'MB WAY Registado',
      paymentVerified: true,
      identityVerified: pro.verifiedIdentity,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Hoje (Recém-registado)',
      createdAtIso: new Date().toISOString(),
      accessStatus: 'aprovado',
      registrationSource: 'official_site',
      profilePublished: false,
      dailyRate: pro.dailyRate,
      rateUnit: pro.rateUnit,
      experienceYears: pro.experienceYears,
      headline: pro.headline,
      bio: pro.bio,
      competencies: pro.specialties,
      notes:
        pro.category === 'Groom / Tratador'
          ? `Tratador • Dias Disponíveis: ${groomAvail} • Diária: ${pro.dailyRate}€/${pro.rateUnit}`
          : `Conta criada no site oficial (${pro.category})`,
    };

    const syncRes = await saveRegistrationToCloud(newUser);
    if (!syncRes.ok && !syncRes.queued) {
      setRegistrationSyncState({ status: 'error', error: syncRes.error });
      showToast(`Erro ao submeter registo na cloud: ${syncRes.error || 'Verifica os dados e tenta novamente.'}`);
      return;
    }
    const savedUser = syncRes.data || newUser;
    setRegisteredUsers((prev) => [savedUser, ...prev.filter((u) => u.id !== savedUser.id)]);
    setRegistrationSyncState(
      syncRes.ok
        ? { status: 'synced' }
        : { status: 'queued', error: syncRes.error }
    );
    setPendingUser(null);
    setShowRegisterModal(false);
    handleLogin({
      id: savedUser.id,
      name: savedUser.name,
      role: mappedSessionRole,
      category: pro.category,
      email: savedUser.email,
      avatar: savedUser.avatar,
      bio: savedUser.bio,
      competencies: savedUser.competencies,
      phone: savedUser.phone,
      city: savedUser.city,
      region: savedUser.region,
      profilePublished: false,
      dailyRate: savedUser.dailyRate,
      rateUnit: savedUser.rateUnit,
      experienceYears: savedUser.experienceYears,
      headline: savedUser.headline,
      accessStatus: 'aprovado',
      isVip: Boolean(savedUser.isVip),
      paymentMethod: pro.paymentMethod,
    });
    showToast(`Conta criada com sucesso! Bem-vindo(a) à EquiFlow, ${savedUser.name}!`);
  };

  const handleLogin = (session: UserSession) => {
    const emailNorm = (session.email || '').trim().toLowerCase();
    const matchedReg = registeredUsers.find(
      (u) =>
        u.id === session.id ||
        (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm)
    );
    const enrichedSession: UserSession = matchedReg
      ? {
          ...session,
          avatar: matchedReg.avatar ?? session.avatar,
          bio: matchedReg.bio ?? session.bio,
          competencies: matchedReg.competencies ?? session.competencies,
          phone: matchedReg.phone ?? session.phone,
          city: matchedReg.city || session.city,
          region: matchedReg.region || session.region,
          profilePublished: matchedReg.profilePublished ?? session.profilePublished,
          dailyRate: matchedReg.dailyRate ?? session.dailyRate,
          rateUnit: matchedReg.rateUnit ?? session.rateUnit,
          experienceYears: matchedReg.experienceYears ?? session.experienceYears,
          headline: matchedReg.headline ?? session.headline,
        }
      : session;
    setUserSession(enrichedSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(enrichedSession));
    }
    if (session.role === 'admin') {
      setActiveTab('admin');
    } else if (session.role === 'tratador') {
      setActiveTab('groom-jobs');
    } else {
      setActiveTab('discover');
    }
    showToast(`Sessão iniciada como ${session.name}!`);
  };

  useEffect(() => {
    if (activeTab !== 'admin' && pendingUser?.accessStatus !== 'pendente') return;
    const intervalId = window.setInterval(() => {
      refreshCloudUsers();
    }, 120000);
    return () => window.clearInterval(intervalId);
  }, [activeTab, pendingUser?.accessStatus, refreshCloudUsers]);

  const handleApproveUser = async (userId: string): Promise<CloudSyncResult<RegisteredUser[]>> => {
    const res = await updateRegistrationStatusInCloud(userId, 'aprovado');
    if (!res.ok && !res.queued) {
      showToast(`Erro ao aprovar utilizador na cloud: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return res;
    }
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, accessStatus: 'aprovado' } : u))
    );
    if (pendingUser && pendingUser.id === userId) {
      setPendingUser((prev) => (prev ? { ...prev, accessStatus: 'aprovado' } : null));
    }
    if (res.queued) {
      showToast('Aprovação guardada localmente para sincronização automática.');
    } else {
      showToast('Utilizador aprovado com sucesso! Já tem acesso libertado à plataforma.');
    }
    return res;
  };

  const handleRejectUser = async (userId: string): Promise<CloudSyncResult<RegisteredUser[]>> => {
    const res = await updateRegistrationStatusInCloud(userId, 'bloqueado');
    if (!res.ok && !res.queued) {
      showToast(`Erro ao atualizar utilizador na cloud: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return res;
    }
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, accessStatus: 'bloqueado' } : u))
    );
    if (res.queued) {
      showToast('Recusa guardada localmente para sincronização automática.');
    } else {
      showToast('Acesso do utilizador recusado ou bloqueado.');
    }
    return res;
  };

  const handleApproveAllPending = async (userIds: string[]): Promise<CloudSyncResult<RegisteredUser[]>> => {
    const res = await batchUpdateRegistrationStatusInCloud(userIds, 'aprovado');
    if (!res.ok && !res.queued) {
      showToast(`Erro ao aprovar todos na cloud: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return res;
    }
    const idSet = new Set(userIds);
    setRegisteredUsers((prev) =>
      prev.map((u) => (idSet.has(u.id) ? { ...u, accessStatus: 'aprovado' } : u))
    );
    if (pendingUser && idSet.has(pendingUser.id)) {
      setPendingUser((prev) => (prev ? { ...prev, accessStatus: 'aprovado' } : null));
    }
    if (res.queued) {
      showToast('Aprovação em lote guardada localmente para sincronização automática.');
    } else {
      showToast('Todos os novos cadastros foram aprovados com sucesso!');
    }
    return res;
  };

  const handleAddUserFromAdmin = async (newUser: RegisteredUser): Promise<CloudSyncResult<RegisteredUser>> => {
    const emailNorm = newUser.email?.trim().toLowerCase() || '';
    const userWithIso: RegisteredUser = {
      ...newUser,
      createdAtIso: newUser.createdAtIso || new Date().toISOString(),
    };
    const adminPin =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('equiflow_admin_pin') || undefined
        : undefined;
    const res = await saveRegistrationToCloud(userWithIso, adminPin);
    if (!res.ok && !res.queued) {
      showToast(`Erro ao adicionar utilizador na cloud: ${res.error || 'Verifica os dados ou o PIN do Gestor.'}`);
      return res;
    }
    const savedUser = res.data || userWithIso;
    setRegisteredUsers((prev) => {
      const filtered = prev.filter(
        (u) =>
          u.id !== savedUser.id &&
          !(emailNorm !== '' && u.email?.trim().toLowerCase() === emailNorm)
      );
      return [savedUser, ...filtered];
    });
    if (res.ok) {
      showToast(`Utilizador ${savedUser.name} adicionado e sincronizado com a cloud!`);
    } else {
      showToast(`Utilizador ${savedUser.name} guardado localmente para sincronização automática.`);
    }
    return res;
  };

  const handleDirectRegisterLead = async (lead: {
    name: string;
    phone: string;
    email: string;
    nif?: string;
    passwordHash?: string;
    gdprConsentAt?: string;
    role: 'Cavaleiro' | 'Groom' | 'Ferrador' | 'Veterinário' | 'Coach Equestre' | 'Centro Hípico' | 'Transportador';
    region: string;
    city: string;
    notes?: string;
  }): Promise<CloudSyncResult<RegisteredUser>> => {
    const newUser: RegisteredUser = {
      id: `usr-insta-${Date.now()}`,
      name: lead.name,
      role: lead.role,
      subTitle: `${lead.role} • 📸 Inscrito via Instagram`,
      email: lead.email,
      phone: lead.phone,
      nif: lead.nif,
      passwordHash: lead.passwordHash,
      gdprConsentAt: lead.gdprConsentAt,
      city: lead.city,
      region: lead.region as Region,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      paymentMethod: '📱 MB WAY / WhatsApp Confirmado',
      paymentVerified: false,
      identityVerified: false,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Hoje (via Instagram)',
      createdAtIso: new Date().toISOString(),
      accessStatus: 'pendente',
      notes: lead.notes || 'Inscrição efetuada na Bio do Instagram',
    };

    const syncRes = await saveRegistrationToCloud(newUser);
    if (!syncRes.ok && !syncRes.queued) {
      showToast(`Erro ao sincronizar registo de ${lead.name}: ${syncRes.error || 'Dados inválidos'}`);
      return syncRes;
    }
    const savedUser = syncRes.data || newUser;
    setRegisteredUsers((prev) => [savedUser, ...prev.filter((u) => u.id !== savedUser.id)]);
    if (syncRes.ok) {
      showToast(`Novo registo de ${lead.name} recebido via Instagram!`);
    } else {
      showToast(`Registo de ${lead.name} guardado localmente para sincronização automática.`);
    }
    return syncRes;
  };

  const emitTeamChangeNotification = (title: string, message: string, horseName = 'Equipa') => {
    const isTratador = userSession.role === 'tratador';
    const notif: TeamNotification = {
      id: `tnotif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      message,
      horseName,
      activityType: 'montado',
      authorName: userSession.name,
      authorRole: isTratador ? 'Tratador' : 'Cavaleiro',
      timestamp: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
      targetRole: isTratador ? 'Cavaleiro' : 'Tratador',
      targetMemberName: isTratador ? activeTeamOwnerName || 'Cavaleiro' : 'Tratador da Equipa',
      targetPhone: '',
      targetEmail: '',
      isRead: false,
      smsSent: false,
      emailSent: false,
    };
    seenTeamNotifIdsRef.current.add(notif.id);
    setTeamNotifications((prev) => [notif, ...prev].slice(0, 40));
  };

  // Immediate, guaranteed cloud persistence for ALL EquiFlow Team collections in Upstash Redis
  const persistTeamWorkspaceImmediately = async (overrides: {
    horses?: Horse[];
    dailyLogs?: DailyLogEntry[];
    teamMembers?: TeamMember[];
    competitionEvents?: CompetitionHubEvent[];
    teamNotifications?: TeamNotification[];
    stockItems?: StockItem[];
  }) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    let codeToUse = activeTeamCode;
    const isJoinedMember = Boolean(userSession.teamCodeJoined);
    if (!codeToUse && !isJoinedMember && userSession.role !== 'visitante') {
      const initRes = await fetchOrCreateRiderTeam(
        userSession.id,
        userSession.email,
        userSession.name
      );
      if (initRes.ok && initRes.team?.code) {
        codeToUse = initRes.team.code;
        setActiveTeamCode(codeToUse);
        setActiveTeamOwnerName(initRes.team.ownerName || userSession.name);
      }
    }
    if (!codeToUse) return;
    teamSyncedReadyRef.current = true;
    const target = {
      code: codeToUse,
      ownerId: isJoinedMember ? undefined : userSession.id,
      ownerEmail: isJoinedMember ? undefined : userSession.email,
    };
    const payload = {
      horses: overrides.horses ?? horses,
      dailyLogs: overrides.dailyLogs ?? dailyLogs,
      teamMembers: overrides.teamMembers ?? teamMembers,
      competitionEvents: overrides.competitionEvents ?? competitionEvents,
      teamNotifications: overrides.teamNotifications ?? teamNotifications,
      stockItems: overrides.stockItems ?? teamStockItems,
    };
    const serialized = JSON.stringify(payload);
    const saved = await saveTeamWorkspaceToCloud(target, payload);
    if (saved.ok) {
      lastSavedTeamSnapshotRef.current = serialized;
    } else {
      window.setTimeout(() => {
        void saveTeamWorkspaceToCloud(target, payload).then((retry) => {
          if (retry.ok) {
            lastSavedTeamSnapshotRef.current = serialized;
          }
        });
      }, 1500);
    }
  };

  // EquiFlow Team Handlers
  const handleAddHorse = (newHorse: Horse) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextHorses = [newHorse, ...horses];
    setHorses(nextHorses);
    void persistTeamWorkspaceImmediately({ horses: nextHorses });
    emitTeamChangeNotification(
      `🐴 Novo cavalo adicionado: ${newHorse.name}`,
      `${userSession.name} adicionou ${newHorse.name} à ficha da equipa.`,
      newHorse.name
    );
    showToast(`Cavalo "${newHorse.name}" guardado na base de dados da equipa!`);
  };

  const handleUpdateHorse = (updatedHorse: Horse) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextHorses = horses.map((h) => (h.id === updatedHorse.id ? updatedHorse : h));
    setHorses(nextHorses);
    void persistTeamWorkspaceImmediately({ horses: nextHorses });
    emitTeamChangeNotification(
      `🐴 Ficha atualizada: ${updatedHorse.name}`,
      `${userSession.name} atualizou os dados de ${updatedHorse.name}.`,
      updatedHorse.name
    );
    showToast(`Ficha de "${updatedHorse.name}" guardada na base de dados!`);
  };

  const handleAddDailyLog = (newLog: DailyLogEntry) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextLogs = [newLog, ...dailyLogs];
    setDailyLogs(nextLogs);
    void persistTeamWorkspaceImmediately({ dailyLogs: nextLogs });
    emitTeamChangeNotification(
      `📅 Novo registo para ${newLog.horseName}`,
      `${newLog.notes || 'Atividade registada no planeador/diário.'}`,
      newLog.horseName
    );
    showToast(`Atividade diária registada para ${newLog.horseName}!`);
  };

  const handleUpdateDailyLog = (updatedLog: DailyLogEntry) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextLogs = dailyLogs.map((l) => (l.id === updatedLog.id ? updatedLog : l));
    setDailyLogs(nextLogs);
    void persistTeamWorkspaceImmediately({ dailyLogs: nextLogs });
    emitTeamChangeNotification(
      `✅ Tarefa atualizada (${updatedLog.horseName})`,
      `${userSession.name} marcou "${updatedLog.notes}" como ${updatedLog.status}.`,
      updatedLog.horseName
    );
    showToast(`Registo de trabalho de "${updatedLog.horseName}" atualizado!`);
  };

  const handleDeleteDailyLog = (logId: string) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextLogs = dailyLogs.filter((l) => l.id !== logId);
    setDailyLogs(nextLogs);
    void persistTeamWorkspaceImmediately({ dailyLogs: nextLogs });
    emitTeamChangeNotification(
      `🗑️ Registo removido`,
      `${userSession.name} removeu uma tarefa do planeador.`
    );
    showToast('Registo de trabalho removido.');
  };

  const handleAddTeamMember = (newMember: TeamMember) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextMembers = [...teamMembers, newMember];
    setTeamMembers(nextMembers);
    void persistTeamWorkspaceImmediately({ teamMembers: nextMembers });
    showToast(`Membro "${newMember.name}" adicionado à equipa!`);
  };

  const handleCreateCompetitionEvent = (newEvent: CompetitionHubEvent) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextEvents = [newEvent, ...competitionEvents];
    setCompetitionEvents(nextEvents);
    void persistTeamWorkspaceImmediately({ competitionEvents: nextEvents });
    emitTeamChangeNotification(
      `🏆 Novo concurso: ${newEvent.name}`,
      `${userSession.name} criou o concurso ${newEvent.name} no Hub.`
    );
    showToast(`Concurso "${newEvent.name}" criado no Hub! Código: ${newEvent.accessCode}`);
  };

  const handleUpdateChecklist = (eventId: string, updatedChecklist: ChecklistItem[]) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    const nextEvents = competitionEvents.map((evt) =>
      evt.id === eventId ? { ...evt, checklist: updatedChecklist } : evt
    );
    setCompetitionEvents(nextEvents);
    void persistTeamWorkspaceImmediately({ competitionEvents: nextEvents });
    emitTeamChangeNotification(
      `📋 Checklist de concurso atualizada`,
      `${userSession.name} atualizou os itens da carrinha de concurso.`
    );
  };

  const handleChangeTeamStockItems = (nextItems: StockItem[]) => {
    lastLocalTeamMutationAtRef.current = Date.now();
    setTeamStockItems(nextItems);
    void persistTeamWorkspaceImmediately({ stockItems: nextItems });
  };

  // EquiFlow Social Handlers
  const handleAddSocialPost = (newPostData: {
    authorName: string;
    authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
    authorAvatar: string;
    authorBadge?: string;
    content: string;
    imageUrl?: string;
    categoryTag: SocialPostCategory;
    horseName?: string;
    location?: string;
  }) => {
    const newPost: SocialPost = {
      id: `sp-${Date.now()}`,
      ...newPostData,
      createdAt: 'Agora mesmo',
      likesCount: 0,
      isLikedByMe: false,
      comments: [],
    };
    setSocialPosts((prev) => [newPost, ...prev]);
    showToast('Publicação partilhada no EquiFlow Social!');
  };

  const handleLikeSocialPost = (postId: string) => {
    setSocialPosts((prev) =>
      prev.map((p) => {
        if (p.id === postId) {
          const isLiked = !p.isLikedByMe;
          return {
            ...p,
            isLikedByMe: isLiked,
            likesCount: isLiked ? p.likesCount + 1 : Math.max(0, p.likesCount - 1),
          };
        }
        return p;
      })
    );
  };

  const handleAddSocialComment = (
    postId: string,
    text: string,
    authorName: string,
    authorRole: string
  ) => {
    const newComment: SocialComment = {
      id: `c-${Date.now()}`,
      authorName,
      authorRole,
      text,
      createdAt: 'Agora mesmo',
    };
    setSocialPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p
      )
    );
    showToast('Comentário adicionado!');
  };

  const handleAddReel = (newReelData: {
    authorName: string;
    authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
    authorAvatar: string;
    authorBadge?: string;
    caption: string;
    videoUrl: string;
    posterUrl?: string;
    audioTrack?: string;
    horseName?: string;
    location?: string;
  }) => {
    const newReel: SocialReel = {
      id: `reel-${Date.now()}`,
      ...newReelData,
      createdAt: 'Agora mesmo',
      likesCount: 0,
      isLikedByMe: false,
      comments: [],
    };
    setSocialReels((prev) => [newReel, ...prev]);
    showToast('🎬 Reel publicado no feed da comunidade!');
  };

  const handleLikeReel = (reelId: string) => {
    setSocialReels((prev) =>
      prev.map((r) => {
        if (r.id === reelId) {
          const isLiked = !r.isLikedByMe;
          return {
            ...r,
            isLikedByMe: isLiked,
            likesCount: isLiked ? r.likesCount + 1 : Math.max(0, r.likesCount - 1),
          };
        }
        return r;
      })
    );
  };

  const handleAddReelComment = (
    reelId: string,
    text: string,
    authorName: string,
    authorRole: string
  ) => {
    const newComment: SocialComment = {
      id: `rc-${Date.now()}`,
      authorName,
      authorRole,
      text,
      createdAt: 'Agora mesmo',
    };
    setSocialReels((prev) =>
      prev.map((r) =>
        r.id === reelId ? { ...r, comments: [...r.comments, newComment] } : r
      )
    );
    showToast('Comentário publicado no Reel!');
  };

  const handleAddCommunityReview = (newReviewData: {
    targetName: string;
    targetRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador';
    targetAvatar: string;
    authorName: string;
    authorRole: string;
    rating: number;
    comment: string;
    serviceContext: string;
    verifiedBooking?: boolean;
  }) => {
    const newRev: CommunityReview = {
      id: `cr-${Date.now()}`,
      ...newReviewData,
      date: new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    setCommunityReviews((prev) => [newRev, ...prev]);
    showToast(`Avaliação publicada com sucesso para ${newReviewData.targetName}!`);
  };

  const handleApplyJob = (appData: {
    jobId: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    applicantRole: string;
    experienceLevel: string;
    hasDrivingLicense: boolean;
    motivation: string;
  }) => {
    setJobOffers((prev) =>
      prev.map((job) =>
        job.id === appData.jobId
          ? { ...job, applicationsCount: job.applicationsCount + 1 }
          : job
      )
    );
    showToast(`🎉 Candidatura enviada com sucesso para ${appData.applicantName}!`);
  };

  const handleCreateJobOffer = (
    newOfferData: Omit<JobOffer, 'id' | 'createdAt' | 'applicationsCount'>
  ) => {
    const newJob: JobOffer = {
      id: `job-${Date.now()}`,
      ...newOfferData,
      createdAt: 'Hoje',
      applicationsCount: 0,
    };
    setJobOffers((prev) => [newJob, ...prev]);
    showToast('💼 Nova oportunidade publicada com sucesso no EquiFlow Work!');
  };

  const handleConfirmVip = (data: {
    targetType: 'professional' | 'job_offer' | 'both';
    mbWayPhone?: string;
    targetName?: string;
  }) => {
    if (data.targetType === 'professional' || data.targetType === 'both') {
      // Prioritize VIP for the professional
      setProfessionals((prev) =>
        prev.map((p, idx) =>
          idx === 0 || p.name === userSession.name
            ? { ...p, isVip: true, vipBadgeText: '👑 VIP Destaque' }
            : p
        )
      );
    }
    if (data.targetType === 'job_offer' || data.targetType === 'both') {
      // Prioritize VIP for job offers
      setJobOffers((prev) =>
        prev.map((j, idx) =>
          idx === 0
            ? { ...j, isVip: true, vipBadgeText: '👑 Vaga VIP Destaque' }
            : j
        )
      );
    }
    const nextSession: UserSession = {
      ...userSession,
      isVip: true,
      vipSubscription: {
        active: true,
        planName: 'Destaque VIP EquiFlow',
        monthlyPrice: 25,
        status: 'Ativa',
        subscribedAt: new Date().toLocaleDateString('pt-PT'),
        nextRenewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-PT'),
        paymentMethod: (data.mbWayPhone ? 'MB WAY' : 'Cartão / Multibanco') as 'MB WAY' | 'Cartão / Multibanco',
        mbWayPhone: data.mbWayPhone,
        invitesCount: 5,
      },
    };
    setUserSession(nextSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
    }
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userSession.id ? { ...u, isVip: true } : u))
    );
    setShowVipModal(false);
    showToast('👑 Subscrição VIP de 25€/mês ativada! Perfil e vagas em destaque no topo das pesquisas.');
  };

  const handleSubscribeTeamVip = async (mbWayPhone?: string) => {
    const updatedVip = {
      active: true,
      planName: 'EquiFlow Team VIP (Ilimitado)',
      monthlyPrice: 29,
      status: 'Ativa' as const,
      subscribedAt: new Date().toLocaleDateString('pt-PT'),
      nextRenewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('pt-PT'),
      paymentMethod: (mbWayPhone ? 'MB WAY' : 'Cartão / Multibanco') as 'MB WAY' | 'Cartão / Multibanco',
      mbWayPhone: mbWayPhone || '918 765 432',
      invitesCount: 10,
    };

    const nextSession: UserSession = {
      ...userSession,
      isVip: true,
      vipSubscription: updatedVip,
    };

    setUserSession(nextSession);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
    }

    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userSession.id ? { ...u, isVip: true } : u))
    );

    showToast('👑 Subscrição EquiFlow Team VIP ativada com sucesso! Todas as ferramentas de equipa estão desbloqueadas.');
  };

  const handleBookTransportRide = (rideId: string, horseName: string, notes: string) => {
    setTransportRides((prev) =>
      prev.map((r) =>
        r.id === rideId && r.availableSpots > 0
          ? {
              ...r,
              availableSpots: r.availableSpots - 1,
              bookingsCount: r.bookingsCount + 1,
            }
          : r
      )
    );
    showToast(`🚛 Vaga reservada para "${horseName}"! ${notes ? 'Notas registadas.' : ''}`);
  };

  const handleCreateTransportRide = (newRide: TransportRide) => {
    setTransportRides((prev) => [newRide, ...prev]);
    showToast('🚛 Viagem e vagas no camião publicadas com sucesso!');
  };

  const handleDeleteTransportRide = (rideId: string) => {
    setTransportRides((prev) => prev.filter((r) => r.id !== rideId));
    showToast('🗑️ Transporte eliminado com sucesso.');
  };

  const handleCreateTransportRequest = (newReq: TransportRequest) => {
    setTransportRequests((prev) => [newReq, ...prev]);
    showToast('📋 Pedido de transporte publicado com sucesso para os motoristas!');
  };

  const handleDeleteTransportRequest = (reqId: string) => {
    setTransportRequests((prev) => prev.filter((r) => r.id !== reqId));
    showToast('🗑️ Pedido de transporte eliminado.');
  };

  const handleUpdateUserFieldsFromAdmin = async (
    userId: string,
    fields: Partial<Pick<RegisteredUser, 'isVip' | 'identityVerified' | 'experienceVerified' | 'paymentVerified'>>
  ): Promise<CloudSyncResult<RegisteredUser[]>> => {
    const adminPin =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('equiflow_admin_pin') || undefined
        : undefined;
    const res = await updateRegistrationFieldsInCloud(userId, fields, adminPin);
    if (!res.ok && !res.queued) {
      showToast(`Erro ao atualizar utilizador na cloud: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return res;
    }

    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...fields } : u))
    );

    if (typeof fields.isVip === 'boolean') {
      const targetIsVip = fields.isVip;
      setCustomProfessionals((prev) =>
        prev.map((p) =>
          p.id === userId
            ? { ...p, isVip: targetIsVip, vipBadgeText: targetIsVip ? '👑 VIP Destaque' : undefined }
            : p
        )
      );

      // Immediately update active session if it belongs to this user
      const targetUser = registeredUsers.find((u) => u.id === userId);
      const targetEmail = targetUser?.email?.trim().toLowerCase() || '';
      const activeEmail = userSession.email?.trim().toLowerCase() || '';
      if (userSession.id === userId || (targetEmail !== '' && targetEmail === activeEmail)) {
        const nextSession: UserSession = {
          ...userSession,
          isVip: targetIsVip,
          vipSubscription: targetIsVip ? userSession.vipSubscription : undefined,
        };
        setUserSession(nextSession);
        if (typeof window !== 'undefined') {
          localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
        }
      }
    }

    return res;
  };

  const handleDeleteUserFromAdmin = async (userId: string): Promise<CloudSyncResult<{ id: string }>> => {
    const adminPin =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('equiflow_admin_pin') || undefined
        : undefined;
    const targetUser = registeredUsers.find((u) => u.id === userId);
    const res = await deleteRegistrationInCloud(userId, adminPin);
    if (!res.ok && !res.queued) {
      showToast(`Erro ao eliminar utilizador na cloud: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return res;
    }
    setRegisteredUsers((prev) => prev.filter((u) => u.id !== userId));
    setCustomProfessionals((prev) => prev.filter((p) => p.id !== userId));
    if (pendingUser?.id === userId) {
      setPendingUser(null);
    }

    // Immediately terminate active session if the deleted account is currently logged in
    const targetEmail = targetUser?.email?.trim().toLowerCase() || '';
    const activeEmail = userSession.email?.trim().toLowerCase() || '';
    if (userSession.id === userId || (targetEmail !== '' && targetEmail === activeEmail)) {
      const guestSession: UserSession = {
        id: 'guest',
        name: 'Visitante',
        role: 'visitante',
        accessStatus: 'pendente',
      };
      setUserSession(guestSession);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('equiflow_session');
      }
    }

    showToast('Utilizador eliminado permanentemente da EquiFlow.');
    return res;
  };

  const handleLogout = () => {
    setUserSession({
      id: 'guest',
      name: 'Visitante',
      role: 'visitante',
      accessStatus: 'pendente',
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('equiflow_session');
    }
    setActiveTab('discover');
    showToast('Sessão terminada.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f9f7f2] text-[#1e2420]">
      {/* Hide public navbar completely on Admin Backoffice (?admin) and Instagram Landing Page (?view=instagram) */}
      {activeTab !== 'admin' && activeTab !== 'instagram' && (
        <Navbar
          userSession={userSession}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          compareCount={compareIds.length}
          bookingsCount={bookings.length}
          notificationsCount={
            teamNotifications.filter(
              (n) =>
                !n.isRead &&
                n.targetRole === (userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro')
            ).length
          }
          onEmergencyClick={handleEmergencyClick}
          onOpenRegister={() => setShowRegisterModal(true)}
          onOpenLogin={() => setShowLoginModal(true)}
          onLogout={handleLogout}
          lang={lang}
          onChangeLang={setLang}
          activeTeamSubTab={teamSubTab}
          onSelectTeamSubTab={setTeamSubTab}
          activeSocialSubTab={socialSubTab}
          onSelectSocialSubTab={setSocialSubTab}
          activeWorkSubTab={workSubTab}
          onSelectWorkSubTab={setWorkSubTab}
          activeTransportSubTab={transportSubTab}
          onSelectTransportSubTab={setTransportSubTab}
          horsesCount={horses.length}
          postsCount={socialPosts.length}
          reelsCount={socialReels.length}
          reviewsCount={communityReviews.length}
          jobsCount={jobOffers.length}
          transportRidesCount={transportRides.length}
          transportRequestsCount={transportRequests.length}
          onOpenCreateJob={() => {
            setActiveTab('work');
            setShowWorkCreateModal(true);
          }}
          onOpenVipModal={() => {
            setVipDefaultTarget('professional');
            setShowVipModal(true);
          }}
          onOpenProfileModal={() => setShowProfileModal(true)}
        />
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* If user is an unauthenticated guest / visitor, display the Access Gate (except on Admin, Instagram Bio or Project Landing view) */}
        {userSession.role === 'visitante' && activeTab !== 'admin' && activeTab !== 'instagram' && activeTab !== 'landing' ? (
          <AccessGateView
            lang={lang}
            onOpenRegister={() => setShowRegisterModal(true)}
            onOpenLogin={() => setShowLoginModal(true)}
            pendingUser={pendingUser}
            onCheckPendingStatus={async () => {
              if (pendingUser) {
                const cloudRes = await refreshCloudUsers();
                const sourceUsers = cloudRes.users.length > 0 || cloudRes.ok ? cloudRes.users : registeredUsers;
                const emailNorm = pendingUser.email?.trim().toLowerCase() || '';
                const refreshed = sourceUsers.find(
                  (u) => u.id === pendingUser.id || (emailNorm !== '' && u.email?.trim().toLowerCase() === emailNorm)
                );
                if (!cloudRes.ok && !refreshed) {
                  showToast('Não foi possível contactar o servidor de registos. Tenta novamente em instantes.');
                  return;
                }
                if (refreshed?.accessStatus === 'aprovado') {
                  if (userSessionRef.current?.role === 'visitante') {
                    const nextSession: UserSession = {
                      id: refreshed.id,
                      name: refreshed.name,
                      role: refreshed.role === 'Cavaleiro' ? 'cavaleiro' : 'tratador',
                      category:
                        refreshed.role === 'Groom'
                          ? 'Groom / Tratador'
                          : refreshed.role === 'Ferrador'
                          ? 'Ferrador'
                          : refreshed.role === 'Veterinário'
                          ? 'Veterinário / Fisioterapeuta'
                          : undefined,
                      email: refreshed.email,
                      isVip: refreshed.isVip,
                      accessStatus: 'aprovado',
                    };
                    setUserSession(nextSession);
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('equiflow_session', JSON.stringify(nextSession));
                    }
                    setActiveTab(nextSession.role === 'tratador' ? 'groom-jobs' : 'discover');
                  }
                  setPendingUser(null);
                  showToast(`Parabéns ${refreshed.name}! O teu acesso foi aprovado pelo Gestor.`);
                } else if (refreshed?.accessStatus === 'bloqueado') {
                  setPendingUser(refreshed);
                  showToast('O acesso a este registo foi recusado pela administração.');
                } else {
                  showToast('O teu cadastro continua em análise pelo Gestor da EquiFlow. Aguarda aprovação.');
                }
              } else {
                setShowRegisterModal(true);
              }
            }}
          />
        ) : (
          <>
            {/* EquiFlow Team View — Accessible exclusively to Cavaleiro, Tratador & Admin */}
        {activeTab === 'team' && (
          (userSession.role === 'cavaleiro' || userSession.role === 'tratador' || userSession.role === 'admin') ? (
            <EquiFlowTeamView
              userSession={userSession}
              horses={horses}
              dailyLogs={dailyLogs}
              teamMembers={teamMembers}
              competitionEvents={competitionEvents}
              teamNotifications={teamNotifications}
              stockItems={teamStockItems}
              onChangeStockItems={handleChangeTeamStockItems}
              onAddHorse={handleAddHorse}
              onUpdateHorse={handleUpdateHorse}
              onAddDailyLog={handleAddDailyLog}
              onUpdateDailyLog={handleUpdateDailyLog}
              onDeleteDailyLog={handleDeleteDailyLog}
              onAddTeamMember={handleAddTeamMember}
              onCreateCompetitionEvent={handleCreateCompetitionEvent}
              onUpdateChecklist={handleUpdateChecklist}
              onAddNotification={handleAddTeamNotification}
              onMarkNotificationRead={handleMarkNotificationRead}
              currentSubTab={teamSubTab}
              onSelectSubTab={setTeamSubTab}
              onSubscribeVip={handleSubscribeTeamVip}
              teamCode={activeTeamCode}
              teamOwnerName={activeTeamOwnerName}
              onRotateTeamCode={handleRotateTeamCode}
              onJoinTeamWithCode={handleJoinTeamWithCode}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
              <div className="w-12 h-12 rounded-full bg-[#1c3a2d]/10 text-[#1c3a2d] flex items-center justify-center mx-auto text-2xl">
                🏇
              </div>
              <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                Acesso Exclusivo EquiFlow Team
              </h3>
              <p className="text-xs text-[#5c645e] leading-relaxed">
                A secção <strong>EquiFlow Team</strong> (gestão de cavalos, diário de estábulo, equipa e concursos) é reservada a <strong>Cavaleiros</strong> e <strong>Tratadores</strong>.
              </p>
              <div className="pt-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="px-4 py-2 bg-[#1c3a2d] text-white text-xs font-semibold rounded-lg hover:bg-[#142a20] cursor-pointer"
                >
                  Entrar como Cavaleiro ou Tratador
                </button>
              </div>
            </div>
          )
        )}

        {/* EquiFlow Social — Feed Social, Reels & Zona de Avaliações */}
        {activeTab === 'social' && (
          <EquiFlowSocialView
            userSession={userSession}
            posts={socialPosts}
            reels={socialReels}
            reviews={communityReviews}
            onAddPost={handleAddSocialPost}
            onLikePost={handleLikeSocialPost}
            onAddComment={handleAddSocialComment}
            onAddReel={handleAddReel}
            onLikeReel={handleLikeReel}
            onAddReelComment={handleAddReelComment}
            onAddReview={handleAddCommunityReview}
            currentSubTab={socialSubTab}
            onSelectSubTab={setSocialSubTab}
          />
        )}

        {/* EquiFlow Work — Carreiras, Estágios & Oportunidades Equestres */}
        {activeTab === 'work' && (
          <EquiFlowWorkView
            userSession={userSession}
            jobOffers={jobOffers}
            onApplyJob={handleApplyJob}
            onCreateJobOffer={handleCreateJobOffer}
            currentSubTab={workSubTab}
            onSelectSubTab={setWorkSubTab}
            externalShowCreateModal={showWorkCreateModal}
            onCloseCreateModal={() => setShowWorkCreateModal(false)}
            onOpenVipModal={() => {
              setVipDefaultTarget('job_offer');
              setShowVipModal(true);
            }}
          />
        )}

        {/* EquiFlow Transport — Logística, Partilha de Vagas em Camiões & Vans */}
        {activeTab === 'transport' && (
          <EquiFlowTransportView
            userSession={userSession}
            rides={transportRides}
            requests={transportRequests}
            onBookRide={handleBookTransportRide}
            onCreateRide={handleCreateTransportRide}
            onCreateRequest={handleCreateTransportRequest}
            currentSubTab={transportSubTab}
            onSelectSubTab={setTransportSubTab}
          />
        )}

        {/* Admin Dashboard View - SECURED INTERNALLY WITH MASTER PIN 1304 */}
        {activeTab === 'admin' && (
          <AdminDashboardView
            competitions={competitions}
            onReplaceCompetitions={setCompetitions}
            professionals={professionals}
            requestsCount={requests.length}
            bookingsCount={bookings.length}
            bookings={bookings}
            registeredUsers={registeredUsers}
            transportRides={transportRides}
            transportRequests={transportRequests}
            onRefreshCloudUsers={refreshCloudUsers}
            isSyncingCloud={isSyncingCloud}
            onApproveUser={handleApproveUser}
            onRejectUser={handleRejectUser}
            onDeleteUser={handleDeleteUserFromAdmin}
            onUpdateUserFields={handleUpdateUserFieldsFromAdmin}
            onAddUser={handleAddUserFromAdmin}
            onApproveAllPending={handleApproveAllPending}
            onCreateCompetition={handleCreateCompetition}
            onUpdateCompetition={handleUpdateCompetition}
            onDeleteCompetition={handleDeleteCompetition}
            onAddTransportRide={handleCreateTransportRide}
            onDeleteTransportRide={handleDeleteTransportRide}
            onDeleteTransportRequest={handleDeleteTransportRequest}
            onToggleVerification={handleToggleVerification}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onGoToApp={() => setActiveTab('discover')}
          />
        )}

        {/* Groom Job Board View */}
        {activeTab === 'groom-jobs' && (
          currentPro ? (
            <GroomJobBoardView
              currentPro={currentPro}
              requests={requests}
              competitions={competitions}
              onApplyToRequest={handleApplyToRequest}
              onPublishRequest={handlePublishRequest}
              onToggleAvailability={handleToggleProAvailability}
              onOpenProArea={() => setActiveTab('pro-area')}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-8 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-[#1c3a2d]/10 text-[#1c3a2d] flex items-center justify-center mx-auto text-3xl">
                🧰
              </div>
              <h2 className="font-display text-xl font-bold text-[#1e2420]">Área de Pedidos para Profissionais</h2>
              <p className="text-sm text-[#5c645e]">
                Inicia sessão como Groom, Ferrador ou Veterinário para ver e candidatar-te aos pedidos de cavaleiros.
              </p>
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Iniciar Sessão
              </button>
            </div>
          )
        )}

        {/* Discover / Cavaleiro View */}
        {activeTab === 'discover' && (
          <div className="space-y-8">
            {/* Editorial Hero + Smart Search */}
            <section className="bg-white rounded-2xl border border-[#e5dfd3] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1c3a2d]/10 text-[#1c3a2d] text-xs font-semibold w-fit mb-3">
                  <span>🏇</span>
                  <span>{t.heroBadge}</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#1e2420] leading-[1.15] tracking-tight">
                  {t.heroTitle}
                </h1>
                <p className="text-sm sm:text-base text-[#5c645e] mt-3.5 max-w-xl leading-relaxed">
                  {t.heroSubtitle}
                </p>

                {/* Smart Search Bar */}
                <div className="mt-6">
                  <label htmlFor="smart-search-input" className="sr-only">
                    {t.heroTitle}
                  </label>
                  <div className="relative flex items-center">
                    <Search className="w-5 h-5 text-[#5c645e] absolute left-4 pointer-events-none" />
                    <input
                      id="smart-search-input"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.smartSearchPlaceholder}
                      className="w-full pl-12 pr-28 py-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-sm text-[#1e2420] placeholder:text-[#5c645e]/80 focus:outline-none focus:border-[#1c3a2d] focus:bg-white transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 px-2.5 py-1 rounded-md text-xs font-medium text-[#5c645e] hover:text-[#1e2420] bg-[#f1ede4] cursor-pointer"
                      >
                        {t.cleanSearch}
                      </button>
                    )}
                  </div>

                  {/* Quick Smart Examples */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5c645e] mr-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#b98b48]" />
                      {t.suggestions}
                    </span>
                    {SMART_EXAMPLES.map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => setSearchQuery(example)}
                        className="text-xs px-2.5 py-1 rounded-full bg-[#f9f7f2] border border-[#e5dfd3] text-[#5c645e] hover:border-[#1c3a2d] hover:text-[#1c3a2d] transition-colors cursor-pointer"
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full">
                <img
                  src="/images/hero.jpg"
                  alt="Groom profissional a preparar cavalo antes de concurso"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/groom1.jpg';
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {/* Filters & View Toggle */}
            <section
              aria-label="Filtros de pesquisa"
              className="bg-white rounded-xl border border-[#e5dfd3] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filtrar por categoria"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as 'Todas' | ServiceCategory)}
                  className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] text-sm font-medium text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'Todas' ? t.allCategories : cat}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filtrar por região"
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value as 'Todas' | Region)}
                  className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] text-sm font-medium text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                >
                  {REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg === 'Todas' ? t.allRegions : reg}
                    </option>
                  ))}
                </select>

                {/* Filter by Language spoken */}
                <select
                  aria-label="Filtrar por idioma falado"
                  value={selectedLanguageFilter}
                  onChange={(e) => setSelectedLanguageFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] text-sm font-medium text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                >
                  <option value="Todos">
                    {lang === 'pt' ? '🗣️ Todos os idiomas' : lang === 'es' ? '🗣️ Todos los idiomas' : '🗣️ All languages'}
                  </option>
                  <option value="pt">🇵🇹 Português</option>
                  <option value="es">🇪🇸 Español</option>
                  <option value="en">🇬🇧 English</option>
                  <option value="fr">🇫🇷 Français</option>
                  <option value="de">🇩🇪 Deutsch</option>
                </select>

                <button
                  type="button"
                  onClick={() => setOnlyAvailableNow((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    onlyAvailableNow
                      ? 'bg-[#1c3a2d] text-[#f9f7f2] border-[#1c3a2d]'
                      : 'bg-[#f9f7f2] text-[#5c645e] border-[#e5dfd3] hover:text-[#1e2420]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {t.availableNow}
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyVerified((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    onlyVerified
                      ? 'bg-[#1c3a2d] text-[#f9f7f2] border-[#1c3a2d]'
                      : 'bg-[#f9f7f2] text-[#5c645e] border-[#e5dfd3] hover:text-[#1e2420]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.verifiedOnly}
                </button>

                {(searchQuery ||
                  selectedCategory !== 'Todas' ||
                  selectedRegion !== 'Todas' ||
                  selectedLanguageFilter !== 'Todos' ||
                  onlyAvailableNow ||
                  onlyVerified ||
                  onlyEmergency) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('Todas');
                      setSelectedRegion('Todas');
                      setSelectedLanguageFilter('Todos');
                      setOnlyAvailableNow(false);
                      setOnlyVerified(false);
                      setOnlyEmergency(false);
                    }}
                    className="text-xs text-[#9a5b32] hover:underline font-semibold cursor-pointer"
                  >
                    {t.clearFilters}
                  </button>
                )}
              </div>

              {/* View Switcher: List vs Map */}
              <div className="flex items-center gap-1 bg-[#f9f7f2] p-1 rounded-lg border border-[#e5dfd3] self-start lg:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#1c3a2d] text-[#f9f7f2] shadow-xs'
                      : 'text-[#5c645e] hover:text-[#1e2420]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  {t.gridView}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'map'
                      ? 'bg-[#1c3a2d] text-[#f9f7f2] shadow-xs'
                      : 'text-[#5c645e] hover:text-[#1e2420]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  {t.mapView}
                </button>
              </div>
            </section>

            {/* Results Counter */}
            <div className="flex items-center justify-between text-xs sm:text-sm text-[#5c645e]">
              <span>
                {t.showingResults} <strong className="text-[#1e2420]">{filteredProfessionals.length}</strong> {t.professionalsWord}
                {selectedCategory !== 'Todas' ? ` em ${selectedCategory}` : ''}
                {selectedRegion !== 'Todas' ? ` na região ${selectedRegion}` : ''}
              </span>
              {onlyEmergency && (
                <span className="text-amber-800 font-semibold bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                  {lang === 'pt' ? 'Modo Urgência Veterinária 24h' : lang === 'es' ? 'Modo Urgencia Veterinaria 24h' : '24/7 Emergency Mode'}
                </span>
              )}
            </div>

            {/* View Mode Content */}
            {viewMode === 'list' ? (
              filteredProfessionals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProfessionals.map(({ pro, matchScore }) => (
                    <ProfessionalCard
                      key={pro.id}
                      pro={pro}
                      matchScore={matchScore}
                      isCompared={compareIds.includes(pro.id)}
                      onToggleCompare={handleToggleCompare}
                      onOpenProfile={(p, mode = 'profile') => setModalState({ pro: p, mode })}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#e5dfd3] p-12 text-center space-y-3">
                  <p className="font-display font-semibold text-lg text-[#1e2420]">
                    {t.noProsFound}
                  </p>
                  <p className="text-sm text-[#5c645e] max-w-md mx-auto">
                    {t.noProsSubtitle}
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('Todas');
                        setSelectedRegion('Todas');
                        setSearchQuery('');
                        setOnlyAvailableNow(false);
                        setOnlyVerified(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#f1ede4] text-[#1c3a2d] text-sm font-semibold hover:bg-[#e5dfd3] cursor-pointer"
                    >
                      {t.clearFilters}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('requests')}
                      className="px-4 py-2 rounded-lg bg-[#1c3a2d] text-[#f9f7f2] text-sm font-semibold hover:bg-[#142a20] cursor-pointer"
                    >
                      {t.publishRequestBtn}
                    </button>
                  </div>
                </div>
              )
            ) : (
              <MapExplorer
                professionals={filteredProfessionals.map((item) => item.pro)}
                onOpenProfile={(p, mode = 'profile') => setModalState({ pro: p, mode })}
              />
            )}
          </div>
        )}

        {/* Requests and Competitions */}
        {activeTab === 'requests' && (
          <RequestsAndCompetitionsView
            requests={requests}
            competitions={competitions}
            userSession={userSession}
            onCompetitionsUpdated={setCompetitions}
            onPublishRequest={handlePublishRequest}
            onFilterByRegion={(region) => {
              setSelectedRegion(region);
              setSelectedCategory('Todas');
              setActiveTab('discover');
            }}
            onApplyToRequest={handleApplyToRequest}
          />
        )}

        {/* Compare View */}
        {activeTab === 'compare' && (
          <CompareView
            professionals={comparedProfessionals}
            onRemoveCompare={handleToggleCompare}
            onOpenProfile={(p, mode = 'book') => setModalState({ pro: p, mode })}
            onGoToDiscover={() => setActiveTab('discover')}
          />
        )}

        {/* Bookings & Chat */}
        {activeTab === 'bookings' && (
          <BookingsAndChatView
            bookings={bookings}
            onSendMessage={handleSendMessage}
            onUpdateStatus={handleUpdateBookingStatus}
            onGoToDiscover={() => setActiveTab('discover')}
          />
        )}

        {/* Professional Area (Dashboard for Pro) */}
        {activeTab === 'pro-area' && (
          currentPro ? (
            <ProfessionalAreaView
              professional={currentPro}
              bookings={bookings.filter((b) => b.professionalId === currentPro.id)}
              onToggleAvailability={handleToggleProAvailability}
              onUpdateProfile={handleUpdateProProfile}
              onUpdateBookingStatus={handleUpdateBookingStatus}
              onOpenVipModal={() => {
                setVipDefaultTarget('professional');
                setShowVipModal(true);
              }}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-8 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-[#1c3a2d]/10 text-[#1c3a2d] flex items-center justify-center mx-auto text-3xl">
                🧰
              </div>
              <h2 className="font-display text-xl font-bold text-[#1e2420]">Área Exclusiva de Profissionais</h2>
              <p className="text-sm text-[#5c645e]">
                A área de gestão de serviços e pedidos é reservada a prestadores de serviços registados (Grooms, Ferradores, Veterinários e Transportadores).
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                >
                  Iniciar Sessão
                </button>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(true)}
                  className="px-5 py-2.5 bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1e2420] rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                >
                  Criar Perfil Profissional
                </button>
              </div>
            </div>
          )
        )}

        {/* Landing Page */}
        {activeTab === 'landing' && (
          <LandingPageView
            onExploreMvp={() => setActiveTab('discover')}
            onOpenRegister={() => setShowRegisterModal(true)}
            professionals={professionals}
          />
        )}

        {/* Instagram Bio Landing Page View */}
        {activeTab === 'instagram' && (
          <InstagramBioPageView
            onGoToDiscover={() => setActiveTab('discover')}
            onOpenRegister={() => setShowRegisterModal(true)}
            onGoToCompetitions={() => setActiveTab('requests')}
            onEmergencyClick={handleEmergencyClick}
            lang={lang}
            onChangeLang={setLang}
            onDirectRegisterLead={handleDirectRegisterLead}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
          />
        )}
          </>
        )}
      </main>

      {/* Floating Compare Bar */}
      {compareIds.length > 0 && activeTab !== 'compare' && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#1c3a2d] text-[#f9f7f2] px-5 py-3 rounded-full shadow-lg flex items-center gap-4">
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium">
            <Scale className="w-4 h-4 text-[#b98b48]" />
            {compareIds.length} profissional(is) para comparar
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#f9f7f2] text-[#1c3a2d] text-xs font-bold hover:bg-[#f1ede4] cursor-pointer"
          >
            Comparar agora
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#1e2420] text-[#f9f7f2] px-4 py-3 rounded-xl shadow-lg text-sm font-medium border border-white/10"
        >
          {toastMessage}
        </div>
      )}

      {/* Registration / Cadastro Modal */}
      <RegistrationModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onRegisterRider={handleRegisterRider}
        onRegisterPro={handleRegisterPro}
        lang={lang}
        onOpenLegal={(tab) => setLegalModalTab(tab)}
      />

      {/* Registration Success / Pending Approval Modal */}
      {showRegistrationSuccessModal && pendingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-5 text-center relative overflow-hidden">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-800 flex items-center justify-center mx-auto shadow-sm">
              <ShieldCheck className="w-8 h-8 text-amber-700" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
                <span>🛡️ Cadastro Submetido com Sucesso</span>
              </div>
              <h3 className="font-display font-bold text-2xl text-[#142a20]">
                O teu registo foi recebido!
              </h3>
              <p className="text-sm text-[#4a554f] leading-relaxed">
                Obrigado, <strong>{pendingUser.name}</strong>. Para salvaguarda e integridade da comunidade equestre em Portugal e Espanha, 
                <strong> todos os novos perfis são revistos e aprovados pela administração da EquiFlow antes de terem acesso</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#fdfcf9] border border-[#e5dfd3] text-left text-xs space-y-2 text-[#5c645e]">
              <div className="flex justify-between items-center pb-2 border-b border-[#e5dfd3]/60">
                <span className="font-semibold text-[#1e2420]">Estado Atual:</span>
                <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  ⏳ A aguardar validação do Gestor
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Email registado:</span>
                <span className="font-medium text-[#1e2420]">{pendingUser.email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Função:</span>
                <span className="font-medium text-[#1e2420]">{pendingUser.role}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Região:</span>
                <span className="font-medium text-[#1e2420]">{pendingUser.region}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Telemóvel:</span>
                <span className="font-medium text-[#1e2420]">{pendingUser.phone}</span>
              </div>
            </div>

            {registrationSyncState?.status === 'queued' ? (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                ⏳ Guardado localmente em fila de sincronização automática (sem ligação ao servidor). Envia também o comprovativo via WhatsApp para validação prioritária.
              </p>
            ) : registrationSyncState?.status === 'error' ? (
              <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                ⚠️ Não foi possível confirmar na cloud ({registrationSyncState.error || 'erro de rede'}). Envia o comprovativo via WhatsApp para garantir o teu registo.
              </p>
            ) : (
              <p className="text-xs text-[#5c645e]">
                Registo guardado na cloud e notificação enviada para o Gestor. Podes também <strong>comprovar o registo de imediato via WhatsApp</strong> para validação prioritária.
              </p>
            )}

            <div className="space-y-2 pt-1">
              <a
                href={`https://wa.me/351939210794?text=${encodeURIComponent(
                  `Olá! Acabei de submeter o meu cadastro na EquiFlow como ${pendingUser.role}.\n\n👤 Nome: ${pendingUser.name}\n📱 Telemóvel: ${pendingUser.phone}\n📍 Região: ${pendingUser.region}\n✉️ Email: ${pendingUser.email}\n\nEnvio esta mensagem para comprovar o meu cadastro e solicitar a validação prioritária de acesso!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>📲 Comprovar Cadastro via WhatsApp (+351 939 210 794)</span>
              </a>

              <a
                href={`mailto:${pendingUser.email}?subject=${encodeURIComponent('EquiFlow — Comprovativo Oficial de Cadastro')}&body=${encodeURIComponent(
                  `Olá ${pendingUser.name},\n\nO teu cadastro na plataforma EquiFlow foi submetido com sucesso com os seguintes dados:\n- Função: ${pendingUser.role}\n- Telemóvel: ${pendingUser.phone}\n- Região: ${pendingUser.region}\n\nO Gestor (+351 939 210 794) foi notificado e irá analisar o teu perfil para validação.\n\nEquipa EquiFlow Portugal & Espanha`
                )}`}
                className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>✉️ Enviar Comprovativo para o Meu Email</span>
              </a>

              <button
                type="button"
                onClick={() => setShowRegistrationSuccessModal(false)}
                className="w-full py-2.5 px-4 border border-[#e5dfd3] hover:bg-neutral-100 text-[#1e2420] text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                Concluir & Voltar à Plataforma
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLogin={handleLogin}
        lang={lang}
        onOpenRegister={() => {
          setShowLoginModal(false);
          setShowRegisterModal(true);
        }}
        registeredUsers={registeredUsers}
      />

      {/* Profile & Booking Modal */}
      {modalState && (
        <ProfileAndBookingModal
          pro={modalState.pro}
          communityReviews={communityReviews}
          initialMode={modalState.mode}
          onClose={() => setModalState(null)}
          onCreateBooking={handleCreateBooking}
          onAddReview={handleAddCommunityReview}
        />
      )}

      {/* Destaque VIP (25€ / mês) Modal */}
      <VipSubscriptionModal
        isOpen={showVipModal}
        onClose={() => setShowVipModal(false)}
        userSession={userSession}
        onConfirmVip={handleConfirmVip}
        defaultTarget={vipDefaultTarget}
      />

      {/* O Meu Perfil (Foto & Competências) Modal */}
      <UserProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userSession={userSession}
        initialProfile={(() => {
          const emailNorm = (userSession.email || '').trim().toLowerCase();
          const matchedReg = registeredUsers.find(
            (u) =>
              u.id === userSession.id ||
              (emailNorm !== '' && (u.email || '').trim().toLowerCase() === emailNorm)
          );
          return {
            name: userSession.name || matchedReg?.name,
            avatar: userSession.avatar || matchedReg?.avatar,
            bio: userSession.bio || matchedReg?.bio,
            competencies: userSession.competencies || matchedReg?.competencies || currentPro?.specialties || [],
            phone: userSession.phone || matchedReg?.phone,
            city: userSession.city || matchedReg?.city,
            region: userSession.region || matchedReg?.region,
            profilePublished: userSession.profilePublished ?? matchedReg?.profilePublished ?? false,
            dailyRate: userSession.dailyRate ?? matchedReg?.dailyRate ?? currentPro?.dailyRate,
            rateUnit: userSession.rateUnit ?? matchedReg?.rateUnit ?? currentPro?.rateUnit,
            experienceYears:
              userSession.experienceYears ?? matchedReg?.experienceYears ?? currentPro?.experienceYears,
            headline: userSession.headline ?? matchedReg?.headline ?? currentPro?.headline,
          };
        })()}
        onSaveProfile={handleSaveUserProfile}
        onOpenLegal={(tab) => setLegalModalTab(tab)}
        onAccountDeleted={() => {
          const deletedId = userSession.id;
          setRegisteredUsers((prev) => prev.filter((u) => u.id !== deletedId));
          setUserSession({ id: 'guest', name: 'Visitante', role: 'visitante' });
          setActiveTab('discover');
          showToast('A tua conta e os teus dados pessoais foram eliminados permanentemente (RGPD).');
        }}
      />

      {/* Política de Privacidade (RGPD), Termos e Cookies Modal */}
      <LegalPrivacyModal
        isOpen={legalModalTab !== null}
        initialTab={legalModalTab || 'privacy'}
        onClose={() => setLegalModalTab(null)}
      />

      {/* Install App Banner (PWA / Mobile — hidden on Instagram pre-launch registration page) */}
      {activeTab !== 'instagram' && <InstallAppBanner />}

      {/* Mobile Native Bottom Navigation Bar (Hidden on Guest Gate, Admin & Instagram Bio) */}
      {userSession.role !== 'visitante' && activeTab !== 'admin' && activeTab !== 'instagram' && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          bookingsCount={bookings.length}
          userRole={userSession.role}
          userCategory={userSession.category}
          hasVip={Boolean(userSession.isVip || userSession.teamCodeJoined)}
          onEmergencyClick={() => {
            setActiveTab('discover');
            setSelectedCategory('Todas');
            setOnlyEmergency(true);
          }}
        />
      )}

      {/* Aviso Transparente de Armazenamento Essencial / Cookies (Diretiva ePrivacy UE) */}
      {!cookieNoticeDismissed && activeTab !== 'admin' && (() => {
        const fc = FOOTER_COPY[lang] || FOOTER_COPY.pt;
        return (
          <div className="fixed bottom-16 md:bottom-4 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-40 bg-[#1c3a2d] text-[#f9f7f2] rounded-2xl shadow-2xl border border-white/15 p-3.5 text-xs animate-fade-in">
            <p className="leading-relaxed text-white/90">
              {fc.cookieBarPrefix}<strong>EquiFlow</strong>{fc.cookieBarMid}<strong>{fc.cookieBarEnd}</strong>.
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setLegalModalTab('privacy')}
                className="text-[11px] text-amber-300 hover:underline font-semibold cursor-pointer"
              >
                {fc.cookieBarLink}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCookieNoticeDismissed(true);
                  try {
                    localStorage.setItem('equiflow_cookie_notice_ack', '1');
                  } catch {
                    // ignore
                  }
                }}
                className="px-3 py-1 rounded-lg bg-white text-[#1c3a2d] font-bold text-[11px] hover:bg-[#f1ede4] transition-colors cursor-pointer"
              >
                {fc.cookieBarOk}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Footer (Hidden on Admin & Instagram Bio) */}
      {activeTab !== 'admin' && activeTab !== 'instagram' && (() => {
        const fc = FOOTER_COPY[lang] || FOOTER_COPY.pt;
        return (
          <footer className="border-t border-[#e5dfd3] bg-white/60 py-6 mt-12 pb-24 md:pb-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5c645e]">
              <span>
                <strong className="text-[#1e2420]">EquiFlow</strong> — {fc.brandLine}
              </span>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setLegalModalTab('privacy')}
                  className="hover:text-[#1c3a2d] hover:underline font-medium cursor-pointer"
                >
                  {fc.privacy}
                </button>
                <span className="text-[#d6cfc2]">•</span>
                <button
                  type="button"
                  onClick={() => setLegalModalTab('terms')}
                  className="hover:text-[#1c3a2d] hover:underline font-medium cursor-pointer"
                >
                  {fc.terms}
                </button>
                <span className="text-[#d6cfc2]">•</span>
                <button
                  type="button"
                  onClick={() => setLegalModalTab('cookies')}
                  className="hover:text-[#1c3a2d] hover:underline font-medium cursor-pointer"
                >
                  {fc.cookies}
                </button>
                <span className="text-[#d6cfc2]">•</span>
                <a
                  href="https://www.livroreclamacoes.pt/Inicio/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#d6cfc2] hover:border-[#1c3a2d] text-[#1e2420] hover:text-[#1c3a2d] font-bold text-[11px] shadow-xs transition-colors"
                  title="Aceder ao Livro de Reclamações Eletrónico Oficial (Portugal)"
                >
                  <span aria-hidden="true">📕</span>
                  <span>{fc.complaints}</span>
                </a>
              </div>
            </div>
          </footer>
        );
      })()}
    </div>
  );
}

export default App;
