import React, { useState, useEffect } from 'react';
import {
  Trophy,
  PlusCircle,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  AlertCircle,
  Search,
  Calendar,
  MapPin,
  Building,
  DollarSign,
  ShieldCheck,
  Users,
  X,
  CreditCard,
  Crown,
  RefreshCw,
  ArrowLeft,
  Check,
  Phone,
  Mail,
  UserPlus,
  Lock,
  Delete,
  Clock,
  Truck,
} from 'lucide-react';
import type {
  Competition,
  Professional,
  Region,
  Booking,
  BookingStatus,
  RegisteredUser,
  TransportRide,
  TransportRequest,
  TransportVehicleType,
} from '../types/equiflow';
import {
  flushPendingSyncQueue,
  fetchPromoCampaignStatus,
  updatePromoCampaignStatus,
  type CloudSyncResult,
  type PromoCampaignStatus,
} from '../services/cloudRegistrations';
import { syncFepCompetitionsInCloud } from '../services/cloudCompetitions';

export interface AdminDashboardViewProps {
  competitions: Competition[];
  onReplaceCompetitions?: (list: Competition[]) => void;
  professionals: Professional[];
  requestsCount: number;
  bookingsCount: number;
  bookings?: Booking[];
  registeredUsers?: RegisteredUser[];
  transportRides?: TransportRide[];
  transportRequests?: TransportRequest[];
  onRefreshCloudUsers?: () => Promise<unknown>;
  isSyncingCloud?: boolean;
  onApproveUser?: (userId: string) => Promise<CloudSyncResult | void> | void;
  onRejectUser?: (userId: string) => Promise<CloudSyncResult | void> | void;
  onDeleteUser?: (userId: string) => Promise<CloudSyncResult | void> | void;
  onUpdateUserFields?: (
    userId: string,
    fields: Partial<Pick<RegisteredUser, 'isVip' | 'identityVerified' | 'experienceVerified' | 'paymentVerified'>>
  ) => Promise<CloudSyncResult | void> | void;
  onAddUser?: (user: RegisteredUser) => Promise<CloudSyncResult | void> | void;
  onApproveAllPending?: (userIds: string[]) => Promise<CloudSyncResult | void> | void;
  onCreateCompetition: (comp: Competition) => void;
  onUpdateCompetition: (id: string, comp: Partial<Competition>) => void;
  onDeleteCompetition: (id: string) => void;
  onAddTransportRide?: (ride: TransportRide) => void;
  onDeleteTransportRide?: (rideId: string) => void;
  onDeleteTransportRequest?: (reqId: string) => void;
  onToggleVerification: (proId: string, type: 'identity' | 'experience') => void;
  onUpdateBookingStatus?: (bookingId: string, status: BookingStatus) => void;
  onGoToApp?: () => void;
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

const DISCIPLINES = [
  'Obstáculos (CSN-C)',
  'Obstáculos (CSN-B)',
  'Obstáculos (CSN-A)',
  'Obstáculos Internacional (CSI)',
  'Dressage / Ensino (CDN-C)',
  'Dressage / Ensino (CDN-A / Taça Portugal)',
  'Concurso Completo (CCE / Cross)',
  'Atrelagem',
  'Trabalho de Equitação',
];



export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  competitions,
  onReplaceCompetitions,
  professionals: _professionals,
  requestsCount: _requestsCount,
  bookingsCount: _bookingsCount,
  bookings = [],
  registeredUsers: initialPropUsers,
  transportRides = [],
  transportRequests = [],
  onRefreshCloudUsers,
  isSyncingCloud = false,
  onApproveUser,
  onRejectUser,
  onDeleteUser,
  onUpdateUserFields,
  onAddUser,
  onApproveAllPending,
  onCreateCompetition,
  onUpdateCompetition,
  onDeleteCompetition,
  onAddTransportRide,
  onDeleteTransportRide,
  onDeleteTransportRequest,
  onToggleVerification,
  onUpdateBookingStatus,
  onGoToApp,
}) => {
  // Master PIN Security State (1304)
  const MASTER_PIN = '1304';
  const [isPinUnlocked, setIsPinUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      sessionStorage.getItem('equiflow_admin_pin_verified') === 'true' &&
      Boolean(sessionStorage.getItem('equiflow_admin_pin'))
    );
  });
  const [pinDigits, setPinDigits] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);

  const handleEnterDigit = (digit: string) => {
    if (pinDigits.length >= 4) return;
    const next = pinDigits + digit;
    setPinDigits(next);
    setPinError(null);
    if (next.length === 4) {
      if (next === MASTER_PIN) {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('equiflow_admin_pin_verified', 'true');
          sessionStorage.setItem('equiflow_admin_pin', next);
        }
        setIsPinUnlocked(true);
        showNotification('Acesso do Gestor Autorizado com Sucesso! 🔓');
        flushPendingSyncQueue(next)
          .then(() => {
            if (onRefreshCloudUsers) {
              return onRefreshCloudUsers();
            }
            return undefined;
          })
          .catch(() => {
            if (onRefreshCloudUsers) {
              onRefreshCloudUsers();
            }
          });
      } else {
        setPinError('Código PIN incorreto. Tente novamente.');
        setTimeout(() => setPinDigits(''), 700);
      }
    }
  };

  const handleBackspacePin = () => {
    setPinDigits((prev) => prev.slice(0, -1));
    setPinError(null);
  };

  const handleLockAdmin = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('equiflow_admin_pin_verified');
      sessionStorage.removeItem('equiflow_admin_pin');
    }
    setIsPinUnlocked(false);
    setPinDigits('');
    showNotification('Painel de Gestor Bloqueado! 🔒');
  };

  // Physical Keyboard support for PIN entry
  useEffect(() => {
    if (isPinUnlocked) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleEnterDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspacePin();
      } else if (e.key === 'Escape' && onGoToApp) {
        onGoToApp();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPinUnlocked, pinDigits]);

  // Navigation Subtabs (Default to 'users' to immediately see registrations)
  const [activeSubTab, setActiveSubTab] = useState<'finances' | 'users' | 'bookings' | 'competitions' | 'transport'>('users');

  // Transport Management Modal State
  const [showAddTransportModal, setShowAddTransportModal] = useState(false);
  const [trDriverName, setTrDriverName] = useState('');
  const [trPhone, setTrPhone] = useState('');
  const [trOriginCity, setTrOriginCity] = useState('');
  const [trOriginRegion, setTrOriginRegion] = useState<Region>('Lisboa & Tejo');
  const [trDestCity, setTrDestCity] = useState('');
  const [trDestRegion, setTrDestRegion] = useState<Region>('Algarve / Vilamoura');
  const [trDate, setTrDate] = useState('');
  const [trVehicleType, setTrVehicleType] = useState<TransportVehicleType>('Camião Médio (3 a 4 Cavalos)');
  const [trVehicleModel, setTrVehicleModel] = useState('');
  const [trSpots, setTrSpots] = useState(3);
  const [trPrice, setTrPrice] = useState(120);
  const [trLicense, setTrLicense] = useState(true);
  const [trNotes, setTrNotes] = useState('');

  // Competitions State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [searchCompQuery, setSearchCompQuery] = useState('');
  const [filterRegion, setFilterRegion] = useState<'Todas' | Region>('Todas');
  const [isSyncingFep, setIsSyncingFep] = useState(false);
  const [fepSyncNotice, setFepSyncNotice] = useState<string | null>(null);

  // Form State for Competitions
  const [compName, setCompName] = useState('');
  const [discipline, setDiscipline] = useState(DISCIPLINES[0]);
  const [location, setLocation] = useState('');
  const [region, setRegion] = useState<Region>('Lisboa & Tejo');
  const [dates, setDates] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [prizeMoney, setPrizeMoney] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Registered Users State (100% real data, zero fake mock people)
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>(
    initialPropUsers ?? []
  );

  useEffect(() => {
    if (initialPropUsers) {
      setRegisteredUsers(initialPropUsers);
    }
  }, [initialPropUsers]);

  const [userRoleFilter, setUserRoleFilter] = useState<'Todos' | RegisteredUser['role']>('Todos');
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showImportWhatsAppModal, setShowImportWhatsAppModal] = useState(false);
  const [whatsAppRawText, setWhatsAppRawText] = useState('');
  const [parsedName, setParsedName] = useState('');
  const [parsedPhone, setParsedPhone] = useState('');
  const [parsedRole, setParsedRole] = useState<RegisteredUser['role']>('Groom');
  const [parsedRegion, setParsedRegion] = useState<Region>('Lisboa & Tejo');
  const [parsedEmail, setParsedEmail] = useState('');

  // Form State for Adding New User
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<RegisteredUser['role']>('Cavaleiro');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserCity, setNewUserCity] = useState('');
  const [newUserRegion, setNewUserRegion] = useState<Region>('Lisboa & Tejo');
  const [newUserSubTitle, setNewUserSubTitle] = useState('');
  const [newUserVip, setNewUserVip] = useState(false);

  // Bookings Filter
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'Todos' | BookingStatus>('Todos');

  // Instagram 1st-Month Free VIP Promo Campaign Control
  const [promoStatus, setPromoStatus] = useState<PromoCampaignStatus>({
    enabled: true,
    maxSlots: 30,
    instaCount: 0,
    activeNow: true,
  });
  const [promoMaxSlotsInput, setPromoMaxSlotsInput] = useState<number>(30);
  const [isSavingPromo, setIsSavingPromo] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPromoCampaignStatus().then((status) => {
      if (!active) return;
      setPromoStatus(status);
      setPromoMaxSlotsInput(status.maxSlots);
    });
    return () => {
      active = false;
    };
  }, [registeredUsers.length]);

  const handleSavePromo = async (nextEnabled: boolean, nextMaxSlots: number) => {
    setIsSavingPromo(true);
    try {
      const cleanMax = Number.isFinite(nextMaxSlots) && nextMaxSlots >= 0 ? Math.floor(nextMaxSlots) : 30;
      const res = await updatePromoCampaignStatus({ enabled: nextEnabled, maxSlots: cleanMax });
      if (res.ok && res.data) {
        setPromoStatus(res.data);
        setPromoMaxSlotsInput(res.data.maxSlots);
        showNotification(
          res.data.activeNow
            ? `🎁 Campanha 1º Mês VIP Grátis ATIVA (limite: ${res.data.maxSlots === 0 ? 'sem limite' : `${res.data.maxSlots} vagas`}).`
            : '🔴 Campanha 1º Mês VIP Grátis DESATIVADA — o Instagram e o email automático já não oferecem mês grátis.'
        );
      } else {
        showNotification(`Erro ao atualizar campanha: ${res.error || 'tenta novamente'}`);
      }
    } finally {
      setIsSavingPromo(false);
    }
  };

  // Toast / Feedback
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setAdminNotice(msg);
    setTimeout(() => setAdminNotice(null), 4000);
  };

  // ---------------------------------------------------------------------------
  // Financial Computations (100% Real Data)
  // ---------------------------------------------------------------------------
  const totalBookingsValue = bookings.reduce((sum, b) => sum + (b.total || 0), 0);
  const totalPlatformFees = bookings.reduce((sum, b) => sum + (b.platformFee || 0), 0);
  const transportFees = transportRides.reduce(
    (sum, r) => sum + (r.bookingsCount || 0) * 3.5,
    0
  );
  const vipSubscriptionsRevenue = registeredUsers
    .filter((u) => u.isVip)
    .reduce((sum, u) => sum + (u.role === 'Cavaleiro' ? 29 : 25), 0);
  const totalNetProfit = totalPlatformFees + transportFees + vipSubscriptionsRevenue;
  const activeEscrowAmount = bookings
    .filter((b) => b.status !== 'Concluído' && b.status !== 'Recusado')
    .reduce((sum, b) => sum + (b.total || 0), 0);

  // ---------------------------------------------------------------------------
  // Transport Handlers
  // ---------------------------------------------------------------------------
  const handleSubmitTransportRide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trDriverName.trim() || !trOriginCity.trim() || !trDestCity.trim() || !trDate.trim()) {
      alert('Por favor preenche o nome do transportador, origem, destino e data.');
      return;
    }

    const newRide: TransportRide = {
      id: `ride-admin-${Date.now()}`,
      transporterName: trDriverName.trim(),
      transporterAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      transporterPhone: trPhone.trim() || '+351 939 210 794',
      transporterBadge: 'Transportador Verificado EquiFlow',
      verifiedLicenseDGAV: trLicense,
      vehicleType: trVehicleType,
      vehicleModel: trVehicleModel.trim() || 'Camião Equestre Profissional',
      vehiclePhoto: '/images/hero.jpg',
      originCity: trOriginCity.trim(),
      originRegion: trOriginRegion,
      destinationCity: trDestCity.trim(),
      destinationRegion: trDestRegion,
      departureDate: trDate.trim(),
      totalSpots: Math.max(1, Number(trSpots) || 2),
      availableSpots: Math.max(1, Number(trSpots) || 2),
      pricePerHorse: Math.max(1, Number(trPrice) || 100),
      currency: '€',
      amenities: ['Câmaras de Vigilância', 'Ventilação / Clima', 'Seguro Transporte Equino'],
      description: trNotes.trim() || 'Transporte equestre profissional com motorista experiente.',
      paymentMethodAccepted: 'Todos',
      isVip: false,
      bookingsCount: 0,
    };

    if (onAddTransportRide) {
      onAddTransportRide(newRide);
    }

    setTrDriverName('');
    setTrPhone('');
    setTrOriginCity('');
    setTrDestCity('');
    setTrDate('');
    setTrVehicleModel('');
    setTrNotes('');
    setShowAddTransportModal(false);
    showNotification(`Transporte "${newRide.transporterName}" (${newRide.originCity} → ${newRide.destinationCity}) adicionado com sucesso! 🚛`);
  };

  const handleDeleteTransportRideClick = (ride: TransportRide) => {
    if (window.confirm(`Tens a certeza que queres eliminar o transporte "${ride.transporterName}" (${ride.originCity} → ${ride.destinationCity})?`)) {
      if (onDeleteTransportRide) {
        onDeleteTransportRide(ride.id);
      }
      showNotification(`Transporte "${ride.transporterName}" eliminado com sucesso.`);
    }
  };

  const handleDeleteTransportRequestClick = (req: TransportRequest) => {
    if (window.confirm(`Tens a certeza que queres eliminar o pedido de transporte de "${req.authorName}"?`)) {
      if (onDeleteTransportRequest) {
        onDeleteTransportRequest(req.id);
      }
      showNotification(`Pedido de transporte de "${req.authorName}" eliminado.`);
    }
  };

  // ---------------------------------------------------------------------------
  // Competition Handlers
  // ---------------------------------------------------------------------------
  const resetCompForm = () => {
    setCompName('');
    setDiscipline(DISCIPLINES[0]);
    setLocation('');
    setRegion('Lisboa & Tejo');
    setDates('');
    setOrganizer('');
    setPrizeMoney('');
    setWebsite('');
    setDescription('');
    setFeatured(false);
    setFormError(null);
    setEditingCompId(null);
  };

  const handleOpenAddComp = () => {
    resetCompForm();
    setShowAddModal(true);
  };

  const handleOpenEditComp = (comp: Competition) => {
    setEditingCompId(comp.id);
    setCompName(comp.name);
    setDiscipline(comp.discipline);
    setLocation(comp.location);
    setRegion(comp.region);
    setDates(comp.dates);
    setOrganizer(comp.organizer);
    setPrizeMoney(comp.prizeMoney || '');
    setWebsite(comp.website || '');
    setDescription(comp.description || '');
    setFeatured(comp.featured);
    setFormError(null);
    setShowAddModal(true);
  };

  const handleSubmitComp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName.trim() || !location.trim() || !dates.trim() || !organizer.trim()) {
      setFormError('Por favor preenche todos os campos obrigatórios (*).');
      return;
    }

    if (editingCompId) {
      onUpdateCompetition(editingCompId, {
        name: compName.trim(),
        discipline,
        location: location.trim(),
        region,
        dates: dates.trim(),
        organizer: organizer.trim(),
        prizeMoney: prizeMoney.trim() || undefined,
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        featured,
      });
      showNotification(`Concurso "${compName}" atualizado com sucesso!`);
    } else {
      const newCompetition: Competition = {
        id: `comp-${Date.now()}`,
        name: compName.trim(),
        discipline,
        location: location.trim(),
        region,
        dates: dates.trim(),
        organizer: organizer.trim(),
        availableProsCount: Math.floor(Math.random() * 8) + 3,
        featured,
        prizeMoney: prizeMoney.trim() || undefined,
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        status: 'Agendado',
      };
      onCreateCompetition(newCompetition);
      showNotification(`Novo concurso "${compName}" criado e publicado!`);
    }

    setShowAddModal(false);
    resetCompForm();
  };

  // ---------------------------------------------------------------------------
  // User Handlers
  // ---------------------------------------------------------------------------
  const handleAddNewUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      alert('Por favor introduza o nome e email do novo utilizador.');
      return;
    }

    const newUser: RegisteredUser = {
      id: `usr-${Date.now()}`,
      name: newUserName.trim(),
      role: newUserRole,
      subTitle: newUserSubTitle.trim() || `${newUserRole} Registado na EquiFlow`,
      email: newUserEmail.trim(),
      phone: newUserPhone.trim() || '+351 910 000 000',
      city: newUserCity.trim() || 'Lisboa',
      region: newUserRegion,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      paymentMethod: '📱 MB WAY / Cartão Registado',
      paymentVerified: true,
      identityVerified: true,
      experienceVerified: true,
      isVip: newUserVip,
      registeredAt: 'Hoje',
      createdAtIso: new Date().toISOString(),
      accessStatus: 'aprovado',
    };

    const res = onAddUser ? await onAddUser(newUser) : undefined;
    if (res && !res.ok && !res.queued) {
      showNotification(`Erro ao inscrever ${newUser.name} na cloud: ${res.error || 'Erro de validação ou PIN.'}`);
      return;
    }

    const savedUser =
      res && res.data && typeof res.data === 'object' ? (res.data as RegisteredUser) : newUser;
    setRegisteredUsers((prev) => [savedUser, ...prev.filter((u) => u.id !== savedUser.id)]);
    setShowAddUserModal(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPhone('');
    setNewUserCity('');
    setNewUserSubTitle('');
    setNewUserVip(false);
    if (res?.queued) {
      showNotification(`Utilizador ${savedUser.name} guardado localmente para sincronização automática.`);
    } else {
      showNotification(`Utilizador ${savedUser.name} inscrito com sucesso no EquiFlow!`);
    }
  };

  const handleParseWhatsAppText = (text: string) => {
    setWhatsAppRawText(text);
    if (!text.trim()) return;

    // Detect Role
    let role: RegisteredUser['role'] = 'Cavaleiro';
    if (/tratador|groom/i.test(text)) role = 'Groom';
    else if (/ferrador/i.test(text)) role = 'Ferrador';
    else if (/veterin[áa]rio/i.test(text)) role = 'Veterinário';
    else if (/centro\s*h[íi]pico|coudelaria/i.test(text)) role = 'Centro Hípico';
    else if (/transporte|transportador/i.test(text)) role = 'Transportador';
    else if (/cavaleiro/i.test(text)) role = 'Cavaleiro';
    setParsedRole(role);

    // Detect Name
    const nameMatch = text.match(/(?:nome|👤)\s*[:-]\s*([^\n\r]+)/i);
    if (nameMatch) {
      setParsedName(nameMatch[1].trim());
    } else {
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length > 0 && !lines[0].includes(':') && lines[0].length < 40) {
        setParsedName(lines[0]);
      }
    }

    // Detect Phone
    const phoneMatch = text.match(/(?:telem[óo]vel|telefone|whatsapp|contacto|📱)\s*[:-]\s*([+0-9\s-]+)/i);
    if (phoneMatch) {
      setParsedPhone(phoneMatch[1].trim());
    } else {
      const anyPhone = text.match(/(?:\+351[\s-]?)?9[1236]\d[\s-]?\d{3}[\s-]?\d{3}/);
      if (anyPhone) setParsedPhone(anyPhone[0].trim());
    }

    // Detect Region
    const regionMatch = text.match(/(?:regi[ãa]o|localiza[çc][ãa]o|cidade|📍)\s*[:-]\s*([^\n\r]+)/i);
    if (regionMatch) {
      const found = regionMatch[1].trim();
      const match = REGIONS.find((r) => r.toLowerCase().includes(found.toLowerCase()) || found.toLowerCase().includes(r.toLowerCase()));
      if (match) setParsedRegion(match);
    }

    // Detect Email
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      setParsedEmail(emailMatch[1].trim());
    }
  };

  const handleConfirmImportWhatsApp = async (approvedImmediately: boolean = true) => {
    if (!parsedName.trim()) {
      alert('Por favor introduza pelo menos o nome da pessoa.');
      return;
    }

    const cleanName = parsedName.trim();
    const cleanPhone = parsedPhone.trim() || '+351 910 000 000';
    const cleanEmail = parsedEmail.trim() || `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'utilizador'}@equiflow-user.pt`;

    const newUser: RegisteredUser = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      role: parsedRole,
      subTitle: `${parsedRole} • Inscrição via WhatsApp`,
      email: cleanEmail,
      phone: cleanPhone,
      city: 'Lisboa',
      region: parsedRegion,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      paymentMethod: '📱 MB WAY / WhatsApp Confirmado',
      paymentVerified: true,
      identityVerified: true,
      experienceVerified: true,
      isVip: false,
      registeredAt: 'Hoje (WhatsApp)',
      createdAtIso: new Date().toISOString(),
      accessStatus: approvedImmediately ? 'aprovado' : 'pendente',
    };

    const res = onAddUser ? await onAddUser(newUser) : undefined;
    if (res && !res.ok && !res.queued) {
      showNotification(`Erro ao importar ${newUser.name} para a cloud: ${res.error || 'Erro de validação ou PIN.'}`);
      return;
    }

    const savedUser =
      res && res.data && typeof res.data === 'object' ? (res.data as RegisteredUser) : newUser;
    const cleanEmailNorm = cleanEmail.trim().toLowerCase();
    setRegisteredUsers((prev) => [
      savedUser,
      ...prev.filter(
        (u) => u.id !== savedUser.id && (!cleanEmailNorm || u.email?.trim().toLowerCase() !== cleanEmailNorm)
      ),
    ]);

    setShowImportWhatsAppModal(false);
    setWhatsAppRawText('');
    setParsedName('');
    setParsedPhone('');
    setParsedEmail('');
    if (res?.queued) {
      showNotification(`Utilizador ${savedUser.name} (${savedUser.role}) guardado localmente para sincronização automática.`);
    } else {
      showNotification(`Utilizador ${savedUser.name} (${savedUser.role}) importado com sucesso! ✅ ${approvedImmediately ? 'Acesso Aprovado!' : 'Aguardando validação.'}`);
    }
  };

  const handleToggleUserVerification = async (userId: string, type: 'identity' | 'vip') => {
    const targetUser = registeredUsers.find((u) => u.id === userId);
    if (!targetUser) return;

    const fields =
      type === 'identity'
        ? {
            identityVerified: !targetUser.identityVerified,
            paymentVerified: !targetUser.identityVerified,
          }
        : { isVip: !targetUser.isVip };

    onToggleVerification(userId, type === 'identity' ? 'identity' : 'experience');

    if (onUpdateUserFields) {
      const res = await onUpdateUserFields(userId, fields);
      if (res && !res.ok && !res.queued) {
        showNotification(`Erro ao guardar alteração na cloud para ${targetUser.name}: ${res.error || 'Verifica o PIN do Gestor.'}`);
        return;
      }
    }

    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...fields } : u))
    );

    if (type === 'identity') {
      const next = !targetUser.identityVerified;
      showNotification(`Verificação de identidade de ${targetUser.name} alterada para: ${next ? 'Validado ✅' : 'Pendente'}`);
    } else {
      const next = !targetUser.isVip;
      showNotification(`Estatuto VIP de ${targetUser.name}: ${next ? 'Ativado 👑' : 'Removido ❌'}`);
    }
  };

  const handleApproveUserAccess = async (userId: string) => {
    const targetUser = registeredUsers.find((u) => u.id === userId);
    const res = onApproveUser ? await onApproveUser(userId) : undefined;
    if (res && !res.ok && !res.queued) {
      showNotification(`Erro ao aprovar acesso de ${targetUser?.name || 'utilizador'}: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return;
    }
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, accessStatus: 'aprovado' } : u))
    );
    if (targetUser) {
      if (res?.queued) {
        showNotification(`Aprovação de ${targetUser.name} guardada localmente para sincronização automática.`);
      } else {
        showNotification(`Acesso de ${targetUser.name} aprovado com sucesso! ✅ O utilizador já pode aceder à plataforma.`);
      }
    }
  };

  const handleRejectUserAccess = async (userId: string) => {
    const targetUser = registeredUsers.find((u) => u.id === userId);
    const res = onRejectUser ? await onRejectUser(userId) : undefined;
    if (res && !res.ok && !res.queued) {
      showNotification(`Erro ao recusar acesso de ${targetUser?.name || 'utilizador'}: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return;
    }
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, accessStatus: 'bloqueado' } : u))
    );
    if (targetUser) {
      if (res?.queued) {
        showNotification(`Suspensão de ${targetUser.name} guardada localmente para sincronização automática.`);
      } else {
        showNotification(`Acesso de ${targetUser.name} recusado ou suspenso.`);
      }
    }
  };

  const handleDeleteUserAccount = async (user: RegisteredUser) => {
    if (!window.confirm(`Tens a certeza que queres eliminar permanentemente "${user.name}" (${user.role})?`)) {
      return;
    }
    const res = onDeleteUser ? await onDeleteUser(user.id) : undefined;
    if (res && !res.ok && !res.queued) {
      showNotification(`Erro ao eliminar ${user.name} na cloud: ${res.error || 'Verifica o PIN do Gestor.'}`);
      return;
    }
    setRegisteredUsers((prev) => prev.filter((u) => u.id !== user.id));
    showNotification(`"${user.name}" foi eliminado permanentemente da plataforma. 🗑️`);
  };

  const handleApproveAllPending = async () => {
    const pendingIds = registeredUsers
      .filter((u) => u.accessStatus === 'pendente')
      .map((u) => u.id);
    if (pendingIds.length === 0) return;

    let anyQueued = false;
    if (onApproveAllPending) {
      const res = await onApproveAllPending(pendingIds);
      if (res && !res.ok && !res.queued) {
        showNotification(`Erro ao aprovar todos os cadastros: ${res.error || 'Verifica o PIN do Gestor.'}`);
        return;
      }
      if (res?.queued) anyQueued = true;
    } else if (onApproveUser) {
      const approvedIds: string[] = [];
      let failedRes: CloudSyncResult | undefined;
      for (const id of pendingIds) {
        const res = await onApproveUser(id);
        if (res && !res.ok && !res.queued) {
          failedRes = res;
          break;
        }
        if (res?.queued) anyQueued = true;
        approvedIds.push(id);
      }
      if (failedRes) {
        if (approvedIds.length > 0) {
          const approvedSet = new Set(approvedIds);
          setRegisteredUsers((prev) =>
            prev.map((u) => (approvedSet.has(u.id) ? { ...u, accessStatus: 'aprovado' } : u))
          );
        }
        showNotification(`Erro ao aprovar cadastros na cloud: ${failedRes.error || 'Verifica o PIN do Gestor.'}`);
        return;
      }
    }

    const pendingSet = new Set(pendingIds);
    setRegisteredUsers((prev) =>
      prev.map((u) => (pendingSet.has(u.id) ? { ...u, accessStatus: 'aprovado' } : u))
    );
    if (anyQueued) {
      showNotification('Aprovação em lote guardada localmente para sincronização automática.');
    } else {
      showNotification('Todos os novos cadastros foram aprovados com sucesso! ✅');
    }
  };

  // ---------------------------------------------------------------------------
  // Filtered Lists
  // ---------------------------------------------------------------------------
  const filteredCompetitions = competitions.filter((c) => {
    if (filterRegion !== 'Todas' && c.region !== filterRegion) return false;
    if (searchCompQuery.trim()) {
      const q = searchCompQuery.toLowerCase();
      const match =
        c.name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.organizer.toLowerCase().includes(q) ||
        c.discipline.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const filteredUsers = registeredUsers.filter((u) => {
    if (userRoleFilter !== 'Todos' && u.role !== userRoleFilter) return false;
    if (searchUserQuery.trim()) {
      const q = searchUserQuery.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Real Bookings filtered by status (Zero fake mock bookings)
  const allDisplayBookings = bookings.filter((b) => {
    if (bookingStatusFilter === 'Todos') return true;
    return b.status === bookingStatusFilter;
  });

  // If Admin is locked with PIN, render the Security Gate
  if (!isPinUnlocked) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-8">
        <div className="bg-gradient-to-b from-[#142a20] via-[#1c3a2d] to-[#142a20] rounded-3xl p-8 sm:p-10 text-white max-w-md w-full shadow-2xl border border-emerald-500/30 text-center relative overflow-hidden">
          {/* Ambient Glow */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Logo & Vault Icon */}
          <div className="relative mx-auto w-20 h-20 mb-4">
            <img
              src="/images/equiflow-logo.png"
              alt="EquiFlow Backoffice"
              className="w-20 h-20 rounded-2xl object-cover shadow-2xl border-2 border-amber-300/40"
            />
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-tr from-[#9a5b32] to-[#c5a880] flex items-center justify-center shadow-md border-2 border-[#1c3a2d]">
              <Lock className="w-3.5 h-3.5 text-white" />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold uppercase tracking-wider text-emerald-300 border border-white/10 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Acesso Exclusivo do Gestor</span>
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight text-white mt-1">
            Site Administrativo EquiFlow
          </h2>
          <p className="text-white/70 text-xs mt-1.5 max-w-xs mx-auto leading-relaxed">
            Introduza o seu Código PIN de 4 dígitos para aceder aos números, lucros e dados confidenciais.
          </p>

          {/* 4 PIN Dots */}
          <div className="flex items-center justify-center gap-4 my-6">
            {[0, 1, 2, 3].map((idx) => {
              const isFilled = pinDigits.length > idx;
              return (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full transition-all duration-200 ${
                    pinError
                      ? 'bg-rose-500 scale-125 ring-4 ring-rose-500/30'
                      : isFilled
                      ? 'bg-emerald-400 scale-125 shadow-md shadow-emerald-400/50'
                      : 'bg-white/20 border-2 border-white/30'
                  }`}
                />
              );
            })}
          </div>

          {pinError ? (
            <p className="text-rose-400 text-xs font-bold mb-4">{pinError}</p>
          ) : (
            <p className="text-white/50 text-[11px] mb-4">Digite no teclado ou use o teclado numérico abaixo</p>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto mb-6">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleEnterDigit(num)}
                className="h-12 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-display font-bold text-lg transition-all border border-white/10 shadow-xs cursor-pointer flex items-center justify-center"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPinDigits('');
                setPinError(null);
              }}
              className="h-12 rounded-xl bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 text-xs font-bold transition-all border border-white/5 cursor-pointer flex items-center justify-center"
              title="Limpar"
            >
              C
            </button>
            <button
              type="button"
              onClick={() => handleEnterDigit('0')}
              className="h-12 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-display font-bold text-lg transition-all border border-white/10 shadow-xs cursor-pointer flex items-center justify-center"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspacePin}
              className="h-12 rounded-xl bg-white/5 hover:bg-white/15 active:scale-95 text-white/80 font-bold transition-all border border-white/5 cursor-pointer flex items-center justify-center"
              title="Apagar dígito"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Exit / Back to App */}
          {onGoToApp && (
            <button
              type="button"
              onClick={onGoToApp}
              className="inline-flex items-center gap-2 text-white/70 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Modo Cliente / Aplicação</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Notification */}
      {adminNotice && (
        <div className="fixed top-20 right-5 z-50 bg-[#1c3a2d] text-white px-5 py-3 rounded-xl shadow-xl border border-emerald-400/40 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-semibold">{adminNotice}</span>
        </div>
      )}

      {/* TOP HEADER: PORTAL DO GESTOR */}
      <section className="bg-gradient-to-r from-[#142a20] via-[#1c3a2d] to-[#244637] rounded-3xl p-6 sm:p-8 text-white shadow-lg border border-[#305946]/50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold uppercase tracking-wider mb-2.5 border border-white/10">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Painel de Controlo Central do Gestor • EquiFlow Tech</span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <img
                src="/images/equiflow-logo.png"
                alt="EquiFlow"
                className="w-11 h-11 rounded-xl object-cover shadow-md border border-emerald-400/30 shrink-0"
              />
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
                <span>🔐 Site Administrativo & Backoffice</span>
              </h1>
            </div>
            <p className="text-white/80 text-sm mt-1.5 max-w-2xl leading-relaxed">
              Supervisão total da plataforma: consulta de pessoas inscritas, faturação e lucros líquidos em tempo real, aprovação de reservas e gestão oficial de concursos equestres.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onGoToApp && (
              <button
                type="button"
                onClick={onGoToApp}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all cursor-pointer border border-white/20"
                title="Voltar a ver o site e a app como utilizador comum"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ver Modo Cliente / App</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLockAdmin}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold text-xs sm:text-sm transition-all cursor-pointer border border-rose-400/30 shadow-xs"
              title="Bloquear o painel imediatamente para ninguém aceder sem o PIN"
            >
              <Lock className="w-4 h-4 text-rose-300" />
              <span>Bloquear Painel</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddComp}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#b98b48] to-[#9a6f30] hover:from-[#a77c3d] hover:to-[#866027] text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Adicionar Concurso</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Strip inside Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/15">
          <div className="bg-white/10 rounded-xl p-3.5 border border-white/10">
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider block">
              Lucro Líquido EquiFlow
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold text-emerald-300 mt-1 block">
              {totalNetProfit.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €
            </span>
            <span className="text-[10px] text-white/60">Taxas e comissões já retidas</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveSubTab('users')}
            className="bg-white/10 hover:bg-white/20 transition-all rounded-xl p-3.5 border border-white/10 text-left cursor-pointer"
          >
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider block">
              Inscritos na Plataforma
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold text-white mt-1 block">
              {registeredUsers.length} Pessoas
            </span>
            <span className="text-[10px] text-emerald-300">Cavaleiros, Grooms &amp; Vets → Ver</span>
          </button>

          <div className="bg-white/10 rounded-xl p-3.5 border border-white/10">
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider block">
              Total Reservas Ativas
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold text-white mt-1 block">
              {allDisplayBookings.length} Reservas
            </span>
            <span className="text-[10px] text-white/60">Com Stripe, MB WAY e cartão</span>
          </div>

          <div className="bg-white/10 rounded-xl p-3.5 border border-white/10">
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider block">
              Concursos &amp; Transporte
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold text-[#f1ddba] mt-1 block">
              {competitions.length} Provas • {transportRides.length} Camiões
            </span>
            <span className="text-[10px] text-white/60">FEP, RFHE, FEI &amp; Logística</span>
          </div>
        </div>
      </section>

      {/* NAVIGATION TABS DO GESTOR */}
      <div className="bg-white rounded-2xl border border-[#e5dfd3] p-1.5 shadow-xs flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab('users')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all whitespace-nowrap ${
            activeSubTab === 'users'
              ? 'bg-[#1c3a2d] text-white shadow-xs'
              : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2]'
          }`}
        >
          <Users className="w-4 h-4 text-[#1c3a2d]" />
          <span>👥 Pessoas Inscritas ({registeredUsers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('transport')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all whitespace-nowrap ${
            activeSubTab === 'transport'
              ? 'bg-[#1c3a2d] text-white shadow-xs'
              : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2]'
          }`}
        >
          <Truck className={`w-4 h-4 ${activeSubTab === 'transport' ? 'text-emerald-300' : 'text-emerald-600'}`} />
          <span>🚛 Gerir Transporte ({transportRides.length + transportRequests.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('finances')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all whitespace-nowrap ${
            activeSubTab === 'finances'
              ? 'bg-[#1c3a2d] text-white shadow-xs'
              : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2]'
          }`}
        >
          <CreditCard className="w-4 h-4 text-[#c5a880]" />
          <span>💰 Números &amp; Lucros ({totalNetProfit.toFixed(2)} €)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('bookings')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all whitespace-nowrap ${
            activeSubTab === 'bookings'
              ? 'bg-[#1c3a2d] text-white shadow-xs'
              : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2]'
          }`}
        >
          <Calendar className="w-4 h-4 text-[#9a5b32]" />
          <span>📋 Todas as Reservas ({allDisplayBookings.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('competitions')}
          className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all whitespace-nowrap ${
            activeSubTab === 'competitions'
              ? 'bg-[#1c3a2d] text-white shadow-xs'
              : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2]'
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>🏆 Gerir Concursos ({competitions.length})</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* ABA 1: BASE DE NÚMEROS E LUCROS                                       */}
      {/* ===================================================================== */}
      {activeSubTab === 'finances' && (
        <section className="space-y-6">
          {/* Main Profit Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-emerald-50 via-white to-white p-5 rounded-2xl border border-emerald-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  Lucro Líquido EquiFlow
                </span>
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                  <DollarSign className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <span className="font-display text-3xl font-bold text-emerald-900">
                  {totalNetProfit.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €
                </span>
                <span className="text-xs text-emerald-700 block mt-1 font-medium">
                  Margem limpa e retida pela plataforma
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#e5dfd3] shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5c645e] uppercase tracking-wider">
                  Volume Transacionado
                </span>
                <span className="p-1.5 rounded-lg bg-[#f9f7f2] text-[#1c3a2d]">
                  <CreditCard className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <span className="font-display text-3xl font-bold text-[#1e2420]">
                  {totalBookingsValue.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €
                </span>
                <span className="text-xs text-[#5c645e] block mt-1">
                  Total bruto pago por cavaleiros
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                  Custódia Ativa (Escrow)
                </span>
                <span className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <span className="font-display text-3xl font-bold text-amber-900">
                  {activeEscrowAmount.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €
                </span>
                <span className="text-xs text-amber-700 block mt-1">
                  Protegido até o concurso terminar
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">
                  Subscrições VIP EquiFlow
                </span>
                <span className="p-1.5 rounded-lg bg-blue-100 text-blue-800">
                  <Crown className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <span className="font-display text-3xl font-bold text-blue-900">
                  {vipSubscriptionsRevenue.toFixed(2)} €
                  <span className="text-xs font-normal text-blue-700">/mês</span>
                </span>
                <span className="text-xs text-blue-700 block mt-1">
                  Receita mensal recorrente garantida
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown of Revenue Channels */}
          <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-lg text-[#1e2420] flex items-center gap-2">
              <span>📊 Divisão das 3 Fontes de Lucro da Plataforma</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]">
                <div className="flex items-center gap-2 text-[#1c3a2d] font-bold text-sm">
                  <span>🐴 1. Intermediação de Serviços</span>
                </div>
                <p className="text-xs text-[#5c645e] mt-1">
                  Taxa fixa EquiFlow de 3,50 € por reserva de tratadores, veterinários e ferradores.
                </p>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-[#5c645e]">Lucro Acumulado:</span>
                  <span className="font-bold text-emerald-700 text-base">{totalPlatformFees.toFixed(2)} €</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]">
                <div className="flex items-center gap-2 text-[#154332] font-bold text-sm">
                  <span>🚛 2. Vagas de Transporte DGAV</span>
                </div>
                <p className="text-xs text-[#5c645e] mt-1">
                  Taxa fixa EquiFlow de 3,50 € por cada vaga reservada em camiões ou carrinhas para concursos.
                </p>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-[#5c645e]">Lucro Acumulado:</span>
                  <span className="font-bold text-emerald-700 text-base">{transportFees.toFixed(2)} €</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]">
                <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                  <span>👑 3. Subscrições EquiFlow VIP</span>
                </div>
                <p className="text-xs text-[#5c645e] mt-1">
                  Destaque VIP (25 €/mês) e EquiFlow Team VIP (29 €/mês) com acesso gratuito para tratadores associados.
                </p>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-[#5c645e]">Receita Mensal:</span>
                  <span className="font-bold text-amber-700 text-base">{vipSubscriptionsRevenue.toFixed(2)} €/mês</span>
                </div>
              </div>
            </div>

            {/* Stripe Payouts Settlement */}
            <div className="mt-6 pt-6 border-t border-[#e5dfd3] flex flex-col sm:flex-row items-center justify-between gap-4 bg-emerald-50/50 p-4 rounded-xl border border-emerald-200">
              <div>
                <span className="text-xs font-bold text-emerald-900 block">
                  💳 Liquidações Automáticas via Stripe (Cartão & MB WAY)
                </span>
                <span className="text-xs text-emerald-700 mt-0.5 block">
                  As taxas de serviço (3,50 €) e subscrições VIP são transferidas automaticamente para a conta bancária configurada no teu painel Stripe.
                </span>
              </div>
              <a
                href="https://dashboard.stripe.com/"
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs sm:text-sm rounded-xl cursor-pointer shadow-xs whitespace-nowrap"
              >
                Abrir Painel Stripe ({totalNetProfit.toFixed(2)} €)
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* ABA 2: TODAS AS PESSOAS INSCRITAS (UTILIZADORES)                       */}
      {/* ===================================================================== */}
      {activeSubTab === 'users' && (
        <section className="space-y-4">
          {/* Instagram 1st Month Free VIP Campaign Switch */}
          <div
            className={`p-4 rounded-2xl border-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs ${
              promoStatus.activeNow
                ? 'bg-amber-50/70 border-amber-300'
                : 'bg-neutral-50 border-neutral-300'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-sm sm:text-base text-[#1e2420]">
                  🎁 Campanha Instagram — 1º Mês VIP Grátis
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                    promoStatus.activeNow
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {promoStatus.activeNow ? '🟢 Ativa' : '🔴 Desativada'}
                </span>
                <span className="text-xs font-semibold text-[#5c645e]">
                  ({promoStatus.instaCount}
                  {promoStatus.maxSlots > 0 ? ` / ${promoStatus.maxSlots} vagas usadas` : ' inscritos via Instagram'})
                </span>
              </div>
              <p className="text-xs text-[#5c645e]">
                {promoStatus.activeNow
                  ? 'Quem se registar pelo link do Instagram vê a oferta e recebe o email automático de "1º Mês VIP Garantido". Desliga automaticamente ao atingir o limite.'
                  : 'Oferta encerrada: o link do Instagram e o email automático agora enviam apenas a confirmação normal de cadastro (sem 1º mês grátis).'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-white border border-[#e5dfd3] rounded-xl px-2.5 py-1.5 text-xs">
                <span className="text-[#5c645e] font-semibold">Limite:</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={promoMaxSlotsInput}
                  onChange={(e) => setPromoMaxSlotsInput(Math.max(0, Number(e.target.value)))}
                  className="w-16 px-1.5 py-0.5 rounded border border-[#e5dfd3] text-center font-bold text-[#1e2420]"
                  aria-label="Limite de vagas 1º mês VIP grátis"
                />
                <button
                  type="button"
                  disabled={isSavingPromo}
                  onClick={() => handleSavePromo(promoStatus.enabled, promoMaxSlotsInput)}
                  className="px-2 py-1 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-[11px] cursor-pointer disabled:opacity-50"
                >
                  Guardar
                </button>
              </div>

              <button
                type="button"
                disabled={isSavingPromo}
                onClick={() => handleSavePromo(!promoStatus.enabled, promoMaxSlotsInput)}
                className={`px-3.5 py-2 rounded-xl font-bold text-xs shadow-xs cursor-pointer transition-all disabled:opacity-50 ${
                  promoStatus.enabled
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isSavingPromo
                  ? 'A atualizar...'
                  : promoStatus.enabled
                  ? 'Desativar 1º Mês Grátis'
                  : 'Reativar 1º Mês Grátis'}
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-[#e5dfd3] flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchUserQuery}
                onChange={(e) => setSearchUserQuery(e.target.value)}
                placeholder="Pesquisar por nome, email, cidade ou telefone..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
              {(['Todos', 'Cavaleiro', 'Groom', 'Ferrador', 'Veterinário', 'Centro Hípico', 'Transportador'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setUserRoleFilter(role)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    userRoleFilter === role
                      ? 'bg-[#1c3a2d] text-white shadow-xs'
                      : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2] border border-transparent'
                  }`}
                >
                  {role}
                </button>
              ))}

              {onRefreshCloudUsers && (
                <button
                  type="button"
                  onClick={async () => {
                    await onRefreshCloudUsers();
                    showNotification('Registos sincronizados com a Cloud em tempo real! 🟢');
                  }}
                  disabled={isSyncingCloud}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg cursor-pointer ml-auto shadow-xs transition-all disabled:opacity-50"
                  title="Atualizar lista com os dados vindos de visitantes e telemóveis"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'A Sincronizar...' : '🔄 Atualizar Cadastros'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setWhatsAppRawText('');
                  setParsedName('');
                  setParsedPhone('');
                  setParsedEmail('');
                  setShowImportWhatsAppModal(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs transition-colors ${
                  !onRefreshCloudUsers ? 'ml-auto' : ''
                }`}
                title="Colar mensagem que recebeu no WhatsApp para registar e aprovar imediatamente"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>📲 Importar do WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddUserModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#9a5b32] hover:bg-[#834c26] text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Inscrever Utilizador</span>
              </button>
            </div>
          </div>

          {/* PENDING APPROVAL ALERT BANNER */}
          {registeredUsers.filter((u) => u.accessStatus === 'pendente').length > 0 && (
            <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 border-2 border-amber-400 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-fade-in text-[#1e2420]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#142a20] flex items-center gap-2">
                    <span>⚠️ Atenção Gestor: {registeredUsers.filter((u) => u.accessStatus === 'pendente').length} novo(s) registo(s) a aguardar aprovação!</span>
                    <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-extrabold uppercase">
                      Pendente
                    </span>
                  </h4>
                  <p className="text-xs text-[#4a554f] mt-0.5">
                    Estes membros criaram a conta mas <strong>não conseguem aceder à plataforma</strong> até que você clique em "Aprovar Acesso".
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleApproveAllPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center"
              >
                <Check className="w-4 h-4" />
                <span>Aprovar Todos ({registeredUsers.filter((u) => u.accessStatus === 'pendente').length})</span>
              </button>
            </div>
          )}

          {/* Users Table */}
          <div className="bg-white rounded-2xl border border-[#e5dfd3] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f9f7f2] border-b border-[#e5dfd3] text-[#5c645e] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Utilizador / Nome</th>
                    <th className="py-3 px-4">Função</th>
                    <th className="py-3 px-4">Estado de Acesso</th>
                    <th className="py-3 px-4">Contactos</th>
                    <th className="py-3 px-4">Localidade</th>
                    <th className="py-3 px-4">Pagamento Obrigatório</th>
                    <th className="py-3 px-4">Identidade / VIP</th>
                    <th className="py-3 px-4 text-right">Ações do Gestor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5dfd3]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 px-4 text-center text-[#5c645e]">
                        <div className="space-y-2 max-w-md mx-auto">
                          <span className="text-3xl block">👥</span>
                          <p className="font-bold text-sm text-[#1e2420]">
                            Nenhuma pessoa registada de momento
                          </p>
                          <p className="text-xs">
                            A plataforma está limpa e pronta para lançamento (zero contas fictícias). Novos cadastros aparecerão aqui automaticamente ou podes adicionar manualmente acima.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#fdfcf9] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-9 h-9 rounded-full object-cover border border-[#e5dfd3] shrink-0"
                          />
                          <div>
                            <span className="font-bold text-sm text-[#1e2420] block">
                              {user.name}
                            </span>
                            <span className="text-[11px] text-[#5c645e] block">
                              {user.subTitle}
                            </span>
                            {user.nif && (
                              <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-bold">
                                ✓ NIF: {user.nif}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          user.role === 'Cavaleiro'
                            ? 'bg-amber-100 text-amber-900'
                            : user.role === 'Groom'
                            ? 'bg-emerald-100 text-emerald-900'
                            : user.role === 'Veterinário'
                            ? 'bg-rose-100 text-rose-900'
                            : user.role === 'Ferrador'
                            ? 'bg-blue-100 text-blue-900'
                            : user.role === 'Transportador'
                            ? 'bg-purple-100 text-purple-900'
                            : 'bg-zinc-100 text-zinc-900'
                        }`}>
                          {user.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {user.accessStatus === 'pendente' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 animate-pulse shadow-2xs">
                            <Clock className="w-3 h-3 text-amber-700" />
                            Aguardando Aprovação
                          </span>
                        ) : user.accessStatus === 'bloqueado' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                            <Lock className="w-3 h-3 text-rose-600" />
                            Bloqueado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Acesso Aprovado
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[#1e2420]">
                          <Mail className="w-3 h-3 text-[#5c645e]" />
                          <span>{user.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[#5c645e]">
                          <Phone className="w-3 h-3 text-[#5c645e]" />
                          <span>{user.phone}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-medium text-[#1e2420] block">{user.city}</span>
                        <span className="text-[10px] text-[#5c645e] block">{user.region}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {user.paymentMethod}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {user.identityVerified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800" title="Identidade Verificada">
                              <ShieldCheck className="w-3 h-3 text-emerald-700" /> Validado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Pendente
                            </span>
                          )}

                          {user.isVip && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-950 border border-amber-300">
                              <Crown className="w-3 h-3 fill-amber-950 text-amber-950" /> VIP
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {(() => {
                            const rawDigits = (user.phone || '').replace(/\D/g, '');
                            let waNumber = rawDigits.startsWith('00') ? rawDigits.slice(2) : rawDigits;
                            if (waNumber.length === 9) {
                              const isSpain =
                                (user.region || '').toLowerCase().includes('espanha') ||
                                /^[67]/.test(waNumber);
                              waNumber = `${isSpain ? '34' : '351'}${waNumber}`;
                            }
                            if (!waNumber) {
                              return (
                                <span
                                  className="px-2 py-1.5 text-xs bg-[#f1ede4] text-[#5c645e] border border-[#e5dfd3] rounded-lg flex items-center gap-1 opacity-60 cursor-not-allowed"
                                  title="Cliente sem número de telemóvel registado"
                                >
                                  <span>📲 Sem nº</span>
                                </span>
                              );
                            }
                            return (
                              <a
                                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                                  `Olá ${user.name}! Sou o Gestor da EquiFlow (+351 939 210 794). O teu registo de ${user.role} foi recebido e analisado com sucesso!`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-1.5 text-xs bg-[#25D366]/15 hover:bg-[#25D366]/25 text-emerald-900 border border-emerald-400/40 rounded-lg flex items-center gap-1 transition-all"
                                title={`Enviar WhatsApp direto para ${user.name} (+${waNumber})`}
                              >
                                <span>📲 WhatsApp</span>
                              </a>
                            );
                          })()}

                          {user.accessStatus === 'pendente' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveUserAccess(user.id)}
                                className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-xs flex items-center gap-1 transition-all cursor-pointer"
                                title="Aprovar e conceder acesso imediato ao utilizador"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Aprovar Acesso</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectUserAccess(user.id)}
                                className="px-2.5 py-1.5 text-xs font-semibold bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg transition-colors cursor-pointer"
                                title="Recusar registo"
                              >
                                Recusar
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleUserVerification(user.id, 'identity')}
                                className="px-2 py-1 text-[11px] font-bold bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] rounded-lg cursor-pointer"
                                title="Alternar verificação de identidade"
                              >
                                {user.identityVerified ? 'Remover Selo' : 'Aprovar CC'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleUserVerification(user.id, 'vip')}
                                className="px-2 py-1 text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg cursor-pointer"
                                title="Alternar subscrição VIP"
                              >
                                {user.isVip ? 'Remover VIP' : '+ VIP'}
                              </button>
                              {user.accessStatus === 'aprovado' && (
                                <button
                                  type="button"
                                  onClick={() => handleRejectUserAccess(user.id)}
                                  className="px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="Suspender acesso"
                                >
                                  Bloquear
                                </button>
                              )}
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteUserAccount(user)}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Eliminar conta permanentemente"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* ABA 3: TODAS AS RESERVAS E SERVIÇOS                                   */}
      {/* ===================================================================== */}
      {activeSubTab === 'bookings' && (
        <section className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-[#e5dfd3] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                Histórico Geral de Reservas & Contratações
              </h3>
              <p className="text-xs text-[#5c645e]">
                Todas as reservas efetuadas entre cavaleiros e profissionais com meios de pagamento verificados.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {(['Todos', 'Confirmado', 'Pedido', 'Concluído', 'Recusado'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingStatusFilter(status as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    bookingStatusFilter === status
                      ? 'bg-[#1c3a2d] text-white shadow-xs'
                      : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f9f7f2]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#e5dfd3] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f9f7f2] border-b border-[#e5dfd3] text-[#5c645e] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ref. / Concurso</th>
                    <th className="py-3 px-4">Profissional Contratado</th>
                    <th className="py-3 px-4">Data / Duração</th>
                    <th className="py-3 px-4">Total Pago</th>
                    <th className="py-3 px-4 text-emerald-700">Comissão EquiFlow (Lucro)</th>
                    <th className="py-3 px-4">Valor Prestador</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Ação do Gestor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5dfd3]">
                  {allDisplayBookings.map((bk) => (
                    <tr key={bk.id} className="hover:bg-[#fdfcf9] transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[11px] font-bold text-[#9a5b32] block">
                          #{bk.id.toUpperCase()}
                        </span>
                        <span className="font-semibold text-sm text-[#1e2420] block">
                          {bk.eventOrLocation}
                        </span>
                        <span className="text-[10px] text-[#5c645e] block">
                          {bk.notes}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <img
                            src={bk.professionalAvatar}
                            alt={bk.professionalName}
                            className="w-8 h-8 rounded-full object-cover border border-[#e5dfd3]"
                          />
                          <div>
                            <span className="font-bold text-[#1e2420] block">{bk.professionalName}</span>
                            <span className="text-[10px] text-[#5c645e] block">{bk.professionalCategory}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-[#1e2420] block">{bk.startDate}</span>
                        <span className="text-[11px] text-[#5c645e] block">
                          {bk.days} dia(s) • {bk.horsesCount} cavalo(s)
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-sm text-[#1e2420]">
                        {bk.total.toFixed(2)} €
                        <span className="text-[10px] font-normal text-emerald-700 block">
                          {bk.paymentMethod}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-sm text-emerald-700 bg-emerald-50/50">
                        + {bk.platformFee.toFixed(2)} €
                      </td>

                      <td className="py-3.5 px-4 font-medium text-[#1e2420]">
                        {(bk.total - bk.platformFee).toFixed(2)} €
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          bk.status === 'Confirmado' || bk.status === 'Pago (MB WAY)'
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : bk.status === 'Concluído'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                            : bk.status === 'Recusado'
                            ? 'bg-rose-100 text-rose-900 border border-rose-200'
                            : 'bg-zinc-100 text-zinc-900'
                        }`}>
                          {bk.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {bk.status !== 'Concluído' ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (onUpdateBookingStatus) {
                                onUpdateBookingStatus(bk.id, 'Concluído');
                              }
                              showNotification(`Reserva #${bk.id} marcada como CONCLUÍDA. Pagamento libertado!`);
                            }}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg cursor-pointer shadow-xs whitespace-nowrap"
                          >
                            Libertar Pagamento
                          </button>
                        ) : (
                          <span className="text-[11px] font-bold text-emerald-700 flex items-center justify-end gap-1">
                            <Check className="w-3.5 h-3.5" /> Pago ao Prestador
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* ABA 4: GERIR CONCURSOS E PROVAS OFICIAIS                               */}
      {/* ===================================================================== */}
      {activeSubTab === 'competitions' && (
        <section className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-[#e5dfd3] flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchCompQuery}
                onChange={(e) => setSearchCompQuery(e.target.value)}
                placeholder="Pesquisar concurso, local, organizador..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={filterRegion}
                onChange={(e) => setFilterRegion(e.target.value as 'Todas' | Region)}
                className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
              >
                <option value="Todas">Todas as Regiões</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={async () => {
                  setIsSyncingFep(true);
                  setFepSyncNotice(null);
                  try {
                    const res = await syncFepCompetitionsInCloud({ sendEmails: false });
                    if (res.ok) {
                      if (onReplaceCompetitions && res.competitions.length > 0) {
                        onReplaceCompetitions(res.competitions);
                      }
                      setFepSyncNotice(
                        res.addedCount > 0
                          ? `✅ ${res.addedCount} novo(s) concurso(s) FEP/FEI 2027 sincronizado(s) e guardado(s) na base de dados (${res.totalCount} total na app)!`
                          : `✅ Calendário FEP/FEI 2027 já está 100% atualizado na base de dados (${res.totalCount} concursos ativos)!`
                      );
                    } else {
                      setFepSyncNotice(`❌ Erro ao sincronizar FEP: ${res.error || 'tenta novamente.'}`);
                    }
                  } finally {
                    setIsSyncingFep(false);
                    setTimeout(() => setFepSyncNotice(null), 7000);
                  }
                }}
                disabled={isSyncingFep}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-[#b98b48] to-[#9a6f30] text-white rounded-xl text-xs sm:text-sm font-bold hover:opacity-90 cursor-pointer whitespace-nowrap shadow-xs disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncingFep ? 'animate-spin' : ''}`} />
                {isSyncingFep ? 'A sincronizar...' : 'Sincronizar FEP/FEI'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  setIsSyncingFep(true);
                  setFepSyncNotice(null);
                  try {
                    const res = await syncFepCompetitionsInCloud({ sendEmails: true });
                    if (res.ok) {
                      if (onReplaceCompetitions && res.competitions.length > 0) {
                        onReplaceCompetitions(res.competitions);
                      }
                      const sent = res.emailReport?.sentCount ?? 0;
                      const totalRec = res.emailReport?.totalRecipients ?? 0;
                      setFepSyncNotice(
                        `✅ Concursos FEP/FEI atualizados (${res.totalCount} na app) e enviados por email para ${sent}/${totalRec} clientes registados via Brevo!`
                      );
                    } else {
                      setFepSyncNotice(`❌ Erro ao sincronizar/enviar emails: ${res.error || 'tenta novamente.'}`);
                    }
                  } finally {
                    setIsSyncingFep(false);
                    setTimeout(() => setFepSyncNotice(null), 8000);
                  }
                }}
                disabled={isSyncingFep}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shadow-xs disabled:opacity-60"
                title="Sincronizar concursos FEP/FEI 2027 na base de dados e enviar email com o calendário a todos os clientes"
              >
                <span>📧 Sincronizar + Emails</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddComp}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shadow-xs"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Novo Concurso</span>
              </button>
            </div>
          </div>

          {fepSyncNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{fepSyncNotice}</span>
            </div>
          )}

          {/* Competitions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCompetitions.map((comp) => (
              <div
                key={comp.id}
                className={`bg-white rounded-2xl border transition-all p-5 flex flex-col justify-between gap-3 shadow-xs ${
                  comp.featured ? 'border-[#9a5b32] ring-2 ring-[#9a5b32]/20' : 'border-[#e5dfd3]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#f1ede4] text-[#1c3a2d]">
                          {comp.discipline}
                        </span>
                        {comp.featured && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            Destaque na Home
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-lg text-[#1e2420] mt-1.5">
                        {comp.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditComp(comp)}
                        title="Editar Concurso"
                        className="p-2 text-[#5c645e] hover:text-[#1c3a2d] hover:bg-[#f1ede4] rounded-lg cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Tem a certeza que deseja eliminar o concurso "${comp.name}"?`)) {
                            onDeleteCompetition(comp.id);
                            showNotification(`Concurso "${comp.name}" eliminado com sucesso.`);
                          }
                        }}
                        title="Eliminar Concurso"
                        className="p-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-[#5c645e]">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#9a5b32] shrink-0" />
                      <span className="font-medium text-[#1e2420]">{comp.location}</span>
                      <span>({comp.region})</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#1c3a2d] shrink-0" />
                      <span className="font-semibold text-[#1e2420]">{comp.dates}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-[#5c645e] shrink-0" />
                      <span>Organizador: {comp.organizer}</span>
                    </div>

                    {comp.prizeMoney && (
                      <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                        <DollarSign className="w-3.5 h-3.5 shrink-0" />
                        <span>Prémios: {comp.prizeMoney}</span>
                      </div>
                    )}

                    {comp.description && (
                      <p className="pt-2 text-[#5c645e] italic border-t border-[#f1ede4]">
                        "{comp.description}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#e5dfd3] text-xs">
                  <span className="font-bold text-[#1c3a2d]">
                    {comp.availableProsCount} tratadores disponíveis na zona
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateCompetition(comp.id, { featured: !comp.featured });
                      showNotification(`Destaque do concurso "${comp.name}" atualizado!`);
                    }}
                    className={`inline-flex items-center gap-1 font-bold cursor-pointer ${
                      comp.featured ? 'text-[#9a5b32] hover:text-[#7e4825]' : 'text-[#5c645e] hover:text-[#1c3a2d]'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${comp.featured ? 'fill-current' : ''}`} />
                    {comp.featured ? 'Remover Destaque' : 'Destacar na Página Inicial'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* ABA 5: GERIR TRANSPORTE (ADICIONAR E ELIMINAR VIAGENS & PEDIDOS)      */}
      {/* ===================================================================== */}
      {activeSubTab === 'transport' && (
        <section className="space-y-6">
          {/* Header & Add Button */}
          <div className="bg-white p-5 rounded-2xl border border-[#e5dfd3] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div>
              <h3 className="font-display font-bold text-lg text-[#1e2420] flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-700" />
                <span>Gestão de Transporte Equestre</span>
              </h3>
              <p className="text-xs text-[#5c645e] mt-0.5">
                Adicione novos camiões/rotas oficiais ou elimine viagens e pedidos de transporte publicados na plataforma.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddTransportModal(true)}
              className="px-4 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Adicionar Transporte / Camião</span>
            </button>
          </div>

          {/* 1. Viagens / Camiões Ativos */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-[#1e2420] uppercase tracking-wider">
              🚛 Viagens &amp; Camiões Disponíveis ({transportRides.length})
            </h4>

            {transportRides.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e5dfd3] p-10 text-center space-y-3">
                <span className="text-4xl block">🚛</span>
                <p className="font-bold text-sm text-[#1e2420]">Ainda não existem transportes publicados</p>
                <p className="text-xs text-[#5c645e] max-w-md mx-auto">
                  A lista está limpa sem motoristas de teste. Clique no botão acima para adicionar o primeiro camião/viagem real.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {transportRides.map((ride) => (
                  <div
                    key={ride.id}
                    className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-[#1c3a2d]/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-base text-[#1e2420]">
                            {ride.transporterName}
                          </span>
                          {ride.verifiedLicenseDGAV && (
                            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                              ✓ Licença DGAV
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-[#1c3a2d]">
                          📍 {ride.originCity} → {ride.destinationCity}
                        </p>
                        <p className="text-xs text-[#5c645e]">
                          📅 {ride.departureDate} • {ride.vehicleType} ({ride.vehicleModel})
                        </p>
                        <p className="text-xs text-[#5c645e]">
                          📞 {ride.transporterPhone} • 🐴 {ride.availableSpots}/{ride.totalSpots} vagas • <strong>{ride.pricePerHorse} €/cavalo</strong>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteTransportRideClick(ride)}
                        className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
                        title="Eliminar este transporte"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {ride.description && (
                      <p className="text-xs text-[#5c645e] pt-2 border-t border-[#f1ede4]">
                        {ride.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Pedidos de Transporte de Cavaleiros */}
          <div className="space-y-3 pt-2">
            <h4 className="font-display font-bold text-sm text-[#1e2420] uppercase tracking-wider">
              📋 Pedidos de Transporte de Cavaleiros ({transportRequests.length})
            </h4>

            {transportRequests.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 text-center text-xs text-[#5c645e]">
                Nenhum pedido de transporte pendente de momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {transportRequests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl border border-[#e5dfd3] p-4 shadow-xs flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1e2420]">{req.authorName}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          {req.urgency}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#1c3a2d]">
                        📍 {req.origin} → {req.destination}
                      </p>
                      <p className="text-xs text-[#5c645e]">
                        📅 {req.targetDate} • 🐴 {req.horsesCount} cavalo(s) • 📞 {req.authorPhone}
                      </p>
                      {req.notes && <p className="text-xs text-[#5c645e] italic">"{req.notes}"</p>}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteTransportRequestClick(req)}
                      className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
                      title="Eliminar pedido de transporte"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* MODAL: ADICIONAR TRANSPORTE / CAMIÃO                                  */}
      {/* ===================================================================== */}
      {showAddTransportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#e5dfd3] space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#1c3a2d] text-white flex items-center justify-center">
                  <Truck className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xl text-[#1e2420]">
                    Adicionar Novo Transporte
                  </h3>
                  <p className="text-xs text-[#5c645e]">
                    Publicar rota / camião oficial diretamente no EquiFlow Transporte
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTransportModal(false)}
                className="p-2 text-[#5c645e] hover:bg-[#f1ede4] rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTransportRide} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Nome do Transportador / Empresa *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Lusitano Horse Transport"
                    value={trDriverName}
                    onChange={(e) => setTrDriverName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Telemóvel / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+351 912 345 678"
                    value={trPhone}
                    onChange={(e) => setTrPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Cidade de Origem *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Lisboa / Cascais"
                    value={trOriginCity}
                    onChange={(e) => setTrOriginCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Região de Origem</label>
                  <select
                    value={trOriginRegion}
                    onChange={(e) => setTrOriginRegion(e.target.value as Region)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Cidade de Destino *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Vilamoura / Vejer (Espanha)"
                    value={trDestCity}
                    onChange={(e) => setTrDestCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Região de Destino</label>
                  <select
                    value={trDestRegion}
                    onChange={(e) => setTrDestRegion(e.target.value as Region)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Data de Partida *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 15 Dez 2026"
                    value={trDate}
                    onChange={(e) => setTrDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Vagas (Cavalos) *</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={trSpots}
                    onChange={(e) => setTrSpots(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Preço / Cavalo (€) *</label>
                  <input
                    type="number"
                    min={1}
                    value={trPrice}
                    onChange={(e) => setTrPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Tipo de Viatura</label>
                  <select
                    value={trVehicleType}
                    onChange={(e) => setTrVehicleType(e.target.value as TransportVehicleType)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  >
                    <option value="Camião Grande (5 a 9 Cavalos)">Camião Grande (5 a 9 Cavalos)</option>
                    <option value="Camião Médio (3 a 4 Cavalos)">Camião Médio (3 a 4 Cavalos)</option>
                    <option value="Van / Carrinha de 2 Cavalos">Van / Carrinha de 2 Cavalos</option>
                    <option value="Reboque / Trailer">Reboque / Trailer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">Modelo / Marca</label>
                  <input
                    type="text"
                    placeholder="Ex: Mercedes Actros / Krismar"
                    value={trVehicleModel}
                    onChange={(e) => setTrVehicleModel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1e2420] mb-1">Observações / Paragens</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Passa pela Golegã e Évora. Câmaras nas boxes e ar condicionado."
                  value={trNotes}
                  onChange={(e) => setTrNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={trLicense}
                  onChange={(e) => setTrLicense(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-700 cursor-pointer"
                />
                <span className="font-bold text-emerald-950 text-xs">
                  ✓ Licença DGAV &amp; Seguro de Transporte Equino Verificados
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowAddTransportModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-[#5c645e] hover:bg-[#f9f7f2] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold cursor-pointer shadow-md"
                >
                  Publicar Transporte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: ADICIONAR / EDITAR CONCURSO                                    */}
      {/* ===================================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#e5dfd3] space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#1c3a2d] text-white flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xl text-[#1e2420]">
                    {editingCompId ? 'Editar Concurso Oficial' : 'Adicionar Novo Concurso'}
                  </h3>
                  <p className="text-xs text-[#5c645e]">
                    Preencha os dados oficiais da prova para o calendário FEP / FEI / RFHE
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 text-[#5c645e] hover:text-[#1e2420] rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitComp} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-[#1e2420] mb-1">
                  Nome Oficial do Concurso *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: CSN-A Sociedade Hípica Portuguesa ou CSI 3* Vilamoura"
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Disciplina Equestre *
                  </label>
                  <select
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Região Geográfica *
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value as Region)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Local / Instalações *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Campo Grande, Lisboa"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Datas Oficiais *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 28 a 30 de Novembro 2026"
                    value={dates}
                    onChange={(e) => setDates(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Entidade Organizadora *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Sociedade Hípica Portuguesa / FEP"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Prémios Monetários (€)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 15.000 €"
                    value={prizeMoney}
                    onChange={(e) => setPrizeMoney(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1e2420] mb-1">
                  Website / Link Inscrição FEP
                </label>
                <input
                  type="url"
                  placeholder="https://fep.pt ou link oficial"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1e2420] mb-1">
                  Notas Adicionais / Informação aos Tratadores
                </label>
                <textarea
                  rows={2}
                  placeholder="Informações sobre boxes, piso, horários e veterinário de serviço..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-amber-300 bg-amber-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
                <span className="font-bold text-amber-950 text-xs">
                  ⭐ Destacar este concurso na Página Inicial da EquiFlow
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-[#5c645e] hover:bg-[#f9f7f2] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold cursor-pointer shadow-md"
                >
                  {editingCompId ? 'Guardar Alterações' : 'Criar Concurso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: INSCREVER NOVO UTILIZADOR MANUALMENTE                          */}
      {/* ===================================================================== */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#e5dfd3] space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#9a5b32] text-white flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xl text-[#1e2420]">
                    Inscrever Novo Utilizador
                  </h3>
                  <p className="text-xs text-[#5c645e]">
                    Adicionar conta de cavaleiro, tratador, ferrador ou veterinário
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="p-2 text-[#5c645e] hover:text-[#1e2420] rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddNewUser} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-[#1e2420] mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: João Ferreira de Melo"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Tipo de Conta / Função *
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                  >
                    <option value="Cavaleiro">Cavaleiro / Dono de Cavalos</option>
                    <option value="Groom">Groom / Tratador</option>
                    <option value="Ferrador">Ferrador</option>
                    <option value="Veterinário">Veterinário</option>
                    <option value="Centro Hípico">Centro Hípico / Coudelaria</option>
                    <option value="Transportador">Transportador DGAV</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Região *
                  </label>
                  <select
                    value={newUserRegion}
                    onChange={(e) => setNewUserRegion(e.target.value as Region)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="email@exemplo.pt"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1e2420] mb-1">
                    Telefone / MB WAY
                  </label>
                  <input
                    type="tel"
                    placeholder="+351 912 345 678"
                    value={newUserPhone}
                    onChange={(e) => setNewUserPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1e2420] mb-1">
                  Cidade / Concelho
                </label>
                <input
                  type="text"
                  placeholder="Ex: Cascais, Golegã, Vilamoura..."
                  value={newUserCity}
                  onChange={(e) => setNewUserCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1e2420] mb-1">
                  Título / Descrição Curta
                </label>
                <input
                  type="text"
                  placeholder="Ex: Cavaleiro Amador • 2 Cavalos de Obstáculos"
                  value={newUserSubTitle}
                  onChange={(e) => setNewUserSubTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] bg-[#fdfcf9]"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-amber-300 bg-amber-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newUserVip}
                  onChange={(e) => setNewUserVip(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
                <span className="font-bold text-amber-950 text-xs">
                  👑 Atribuir Subscrição VIP EquiFlow Team (Acesso total para tratadores)
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-[#5c645e] hover:bg-[#f9f7f2] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#9a5b32] hover:bg-[#834c26] text-white font-bold cursor-pointer shadow-md"
                >
                  Registar Utilizador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: IMPORTAR INSCRIÇÃO DO WHATSAPP (939 210 794)                  */}
      {/* ===================================================================== */}
      {showImportWhatsAppModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#e5dfd3] space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xl text-[#1e2420]">
                    Importar Registo do WhatsApp
                  </h3>
                  <p className="text-xs text-[#5c645e]">
                    Cole o texto recebido no seu WhatsApp (+351 939 210 794)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowImportWhatsAppModal(false)}
                className="p-2 text-[#5c645e] hover:text-[#1e2420] rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-950 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                <strong>Deteção Inteligente:</strong> Ao colar a mensagem, o sistema extrai automaticamente o <strong>Nome</strong>, <strong>Função</strong>, <strong>Telemóvel</strong> e <strong>Região</strong>.
              </span>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-[#1e2420] mb-1.5">
                  1. Cole aqui o texto da mensagem do WhatsApp:
                </label>
                <textarea
                  rows={4}
                  placeholder={`Exemplo de mensagem:\nOlá! Acabei de submeter o meu cadastro na EquiFlow como Tratador / Groom.\n👤 Nome: João Silva\n📱 Telemóvel: +351 912 345 678\n📍 Região: Lisboa & Tejo\n✉️ Email: joao@exemplo.pt`}
                  value={whatsAppRawText}
                  onChange={(e) => handleParseWhatsAppText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] focus:outline-none focus:border-emerald-600 font-mono text-xs"
                />
              </div>

              <div className="p-4 bg-[#f9f7f2] rounded-2xl border border-[#e5dfd3] space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1e2420] text-xs uppercase tracking-wider">
                    2. Dados Detetados (pode ajustar antes de guardar):
                  </span>
                  {parsedName && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      ✓ Pronto a Adicionar
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#5c645e] mb-1 text-xs">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      placeholder="Nome do utilizador"
                      value={parsedName}
                      onChange={(e) => setParsedName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-emerald-600 font-medium text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#5c645e] mb-1 text-xs">
                      Função / Perfil *
                    </label>
                    <select
                      value={parsedRole}
                      onChange={(e) => setParsedRole(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-emerald-600 font-medium text-xs cursor-pointer"
                    >
                      <option value="Groom">Groom / Tratador</option>
                      <option value="Cavaleiro">Cavaleiro / Proprietário</option>
                      <option value="Ferrador">Ferrador</option>
                      <option value="Veterinário">Veterinário</option>
                      <option value="Centro Hípico">Centro Hípico</option>
                      <option value="Transportador">Transportador</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#5c645e] mb-1 text-xs">
                      Telemóvel / WhatsApp
                    </label>
                    <input
                      type="tel"
                      placeholder="+351 912 345 678"
                      value={parsedPhone}
                      onChange={(e) => setParsedPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-emerald-600 font-medium text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#5c645e] mb-1 text-xs">
                      Região
                    </label>
                    <select
                      value={parsedRegion}
                      onChange={(e) => setParsedRegion(e.target.value as Region)}
                      className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-emerald-600 font-medium text-xs cursor-pointer"
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#5c645e] mb-1 text-xs">
                    Email (opcional)
                  </label>
                  <input
                    type="email"
                    placeholder="email@exemplo.pt"
                    value={parsedEmail}
                    onChange={(e) => setParsedEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-emerald-600 font-medium text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowImportWhatsAppModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-[#5c645e] hover:bg-[#f9f7f2] font-semibold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmImportWhatsApp(false)}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                >
                  ⏳ Guardar como Pendente
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmImportWhatsApp(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-md inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>✅ Guardar & APROVAR Acesso</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
