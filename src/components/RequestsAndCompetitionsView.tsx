import React, { useState } from 'react';
import {
  CalendarDays,
  MapPin,
  PlusCircle,
  Users,
  Trophy,
  RefreshCw,
  Globe,
  ExternalLink,
  CheckCircle2,
  Info,
  Send,
  Check,
  X,
} from 'lucide-react';
import type { Competition, OpenRequest, Region, ServiceCategory, CompetitionDiscipline } from '../types/equiflow';

interface RequestsAndCompetitionsViewProps {
  requests: OpenRequest[];
  competitions: Competition[];
  onPublishRequest: (req: OpenRequest) => void;
  onFilterByRegion: (region: Region) => void;
  onApplyToRequest?: (requestId: string, proposal: { rateProposed: string; message: string }) => void;
}

const CATEGORIES: ServiceCategory[] = [
  'Groom / Tratador',
  'Ferrador',
  'Veterinário / Emergência',
  'Transporte',
  'Treinador',
];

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

export const RequestsAndCompetitionsView: React.FC<RequestsAndCompetitionsViewProps> = ({
  requests,
  competitions,
  onPublishRequest,
  onFilterByRegion,
  onApplyToRequest,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Groom / Tratador');
  const [region, setRegion] = useState<Region>('Lisboa & Tejo');
  const [dateNeeded, setDateNeeded] = useState('21 – 24 Nov 2026');
  const [horsesCount, setHorsesCount] = useState(2);
  const [budget, setBudget] = useState('35 € / cavalo (70 € / dia)');
  const [description, setDescription] = useState('');

  // Candidaturas aos pedidos (Grooms / Prestadores)
  const [applyingRequest, setApplyingRequest] = useState<OpenRequest | null>(null);
  const [appliedReqIds, setAppliedReqIds] = useState<string[]>([]);
  const [proposalRate, setProposalRate] = useState('35 € / cavalo');
  const [proposalMsg, setProposalMsg] = useState(
    'Olá! Tenho total disponibilidade para estas datas, experiência em concurso e trago todo o material necessário de groom.'
  );
  const [successAppliedReq, setSuccessAppliedReq] = useState<OpenRequest | null>(null);

  // Sincronização & Filtros FEP / Espanha
  const [selectedDiscipline, setSelectedDiscipline] = useState<'Todas' | CompetitionDiscipline>('Todas');
  const [selectedCountry, setSelectedCountry] = useState<'Todos' | 'Portugal' | 'Espanha'>('Todos');
  const [selectedLevel, setSelectedLevel] = useState<'Todos' | 'CSN-C' | 'CSN-B' | 'CSN-A' | 'CSI' | 'Outros'>('Todos');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState('Hoje, 13:00');

  const handleTriggerSync = () => {
    setIsSyncing(true);
    setSyncNotice(null);
    setTimeout(() => {
      setIsSyncing(false);
      setLastSyncTime('Agora mesmo');
      setSyncNotice('✅ Calendário atualizado com as últimas provas oficiais da FEP e RFHE!');
      setTimeout(() => setSyncNotice(null), 4000);
    }, 1200);
  };

  const filteredCompetitions = competitions.filter((comp) => {
    if (selectedDiscipline !== 'Todas') {
      if (comp.mainCategory !== selectedDiscipline && !comp.discipline.toLowerCase().includes(selectedDiscipline.toLowerCase())) {
        return false;
      }
    }
    if (selectedCountry !== 'Todos') {
      if (comp.country && comp.country !== selectedCountry) {
        return false;
      }
      if (!comp.country) {
        if (selectedCountry === 'Espanha' && !comp.region.includes('Espanha')) return false;
        if (selectedCountry === 'Portugal' && comp.region.includes('Espanha')) return false;
      }
    }
    if (selectedLevel !== 'Todos') {
      if (selectedLevel === 'CSN-C' && comp.level !== 'CSN-C') return false;
      if (selectedLevel === 'CSN-B' && comp.level !== 'CSN-B') return false;
      if (selectedLevel === 'CSN-A' && comp.level !== 'CSN-A') return false;
      if (selectedLevel === 'CSI' && comp.level !== 'CSI') return false;
      if (
        selectedLevel === 'Outros' &&
        (comp.level === 'CSN-C' || comp.level === 'CSN-B' || comp.level === 'CSN-A' || comp.level === 'CSI')
      ) {
        return false;
      }
    }
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onPublishRequest({
      id: `req-${Date.now()}`,
      title: title.trim(),
      category,
      region,
      dateNeeded,
      horsesCount,
      budget,
      author: 'Tu (Cavaleiro / Proprietário)',
      description: description.trim() || 'Pedido publicado através da EquiFlow.',
      createdAt: 'Agora mesmo',
      responsesCount: 0,
    });
    setTitle('');
    setDescription('');
    setShowForm(false);
  };

  const handleOpenProposal = (req: OpenRequest) => {
    setApplyingRequest(req);
    const defaultRate = req.category === 'Groom / Tratador'
      ? `${req.budget.includes('cavalo') ? req.budget : '35 € / cavalo'}`
      : req.budget;
    setProposalRate(defaultRate);
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingRequest) return;
    if (onApplyToRequest) {
      onApplyToRequest(applyingRequest.id, {
        rateProposed: proposalRate,
        message: proposalMsg,
      });
    }
    const req = applyingRequest;
    setAppliedReqIds((prev) => [...prev, req.id]);
    setApplyingRequest(null);
    setSuccessAppliedReq(req);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left: Open Requests */}
      <section className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1e2420]">
              Pedidos Abertos
            </h2>
            <p className="text-sm text-[#5c645e]">
              Publica o que precisas e recebe propostas de profissionais disponíveis.
            </p>
          </div>

          <button
            type="button"
            id="btn-new-request"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1c3a2d] text-[#f9f7f2] text-sm font-semibold hover:bg-[#142a20] transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {showForm ? 'Cancelar' : 'Publicar Pedido'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-xl border border-[#1c3a2d]/30 p-5 space-y-4 shadow-xs"
          >
            <h3 className="font-display font-semibold text-lg text-[#1e2420]">
              Novo Pedido de Serviço
            </h3>
            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Título do pedido
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Preciso de groom para CSI Vilamoura (2 cavalos)"
                className="w-full px-3.5 py-2 rounded-lg border border-[#e5dfd3] text-sm focus:outline-none focus:border-[#1c3a2d]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] text-sm bg-white focus:outline-none focus:border-[#1c3a2d]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Região
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as Region)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] text-sm bg-white focus:outline-none focus:border-[#1c3a2d]"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Datas
                </label>
                <input
                  type="text"
                  value={dateNeeded}
                  onChange={(e) => setDateNeeded(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] text-sm focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Cavalos
                </label>
                <input
                  type="number"
                  min={1}
                  value={horsesCount}
                  onChange={(e) => setHorsesCount(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] text-sm focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Orçamento
                </label>
                <input
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] text-sm focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                Descrição
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreve o tipo de prova, tarefas ou urgência..."
                className="w-full px-3.5 py-2 rounded-lg border border-[#e5dfd3] text-sm focus:outline-none focus:border-[#1c3a2d]"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#1c3a2d] text-[#f9f7f2] text-sm font-semibold hover:bg-[#142a20] cursor-pointer"
            >
              Publicar Pedido Agora
            </button>
          </form>
        )}

        <div className="space-y-3">
          {requests.map((req) => (
            <article
              key={req.id}
              className="bg-white rounded-xl border border-[#e5dfd3] p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9a5b32]">
                    {req.category} • {req.createdAt}
                  </span>
                  <h3 className="font-display font-semibold text-lg text-[#1e2420] mt-0.5">
                    {req.title}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#f1ede4] text-xs font-semibold text-[#1c3a2d] whitespace-nowrap">
                  {req.budget}
                </span>
              </div>

              <p className="text-sm text-[#5c645e]">{req.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e5dfd3] text-xs text-[#5c645e]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#9a5b32]" />
                    {req.region}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    {req.dateNeeded}
                  </span>
                  <span>{req.horsesCount} cavalo(s)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#1c3a2d]">
                    {req.responsesCount + (appliedReqIds.includes(req.id) ? 1 : 0)} proposta(s)
                  </span>
                  {appliedReqIds.includes(req.id) ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-xs">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Proposta Enviada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenProposal(req)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Candidatar-me / Proposta</span>
                    </button>
                  )}
                </div>
              </div>

              {req.proposals && req.proposals.length > 0 && (
                <div className="mt-2.5 pt-2.5 border-t border-[#f1ede4] space-y-2 bg-[#f9f7f2] p-3 rounded-lg">
                  <span className="text-xs font-semibold text-[#1c3a2d] block">
                    Propostas Recebidas de Tratadores:
                  </span>
                  {req.proposals.map((prop) => (
                    <div
                      key={prop.id}
                      className="text-xs bg-white p-2.5 rounded-lg border border-[#e5dfd3] flex items-start justify-between gap-2"
                    >
                      <div className="flex items-start gap-2">
                        <img
                          src={prop.professionalAvatar}
                          alt={prop.professionalName}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/images/groom1.jpg';
                          }}
                          className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 border border-[#e5dfd3]"
                        />
                        <div>
                          <span className="font-semibold text-[#1e2420]">
                            {prop.professionalName}
                          </span>
                          <span className="text-[10px] text-[#5c645e] ml-2">
                            {prop.createdAt}
                          </span>
                          <p className="text-[#5c645e] mt-0.5 italic">"{prop.message}"</p>
                        </div>
                      </div>
                      <span className="font-bold text-[#1c3a2d] shrink-0 bg-[#f1ede4] px-2 py-0.5 rounded">
                        {prop.rateProposed}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Right: Competitions */}
      <aside className="lg:col-span-5 space-y-4">
        {/* Header & Sync Bar */}
        <div className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1c3a2d]/10 text-[#1c3a2d] text-xs font-bold mb-1.5">
                <Globe className="w-3.5 h-3.5" />
                Calendário Oficial FEP & Espanha
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#1e2420]">
                Concursos & Provas
              </h2>
              <p className="text-xs text-[#5c645e] mt-0.5">
                Obstáculos, Dressage, Cross/CCE e Raide sincronizados com as Federações.
              </p>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0">
              <button
                type="button"
                onClick={handleTriggerSync}
                disabled={isSyncing}
                title="Sincronizar agora com FEP e RFHE"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#1c3a2d] to-[#2b5845] text-white text-xs font-semibold hover:from-[#142a20] hover:to-[#1c3a2d] transition-all shadow-xs cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'A sincronizar...' : 'Sincronizar'}
              </button>
              <span className="text-[10px] text-[#8c948e]">
                Última sync: {lastSyncTime}
              </span>
            </div>
          </div>

          {syncNotice && (
            <div className="p-2.5 rounded-xl bg-[#1c3a2d]/10 border border-[#1c3a2d]/20 text-xs text-[#1c3a2d] font-medium flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1c3a2d]" />
              <span>{syncNotice}</span>
            </div>
          )}

          {/* Discipline Filter Tabs */}
          <div className="space-y-2 pt-1 border-t border-[#f1ede4]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5c645e]">
              <span>Modalidade:</span>
              <span>{filteredCompetitions.length} provas encontradas</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'Todas', label: 'Todas' },
                { id: 'Obstáculos', label: '🏇 Obstáculos' },
                { id: 'Dressage', label: '🩰 Dressage' },
                { id: 'Cross / CCE', label: '🌲 Cross / CCE' },
                { id: 'Raide / Endurance', label: '⏱️ Raide' },
              ].map((disc) => (
                <button
                  key={disc.id}
                  type="button"
                  onClick={() => setSelectedDiscipline(disc.id as 'Todas' | CompetitionDiscipline)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedDiscipline === disc.id
                      ? 'bg-[#1c3a2d] text-white font-semibold shadow-xs'
                      : 'bg-[#f9f7f2] text-[#5c645e] hover:bg-[#f1ede4] border border-[#e5dfd3]'
                  }`}
                >
                  {disc.label}
                </button>
              ))}
            </div>

            {/* Country Filter */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold text-[#5c645e]">País:</span>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'Todos', label: 'Todos' },
                  { id: 'Portugal', label: '🇵🇹 Portugal (FEP)' },
                  { id: 'Espanha', label: '🇪🇸 Espanha (RFHE)' },
                ].map((country) => (
                  <button
                    key={country.id}
                    type="button"
                    onClick={() => setSelectedCountry(country.id as 'Todos' | 'Portugal' | 'Espanha')}
                    className={`px-2 py-0.5 rounded-md text-[11px] transition-colors cursor-pointer ${
                      selectedCountry === country.id
                        ? 'bg-[#b98b48] text-white font-bold'
                        : 'bg-[#f1ede4] text-[#5c645e] hover:text-[#1e2420]'
                    }`}
                  >
                    {country.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Level / Category Filter (CSN-C, CSN-B, CSN-A, CSI) */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <span className="text-[11px] font-semibold text-[#5c645e]">Nível FEP:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'Todos', label: 'Todos os Níveis' },
                  { id: 'CSN-C', label: '🏷️ CSN-C (Regional / Escolas)' },
                  { id: 'CSN-B', label: '🏷️ CSN-B (Intermédio)' },
                  { id: 'CSN-A', label: '⭐ CSN-A (Elite / GP)' },
                  { id: 'CSI', label: '🌐 CSI (Internacional)' },
                  { id: 'Outros', label: 'Dressage / Cross / Raide' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setSelectedLevel(lvl.id as any)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedLevel === lvl.id
                        ? 'bg-[#1c3a2d] text-white font-bold shadow-xs'
                        : 'bg-[#f1ede4] text-[#5c645e] hover:text-[#1e2420]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guia Didático de Categorias FEP */}
            <div className="bg-[#f9f7f2] border border-[#e5dfd3] p-2.5 rounded-xl text-xs space-y-1.5 mt-1">
              <div className="flex items-center gap-1.5 font-bold text-[#1c3a2d] text-[11px]">
                <Info className="w-3.5 h-3.5 text-[#b98b48]" />
                <span>Significado das Categorias FEP:</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10px] text-[#5c645e]">
                <div className="bg-white p-1.5 rounded-md border border-sky-200">
                  <span className="font-bold text-sky-800">CSN-C (Regional)</span>
                  <p className="mt-0.5">Cruzes a 1.10m. Foco em escolas, iniciação e cavalos novos.</p>
                </div>
                <div className="bg-white p-1.5 rounded-md border border-emerald-200">
                  <span className="font-bold text-emerald-800">CSN-B (Intermédio)</span>
                  <p className="mt-0.5">1.00m a 1.35m. Pequeno GP e cavaleiros experientes.</p>
                </div>
                <div className="bg-white p-1.5 rounded-md border border-purple-200">
                  <span className="font-bold text-purple-800">CSN-A (Elite Nacional)</span>
                  <p className="mt-0.5">1.40m a 1.50m. Grande Prémio oficial e alta competição.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Competitions List */}
        <div className="space-y-3">
          {filteredCompetitions.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#e5dfd3] p-8 text-center text-xs text-[#5c645e]">
              Nenhum concurso encontrado para os filtros selecionados.
            </div>
          ) : (
            filteredCompetitions.map((comp) => (
              <div
                key={comp.id}
                className="bg-white rounded-xl border border-[#e5dfd3] p-4 flex flex-col gap-2.5 hover:border-[#1c3a2d]/30 transition-all shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#f1ede4] text-[#9a5b32] flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        {/* Federation Badge */}
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                            comp.federation === 'FEP'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : comp.federation === 'RFHE'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-blue-100 text-blue-800 border border-blue-300'
                          }`}
                        >
                          {comp.country === 'Espanha' ? '🇪🇸 RFHE' : comp.federation === 'FEI' ? '🌐 FEI' : '🇵🇹 FEP'}
                        </span>

                        {/* Specific Category Level Badge (CSN-C, CSN-B, CSN-A, CSI, etc.) */}
                        {comp.level && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.2 rounded-md border ${
                              comp.level === 'CSN-C'
                                ? 'bg-sky-50 text-sky-800 border-sky-300'
                                : comp.level === 'CSN-B'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : comp.level === 'CSN-A'
                                ? 'bg-purple-50 text-purple-800 border-purple-300'
                                : comp.level === 'CSI'
                                ? 'bg-amber-50 text-amber-900 border-amber-300'
                                : comp.level === 'CDN-C'
                                ? 'bg-pink-50 text-pink-800 border-pink-300'
                                : 'bg-[#f1ede4] text-[#1c3a2d] border-[#e5dfd3]'
                            }`}
                          >
                            {comp.level}
                          </span>
                        )}

                        {comp.mainCategory && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3]">
                            {comp.mainCategory}
                          </span>
                        )}

                        {comp.prizeMoney && (
                          <span className="text-[10px] font-bold text-[#b98b48]">
                            💰 {comp.prizeMoney}
                          </span>
                        )}
                      </div>

                      <h3 className="font-semibold text-sm text-[#1e2420] leading-snug">
                        {comp.name}
                      </h3>
                      {comp.levelLabel ? (
                        <p className="text-xs font-medium text-[#b98b48] mt-0.5">
                          {comp.levelLabel}
                        </p>
                      ) : (
                        <p className="text-xs text-[#5c645e] mt-0.5">{comp.discipline}</p>
                      )}
                    </div>
                  </div>
                </div>

                {comp.description && (
                  <p className="text-xs text-[#5c645e] bg-[#f9f7f2] p-2 rounded-lg border border-[#f1ede4] leading-relaxed">
                    {comp.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5c645e]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#9a5b32]" />
                    {comp.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    {comp.dates}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#e5dfd3] flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1c3a2d]">
                    <Users className="w-3.5 h-3.5" />
                    {comp.availableProsCount} profissionais disponíveis
                  </span>

                  <div className="flex items-center gap-3">
                    {comp.officialUrl && (
                      <a
                        href={comp.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b98b48] hover:underline"
                        title="Ver ficha oficial no site da Federação"
                      >
                        Site Oficial
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onFilterByRegion(comp.region)}
                      className="text-xs font-semibold text-[#1c3a2d] hover:underline cursor-pointer"
                    >
                      Ver profissionais →
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Modal: Candidatar-se ao Pedido Aberto */}
      {applyingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a5b32]">
                  {applyingRequest.category}
                </span>
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Candidatar-me a: {applyingRequest.title}
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Publicado por: {applyingRequest.author} • {applyingRequest.region}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingRequest(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#5c645e] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitProposal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  A tua Proposta de Valor {applyingRequest.category === 'Groom / Tratador' ? '(Tarifa por Cavalo)' : ''} *
                </label>
                <input
                  type="text"
                  required
                  value={proposalRate}
                  onChange={(e) => setProposalRate(e.target.value)}
                  placeholder={applyingRequest.category === 'Groom / Tratador' ? 'Ex: 35 € / cavalo' : 'Ex: 80 €'}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
                <p className="text-[11px] text-[#5c645e] mt-1">
                  💡 {applyingRequest.horsesCount} cavalo(s) solicitados. Para grooms, o valor padrão é <strong>por cavalo</strong>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Mensagem de Apresentação & Disponibilidade *
                </label>
                <textarea
                  rows={3}
                  required
                  value={proposalMsg}
                  onChange={(e) => setProposalMsg(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setApplyingRequest(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar Proposta</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirmação e Contacto WhatsApp */}
      {successAppliedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-emerald-300 shadow-2xl max-w-md w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-[#1e2420]">
                Proposta Enviada com Sucesso!
              </h3>
              <p className="text-xs text-[#5c645e] mt-1">
                A tua proposta de <strong>{proposalRate}</strong> foi enviada para o cavaleiro <strong>{successAppliedReq.author}</strong>.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <a
                href={`https://wa.me/351939210794?text=${encodeURIComponent(
                  `Olá ${successAppliedReq.author}! Acabei de submeter no EquiFlow uma proposta para o teu pedido "${successAppliedReq.title}" (${proposalRate}). Tenho total disponibilidade para estas datas!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all"
              >
                <span>📲 Notificar Cavaleiro no WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setSuccessAppliedReq(null)}
                className="w-full py-2 px-4 rounded-xl border border-[#e5dfd3] hover:bg-neutral-100 text-xs font-semibold text-[#1e2420] cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
