import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  GraduationCap,
  Home,
  MapPin,
  Search,
  Plus,
  Send,
  CheckCircle2,
  X,
  ShieldCheck,
  Building,
  ChevronRight,
  Crown,
} from 'lucide-react';
import type {
  JobOffer,
  JobOfferType,
  JobTargetRole,
  JobCompanyType,
  Region,
  UserSession,
} from '../types/equiflow';

export type WorkSubTab = 'all' | 'internships' | 'jobs';

interface EquiFlowWorkViewProps {
  userSession: UserSession;
  jobOffers: JobOffer[];
  onApplyJob: (application: {
    jobId: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    applicantRole: string;
    experienceLevel: string;
    hasDrivingLicense: boolean;
    motivation: string;
  }) => void;
  onCreateJobOffer: (offer: Omit<JobOffer, 'id' | 'createdAt' | 'applicationsCount'>) => void;
  currentSubTab?: WorkSubTab;
  onSelectSubTab?: (subTab: WorkSubTab) => void;
  externalShowCreateModal?: boolean;
  onCloseCreateModal?: () => void;
  onOpenVipModal?: () => void;
}

export function EquiFlowWorkView({
  userSession,
  jobOffers,
  onApplyJob,
  onCreateJobOffer,
  currentSubTab = 'all',
  onSelectSubTab,
  externalShowCreateModal = false,
  onCloseCreateModal,
  onOpenVipModal,
}: EquiFlowWorkViewProps) {
  // Navigation & Sub-Tabs
  const [internalSubTab, setInternalSubTab] = useState<WorkSubTab>(currentSubTab);
  const activeSubTab = onSelectSubTab ? currentSubTab : internalSubTab;
  const setActiveSubTab = (tab: WorkSubTab) => {
    setInternalSubTab(tab);
    if (onSelectSubTab) onSelectSubTab(tab);
  };

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<'Todas' | JobOfferType>('Todas');
  const [selectedRole, setSelectedRole] = useState<'Todas' | JobTargetRole>('Todas');
  const [selectedRegion, setSelectedRegion] = useState<'Todas' | Region>('Todas');
  const [onlyAccommodation, setOnlyAccommodation] = useState(false);
  const [onlyRecentGrads, setOnlyRecentGrads] = useState(false);

  // Modals
  const [selectedJobForDetails, setSelectedJobForDetails] = useState<JobOffer | null>(null);
  const [selectedJobForApply, setSelectedJobForApply] = useState<JobOffer | null>(null);
  const [localShowCreateModal, setLocalShowCreateModal] = useState(false);
  const showCreateModal = externalShowCreateModal || localShowCreateModal;
  const setShowCreateModal = (val: boolean) => {
    setLocalShowCreateModal(val);
    if (!val && onCloseCreateModal) {
      onCloseCreateModal();
    }
  };

  // Application Form State
  const [applicantName, setApplicantName] = useState(
    userSession.role !== 'visitante' && userSession.name ? userSession.name : 'Marta Antunes'
  );
  const [applicantEmail, setApplicantEmail] = useState(userSession.email || 'marta.groom@equiflow.pt');
  const [applicantPhone, setApplicantPhone] = useState('+351 939 210 794');
  const [applicantRole, setApplicantRole] = useState(
    userSession.role === 'tratador'
      ? 'Tratador'
      : userSession.role === 'cavaleiro'
      ? 'Cavaleiro'
      : 'Tratador'
  );
  const [experienceLevel, setExperienceLevel] = useState('3 a 5 anos');
  const [hasDrivingLicense, setHasDrivingLicense] = useState(true);
  const [motivation, setMotivation] = useState(
    'Tenho vasta experiência com cavalos de desporto e maneio de estábulo. Total disponibilidade imediata.'
  );

  // Applied state persistence
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('equiflow_applied_job_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [applicationSuccessJob, setApplicationSuccessJob] = useState<JobOffer | null>(null);

  // New Job Offer Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newCompanyType, setNewCompanyType] = useState<JobCompanyType>('Centro Hípico');
  const [newLocation, setNewLocation] = useState('');
  const [newRegion, setNewRegion] = useState<Region>('Lisboa & Tejo');
  const [newType, setNewType] = useState<JobOfferType>('Estágio Profissional');
  const [newTargetRole, setNewTargetRole] = useState<JobTargetRole>('Assistente Veterinário');
  const [newCompensation, setNewCompensation] = useState('');
  const [newHasAccommodation, setNewHasAccommodation] = useState(false);
  const [newAcceptsRecentGrads, setNewAcceptsRecentGrads] = useState(true);
  const [newDescription, setNewDescription] = useState('');
  const [newRequirements, setNewRequirements] = useState('');
  const [newBenefits, setNewBenefits] = useState('');
  const [newContactName, setNewContactName] = useState(userSession.name || '');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactEmail, setNewContactEmail] = useState(userSession.email || '');

  // Filtered Job Offers
  const filteredOffers = useMemo(() => {
    return jobOffers.filter((job) => {
      // Sub-tab constraint
      if (activeSubTab === 'internships') {
        const isInternship =
          job.type === 'Estágio Curricular' ||
          job.type === 'Estágio Profissional' ||
          job.type === 'Working Student';
        if (!isInternship) return false;
      } else if (activeSubTab === 'jobs') {
        const isJob = job.type === 'Full-Time' || job.type === 'Part-Time';
        if (!isJob) return false;
      }

      // Quick Toggles
      if (onlyAccommodation && !job.hasAccommodation) return false;
      if (onlyRecentGrads && !job.acceptsRecentGraduates) return false;

      // Type filter
      if (selectedType !== 'Todas' && job.type !== selectedType) return false;

      // Role filter
      if (selectedRole !== 'Todas' && job.targetRole !== selectedRole) return false;

      // Region filter
      if (selectedRegion !== 'Todas' && job.region !== selectedRegion) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = [
          job.title,
          job.companyOrHost,
          job.location,
          job.description,
          job.compensation,
          job.targetRole,
          ...job.requirements,
          ...job.benefits,
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (a.isVip && !b.isVip) return -1;
      if (!a.isVip && b.isVip) return 1;
      return 0;
    });
  }, [
    jobOffers,
    activeSubTab,
    selectedType,
    selectedRole,
    selectedRegion,
    onlyAccommodation,
    onlyRecentGrads,
    searchQuery,
  ]);

  // Statistics
  const accommodationCount = jobOffers.filter((j) => j.hasAccommodation).length;
  const internshipsCount = jobOffers.filter(
    (j) =>
      j.type === 'Estágio Curricular' ||
      j.type === 'Estágio Profissional' ||
      j.type === 'Working Student'
  ).length;

  // Handlers
  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobForApply) return;
    const cleanName = applicantName.trim() || userSession.name || 'Candidato EquiFlow';
    const cleanPhone = applicantPhone.trim() || '';
    const cleanEmail = applicantEmail.trim() || userSession.email || '';

    onApplyJob({
      jobId: selectedJobForApply.id,
      applicantName: cleanName,
      applicantEmail: cleanEmail,
      applicantPhone: cleanPhone,
      applicantRole,
      experienceLevel,
      hasDrivingLicense,
      motivation: motivation.trim() || 'Disponibilidade imediata e experiência no setor equestre.',
    });

    const targetJob = selectedJobForApply;
    const updatedApplied = [...new Set([...appliedJobIds, targetJob.id])];
    setAppliedJobIds(updatedApplied);
    try {
      localStorage.setItem('equiflow_applied_job_ids', JSON.stringify(updatedApplied));
    } catch {
      // ignore storage errors
    }

    setSelectedJobForApply(null);
    setApplicationSuccessJob(targetJob);
  };

  const handleCreateJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim() || !newLocation.trim() || !newDescription.trim()) {
      alert('Por favor preenche todos os campos obrigatórios.');
      return;
    }

    onCreateJobOffer({
      title: newTitle.trim(),
      companyOrHost: newCompany.trim(),
      companyType: newCompanyType,
      location: newLocation.trim(),
      region: newRegion,
      type: newType,
      targetRole: newTargetRole,
      description: newDescription.trim(),
      requirements: newRequirements
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
      benefits: newBenefits
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
      hasAccommodation: newHasAccommodation,
      acceptsRecentGraduates: newAcceptsRecentGrads,
      compensation: newCompensation.trim() || 'A combinar',
      contactName: newContactName.trim(),
      contactPhone: newContactPhone.trim(),
      contactEmail: newContactEmail.trim(),
      isVerified: userSession.role === 'admin',
    });

    setShowCreateModal(false);
    // Reset Form
    setNewTitle('');
    setNewCompany('');
    setNewLocation('');
    setNewDescription('');
    setNewRequirements('');
    setNewBenefits('');
    setNewCompensation('');
  };

  const getTypeBadgeStyle = (type: JobOfferType) => {
    switch (type) {
      case 'Working Student':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Estágio Profissional':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Estágio Curricular':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Full-Time':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Part-Time':
        return 'bg-neutral-100 text-neutral-800 border-neutral-200';
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-200';
    }
  };

  return (
    <div className="space-y-8">
      {/* ======================================================== */}
      {/* 1. HERO SECTION & EQUIFLOW WORK HEADER                   */}
      {/* ======================================================== */}
      <section className="bg-gradient-to-r from-[#1c3a2d] via-[#1e3a47] to-[#1c3a2d] text-white rounded-2xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-xs mb-3 border border-white/10">
            <span>💼</span>
            <span>EquiFlow Work • Carreiras & Estágios</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight">
            Oportunidades de Emprego e Estágios Equestres
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2.5 leading-relaxed">
            Ligamos recém-formados, estudantes e profissionais experientes a <strong>Centros Hípicos</strong>,{' '}
            <strong>Clínicas Veterinárias</strong>, <strong>Coudelarias</strong> e <strong>Mestres Ferradores</strong> em Portugal e além-fronteiras.
          </p>

          {/* Sub-Tabs Navigation */}
          <div className="flex flex-wrap items-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setActiveSubTab('all')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeSubTab === 'all'
                  ? 'bg-white text-[#1c3a2d] shadow-md scale-102'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Briefcase className="w-4 h-4 text-emerald-600" />
              <span>Todas as Vagas ({jobOffers.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('internships')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeSubTab === 'internships'
                  ? 'bg-blue-600 text-white shadow-md scale-102'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Estágios & Working Students ({internshipsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('jobs')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeSubTab === 'jobs'
                  ? 'bg-emerald-600 text-white shadow-md scale-102'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Full-Time & Coudelarias ({jobOffers.length - internshipsCount})</span>
            </button>
          </div>
        </div>

        {/* Action Button: Post Opportunity */}
        <div className="relative z-10 mt-6 sm:mt-0 sm:absolute sm:right-8 sm:top-8">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#1c3a2d] font-bold text-xs sm:text-sm shadow-md hover:bg-[#f1ede4] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1c3a2d]" />
            <span>Publicar Vaga / Estágio</span>
          </button>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. STATS & VALUE HIGHLIGHT CARDS                         */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#e5dfd3] shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-xl shrink-0">
            💼
          </div>
          <div>
            <div className="font-display font-bold text-lg sm:text-xl text-[#1e2420]">
              {jobOffers.length} Ofertas
            </div>
            <div className="text-xs text-[#5c645e]">Vagas ativas na plataforma</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#e5dfd3] shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center text-xl shrink-0">
            🏡
          </div>
          <div>
            <div className="font-display font-bold text-lg sm:text-xl text-[#1e2420]">
              {accommodationCount} Vagas
            </div>
            <div className="text-xs text-[#5c645e]">Com alojamento incluído</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#e5dfd3] shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center text-xl shrink-0">
            🎓
          </div>
          <div>
            <div className="font-display font-bold text-lg sm:text-xl text-[#1e2420]">
              {internshipsCount} Estágios
            </div>
            <div className="text-xs text-[#5c645e]">Curriculares & Working Students</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#e5dfd3] shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center text-xl shrink-0">
            ⭐
          </div>
          <div>
            <div className="font-display font-bold text-lg sm:text-xl text-[#1e2420]">
              100% Verificadas
            </div>
            <div className="text-xs text-[#5c645e]">Centros & Coudelarias reais</div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. FILTERS BAR (SEARCH, REGION, ROLE, TOGGLES)           */}
      {/* ======================================================== */}
      <div className="bg-white rounded-2xl border border-[#e5dfd3] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Smart Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#5c645e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar por cargo, clínica, centro hípico, benefícios..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs sm:text-sm text-[#1e2420] placeholder:text-[#5c645e]/70 focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
            />
          </div>

          {/* Role Filter */}
          <div className="md:col-span-4">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs sm:text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white cursor-pointer"
            >
              <option value="Todas">Todas as Áreas e Especialidades</option>
              <option value="Assistente Veterinário">Assistente Veterinário</option>
              <option value="Tratador / Groom">Tratador / Groom</option>
              <option value="Aprendiz de Ferrador">Aprendiz de Ferrador</option>
              <option value="Cavaleiro de Trabalho">Cavaleiro de Trabalho / Working Student</option>
              <option value="Gestão de Centro Hípico">Gestão de Centro Hípico</option>
            </select>
          </div>

          {/* Region Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs sm:text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white cursor-pointer"
            >
              <option value="Todas">Todas as Regiões</option>
              <option value="Lisboa & Tejo">Lisboa & Tejo</option>
              <option value="Ribatejo / Golegã">Ribatejo / Golegã</option>
              <option value="Alentejo">Alentejo</option>
              <option value="Porto & Norte">Porto & Norte</option>
              <option value="Algarve / Vilamoura">Algarve / Vilamoura</option>
              <option value="Centro / Coimbra & Leiria">Centro / Coimbra & Leiria</option>
            </select>
          </div>
        </div>

        {/* Quick Toggles */}
        <div className="pt-2 border-t border-[#ede8dc] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-[#1e2420]">
              <input
                type="checkbox"
                checked={onlyAccommodation}
                onChange={(e) => setOnlyAccommodation(e.target.checked)}
                className="w-4 h-4 rounded text-[#1c3a2d] focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1">
                <span>🏡</span>
                <span>Apenas com Alojamento Incluído</span>
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-[#1e2420]">
              <input
                type="checkbox"
                checked={onlyRecentGrads}
                onChange={(e) => setOnlyRecentGrads(e.target.checked)}
                className="w-4 h-4 rounded text-[#1c3a2d] focus:ring-0 cursor-pointer"
              />
              <span className="flex items-center gap-1">
                <span>🎓</span>
                <span>Aceita Recém-Formados / Estudantes</span>
              </span>
            </label>
          </div>

          <div className="text-[#5c645e]">
            A mostrar <strong>{filteredOffers.length}</strong> de {jobOffers.length} oportunidades
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3.1 COMMUNITY OPEN BANNER: EVERYONE CAN PUBLISH          */}
      {/* ======================================================== */}
      <div className="bg-gradient-to-r from-[#1e3a47] via-[#294c5d] to-[#1e3a47] text-white rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-400/30">
            <span>✨</span>
            <span>Aberto a Toda a Comunidade • 100% Gratuito</span>
          </div>
          <h3 className="font-display font-bold text-base sm:text-lg">
            Precisas de reforço no estábulo ou queres acolher um estagiário?
          </h3>
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            Nesta secção <strong>toda a gente pode adicionar e publicar propostas de emprego ou estágios</strong> — centros hípicos, coudelarias, clínicas veterinárias, ferradores, cavaleiros particulares e escolas.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-3 rounded-xl bg-white text-[#1e3a47] font-bold text-xs sm:text-sm hover:bg-[#f1ede4] transition-all cursor-pointer shadow-md flex items-center gap-2"
          >
            <Plus className="w-4 h-4 text-[#1e3a47]" />
            <span>+ Publicar Vaga Grátis</span>
          </button>

          {onOpenVipModal && !userSession.isVip && !userSession.vipSubscription?.active && userSession.role !== 'admin' && (
            <button
              type="button"
              onClick={onOpenVipModal}
              className="px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-500 hover:to-amber-400 text-amber-950 font-extrabold text-xs sm:text-sm transition-all cursor-pointer shadow-md flex items-center gap-1.5"
            >
              <Crown className="w-4 h-4 fill-amber-950 text-amber-950" />
              <span>Destacar VIP (25€)</span>
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4. OPPORTUNITIES LIST (CARDS)                            */}
      {/* ======================================================== */}
      {filteredOffers.length > 0 ? (
        <div className="space-y-4">
          {filteredOffers.map((job) => (
            <article
              key={job.id}
              className={`rounded-2xl transition-all p-5 sm:p-6 ${
                job.isVip
                  ? 'bg-gradient-to-b from-[#fffdfa] to-white border-2 border-amber-400 shadow-sm hover:border-amber-500 hover:shadow-lg ring-1 ring-amber-400/30'
                  : 'bg-white border border-[#e5dfd3] hover:border-[#1c3a2d]/40 shadow-xs hover:shadow-md'
              }`}
            >
              {/* VIP Header Ribbon */}
              {job.isVip && (
                <div className="mb-3.5 -mt-2 -mx-2 px-3.5 py-1.5 bg-gradient-to-r from-amber-500/15 via-amber-400/25 to-amber-500/15 border border-amber-300/70 rounded-xl flex items-center justify-between text-xs text-amber-950 font-bold shadow-2xs">
                  <span className="flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-700 fill-amber-600" />
                    <span>Vaga VIP em Destaque • Posicionamento no Topo</span>
                  </span>
                  <span className="text-[10px] uppercase px-2 py-0.5 bg-amber-400/50 rounded font-extrabold text-amber-900">
                    5x Mais Visibilidade
                  </span>
                </div>
              )}

              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                {/* Left Content */}
                <div className="space-y-3 flex-1">
                  {/* Badges Bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    {job.isVip && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-gradient-to-r from-amber-300 via-amber-400 to-amber-300 text-amber-950 border border-amber-400 shadow-2xs flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5 text-amber-900 fill-amber-800" />
                        <span>VIP Destaque</span>
                      </span>
                    )}

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getTypeBadgeStyle(
                        job.type
                      )}`}
                    >
                      {job.type}
                    </span>

                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                      {job.companyType}
                    </span>

                    {job.hasAccommodation && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                        <Home className="w-3 h-3" />
                        <span>Alojamento Incluído</span>
                      </span>
                    )}

                    {job.acceptsRecentGraduates && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" />
                        <span>Recém-Formados</span>
                      </span>
                    )}

                    {job.isVerified && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verificado</span>
                      </span>
                    )}
                  </div>

                  {/* Title & Host */}
                  <div>
                    <h2 className="font-display font-bold text-lg sm:text-xl text-[#1e2420] hover:text-[#1c3a2d] transition-colors">
                      {job.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs sm:text-sm text-[#5c645e] mt-1">
                      <span className="font-semibold text-[#1e2420]">{job.companyOrHost}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#9a5b32]" />
                        <span>{job.location}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-emerald-700 font-bold">
                        <span>💶 {job.compensation}</span>
                      </span>
                    </div>
                  </div>

                  {/* Description Excerpt */}
                  <p className="text-xs sm:text-sm text-[#5c645e] leading-relaxed line-clamp-2">
                    {job.description}
                  </p>

                  {/* Highlights / Benefits Pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {job.benefits.slice(0, 3).map((benefit, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#f9f7f2] border border-[#e5dfd3] px-2.5 py-1 rounded-lg text-[#1e2420]"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{benefit}</span>
                      </span>
                    ))}
                    {job.benefits.length > 3 && (
                      <span className="text-[11px] text-[#5c645e] font-semibold">
                        +{job.benefits.length - 3} regalias
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Action Column */}
                <div className="lg:border-l lg:border-[#ede8dc] lg:pl-6 flex flex-col justify-between items-start lg:items-end gap-3 shrink-0">
                  <div className="text-left lg:text-right text-xs text-[#5c645e]">
                    <div>Publicado: <strong>{job.createdAt}</strong></div>
                    <div>{job.applicationsCount} candidatos</div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedJobForDetails(job)}
                      className="px-3.5 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] hover:bg-[#ede8dc] text-[#1e2420] text-xs font-bold transition-all cursor-pointer"
                    >
                      Ver Detalhes
                    </button>

                    {appliedJobIds.includes(job.id) ? (
                      <span className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Candidatura Enviada</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedJobForApply(job)}
                        className="px-4 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                      >
                        <span>Candidatar-me</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#e5dfd3] p-12 text-center space-y-3">
          <p className="font-display font-semibold text-lg text-[#1e2420]">
            Nenhuma oportunidade encontrada com estes filtros
          </p>
          <p className="text-sm text-[#5c645e]">
            Experimenta limpar a pesquisa ou selecionar "Todas as Áreas".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedType('Todas');
              setSelectedRole('Todas');
              setSelectedRegion('Todas');
              setOnlyAccommodation(false);
              setOnlyRecentGrads(false);
            }}
            className="px-4 py-2 rounded-lg bg-[#1c3a2d] text-white text-xs font-semibold hover:bg-[#142a20] cursor-pointer"
          >
            Limpar Filtros
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. MODAL: DETALHES COMPLETOS DA VAGA                     */}
      {/* ======================================================== */}
      {selectedJobForDetails && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#e5dfd3] shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#ede8dc] pb-4">
              <div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getTypeBadgeStyle(
                    selectedJobForDetails.type
                  )}`}
                >
                  {selectedJobForDetails.type}
                </span>
                <h3 className="font-display font-bold text-xl text-[#1e2420] mt-1.5">
                  {selectedJobForDetails.title}
                </h3>
                <div className="text-sm text-[#5c645e] font-medium mt-0.5">
                  {selectedJobForDetails.companyOrHost} • {selectedJobForDetails.location}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobForDetails(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#5c645e] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Compensation & Accommodation highlight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f9f7f2] p-4 rounded-xl border border-[#ede8dc]">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#5c645e] font-bold block">
                  Remuneração / Bolsa
                </span>
                <span className="text-sm font-bold text-emerald-800">
                  {selectedJobForDetails.compensation}
                </span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#5c645e] font-bold block">
                  Alojamento
                </span>
                <span className="text-sm font-bold text-[#1e2420]">
                  {selectedJobForDetails.hasAccommodation
                    ? '🏡 Sim, alojamento incluído'
                    : 'Sem alojamento incluído'}
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                Descrição da Oportunidade
              </h4>
              <p className="text-xs sm:text-sm text-[#5c645e] leading-relaxed">
                {selectedJobForDetails.description}
              </p>
            </div>

            {/* Requirements */}
            <div className="space-y-2">
              <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                Requisitos Pretendidos
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#5c645e]">
                {selectedJobForDetails.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Benefits */}
            <div className="space-y-2">
              <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                O que Oferecemos / Benefícios
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#5c645e]">
                {selectedJobForDetails.benefits.map((ben, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{ben}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Person */}
            <div className="pt-3 border-t border-[#ede8dc] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5c645e]">
              <div>
                Contacto: <strong>{selectedJobForDetails.contactName}</strong>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${selectedJobForDetails.contactPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Olá ${selectedJobForDetails.contactName}! Vi a vossa vaga "${selectedJobForDetails.title}" no EquiFlow Work e gostaria de mais informações.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 flex items-center gap-1"
                >
                  <span>💬 WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#ede8dc]">
              <button
                type="button"
                onClick={() => setSelectedJobForDetails(null)}
                className="px-4 py-2 rounded-xl border border-[#e5dfd3] text-xs font-semibold hover:bg-neutral-100 cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  const j = selectedJobForDetails;
                  setSelectedJobForDetails(null);
                  setSelectedJobForApply(j);
                }}
                className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                Candidatar-me a esta vaga
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. MODAL: FORMULÁRIO DE CANDIDATURA                      */}
      {/* ======================================================== */}
      {selectedJobForApply && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#e5dfd3] shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#ede8dc] pb-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                  Candidatura Direta
                </span>
                <h3 className="font-display font-bold text-lg text-[#1e2420]">
                  {selectedJobForApply.title}
                </h3>
                <p className="text-xs text-[#5c645e]">{selectedJobForApply.companyOrHost}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobForApply(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#5c645e] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="O teu nome e apelido"
                  className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Telemóvel / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    placeholder="+351 912 345 678"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={applicantEmail}
                    onChange={(e) => setApplicantEmail(e.target.value)}
                    placeholder="o-teu-email@exemplo.com"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Perfil / Função
                  </label>
                  <select
                    value={applicantRole}
                    onChange={(e) => setApplicantRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  >
                    <option value="Estudante / Recém-Formado">Estudante / Recém-Formado</option>
                    <option value="Tratador">Tratador / Groom</option>
                    <option value="Cavaleiro">Cavaleiro</option>
                    <option value="Médico Veterinário">Médico Veterinário</option>
                    <option value="Ferrador">Ferrador</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Nível de Experiência
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  >
                    <option value="Recém-formado / À procura de estágio">À procura de Estágio</option>
                    <option value="1 a 2 anos">1 a 2 anos de experiência</option>
                    <option value="3 a 5 anos">3 a 5 anos de experiência</option>
                    <option value="Mais de 5 anos">Sénior (+ 5 anos)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1e2420] select-none">
                  <input
                    type="checkbox"
                    checked={hasDrivingLicense}
                    onChange={(e) => setHasDrivingLicense(e.target.checked)}
                    className="w-4 h-4 rounded text-[#1c3a2d] focus:ring-0 cursor-pointer"
                  />
                  <span>Tenho Carta de Condução (B ou B+E)</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Mensagem de Motivação / Apresentação Breve
                </label>
                <textarea
                  rows={3}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Conta um pouco sobre a tua paixão pelos cavalos, cursos que frequentaste e a tua disponibilidade para iniciar..."
                  className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#ede8dc]">
                <button
                  type="button"
                  onClick={() => setSelectedJobForApply(null)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] text-xs font-semibold hover:bg-neutral-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submeter Candidatura</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 7. MODAL: PUBLICAR NOVA OPORTUNIDADE                     */}
      {/* ======================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-[#e5dfd3] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#ede8dc]">
              <div>
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#1c3a2d]" />
                  <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                    Publicar Proposta de Emprego ou Estágio
                  </h3>
                </div>
                <p className="text-xs text-[#5c645e] mt-0.5">
                  Aberto a toda a comunidade (centros hípicos, coudelarias, clínicas, ferradores, cavaleiros e proprietários).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#5c645e] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJobSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Título da Oportunidade *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Estágio Veterinário Equino / Working Student com Alojamento"
                  className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Entidade / Anunciante *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="Ex: Centro Hípico de Cascais"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Tipo de Entidade
                  </label>
                  <select
                    value={newCompanyType}
                    onChange={(e) => setNewCompanyType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  >
                    <option value="Centro Hípico">Centro Hípico</option>
                    <option value="Coudelaria">Coudelaria</option>
                    <option value="Clínica Veterinária">Clínica Veterinária</option>
                    <option value="Ferrador">Ferrador</option>
                    <option value="Cavaleiro de Competição">Cavaleiro de Competição</option>
                    <option value="Proprietário Particular">Proprietário Particular</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Tipo de Oportunidade
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  >
                    <option value="Estágio Profissional">Estágio Profissional</option>
                    <option value="Estágio Curricular">Estágio Curricular</option>
                    <option value="Working Student">Working Student</option>
                    <option value="Full-Time">Emprego Full-Time</option>
                    <option value="Part-Time">Part-Time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Área / Cargo
                  </label>
                  <select
                    value={newTargetRole}
                    onChange={(e) => setNewTargetRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  >
                    <option value="Assistente Veterinário">Assistente Veterinário</option>
                    <option value="Tratador / Groom">Tratador / Groom</option>
                    <option value="Aprendiz de Ferrador">Aprendiz de Ferrador</option>
                    <option value="Cavaleiro de Trabalho">Cavaleiro de Trabalho</option>
                    <option value="Gestão de Centro Hípico">Gestão de Centro Hípico</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Localização (Cidade) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Ex: Golegã, Santarém"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Região
                  </label>
                  <select
                    value={newRegion}
                    onChange={(e) => setNewRegion(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  >
                    <option value="Lisboa & Tejo">Lisboa & Tejo</option>
                    <option value="Ribatejo / Golegã">Ribatejo / Golegã</option>
                    <option value="Alentejo">Alentejo</option>
                    <option value="Porto & Norte">Porto & Norte</option>
                    <option value="Algarve / Vilamoura">Algarve / Vilamoura</option>
                    <option value="Centro / Coimbra & Leiria">Centro / Coimbra & Leiria</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Remuneração / Bolsa
                  </label>
                  <input
                    type="text"
                    value={newCompensation}
                    onChange={(e) => setNewCompensation(e.target.value)}
                    placeholder="Ex: Bolsa 950€ + Alojamento"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                  />
                </div>
                <div className="flex flex-col justify-end gap-1.5 pb-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1e2420]">
                    <input
                      type="checkbox"
                      checked={newHasAccommodation}
                      onChange={(e) => setNewHasAccommodation(e.target.checked)}
                      className="w-4 h-4 rounded text-[#1c3a2d]"
                    />
                    <span>🏡 Tem Alojamento Incluído</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1e2420]">
                    <input
                      type="checkbox"
                      checked={newAcceptsRecentGrads}
                      onChange={(e) => setNewAcceptsRecentGrads(e.target.checked)}
                      className="w-4 h-4 rounded text-[#1c3a2d]"
                    />
                    <span>🎓 Aceita Recém-Formados</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Descrição Completa da Função *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Descreve as tarefas diárias, rotina de estábulo ou clínica e o ambiente da equipa..."
                  className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Requisitos (1 por linha)
                </label>
                <textarea
                  rows={2}
                  value={newRequirements}
                  onChange={(e) => setNewRequirements(e.target.value)}
                  placeholder="Ex: Carta de Condução B&#10;Licenciatura em Veterinária ou Curso de Tratador&#10;Vontade de aprender"
                  className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Regalias & Benefícios (1 por linha)
                </label>
                <textarea
                  rows={2}
                  value={newBenefits}
                  onChange={(e) => setNewBenefits(e.target.value)}
                  placeholder="Ex: Quarto individual nas instalações&#10;Refeições incluídas&#10;Mentoria direta com médicos seniores"
                  className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-[#ede8dc]">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Nome de Contacto
                  </label>
                  <input
                    type="text"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    placeholder="Responsável"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Telemóvel / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    placeholder="+351 9xx xxx xxx"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Email de Contacto
                  </label>
                  <input
                    type="email"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    placeholder="recrutamento@entidade.pt"
                    className="w-full px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#ede8dc]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] text-xs font-semibold hover:bg-neutral-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Publicar Vaga</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Sucesso da Candidatura */}
      {applicationSuccessJob && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-emerald-200 shadow-2xl p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display font-bold text-xl text-[#1e2420]">
                Candidatura Registada!
              </h3>
              <p className="text-xs text-[#5c645e] mt-1">
                A tua candidatura para <strong>{applicationSuccessJob.title}</strong> em <strong>{applicationSuccessJob.companyOrHost}</strong> foi enviada e registada com sucesso.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-left text-xs space-y-2">
              <div className="font-semibold text-[#1e2420]">Contacto Direto do Responsável:</div>
              <div className="flex items-center justify-between text-[#5c645e]">
                <span>Responsável:</span>
                <span className="font-medium text-[#1e2420]">{applicationSuccessJob.contactName}</span>
              </div>
              <div className="flex items-center justify-between text-[#5c645e]">
                <span>Telemóvel:</span>
                <span className="font-medium text-[#1e2420]">{applicationSuccessJob.contactPhone}</span>
              </div>
              <div className="flex items-center justify-between text-[#5c645e]">
                <span>Email:</span>
                <span className="font-medium text-[#1e2420]">{applicationSuccessJob.contactEmail}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <a
                href={`https://wa.me/${applicationSuccessJob.contactPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Olá ${applicationSuccessJob.contactName}! Sou o(a) ${applicantName} e acabei de me candidatar no EquiFlow à vaga "${applicationSuccessJob.title}". Tenho total interesse e disponibilidade!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all"
              >
                <span>📲 Abrir WhatsApp do Responsável</span>
              </a>

              <button
                type="button"
                onClick={() => setApplicationSuccessJob(null)}
                className="w-full py-2.5 px-4 rounded-xl border border-[#e5dfd3] hover:bg-neutral-100 text-xs font-semibold text-[#1e2420] cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
