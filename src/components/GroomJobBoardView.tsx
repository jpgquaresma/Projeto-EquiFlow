import React, { useState } from 'react';
import {
  Briefcase,
  MapPin,
  CalendarDays,
  Send,
  CheckCircle2,
  Trophy,
  Clock,
  Search,
  Check,
  PlusCircle,
  X,
  Phone,
  Mail,
} from 'lucide-react';
import type { Competition, OpenRequest, Professional, Region } from '../types/equiflow';

interface GroomJobBoardViewProps {
  currentPro: Professional;
  requests: OpenRequest[];
  competitions: Competition[];
  onApplyToRequest: (requestId: string, proposal: { rateProposed: string; message: string }) => void;
  onPublishRequest?: (req: OpenRequest) => void;
  onToggleAvailability: (proId: string) => void;
  onOpenProArea: () => void;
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

export const GroomJobBoardView: React.FC<GroomJobBoardViewProps> = ({
  currentPro,
  requests,
  competitions,
  onApplyToRequest,
  onPublishRequest,
  onToggleAvailability,
  onOpenProArea,
}) => {
  const [activeSection, setActiveSection] = useState<'opportunities' | 'competitions'>('opportunities');
  const [selectedRegion, setSelectedRegion] = useState<'Todas' | Region>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [applyingRequestId, setApplyingRequestId] = useState<string | null>(null);

  // Proposal modal state
  const [proposedRate, setProposedRate] = useState(`${currentPro.dailyRate} € / ${currentPro.rateUnit}`);
  const [proposalMessage, setProposalMessage] = useState(
    `Olá! Tenho total disponibilidade para estas datas. Tenho ${currentPro.experienceYears} anos de experiência e trabalho regular em provas da modalidade.`
  );
  const [appliedRequestIds, setAppliedRequestIds] = useState<string[]>([]);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Publish Groom Work / Availability Modal
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubRegion, setPubRegion] = useState<Region>(currentPro.region || 'Lisboa & Tejo');
  const [pubDates, setPubDates] = useState('');
  const [pubHorses, setPubHorses] = useState<number>(3);
  const [pubPricePerHorse, setPubPricePerHorse] = useState<number>(currentPro.dailyRate || 35);
  const [pubDescription, setPubDescription] = useState('');

  const flashToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  const handleOpenApplyModal = (req: OpenRequest) => {
    setApplyingRequestId(req.id);
    setProposedRate(
      req.budget.includes('€')
        ? req.budget
        : `${currentPro.dailyRate} € / cavalo (${currentPro.dailyRate * (req.horsesCount || 1)} € / dia)`
    );
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingRequestId) return;

    onApplyToRequest(applyingRequestId, {
      rateProposed: proposedRate,
      message: proposalMessage,
    });

    setAppliedRequestIds((prev) => [...prev, applyingRequestId]);
    setApplyingRequestId(null);
    flashToast('Proposta enviada com sucesso! O cavaleiro será notificado.');
  };

  const openPublishForCompetition = (comp?: Competition) => {
    if (comp) {
      setPubTitle(`Tratador disponível para ${comp.name}`);
      setPubRegion(comp.region);
      setPubDates(comp.dates);
      setPubDescription(
        `Disponível como ${currentPro.category} para o concurso ${comp.name} (${comp.location}). Experiência em provas e preparação de cavalos.`
      );
    } else {
      setPubTitle('');
      setPubRegion(currentPro.region || 'Lisboa & Tejo');
      setPubDates('');
      setPubDescription('');
    }
    setPubHorses(3);
    setPubPricePerHorse(currentPro.dailyRate || 35);
    setShowPublishModal(true);
  };

  const handleSubmitPublishWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTitle.trim() || !pubDescription.trim()) return;

    const newOffer: OpenRequest = {
      id: `req-groom-${Date.now()}`,
      author: `${currentPro.name} (${currentPro.category})`,
      category: currentPro.category,
      title: pubTitle.trim(),
      region: pubRegion,
      dateNeeded: pubDates.trim() || 'Datas flexíveis',
      horsesCount: Math.max(1, Number(pubHorses) || 1),
      budget: `${pubPricePerHorse} € / cavalo`,
      description: pubDescription.trim(),
      createdAt: 'Agora mesmo',
      responsesCount: 0,
      proposals: [],
    };

    onPublishRequest?.(newOffer);
    setShowPublishModal(false);
    setActiveSection('opportunities');
    flashToast('Trabalho / disponibilidade publicado na EquiFlow e guardado na base de dados!');
  };

  const filteredRequests = requests.filter((req) => {
    if (selectedRegion !== 'Todas' && req.region !== selectedRegion) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        req.title.toLowerCase().includes(q) ||
        req.description.toLowerCase().includes(q) ||
        req.author.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredCompetitions = competitions
    .filter((comp) => {
      if (selectedRegion !== 'Todas' && comp.region !== selectedRegion) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          comp.name.toLowerCase().includes(q) ||
          comp.location.toLowerCase().includes(q) ||
          comp.dates.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#1c3a2d] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Hero for Grooms */}
      <section className="bg-white rounded-2xl border border-[#e5dfd3] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#9a5b32]/10 text-[#9a5b32] text-xs font-semibold uppercase tracking-wider mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            Oportunidades &amp; Trabalhos para Tratadores
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1e2420]">
            Encontra Oportunidades ou Publica o Teu Trabalho
          </h1>
          <p className="text-sm text-[#5c645e] mt-1 max-w-xl">
            Responde a pedidos de cavaleiros e centros hípicos, candidata-te a concursos oficiais ou publica a tua disponibilidade por cavalo.
          </p>
        </div>

        {/* Current Pro Status Badge */}
        <div className="bg-[#f9f7f2] border border-[#e5dfd3] p-4 rounded-xl flex items-center gap-4 shrink-0">
          <img
            src={currentPro.avatar}
            alt={currentPro.name}
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/groom1.jpg';
            }}
            className="w-12 h-12 rounded-full object-cover border border-[#e5dfd3]"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-[#1e2420]">{currentPro.name}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#1c3a2d] text-white font-medium">
                {currentPro.category}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => onToggleAvailability(currentPro.id)}
                className={`text-xs px-2.5 py-1 rounded-full font-medium cursor-pointer transition-colors flex items-center gap-1 ${
                  currentPro.availableNow
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-neutral-200 text-neutral-700'
                }`}
              >
                <Clock className="w-3 h-3" />
                {currentPro.availableNow ? 'Disponível Agora' : 'Ocupado'}
              </button>

              <button
                type="button"
                onClick={onOpenProArea}
                className="text-xs text-[#9a5b32] hover:underline font-semibold cursor-pointer"
              >
                Editar Perfil →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Section Switcher + Publicar Trabalho Button (No Cramped Sidebar!) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-[#e5dfd3] shadow-2xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveSection('opportunities')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeSection === 'opportunities'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:bg-[#f9f7f2] hover:text-[#1e2420]'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Oportunidades &amp; Trabalhos ({filteredRequests.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('competitions')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeSection === 'competitions'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:bg-[#f9f7f2] hover:text-[#1e2420]'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Próximos Concursos ({filteredCompetitions.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => openPublishForCompetition()}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#9a5b32] hover:bg-[#7d4724] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Publicar Trabalho / Disponibilidade</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeSection === 'opportunities'
                ? 'Pesquisar pedidos de cavaleiros ou trabalhos...'
                : 'Pesquisar concurso, local ou data...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-medium text-[#5c645e]">Região:</span>
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value as 'Todas' | Region)}
            className="flex-1 sm:flex-initial px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
          >
            <option value="Todas">Todas as Regiões</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SECÇÃO 1: OPORTUNIDADES & TRABALHOS PUBLICADOS (Largura Total) */}
      {activeSection === 'opportunities' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRequests.map((req) => {
            const hasApplied = appliedRequestIds.includes(req.id);
            const isOwnOffer = req.author.toLowerCase().includes(currentPro.name.toLowerCase());

            return (
              <article
                key={req.id}
                className="bg-white rounded-xl border border-[#e5dfd3] p-5 space-y-3 hover:border-[#1c3a2d]/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a5b32]">
                          {req.category}
                        </span>
                        <span className="text-xs text-[#5c645e]">• {req.createdAt}</span>
                      </div>
                      <h3 className="font-display font-semibold text-lg text-[#1e2420] mt-0.5">
                        {req.title}
                      </h3>
                      <p className="text-xs text-[#5c645e]">
                        Publicado por: <span className="font-medium text-[#1e2420]">{req.author}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-3 py-1 rounded-full bg-[#f1ede4] text-xs font-bold text-[#1c3a2d] block">
                        {req.budget}
                      </span>
                      <span className="text-[11px] text-[#5c645e] mt-1 block">
                        {req.horsesCount} cavalo(s)
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-[#5c645e] leading-relaxed">{req.description}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#e5dfd3]">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#5c645e]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#1e2420]">
                      <MapPin className="w-3.5 h-3.5 text-[#9a5b32]" />
                      {req.region}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#1e2420]">
                      <CalendarDays className="w-3.5 h-3.5 text-[#1c3a2d]" />
                      {req.dateNeeded}
                    </span>
                    <span>{req.responsesCount + (hasApplied ? 1 : 0)} proposta(s)</span>
                  </div>

                  {isOwnOffer ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f1ede4] text-[#1c3a2d] text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Publicado por ti
                    </span>
                  ) : hasApplied ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                      <Check className="w-3.5 h-3.5" />
                      Proposta Enviada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenApplyModal(req)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Candidatar-me / Enviar Proposta
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {filteredRequests.length === 0 && (
            <div className="lg:col-span-2 bg-white p-8 rounded-xl border border-[#e5dfd3] text-center space-y-3">
              <Briefcase className="w-8 h-8 text-[#5c645e] mx-auto" />
              <p className="text-sm font-semibold text-[#1e2420]">
                Ainda não há pedidos de trabalho com estes filtros.
              </p>
              <p className="text-xs text-[#5c645e]">
                Podes publicar já a tua disponibilidade para que os cavaleiros te encontrem!
              </p>
              <button
                type="button"
                onClick={() => openPublishForCompetition()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9a5b32] text-white text-xs font-bold cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Publicar Trabalho / Disponibilidade</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* SECÇÃO 2: PRÓXIMOS CONCURSOS (Largura Total — Grelha Limpa) */}
      {activeSection === 'competitions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredCompetitions.map((comp) => (
            <div
              key={comp.id}
              className={
                comp.featured
                  ? 'bg-gradient-to-br from-[#fffdf5] via-white to-[#fdf5df] rounded-xl border-2 border-[#d4af37] ring-1 ring-[#d4af37]/25 p-5 space-y-3 flex flex-col justify-between shadow-md transition-all'
                  : 'bg-white rounded-xl border border-[#e5dfd3] p-5 space-y-3 flex flex-col justify-between hover:border-[#1c3a2d]/40 transition-all'
              }
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display font-semibold text-base text-[#1e2420]">{comp.name}</h4>
                    <p className="text-xs text-[#9a5b32] font-medium mt-0.5">
                      {comp.levelLabel || comp.discipline}
                    </p>
                  </div>
                  {comp.featured && (
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#d4af37] text-[#142a20] uppercase tracking-wider shrink-0 shadow-2xs">
                      ⭐ Em Destaque
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5c645e]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#9a5b32]" />
                    {comp.location}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1e2420]">
                    <CalendarDays className="w-3.5 h-3.5 text-[#1c3a2d]" />
                    {comp.dates}
                  </span>
                </div>

                {(comp.contactPhone || comp.contactEmail) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] bg-[#f9f7f2] px-2.5 py-2 rounded-lg border border-[#e5dfd3] text-[#353d37]">
                    {comp.contactPhone && (
                      <a href={`tel:${comp.contactPhone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 font-semibold underline">
                        <Phone className="w-3 h-3 text-[#9a5b32]" />
                        {comp.contactPhone}
                      </a>
                    )}
                    {comp.contactEmail && (
                      <a href={`mailto:${comp.contactEmail}`} className="inline-flex items-center gap-1 font-semibold underline">
                        <Mail className="w-3 h-3 text-[#1c3a2d]" />
                        {comp.contactEmail}
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#e5dfd3] flex items-center justify-between gap-2">
                <span className="text-xs text-[#5c645e]">
                  {comp.groomCandidates?.length || 0} tratador(es) disponível(is)
                </span>
                <button
                  type="button"
                  onClick={() => openPublishForCompetition(comp)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Publicar Disponibilidade</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Publicar Trabalho / Disponibilidade do Tratador */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div>
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  🧰 Publicar Trabalho / Disponibilidade
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Divulga quando e onde estás disponível — os cavaleiros vão ver o teu anúncio imediatamente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="p-1 text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPublishWork} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#1e2420] mb-1">
                  Título do Trabalho / Disponibilidade *
                </label>
                <input
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  placeholder="Ex: Tratador disponível para CSN Golegã / fim de semana"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1e2420] mb-1">Região *</label>
                  <select
                    value={pubRegion}
                    onChange={(e) => setPubRegion(e.target.value as Region)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2]"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1e2420] mb-1">Datas Disponíveis *</label>
                  <input
                    required
                    value={pubDates}
                    onChange={(e) => setPubDates(e.target.value)}
                    placeholder="Ex: 19/03/2027 – 21/03/2027"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1e2420] mb-1">Preço (€ / cavalo) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={pubPricePerHorse}
                    onChange={(e) => setPubPricePerHorse(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e2420] mb-1">Nº Máx. Cavalos *</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={pubHorses}
                    onChange={(e) => setPubHorses(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1e2420] mb-1">
                  Descrição dos Serviços &amp; Experiência *
                </label>
                <textarea
                  rows={3}
                  required
                  value={pubDescription}
                  onChange={(e) => setPubDescription(e.target.value)}
                  placeholder="Ex: Tranças, preparação de pista, banho, boxes, experiência em CSN/CSI..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#5c645e] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold cursor-pointer"
                >
                  Publicar Agora
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Enviar Candidatura / Proposta */}
      {applyingRequestId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div>
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Candidatura ao Pedido
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Apresenta o teu valor e disponibilidade ao contratante.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitProposal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  A tua proposta de valor (Tarifa por cavalo / total)
                </label>
                <input
                  type="text"
                  required
                  value={proposedRate}
                  onChange={(e) => setProposedRate(e.target.value)}
                  placeholder="Ex: 35 € / cavalo (ou 105 € / dia para 3 cavalos)"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
                <p className="text-[11px] text-[#5c645e] mt-1">
                  💡 Modelo padrão de Groom: <strong>por cavalo</strong> (ex: 35 € / cavalo).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Mensagem para o Cavaleiro / Proprietário
                </label>
                <textarea
                  rows={4}
                  required
                  value={proposalMessage}
                  onChange={(e) => setProposalMessage(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="p-3 rounded-lg bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#5c645e] space-y-1">
                <p className="font-semibold text-[#1e2420]">Informações enviadas:</p>
                <p>• Perfil: {currentPro.name} ({currentPro.category})</p>
                <p>• Avaliação: ⭐ {currentPro.rating} ({currentPro.reviewCount} avaliações)</p>
                <p>
                  • Selos: {currentPro.verifiedIdentity ? '✓ ID Verificada' : ''}{' '}
                  {currentPro.verifiedExperience ? '✓ Experiência Comprovada' : ''}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setApplyingRequestId(null)}
                  className="px-4 py-2 text-sm text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1c3a2d] text-white text-sm font-semibold rounded-xl hover:bg-[#142a20] cursor-pointer"
                >
                  Confirmar Envio da Proposta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
