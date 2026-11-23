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
} from 'lucide-react';
import type { Competition, OpenRequest, Professional, Region } from '../types/equiflow';

interface GroomJobBoardViewProps {
  currentPro: Professional;
  requests: OpenRequest[];
  competitions: Competition[];
  onApplyToRequest: (requestId: string, proposal: { rateProposed: string; message: string }) => void;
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
  onToggleAvailability,
  onOpenProArea,
}) => {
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
    setSuccessToast('Proposta enviada com sucesso! O cavaleiro será notificado.');
    setTimeout(() => setSuccessToast(null), 4000);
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

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#1c3a2d] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Hero for Grooms */}
      <section className="bg-white rounded-2xl border border-[#e5dfd3] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#9a5b32]/10 text-[#9a5b32] text-xs font-semibold uppercase tracking-wider mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            Área de Emprego & Oportunidades para Tratadores
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1e2420]">
            Pedidos de Trabalho Disponíveis
          </h1>
          <p className="text-sm text-[#5c645e] mt-1 max-w-xl">
            Descobre cavaleiros e centros hípicos à procura de grooms e tratadores para concursos ou estábulos. Envia a tua proposta diretamente!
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
            <div className="flex items-center gap-2">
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

      {/* Main Grid: Requests (Left) + Upcoming Competitions (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Job Requests */}
        <div className="lg:col-span-8 space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar pedidos de cavaleiros..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-medium text-[#5c645e]">Região:</span>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value as 'Todas' | Region)}
                className="px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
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

          {/* Job Cards */}
          <div className="space-y-3">
            {filteredRequests.map((req) => {
              const hasApplied = appliedRequestIds.includes(req.id);

              return (
                <article
                  key={req.id}
                  className="bg-white rounded-xl border border-[#e5dfd3] p-5 space-y-3 hover:border-[#1c3a2d]/40 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a5b32]">
                          {req.category}
                        </span>
                        <span className="text-xs text-[#5c645e]">
                          • {req.createdAt}
                        </span>
                      </div>
                      <h3 className="font-display font-semibold text-lg text-[#1e2420] mt-0.5">
                        {req.title}
                      </h3>
                      <p className="text-xs text-[#5c645e]">
                        Publicado por: <span className="font-medium text-[#1e2420]">{req.author}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="px-3 py-1 rounded-full bg-[#f1ede4] text-xs font-bold text-[#1c3a2d] block">
                        {req.budget}
                      </span>
                      <span className="text-[11px] text-[#5c645e] mt-1 block">
                        {req.horsesCount} cavalo(s)
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-[#5c645e] leading-relaxed">
                    {req.description}
                  </p>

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

                    {hasApplied ? (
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
              <div className="bg-white p-8 rounded-xl border border-[#e5dfd3] text-center space-y-2">
                <Briefcase className="w-8 h-8 text-[#5c645e] mx-auto" />
                <p className="text-sm font-semibold text-[#1e2420]">
                  Nenhum pedido de trabalho encontrado com estes filtros.
                </p>
                <p className="text-xs text-[#5c645e]">
                  Tenta selecionar "Todas as Regiões" ou consulta os próximos concursos ao lado.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Competitions for Grooms */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-[#e5dfd3] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#9a5b32]" />
              <div>
                <h3 className="font-display font-semibold text-base text-[#1e2420]">
                  Próximos Concursos
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Locais onde há maior procura por tratadores.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {competitions.map((comp) => (
                <div
                  key={comp.id}
                  className="p-3 rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="font-semibold text-xs text-[#1e2420]">{comp.name}</h4>
                    {comp.featured && (
                      <span className="text-[10px] font-bold text-[#9a5b32] uppercase">
                        Destaque
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5c645e] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#9a5b32]" />
                    {comp.location}
                  </p>
                  <p className="text-[11px] text-[#5c645e] flex items-center gap-1">
                    <CalendarDays className="w-3 h-3 text-[#1c3a2d]" />
                    {comp.dates}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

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
                <p>• Selos: {currentPro.verifiedIdentity ? '✓ ID Verificada' : ''} {currentPro.verifiedExperience ? '✓ Experiência Comprovada' : ''}</p>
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
