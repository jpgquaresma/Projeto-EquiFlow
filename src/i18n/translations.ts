import type { AppLanguage } from '../types/equiflow';

export interface Translations {
  // Brand & General
  tagline: string;
  emergency24h: string;
  emergencyActiveToast: string;
  
  // Navigation Tabs
  navDiscover: string;
  navRequests: string;
  navCompare: string;
  navBookings: string;
  navLanding: string;
  navAdmin: string;
  navGroomJobs: string;
  navProArea: string;
  navAllPros: string;
  
  // Roles & Badges
  roleOwner: string;
  roleOwnerSubtitle: string;
  roleRider: string;
  roleGroom: string;
  roleFarrier: string;
  roleVet: string;
  roleCoach: string;
  roleGuest: string;
  
  // Actions & Buttons
  login: string;
  logout: string;
  register: string;
  changeProfile: string;
  searchPlaceholder: string;
  clearFilters: string;
  applyFilters: string;
  allCategories: string;
  allRegions: string;
  availableNow: string;
  verifiedOnly: string;
  addCompetition: string;
  applyToJob: string;
  viewProDetails: string;
  bookService: string;
  compareNow: string;
  
  // Registration
  registerTitle: string;
  registerSubtitle: string;
  chooseProfilePrompt: string;
  riderDesc: string;
  groomDesc: string;
  farrierDesc: string;
  vetDesc: string;
  coachDesc: string;
  languagesSpoken: string;
  languagesPrompt: string;
  fullName: string;
  phoneWhatsapp: string;
  emailLabel: string;
  primaryRegion: string;
  cityLabel: string;
  dailyRateLabel: string;
  serviceRateLabel: string;
  experienceYearsLabel: string;
  horsesCountLabel: string;
  completeRegister: string;
  cancel: string;
  
  // Language Names
  langPT: string;
  langES: string;
  langEN: string;

  // Hero & Discover Strings
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  smartSearchPlaceholder: string;
  suggestions: string;
  cleanSearch: string;
  gridView: string;
  mapView: string;
  showingResults: string;
  professionalsWord: string;
  noProsFound: string;
  noProsSubtitle: string;
  publishRequestBtn: string;
  sessionActive: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  pt: {
    tagline: 'Plataforma Equestre Portugal & Internacional',
    emergency24h: 'Urgência Vet 24h',
    emergencyActiveToast: '🚨 Apoio de Urgência 24h ativado: veterinários de plantão na zona.',
    
    navDiscover: 'Encontrar Profissionais',
    navRequests: 'Pedidos & Concursos',
    navCompare: 'Comparar',
    navBookings: 'Minhas Reservas & Chat',
    navLanding: 'Apresentação',
    navAdmin: '🔐 Portal Administrativo',
    navGroomJobs: 'Quadro de Emprego & Pedidos',
    navProArea: 'O Meu Perfil & Tarifas',
    navAllPros: 'Explorar Catálogo',
    
    roleOwner: '🛡️ Administrador Geral',
    roleOwnerSubtitle: 'Backoffice da Plataforma',
    roleRider: '🏇 Cavaleiro / Proprietário',
    roleGroom: '🧰 Tratador / Groom',
    roleFarrier: '🔨 Ferrador',
    roleVet: '🩺 Veterinário(a) / Fisioterapeuta',
    roleCoach: '🏆 Coach Equestre',
    roleGuest: 'Visitante',
    
    login: 'Entrar',
    logout: 'Terminar Sessão',
    register: 'Criar Conta / Cadastro',
    changeProfile: 'Trocar de Perfil / Conta',
    searchPlaceholder: 'Escreve o que precisas: ex. groom para concurso, ferrador urgente...',
    clearFilters: 'Repor filtros',
    applyFilters: 'Filtrar',
    allCategories: 'Todas as categorias',
    allRegions: 'Todas as regiões',
    availableNow: 'Disponível agora',
    verifiedOnly: 'Totalmente verificado',
    addCompetition: '+ Adicionar Concurso',
    applyToJob: 'Candidatar-me / Proposta',
    viewProDetails: 'Ver Perfil',
    bookService: 'Pedir Reserva',
    compareNow: 'Comparar agora',
    
    registerTitle: 'Criar Conta no EquiFlow',
    registerSubtitle: 'Escolhe o teu perfil para adaptarmos a plataforma a ti',
    chooseProfilePrompt: 'Como pretendes usar o EquiFlow?',
    riderDesc: 'Quero contratar tratadores, ferradores e veterinários para os meus cavalos.',
    groomDesc: 'Presto serviço em concursos (CSI/CSN) ou estábulos. Quero encontrar novos trabalhos.',
    farrierDesc: 'Presto serviços de ferração técnica, ortopédica e assistência em concursos.',
    vetDesc: 'Médico veterinário ou fisioterapeuta equino. Apoio clínico, reabilitação e urgências 24h.',
    coachDesc: 'Treinador e coach equestre para aulas, preparação de provas e acompanhamento em concursos.',
    languagesSpoken: 'Idiomas que dominas / comunicação:',
    languagesPrompt: 'Seleciona os idiomas em que podes comunicar:',
    fullName: 'Nome Completo',
    phoneWhatsapp: 'Telefone / WhatsApp',
    emailLabel: 'Email',
    primaryRegion: 'Região Principal de Atuação',
    cityLabel: 'Cidade / Concelho',
    dailyRateLabel: 'Tarifa Diária (€ / dia)',
    serviceRateLabel: 'Tarifa Base (€ / serviço ou cavalo)',
    experienceYearsLabel: 'Anos de Experiência',
    horsesCountLabel: 'Número de Cavalos',
    completeRegister: 'Concluir Cadastro & Entrar',
    cancel: 'Cancelar',
    
    langPT: 'Português',
    langES: 'Espanhol',
    langEN: 'Inglês',

    heroBadge: 'Área do Cavaleiro & Proprietário',
    heroTitle: 'Encontra o profissional equestre certo, sem depender de contactos informais.',
    heroSubtitle: 'Pesquisa grooms, tratadores, ferradores, transporte e apoio veterinário em Portugal e Espanha. Compara perfis verificados, confirma disponibilidade e reserva diretamente.',
    smartSearchPlaceholder: 'Escreve o que precisas: ex. groom para concurso em Lisboa ou Vejer...',
    suggestions: 'Sugestões:',
    cleanSearch: 'Limpar',
    gridView: 'Grelha',
    mapView: 'Mapa Portugal & Espanha',
    showingResults: 'A mostrar',
    professionalsWord: 'profissional(is)',
    noProsFound: 'Nenhum profissional encontrado para os filtros selecionados.',
    noProsSubtitle: 'Experimenta alargar a região de pesquisa ou publicar um pedido direto para que os profissionais entrem em contacto contigo.',
    publishRequestBtn: 'Publicar Pedido',
    sessionActive: 'Sessão Ativa',
  },
  
  es: {
    tagline: 'Plataforma Ecuestre España, Portugal e Internacional',
    emergency24h: 'Urgencia Vet 24h',
    emergencyActiveToast: '🚨 Urgencia Veterinaria 24h activada: veterinarios de guardia en tu zona.',
    
    navDiscover: 'Buscar Profesionales',
    navRequests: 'Demandas & Concursos',
    navCompare: 'Comparar',
    navBookings: 'Mis Reservas & Chat',
    navLanding: 'Presentación',
    navAdmin: '🔐 Portal Administrativo',
    navGroomJobs: 'Bolsa de Trabajo & Demandas',
    navProArea: 'Mi Perfil & Tarifas',
    navAllPros: 'Explorar Catálogo',
    
    roleOwner: '🛡️ Administrador General',
    roleOwnerSubtitle: 'Backoffice de la Plataforma',
    roleRider: '🏇 Jinete / Propietario',
    roleGroom: '🧰 Mozo de Cuadra / Groom',
    roleFarrier: '🔨 Herrador',
    roleVet: '🩺 Veterinario(a) / Fisioterapeuta',
    roleCoach: '🏆 Coach Ecuestre',
    roleGuest: 'Visitante',
    
    login: 'Iniciar Sesión',
    logout: 'Cerrar Sesión',
    register: 'Crear Cuenta / Registro',
    changeProfile: 'Cambiar de Cuenta / Perfil',
    searchPlaceholder: 'Escribe lo que necesitas: ej. mozo para concurso en Vejer, herrador...',
    clearFilters: 'Restablecer filtros',
    applyFilters: 'Filtrar',
    allCategories: 'Todas las categorías',
    allRegions: 'Todas las regiones',
    availableNow: 'Disponible ahora',
    verifiedOnly: 'Verificado',
    addCompetition: '+ Añadir Concurso',
    applyToJob: 'Postularme / Enviar Propuesta',
    viewProDetails: 'Ver Perfil',
    bookService: 'Reservar Servicio',
    compareNow: 'Comparar ahora',
    
    registerTitle: 'Crear Cuenta en EquiFlow',
    registerSubtitle: 'Elige tu perfil para adaptar la plataforma a tus necesidades',
    chooseProfilePrompt: '¿Cómo vas a utilizar EquiFlow?',
    riderDesc: 'Quiero contratar mozos/grooms, herradores y veterinarios para mis caballos.',
    groomDesc: 'Presto servicio en concursos (CSI/CSN) o cuadras. Busco nuevos trabajos y clientes.',
    farrierDesc: 'Servicios de herraje técnico, ortopédico y asistencia en concursos hípicos.',
    vetDesc: 'Veterinario o fisioterapeuta equino. Apoyo clínico, rehabilitación y urgencias 24h.',
    coachDesc: 'Entrenador y coach ecuestre para clases, preparación y acompañamiento en concursos.',
    languagesSpoken: 'Idiomas que dominas / comunicación:',
    languagesPrompt: 'Selecciona los idiomas en los que puedes comunicarte:',
    fullName: 'Nombre Completo',
    phoneWhatsapp: 'Teléfono / WhatsApp',
    emailLabel: 'Correo Electrónico',
    primaryRegion: 'Región Principal de Actividad',
    cityLabel: 'Ciudad / Localidad',
    dailyRateLabel: 'Tarifa Diaria (€ / día)',
    serviceRateLabel: 'Tarifa Base (€ / servicio o caballo)',
    experienceYearsLabel: 'Años de Experiencia',
    horsesCountLabel: 'Número de Caballos',
    completeRegister: 'Finalizar Registro & Entrar',
    cancel: 'Cancelar',
    
    langPT: 'Portugués',
    langES: 'Español',
    langEN: 'Inglés',

    heroBadge: 'Área del Jinete & Propietario',
    heroTitle: 'Encuentra el profesional ecuestre ideal, sin depender de recomendaciones informales.',
    heroSubtitle: 'Busca mozos, herradores, transporte y veterinarios en España y Portugal. Compara perfiles verificados, confirma disponibilidad y reserva al instante.',
    smartSearchPlaceholder: 'Escribe lo que buscas: ej. mozo para concurso en Vejer o Madrid...',
    suggestions: 'Sugerencias:',
    cleanSearch: 'Limpiar',
    gridView: 'Cuadrícula',
    mapView: 'Mapa España & Portugal',
    showingResults: 'Mostrando',
    professionalsWord: 'profesional(es)',
    noProsFound: 'No se encontraron profesionales para los filtros seleccionados.',
    noProsSubtitle: 'Prueba ampliando la región de búsqueda o publica una solicitud directa para que te contacten.',
    publishRequestBtn: 'Publicar Solicitud',
    sessionActive: 'Sesión Activa',
  },
  
  en: {
    tagline: 'Equestrian Network Portugal, Spain & International',
    emergency24h: 'Emergency Vet 24/7',
    emergencyActiveToast: '🚨 24/7 Veterinary Emergency activated: on-call vets in your area.',
    
    navDiscover: 'Find Professionals',
    navRequests: 'Job Requests & Shows',
    navCompare: 'Compare',
    navBookings: 'My Bookings & Chat',
    navLanding: 'Overview',
    navAdmin: '🔐 Admin Backoffice',
    navGroomJobs: 'Job Board & Requests',
    navProArea: 'My Profile & Rates',
    navAllPros: 'Explore Directory',
    
    roleOwner: '🛡️ Platform Admin',
    roleOwnerSubtitle: 'Platform Backoffice',
    roleRider: '🏇 Rider / Horse Owner',
    roleGroom: '🧰 Competition Groom / Stable Hand',
    roleFarrier: '🔨 Farrier',
    roleVet: '🩺 Equine Vet / Physiotherapist',
    roleCoach: '🏆 Equestrian Coach',
    roleGuest: 'Guest',
    
    login: 'Log In',
    logout: 'Log Out',
    register: 'Sign Up / Register',
    changeProfile: 'Switch Account / Profile',
    searchPlaceholder: 'Search for what you need: e.g. show groom for Sunshine Tour, farrier...',
    clearFilters: 'Reset filters',
    applyFilters: 'Filter',
    allCategories: 'All categories',
    allRegions: 'All regions',
    availableNow: 'Available now',
    verifiedOnly: 'Verified only',
    addCompetition: '+ Add Horse Show',
    applyToJob: 'Apply / Send Proposal',
    viewProDetails: 'View Profile',
    bookService: 'Request Booking',
    compareNow: 'Compare now',
    
    registerTitle: 'Create your EquiFlow Account',
    registerSubtitle: 'Select your role to tailor the platform experience',
    chooseProfilePrompt: 'How will you use EquiFlow?',
    riderDesc: 'Hire top competition grooms, certified farriers, and equine vets for your horses.',
    groomDesc: 'Offer your services at national & international shows (CSI/CSN) or private barns.',
    farrierDesc: 'Provide technical, hot-shoeing and emergency farrier services at events.',
    vetDesc: 'Equine veterinarian or physiotherapist. Clinical care, rehabilitation and 24/7 emergency.',
    coachDesc: 'Equestrian coach & trainer for lessons, show preparation and competition support.',
    languagesSpoken: 'Languages spoken / communication:',
    languagesPrompt: 'Select all languages you can communicate in:',
    fullName: 'Full Name',
    phoneWhatsapp: 'Phone / WhatsApp',
    emailLabel: 'Email Address',
    primaryRegion: 'Primary Operating Region',
    cityLabel: 'City / Location',
    dailyRateLabel: 'Daily Rate (€ / day)',
    serviceRateLabel: 'Base Rate (€ / service or horse)',
    experienceYearsLabel: 'Years of Experience',
    horsesCountLabel: 'Number of Horses',
    completeRegister: 'Complete Registration & Enter',
    cancel: 'Cancel',
    
    langPT: 'Portuguese',
    langES: 'Spanish',
    langEN: 'English',

    heroBadge: 'Rider & Horse Owner Area',
    heroTitle: 'Find verified equestrian professionals without relying on word-of-mouth.',
    heroSubtitle: 'Search show grooms, farriers, equine transport, and veterinary surgeons across Portugal and Spain. Compare profiles, check availability, and book directly.',
    smartSearchPlaceholder: 'Type what you need: e.g. show groom in Vejer, emergency vet...',
    suggestions: 'Suggestions:',
    cleanSearch: 'Clear',
    gridView: 'Grid',
    mapView: 'Map Portugal & Spain',
    showingResults: 'Showing',
    professionalsWord: 'professional(s)',
    noProsFound: 'No professionals found matching the selected filters.',
    noProsSubtitle: 'Try expanding your search region or post a direct request so professionals can reach out to you.',
    publishRequestBtn: 'Post a Request',
    sessionActive: 'Active Session',
  },
};
