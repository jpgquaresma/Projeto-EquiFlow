export type ServiceCategory =
  | 'Groom / Tratador'
  | 'Ferrador'
  | 'Veterinário / Fisioterapeuta'
  | 'Coach Equestre'
  | 'Transporte'
  | 'Treinador';

export type Region =
  // Portugal
  | 'Lisboa & Tejo'
  | 'Ribatejo / Golegã'
  | 'Algarve / Vilamoura'
  | 'Porto & Norte'
  | 'Centro / Coimbra & Leiria'
  | 'Alentejo'
  | 'Madeira & Açores'
  // Espanha
  | 'Espanha — Andaluzia (Vejer / Sunshine Tour)'
  | 'Espanha — Madrid & Centro'
  | 'Espanha — Catalunha (Barcelona)'
  | 'Espanha — Valência (Oliva Nova)'
  | 'Espanha — Galiza & Norte'
  // Internacional
  | 'França / Centro Equestre'
  | 'Outro Internacional';

export type AppLanguage = 'pt' | 'es' | 'en';

export type RateUnit = 'hora' | 'dia' | 'cavalo' | 'serviço' | 'km';

export interface Review {
  id: string;
  author: string;
  role: string;
  rating: number;
  date: string;
  comment: string;
  serviceContext?: string;
  verifiedBooking?: boolean;
}

export interface Professional {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  nif?: string;
  passwordHash?: string;
  gdprConsentAt?: string;
  category: ServiceCategory;
  headline: string;
  region: Region;
  city: string;
  coordinates: { x: number; y: number }; // % positions on the Portugal map view
  avatar: string;
  dailyRate: number;
  rateUnit: RateUnit;
  experienceYears: number;
  verifiedIdentity: boolean;
  verifiedExperience: boolean;
  acceptingNewClients: boolean;
  availableNow: boolean;
  emergencyReady?: boolean;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  responseTime: string;
  disciplines: string[];
  specialties: string[];
  bio: string;
  languages?: string[];
  availabilityDays: { day: string; label: string; available: boolean }[];
  reviews: Review[];
  isVip?: boolean;
  vipBadgeText?: string;
  vipSubscription?: VipSubscription;
  paymentMethod?: UserPaymentMethod;
}

export type ProfessionalProfileUpdate = Pick<
  Professional,
  | 'name'
  | 'category'
  | 'avatar'
  | 'dailyRate'
  | 'rateUnit'
  | 'region'
  | 'city'
  | 'experienceYears'
  | 'bio'
> & {
  specialties?: string[];
};

export type UserRole = 'visitante' | 'cavaleiro' | 'tratador' | 'admin';

export type UserAccessStatus = 'aprovado' | 'pendente' | 'bloqueado';

export interface RegisteredUser {
  id: string;
  name: string;
  role: 'Cavaleiro' | 'Groom' | 'Ferrador' | 'Veterinário' | 'Coach Equestre' | 'Centro Hípico' | 'Transportador';
  subTitle: string;
  email: string;
  phone: string;
  nif?: string;
  passwordHash?: string;
  gdprConsentAt?: string;
  hasPassword?: boolean;
  city: string;
  region: Region;
  avatar: string;
  paymentMethod: string;
  paymentVerified: boolean;
  identityVerified: boolean;
  experienceVerified: boolean;
  isVip: boolean;
  registeredAt: string;
  createdAtIso?: string;
  updatedAtIso?: string;
  horsesCount?: number;
  accessStatus: UserAccessStatus;
  notes?: string;
  bio?: string;
  competencies?: string[];
  profilePublished?: boolean;
  dailyRate?: number;
  rateUnit?: RateUnit;
  experienceYears?: number;
  headline?: string;
  registrationSource?: 'official_site' | 'instagram_bio' | 'admin';
}

export interface VipSubscription {
  active: boolean;
  planName: string;
  monthlyPrice: number;
  status: 'Ativa' | 'Pendente' | 'Cancelada';
  subscribedAt: string;
  nextRenewalDate: string;
  paymentMethod: 'MB WAY' | 'Cartão / Multibanco';
  mbWayPhone?: string;
  invitesCount: number;
}

export type RegistrationPaymentType = 'mbway' | 'multibanco' | 'cartao';

export interface UserPaymentMethod {
  type: RegistrationPaymentType;
  label: string;
  mbWayPhone?: string;
  taxId?: string;
  cardNumberMasked?: string;
  cardExpiry?: string;
  verifiedAt: string;
}

export interface UserSession {
  id: string;
  name: string;
  role: UserRole;
  category?: ServiceCategory;
  email?: string;
  isOwner?: boolean;
  languages?: string[];
  isVip?: boolean;
  vipSubscription?: VipSubscription;
  paymentMethod?: UserPaymentMethod;
  teamCodeJoined?: string;
  accessStatus?: UserAccessStatus;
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
  registrationSource?: 'official_site' | 'instagram_bio' | 'admin';
}

export type AccountType = 'cavaleiro' | 'groom' | 'ferrador' | 'veterinario' | 'coach';

export interface RiderProfile {
  name: string;
  email: string;
  phone: string;
  nif?: string;
  passwordHash?: string;
  gdprConsentAt?: string;
  riderType: 'Amador' | 'Profissional' | 'Proprietário' | 'Centro Hípico';
  discipline: string;
  region: Region;
  city: string;
  horsesCount: number;
  languages?: string[];
  paymentMethod?: UserPaymentMethod;
}

export type CompetitionDiscipline =
  | 'Obstáculos'
  | 'Dressage'
  | 'Cross / CCE'
  | 'Raide / Endurance'
  | 'Outra';

export type CompetitionFederation = 'FEP' | 'RFHE' | 'FEI' | 'Regional';

export type CompetitionLevel =
  | 'CSN-C' // Regional / Iniciação / Cavalos Novos / Escolas (alturas 0.50m a 1.20m)
  | 'CSN-B' // Nacional Intermédio (alturas até 1.30m/1.35m)
  | 'CSN-A' // Nacional Elite / Grande Prémio (alturas 1.40m a 1.50m)
  | 'CSI'   // Internacional FEI (CSI1* a CSI5*, World Cup)
  | 'CDN-C' // Dressage Regional / Iniciação
  | 'CDN-B' // Dressage Nacional Intermédio
  | 'CDN-A' // Dressage Nacional Elite / Taça de Portugal
  | 'CDI'   // Dressage Internacional FEI
  | 'CNC'   // Concurso Completo Nacional (Cross)
  | 'CCI'   // Concurso Completo Internacional (Cross)
  | 'CRN'   // Raide / Endurance Nacional (20km a 80km)
  | 'CEI'   // Raide Internacional FEI (100km a 160km)
  | 'Outro';

export interface CompetitionGroomCandidate {
  id: string;
  groomId: string;
  groomName: string;
  phone: string;
  email?: string;
  pricePerHorse: number;
  maxHorses: number;
  notes?: string;
  createdAtIso: string;
}

export interface Competition {
  id: string;
  name: string;
  discipline: string;
  mainCategory?: CompetitionDiscipline;
  level?: CompetitionLevel;
  levelLabel?: string;
  country?: 'Portugal' | 'Espanha' | 'Internacional';
  federation?: CompetitionFederation;
  officialId?: string; // ex: 'FEP-CSN-2026-44'
  officialUrl?: string; // link oficial da FEP (fep.pt) ou RFHE (rfhe.com)
  location: string;
  region: Region;
  dates: string;
  organizer: string;
  contactPhone?: string;
  contactEmail?: string;
  availableProsCount: number;
  featured: boolean;
  description?: string;
  website?: string;
  prizeMoney?: string;
  status?: 'Agendado' | 'A decorrer' | 'Concluído';
  groomCandidates?: CompetitionGroomCandidate[];
}

export interface RequestProposal {
  id: string;
  professionalId: string;
  professionalName: string;
  professionalAvatar: string;
  rateProposed: string;
  message: string;
  createdAt: string;
}

export interface OpenRequest {
  id: string;
  title: string;
  category: ServiceCategory;
  region: Region;
  dateNeeded: string;
  horsesCount: number;
  budget: string;
  author: string;
  description: string;
  createdAt: string;
  responsesCount: number;
  proposals?: RequestProposal[];
}

export type BookingStatus = 'Pedido' | 'Confirmado' | 'Pago (MB WAY)' | 'Concluído' | 'Recusado';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'pro';
  text: string;
  time: string;
}

export interface Booking {
  id: string;
  professionalId: string;
  professionalName: string;
  professionalAvatar: string;
  professionalCategory: ServiceCategory;
  eventOrLocation: string;
  startDate: string;
  days: number;
  horsesCount: number;
  dailyRate: number;
  rateUnit?: RateUnit;
  platformFee: number;
  total: number;
  status: BookingStatus;
  paymentMethod: 'Cartão / Stripe' | 'MB WAY' | 'Transferência';
  notes: string;
  messages: ChatMessage[];
}

// ==========================================
// EQUIFLOW TEAM — TIPOS & GESTÃO EQUESTRE
// ==========================================

export type EquiFlowMode = 'grooms' | 'team';

export type HorseGender = 'Garanhão' | 'Égua' | 'Castrado';

export interface VaccineRecord {
  id: string;
  name: string;
  dateAdministered: string;
  nextDueDate: string;
  veterinarian: string;
  status: 'Válida' | 'A expirar' | 'Expirada';
  batchNumber?: string;
}

export interface FarrierRecord {
  id: string;
  date: string;
  nextDate: string;
  farrierName: string;
  shoeingType: string;
  hoofCondition: string;
  notes?: string;
}

export interface MedicalRecord {
  id: string;
  date: string;
  type: 'Consulta' | 'Desparasitação' | 'Exame / Raio-X' | 'Lesão' | 'Cirurgia' | 'Outro';
  veterinarian: string;
  diagnosis: string;
  treatment: string;
  currentMedication?: string;
  attachmentName?: string;
}

export interface CompetitionResult {
  id: string;
  eventName: string;
  date: string;
  location?: string;
  classCategory: string; // ex: '1.30m', 'Grande Prémio', 'Critérium'
  riderName: string;
  faults: number;
  time?: string;
  ranking?: string; // ex: '1º Lugar', '3º Lugar'
  notes?: string;
}

export interface Horse {
  id: string;
  name: string;
  stableName: string;
  photo: string;
  birthDate: string;
  age: number;
  breed: string;
  gender: HorseGender;
  coat: string;
  microchip: string;
  studbook?: string;
  ownerName: string;
  riderName: string;
  groomName: string;
  passportNumber: string;
  passportDocUrl?: string;

  // Veterinário & Ferrador
  vetName: string;
  vetPhone: string;
  farrierName: string;
  farrierPhone: string;

  // Alimentação & Rotina
  feedingPlan: {
    concentrate: string; // ração
    forage: string; // feno
    portionsPerDay: number;
    schedule: string;
    supplements: string;
    allergies: string;
    specialNotes: string;
  };

  // Histórico
  vaccines: VaccineRecord[];
  farrierHistory: FarrierRecord[];
  medicalHistory: MedicalRecord[];
  competitionHistory: CompetitionResult[];
}

export type ActivityType =
  | 'guia'
  | 'montado'
  | 'paddock'
  | 'passeio'
  | 'lavado'
  | 'escovado'
  | 'alimentacao'
  | 'medicacao'
  | 'tratamento'
  | 'descanso';

export interface DailyLogEntry {
  id: string;
  horseId: string;
  horseName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  activityType: ActivityType;
  authorName: string;
  authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
  notes: string;
  photoUrl?: string;
  durationMinutes?: number;
  status?: 'concluido' | 'planeado';
  lastEditedBy?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: 'Cavaleiro' | 'Tratador' | 'Proprietário' | 'Veterinário' | 'Ferrador' | 'Treinador';
  phone: string;
  email?: string;
  avatar?: string;
  assignedHorses: string[]; // horse IDs or 'Todos'
  permissions: {
    canLogDaily: boolean;
    canEditMedical: boolean;
    canEditFarrier: boolean;
    canManageCompetitions: boolean;
    canInviteMembers: boolean;
  };
}

export interface TeamNotification {
  id: string;
  title: string;
  message: string;
  horseName: string;
  activityType: string;
  authorName: string;
  authorRole: string;
  timestamp: string;
  targetRole: 'Tratador' | 'Cavaleiro' | 'Todos';
  targetMemberName?: string;
  targetPhone?: string;
  targetEmail?: string;
  isRead: boolean;
  smsSent?: boolean;
  emailSent?: boolean;
}

export interface ChecklistItem {
  id: string;
  item: string;
  category: 'Selas & Arreios' | 'Têxtil & Mantas' | 'Higiene & Farmácia' | 'Alimentação' | 'Documentos';
  assignedTo: string;
  horseName?: string;
  status: 'Pendente' | 'Preparado' | 'Carregado' | 'No Local';
}

export interface CompetitionHubEvent {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  accessCode: string; // e.g. 'EF-VILA-26'
  horses: {
    horseId: string;
    horseName: string;
    classes: string[]; // ex: ['1.25m', '1.30m']
    riderName: string;
  }[];
  teamMembers: string[]; // Member names
  checklist: ChecklistItem[];
  status: 'Próximo' | 'A decorrer' | 'Concluído';
}

// ==========================================
// EQUIFLOW TEAM STOCK & ALIMENTAÇÃO / FORRAGEM
// ==========================================

export type StockCategory =
  | 'feno'
  | 'palha'
  | 'racao'
  | 'suplementos'
  | 'material';

export interface StockItem {
  id: string;
  name: string;
  category: StockCategory;
  currentQuantity: number;
  unit: 'fardos' | 'sacos' | 'kg' | 'unidades' | 'baldes' | 'litros';
  minThreshold: number; // Ponto de encomenda / Alerta
  dailyConsumptionAverage: number; // Consumo médio diário da coudelaria
  costPerUnit: number; // € por unidade
  supplierName: string;
  supplierPhone: string;
  supplierUrl?: string;
  location?: string;
  lastRestockedDate?: string;
  notes?: string;
}

// ==========================================
// EQUIFLOW SOCIAL — REDE SOCIAL & AVALIAÇÕES
// ==========================================

export type SocialPostCategory =
  | 'Trabalho Realizado'
  | 'Cavalos & Estábulo'
  | 'Concurso & Pista'
  | 'Dica Veterinária'
  | 'Ferrageamento'
  | 'Geral';

export interface SocialComment {
  id: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  text: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorName: string;
  authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
  authorAvatar: string;
  authorBadge?: string;
  createdAt: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  categoryTag: SocialPostCategory;
  likesCount: number;
  isLikedByMe?: boolean;
  comments: SocialComment[];
  horseName?: string;
  location?: string;
}

export interface SocialReel {
  id: string;
  authorName: string;
  authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
  authorAvatar: string;
  authorBadge?: string;
  createdAt: string;
  caption: string;
  videoUrl: string;
  posterUrl?: string;
  audioTrack?: string;
  likesCount: number;
  isLikedByMe?: boolean;
  comments: SocialComment[];
  horseName?: string;
  location?: string;
}

export interface CommunityReview {
  id: string;
  targetName: string; // Quem está a ser avaliado
  targetRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador';
  targetAvatar: string;
  authorName: string;
  authorRole: string;
  rating: number; // 1 a 5
  comment: string;
  serviceContext: string;
  date: string;
  verifiedBooking?: boolean;
}

// ============================================================
// EQUIFLOW WORK (CARREIRAS, ESTÁGIOS E EMPREGO EQUESTRE)
// ============================================================

export type JobOfferType =
  | 'Estágio Curricular'
  | 'Estágio Profissional'
  | 'Working Student'
  | 'Full-Time'
  | 'Part-Time';

export type JobTargetRole =
  | 'Tratador / Groom'
  | 'Assistente Veterinário'
  | 'Aprendiz de Ferrador'
  | 'Cavaleiro de Trabalho'
  | 'Gestão de Centro Hípico';

export type JobCompanyType =
  | 'Centro Hípico'
  | 'Coudelaria'
  | 'Clínica Veterinária'
  | 'Ferrador'
  | 'Cavaleiro de Competição'
  | 'Proprietário Particular'
  | 'Outro';

export interface JobOffer {
  id: string;
  title: string;
  companyOrHost: string;
  companyType: JobCompanyType;
  location: string;
  region: Region;
  type: JobOfferType;
  targetRole: JobTargetRole;
  description: string;
  requirements: string[];
  benefits: string[];
  hasAccommodation: boolean;
  acceptsRecentGraduates: boolean;
  compensation: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  createdAt: string;
  deadline?: string;
  isVerified?: boolean;
  applicationsCount: number;
  isVip?: boolean;
  vipBadgeText?: string;
  vipSubscription?: VipSubscription;
  paymentMethod?: UserPaymentMethod;
}

export interface JobApplication {
  id: string;
  jobId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantRole: string;
  experienceLevel: string;
  hasDrivingLicense?: boolean;
  motivation: string;
  submittedAt: string;
}

// ============================================================
// EQUIFLOW TRANSPORT (LOGÍSTICA & PARTILHA DE VAGAS EM CAMIÃO)
// ============================================================

export type TransportVehicleType =
  | 'Camião Grande (5 a 9 Cavalos)'
  | 'Camião Médio (3 a 4 Cavalos)'
  | 'Van / Carrinha de 2 Cavalos'
  | 'Reboque / Trailer';

export interface TransportRide {
  id: string;
  transporterName: string;
  transporterAvatar: string;
  transporterPhone: string;
  transporterBadge?: string;
  verifiedLicenseDGAV: boolean;
  vehicleType: TransportVehicleType;
  vehicleModel: string;
  vehiclePhoto: string;
  originCity: string;
  originRegion: Region;
  destinationCity: string;
  destinationRegion: Region;
  associatedCompetition?: string;
  departureDate: string;
  departureTime?: string;
  returnDate?: string;
  totalSpots: number;
  availableSpots: number;
  pricePerHorse: number;
  currency: string;
  amenities: string[];
  description: string;
  paymentMethodAccepted: 'MB WAY' | 'Multibanco' | 'Cartão' | 'Todos';
  isVip?: boolean;
  bookingsCount: number;
}

export interface TransportRequest {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorPhone: string;
  horsesCount: number;
  origin: string;
  destination: string;
  targetDate: string;
  budgetPerHorse?: string;
  urgency: 'Normal' | 'Urgente / Hospitalar' | 'Concurso';
  notes: string;
  status: 'Aberto' | 'Em Cotação' | 'Reservado';
  proposalsCount: number;
  createdAt: string;
}

export type TransportSubTab = 'rides' | 'requests' | 'carriers' | 'info';




