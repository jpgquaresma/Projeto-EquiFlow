import React, { useState } from 'react';
import {
  Truck,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  CreditCard,
  Search,
  PlusCircle,
  MessageSquare,
  CheckCircle2,
  Video,
  Compass,
  ArrowRight,
  Info,
  X,
  Smartphone,
  Building,
} from 'lucide-react';
import type {
  TransportRide,
  TransportRequest,
  TransportVehicleType,
  TransportSubTab,
  Region,
  UserSession,
} from '../types/equiflow';

interface EquiFlowTransportViewProps {
  userSession: UserSession;
  rides: TransportRide[];
  requests: TransportRequest[];
  onBookRide: (rideId: string, horseName: string, notes: string) => void;
  onCreateRide: (ride: TransportRide) => void;
  onCreateRequest: (request: TransportRequest) => void;
  currentSubTab?: TransportSubTab;
  onSelectSubTab?: (tab: TransportSubTab) => void;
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

export const EquiFlowTransportView: React.FC<EquiFlowTransportViewProps> = ({
  userSession,
  rides,
  requests,
  onBookRide,
  onCreateRide,
  onCreateRequest,
  currentSubTab: externalSubTab,
  onSelectSubTab: externalOnSelectSubTab,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<TransportSubTab>('rides');
  const activeSubTab = externalSubTab || internalSubTab;
  const setSubTab = externalOnSelectSubTab || setInternalSubTab;

  // Search & Filter state for rides
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOrigin, setFilterOrigin] = useState<string>('Todas');
  const [filterDestination, setFilterDestination] = useState<string>('Todas');
  const [filterVehicleType, setFilterVehicleType] = useState<string>('Todos');
  const [onlyWithVideo, setOnlyWithVideo] = useState(false);

  // Modals state
  const [showCreateRideModal, setShowCreateRideModal] = useState(false);
  const [showCreateRequestModal, setShowCreateRequestModal] = useState(false);
  const [selectedRideForBooking, setSelectedRideForBooking] = useState<TransportRide | null>(null);

  // Booking Form State
  const [bookingHorseName, setBookingHorseName] = useState('');
  const [bookingHorseSize, setBookingHorseSize] = useState('Cavalo Normal (1.60m - 1.70m)');
  const [bookingSpecialNotes, setBookingSpecialNotes] = useState('');
  const [bookingPaymentType, setBookingPaymentType] = useState<'mbway' | 'multibanco' | 'cartao'>('mbway');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingSuccessNotice, setBookingSuccessNotice] = useState<string | null>(null);

  // Create Ride Form State
  const [newOriginCity, setNewOriginCity] = useState('');
  const [newOriginRegion, setNewOriginRegion] = useState<Region>('Lisboa & Tejo');
  const [newDestinationCity, setNewDestinationCity] = useState('');
  const [newDestinationRegion, setNewDestinationRegion] = useState<Region>('Algarve / Vilamoura');
  const [newAssociatedComp, setNewAssociatedComp] = useState('');
  const [newDepartureDate, setNewDepartureDate] = useState('');
  const [newDepartureTime, setNewDepartureTime] = useState('07:00');
  const [newReturnDate, setNewReturnDate] = useState('');
  const [newVehicleType, setNewVehicleType] = useState<TransportVehicleType>('Camião Médio (3 a 4 Cavalos)');
  const [newVehicleModel, setNewVehicleModel] = useState('');
  const [newTotalSpots] = useState(4);
  const [newAvailableSpots, setNewAvailableSpots] = useState(2);
  const [newPricePerHorse, setNewPricePerHorse] = useState(130);
  const [newDescription, setNewDescription] = useState('');
  const [newAmenities] = useState<string[]>([
    'Câmara de Vigilância HD nas Boxes (Link para Dono)',
    'Suspensão Pneumática de Ar Conforto',
    'Ventilação Forçada Regulável',
    'Tratador a Bordo durante a Viagem',
  ]);

  // Create Request Form State
  const [reqHorsesCount, setReqHorsesCount] = useState(1);
  const [reqOrigin, setReqOrigin] = useState('');
  const [reqDestination, setReqDestination] = useState('');
  const [reqTargetDate, setReqTargetDate] = useState('');
  const [reqBudget, setReqBudget] = useState('120 €');
  const [reqUrgency, setReqUrgency] = useState<'Normal' | 'Urgente / Hospitalar' | 'Concurso'>('Concurso');
  const [reqNotes, setReqNotes] = useState('');

  // Filtering Rides
  const filteredRides = rides.filter((ride) => {
    if (filterOrigin !== 'Todas' && ride.originRegion !== filterOrigin) return false;
    if (filterDestination !== 'Todas' && ride.destinationRegion !== filterDestination) return false;
    if (filterVehicleType !== 'Todos' && ride.vehicleType !== filterVehicleType) return false;
    if (onlyWithVideo && !ride.amenities.some((a) => a.toLowerCase().includes('câmara'))) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        ride.originCity.toLowerCase().includes(q) ||
        ride.destinationCity.toLowerCase().includes(q) ||
        ride.transporterName.toLowerCase().includes(q) ||
        (ride.associatedCompetition && ride.associatedCompetition.toLowerCase().includes(q)) ||
        ride.vehicleModel.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRideForBooking || !bookingHorseName.trim()) return;

    const ride = selectedRideForBooking;
    const horse = bookingHorseName.trim();
    onBookRide(ride.id, horse, `${bookingHorseSize} • ${bookingSpecialNotes}`);

    try {
      const res = await fetch('/api/payments/stripe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 3.5,
          plan: 'transport_fee',
          planName: `Taxa de Reserva Transporte EquiFlow — ${ride.originCity} → ${ride.destinationCity}`,
          isSubscription: false,
          customerEmail: userSession.email,
          customerName: userSession.name,
          userId: userSession.id,
          bookingDetails: {
            bookingId: `tr-${Date.now()}`,
            professionalId: ride.id,
            commissionAmount: 3.5,
          },
          returnUrl: window.location.origin,
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
    } catch (err) {
      console.warn('Stripe transport checkout error:', err);
    }

    setBookingSuccessNotice(
      `✅ Vaga reservada com sucesso para o cavalo "${horse}" no camião de ${ride.transporterName}!`
    );
    setSelectedRideForBooking(null);
    setBookingHorseName('');
    setBookingSpecialNotes('');

    setTimeout(() => {
      setBookingSuccessNotice(null);
    }, 6000);
  };

  const handleCreateRideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOriginCity.trim() || !newDestinationCity.trim() || !newDepartureDate.trim()) return;

    const ride: TransportRide = {
      id: `ride-${Date.now()}`,
      transporterName: userSession.name || 'Cavaleiro EquiFlow',
      transporterAvatar: userSession.role === 'admin' ? '/images/groom1.jpg' : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      transporterPhone: '+351 912 345 678',
      transporterBadge: 'Membro Verificado EquiFlow',
      verifiedLicenseDGAV: true,
      vehicleType: newVehicleType,
      vehicleModel: newVehicleModel.trim() || 'Camião Equestre Especializado',
      vehiclePhoto: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=80',
      originCity: newOriginCity.trim(),
      originRegion: newOriginRegion,
      destinationCity: newDestinationCity.trim(),
      destinationRegion: newDestinationRegion,
      associatedCompetition: newAssociatedComp.trim() || undefined,
      departureDate: newDepartureDate.trim(),
      departureTime: newDepartureTime.trim(),
      returnDate: newReturnDate.trim() || undefined,
      totalSpots: newTotalSpots,
      availableSpots: newAvailableSpots,
      pricePerHorse: newPricePerHorse,
      currency: 'EUR',
      amenities: newAmenities,
      description: newDescription.trim() || 'Partilha de vagas em camião para transporte seguro de cavalos.',
      paymentMethodAccepted: 'Todos',
      isVip: false,
      bookingsCount: 0,
    };

    onCreateRide(ride);
    setShowCreateRideModal(false);
    // Reset Form
    setNewOriginCity('');
    setNewDestinationCity('');
    setNewAssociatedComp('');
    setNewDepartureDate('');
  };

  const handleCreateRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqOrigin.trim() || !reqDestination.trim() || !reqTargetDate.trim()) return;

    const request: TransportRequest = {
      id: `req-trans-${Date.now()}`,
      authorName: userSession.name || 'Cavaleiro Registado',
      authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      authorPhone: '+351 912 345 678',
      horsesCount: reqHorsesCount,
      origin: reqOrigin.trim(),
      destination: reqDestination.trim(),
      targetDate: reqTargetDate.trim(),
      budgetPerHorse: reqBudget.trim() || undefined,
      urgency: reqUrgency,
      notes: reqNotes.trim(),
      status: 'Aberto',
      proposalsCount: 0,
      createdAt: 'Agora mesmo',
    };

    onCreateRequest(request);
    setShowCreateRequestModal(false);
    setReqOrigin('');
    setReqDestination('');
    setReqTargetDate('');
    setReqNotes('');
    setSubTab('requests');
  };

  return (
    <div className="space-y-6">
      {/* SUCCESS NOTICE TOAST */}
      {bookingSuccessNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{bookingSuccessNotice}</span>
        </div>
      )}

      {/* HERO BANNER: EQUIFLOW TRANSPORT */}
      <section className="bg-gradient-to-r from-[#173024] via-[#1f4232] to-[#12281d] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wider text-[#d4af37]">
              <Truck className="w-4 h-4 text-[#d4af37]" />
              O "Uber" do Transporte Equestre • Portugal & Espanha
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
              🚛 EquiFlow Transport
            </h1>
            <p className="text-white/85 text-xs sm:text-sm leading-relaxed">
              Partilha de vagas em camiões e vans para concursos e estábulos. Poupa até <strong>60% nos custos de viagem</strong> ou rentabiliza as caixas vazias do teu camião com total segurança e licença DGAV.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-white/70">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Motoristas Certificados DGAV Tipo 1 & 2
              </span>
              <span className="flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-[#d4af37]" />
                Caução Protegida (MB WAY, Multibanco, Cartão)
              </span>
              <span className="flex items-center gap-1">
                <Video className="w-3.5 h-3.5 text-blue-400" />
                Vídeo das Boxes em Direto no Telemóvel
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowCreateRideModal(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#9a5b32] hover:bg-[#854d28] text-white font-semibold text-xs sm:text-sm shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              Publicar Vagas no Meu Camião
            </button>
            <button
              type="button"
              onClick={() => setShowCreateRequestModal(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm border border-white/20 transition-all cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              Pedir Transporte
            </button>
          </div>
        </div>

        {/* Decorative Background */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white to-transparent pointer-events-none hidden lg:block" />
      </section>

      {/* KPI METRICS BAR */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-xs">
          <span className="text-[11px] font-semibold text-[#5c645e] uppercase tracking-wider block">
            Vagas Disponíveis
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-display text-2xl font-bold text-[#1c3a2d]">
              {rides.reduce((acc, r) => acc + r.availableSpots, 0)}
            </span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {rides.length} rotas ativas
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-xs">
          <span className="text-[11px] font-semibold text-[#5c645e] uppercase tracking-wider block">
            Pedidos dos Cavaleiros
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-display text-2xl font-bold text-[#9a5b32]">
              {requests.length}
            </span>
            <span className="text-xs font-semibold text-[#5c645e]">
              a aguardar cotação
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-xs">
          <span className="text-[11px] font-semibold text-[#5c645e] uppercase tracking-wider block">
            Rotas Internacionais
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-display text-2xl font-bold text-[#1c3a2d]">
              Vilamoura • Vejer • Madrid
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-xs">
          <span className="text-[11px] font-semibold text-[#5c645e] uppercase tracking-wider block">
            Segurança em Viagem
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="font-display text-2xl font-bold text-emerald-700">
              100% DGAV
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              Certificados
            </span>
          </div>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION */}
      <div className="flex border-b border-[#e5dfd3] gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSubTab('rides')}
          className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
            activeSubTab === 'rides'
              ? 'border-[#1c3a2d] text-[#1c3a2d]'
              : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
          }`}
        >
          <Truck className="w-4 h-4" />
          🚐 Vagas em Camiões & Vans ({rides.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('requests')}
          className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
            activeSubTab === 'requests'
              ? 'border-[#1c3a2d] text-[#1c3a2d]'
              : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
          }`}
        >
          <Compass className="w-4 h-4" />
          📋 Pedidos de Transporte dos Cavaleiros ({requests.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('carriers')}
          className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
            activeSubTab === 'carriers'
              ? 'border-[#1c3a2d] text-[#1c3a2d]'
              : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          🛡️ Transportadores Oficiais DGAV
        </button>

        <button
          type="button"
          onClick={() => setSubTab('info')}
          className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
            activeSubTab === 'info'
              ? 'border-[#1c3a2d] text-[#1c3a2d]'
              : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
          }`}
        >
          <Info className="w-4 h-4 text-[#9a5b32]" />
          💡 Como Funciona & Garantias
        </button>
      </div>

      {/* TAB 1: RIDES (VAGAS DISPONÍVEIS) */}
      {activeSubTab === 'rides' && (
        <section className="space-y-4">
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] space-y-3 shadow-xs">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="relative w-full md:flex-1">
                <Search className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar por cidade, concurso (Vilamoura, Sunshine Tour), transportador..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {/* Filter Origin */}
                <select
                  value={filterOrigin}
                  onChange={(e) => setFilterOrigin(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                >
                  <option value="Todas">Origem: Todas</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      Origem: {r}
                    </option>
                  ))}
                </select>

                {/* Filter Destination */}
                <select
                  value={filterDestination}
                  onChange={(e) => setFilterDestination(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                >
                  <option value="Todas">Destino: Todos</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      Destino: {r}
                    </option>
                  ))}
                </select>

                {/* Filter Vehicle Type */}
                <select
                  value={filterVehicleType}
                  onChange={(e) => setFilterVehicleType(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d] cursor-pointer"
                >
                  <option value="Todos">Todos os Veículos</option>
                  <option value="Camião Grande (5 a 9 Cavalos)">Camião Grande (5 a 9)</option>
                  <option value="Camião Médio (3 a 4 Cavalos)">Camião Médio (3 a 4)</option>
                  <option value="Van / Carrinha de 2 Cavalos">Van 2 Cavalos</option>
                </select>

                {/* Video Camera Toggle */}
                <button
                  type="button"
                  onClick={() => setOnlyWithVideo((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all border ${
                    onlyWithVideo
                      ? 'bg-[#1c3a2d] text-white border-[#1c3a2d]'
                      : 'bg-white text-[#5c645e] border-[#e5dfd3] hover:text-[#1e2420]'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  Câmara ao Vivo
                </button>
              </div>
            </div>
          </div>

          {/* RIDES LIST */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredRides.map((ride) => (
              <div
                key={ride.id}
                className="bg-white rounded-2xl border border-[#e5dfd3] p-5 flex flex-col justify-between gap-4 hover:border-[#1c3a2d]/40 transition-all shadow-xs"
              >
                <div>
                  {/* Top Bar: Route & Competition */}
                  <div className="flex items-start justify-between gap-2 border-b border-[#f1ede4] pb-3">
                    <div className="space-y-1">
                      {ride.associatedCompetition && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                          🏆 {ride.associatedCompetition}
                        </span>
                      )}
                      <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#1e2420]">
                        <span>{ride.originCity}</span>
                        <ArrowRight className="w-4 h-4 text-[#9a5b32] shrink-0" />
                        <span>{ride.destinationCity}</span>
                      </div>
                      <div className="text-[11px] text-[#5c645e]">
                        {ride.originRegion} ➔ {ride.destinationRegion}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-display text-xl sm:text-2xl font-bold text-[#1c3a2d] block">
                        {ride.pricePerHorse} €
                      </span>
                      <span className="text-[10px] text-[#5c645e] block">
                        por vaga / cavalo
                      </span>
                      <span className="inline-block text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5">
                        +5% taxa plataforma ({(ride.pricePerHorse * 0.05).toFixed(2)} €)
                      </span>
                    </div>
                  </div>

                  {/* Transporter & Dates Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={ride.transporterAvatar}
                        alt={ride.transporterName}
                        className="w-10 h-10 rounded-full object-cover border border-[#e5dfd3]"
                      />
                      <div>
                        <span className="font-semibold text-[#1e2420] block line-clamp-1">
                          {ride.transporterName}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          {ride.transporterBadge || 'DGAV Aprovado'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 bg-[#f9f7f2] p-2.5 rounded-xl border border-[#e5dfd3]">
                      <div className="flex items-center gap-1.5 text-[#1e2420]">
                        <Calendar className="w-3.5 h-3.5 text-[#1c3a2d]" />
                        <span className="font-semibold">Partida:</span>
                        <span>{ride.departureDate} ({ride.departureTime})</span>
                      </div>
                      {ride.returnDate && (
                        <div className="flex items-center gap-1.5 text-[#5c645e]">
                          <Clock className="w-3.5 h-3.5 text-[#9a5b32]" />
                          <span>Regresso: {ride.returnDate}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Vehicle & Available Spots Status */}
                  <div className="mt-3.5 flex items-center justify-between text-xs bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#5c645e] block">
                        Veículo Equestre
                      </span>
                      <span className="font-semibold text-[#1e2420]">
                        {ride.vehicleModel}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-[#5c645e] block">
                        Lotação
                      </span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                          ride.availableSpots <= 1
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        🔥 {ride.availableSpots} de {ride.totalSpots} vagas livres
                      </span>
                    </div>
                  </div>

                  {/* Amenities Tags */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {ride.amenities.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f1ede4] text-[10px] font-medium text-[#1c3a2d]"
                      >
                        ✓ {item}
                      </span>
                    ))}
                  </div>

                  <p className="mt-2 text-xs text-[#5c645e] line-clamp-2 leading-relaxed">
                    {ride.description}
                  </p>
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t border-[#f1ede4] flex items-center justify-between gap-3">
                  <a
                    href={`https://wa.me/${ride.transporterPhone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#e5dfd3] hover:border-[#1c3a2d] text-xs font-semibold text-[#1e2420] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setSelectedRideForBooking(ride)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs"
                  >
                    <CreditCard className="w-4 h-4 text-[#d4af37]" />
                    <span>Reservar Vaga ({ride.pricePerHorse} €)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredRides.length === 0 && (
            <div className="bg-white p-10 rounded-2xl border border-[#e5dfd3] text-center space-y-3">
              <Truck className="w-10 h-10 text-[#5c645e] mx-auto" />
              <h3 className="font-display font-semibold text-base text-[#1e2420]">
                Nenhuma viagem encontrada para estes filtros
              </h3>
              <p className="text-xs text-[#5c645e] max-w-md mx-auto">
                Tenta repor os filtros ou sê o primeiro a publicar vagas no teu camião ou a pedir transporte para esta rota.
              </p>
              <div className="pt-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilterOrigin('Todas');
                    setFilterDestination('Todas');
                    setFilterVehicleType('Todos');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#f1ede4] text-[#1c3a2d] text-xs font-semibold hover:bg-[#e5dfd3]"
                >
                  Limpar Filtros
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateRequestModal(true)}
                  className="px-4 py-2 rounded-lg bg-[#1c3a2d] text-white text-xs font-semibold hover:bg-[#142a20]"
                >
                  Pedir Transporte Agora
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: REQUESTS (PEDIDOS DE TRANSPORTE DOS CAVALEIROS) */}
      {activeSubTab === 'requests' && (
        <section className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-[#e5dfd3] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div>
              <h2 className="font-display font-semibold text-lg text-[#1e2420]">
                Pedidos de Transporte em Aberto
              </h2>
              <p className="text-xs text-[#5c645e] mt-0.5">
                Cavaleiros e coudelarias à procura de vagas ou de motoristas para deslocações e concursos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateRequestModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              Publicar Novo Pedido
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-[#e5dfd3] p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-[#f1ede4] pb-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={req.authorAvatar}
                        alt={req.authorName}
                        className="w-9 h-9 rounded-full object-cover border border-[#e5dfd3]"
                      />
                      <div>
                        <span className="font-semibold text-xs text-[#1e2420] block">
                          {req.authorName}
                        </span>
                        <span className="text-[10px] text-[#5c645e]">{req.createdAt}</span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        req.urgency === 'Urgente / Hospitalar'
                          ? 'bg-rose-100 text-rose-800'
                          : req.urgency === 'Concurso'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-800'
                      }`}
                    >
                      {req.urgency}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#1e2420]">
                      <MapPin className="w-3.5 h-3.5 text-[#9a5b32]" />
                      <span>{req.origin}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
                      <span>{req.destination}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[#5c645e]">
                      <Calendar className="w-3.5 h-3.5 text-[#1c3a2d]" />
                      <span>Data pretendida: <strong>{req.targetDate}</strong></span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[#5c645e]">
                      <Truck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Número de cavalos: <strong>{req.horsesCount}</strong></span>
                    </div>

                    {req.budgetPerHorse && (
                      <div className="inline-block bg-emerald-50 text-emerald-800 text-[11px] font-bold px-2 py-1 rounded-md border border-emerald-200">
                        Orçamento estimado: {req.budgetPerHorse}
                      </div>
                    )}

                    <p className="text-xs text-[#5c645e] pt-1 leading-relaxed">
                      "{req.notes}"
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#f1ede4] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#5c645e]">
                    {req.proposalsCount} cotações recebidas
                  </span>

                  <a
                    href={`https://wa.me/${req.authorPhone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Enviar Cotação
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: CARRIERS (TRANSPORTADORES DGAV) */}
      {activeSubTab === 'carriers' && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 shadow-xs space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider mb-2">
                <ShieldCheck className="w-4 h-4" />
                Certificação Oficial de Bem-Estar Animal
              </div>
              <h2 className="font-display font-semibold text-xl text-[#1e2420]">
                Transportadores Credenciados & Conformidade DGAV
              </h2>
              <p className="text-xs sm:text-sm text-[#5c645e] leading-relaxed max-w-3xl mt-1">
                O transporte de equinos obedece a regras rigorosas da Direção-Geral de Alimentação e Veterinária (DGAV) e regulamento europeu CE 1/2005. Todos os motoristas registados como transportadores comerciais no EquiFlow possuem:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2">
                <span className="font-bold text-sm text-[#1c3a2d] block">
                  1. Autorização de Transportador (Tipo 1 & 2)
                </span>
                <p className="text-xs text-[#5c645e] leading-relaxed">
                  Autorização válida para viagens de curta duração (até 8h) e longas viagens internacionais com sistema de ventilação forçada e monitorização de temperatura.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2">
                <span className="font-bold text-sm text-[#1c3a2d] block">
                  2. Certificado de Aptidão Profissional (CAP)
                </span>
                <p className="text-xs text-[#5c645e] leading-relaxed">
                  Motoristas com exame e formação oficial em comportamento equino, fisiologia do cavalo em viagem, paragens para abeberamento e primeiros-socorros.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2">
                <span className="font-bold text-sm text-[#1c3a2d] block">
                  3. Certificado de Aprovação do Meio de Transporte
                </span>
                <p className="text-xs text-[#5c645e] leading-relaxed">
                  Inspeção periódica das rampas de acesso com inclinação regulamentar, pisos de borracha antiderrapante e divisórias de segurança anti-trauma.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: HOW IT WORKS & GUARANTEES */}
      {activeSubTab === 'info' && (
        <section className="bg-white rounded-2xl border border-[#e5dfd3] p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <h2 className="font-display font-semibold text-xl text-[#1e2420]">
              Como Funciona a Partilha de Camiões no EquiFlow?
            </h2>
            <p className="text-xs sm:text-sm text-[#5c645e] mt-1 max-w-2xl leading-relaxed">
              O modelo de "ride-sharing" permite que proprietários e cavaleiros dividam as despesas de viagem para concursos ou estábulos, aproveitando camiões que já iam fazer o mesmo trajeto.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#1c3a2d] text-white flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h3 className="font-semibold text-sm text-[#1e2420]">
                Encontra ou Publica a Rota
              </h3>
              <p className="text-xs text-[#5c645e] leading-relaxed">
                Vê os camiões a sair de Lisboa, Porto, Golegã ou Espanha. Escolhe pelo preço da vaga, comodidades (ar condicionado, câmaras) e reputação do motorista.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#9a5b32] text-white flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h3 className="font-semibold text-sm text-[#1e2420]">
                Reserva com Caução MB WAY / Cartão
              </h3>
              <p className="text-xs text-[#5c645e] leading-relaxed">
                O valor da vaga fica em custódia segura na plataforma EquiFlow. O transportador sabe que a vaga está garantida e o dono tem garantia de serviço prestado.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h3 className="font-semibold text-sm text-[#1e2420]">
                Acompanha a Viagem em Direto
              </h3>
              <p className="text-xs text-[#5c645e] leading-relaxed">
                Recebe atualizações de paragens para descanso, alimentação e link da câmara de vídeo interior para veres o teu cavalo a viajar tranquilo.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* MODAL 1: RESERVAR VAGA NO CAMIÃO */}
      {selectedRideForBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-[#e5dfd3] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#1c3a2d] text-[#c5a880] flex items-center justify-center shadow-xs">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420]">
                    Reservar Vaga no Camião
                  </h3>
                  <p className="text-xs text-[#5c645e]">
                    {selectedRideForBooking.originCity} ➔ {selectedRideForBooking.destinationCity}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRideForBooking(null)}
                className="p-1.5 text-[#5c645e] hover:text-[#1e2420] rounded-lg hover:bg-[#f1ede4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="p-5 space-y-4">
              {/* Summary Card with 3,50 € Fixed Platform Fee */}
              {(() => {
                const transportPrice = selectedRideForBooking.pricePerHorse;
                const platformFee = 3.5;
                const totalAmount = transportPrice + platformFee;
                return (
                  <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1e2420]">
                        {selectedRideForBooking.transporterName}
                      </span>
                      <span className="text-[11px] text-[#5c645e]">
                        Partida: {selectedRideForBooking.departureDate}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[#e5dfd3] space-y-1.5">
                      <div className="flex items-center justify-between text-[#5c645e]">
                        <span>Preço da Vaga (Valor Base):</span>
                        <span className="font-medium text-[#1e2420]">{transportPrice.toFixed(2)} €</span>
                      </div>
                      <div className="flex items-center justify-between text-emerald-800 font-semibold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <span className="flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Taxa de Serviço EquiFlow:
                        </span>
                        <span className="font-bold">+3,50 €</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#5c645e] px-1">
                        <span>O motorista recebe (em custódia):</span>
                        <span className="font-medium">{transportPrice.toFixed(2)} €</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#e5dfd3] flex items-center justify-between font-bold">
                      <span className="text-[#1e2420]">Total a Pagar (com caução protegida):</span>
                      <span className="font-display text-lg text-[#1c3a2d]">
                        {totalAmount.toFixed(2)} €
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Horse Info */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Nome do Cavalo a Transportar *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Cornet D'Or, Zimbro, Eclipse..."
                  value={bookingHorseName}
                  onChange={(e) => setBookingHorseName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Porte / Tamanho do Cavalo
                </label>
                <select
                  value={bookingHorseSize}
                  onChange={(e) => setBookingHorseSize(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
                >
                  <option value="Pónei / Poldro pequeno">Pónei / Poldro pequeno</option>
                  <option value="Cavalo Normal (1.60m - 1.70m)">Cavalo Normal (1.60m - 1.70m)</option>
                  <option value="Cavalo Grande (>1.72m / Espaçoso)">Cavalo Grande (&gt;1.72m / Espaçoso)</option>
                  <option value="Garanhão (Requer divisória fechada)">Garanhão (Requer divisória fechada)</option>
                  <option value="Égua com Poldro">Égua com Poldro</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Cuidados Especiais em Viagem (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={bookingSpecialNotes}
                  onChange={(e) => setBookingSpecialNotes(e.target.value)}
                  placeholder="Ex: Não gosta de protetores de transporte altos; prefere viajar do lado direito..."
                  className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              {/* Payment Method Selector */}
              <div className="pt-2 border-t border-[#f1ede4]">
                <label className="block text-xs font-semibold text-[#1e2420] mb-2">
                  💳 Método de Pagamento da Caução da Vaga
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingPaymentType('mbway')}
                    className={`p-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center cursor-pointer transition-all ${
                      bookingPaymentType === 'mbway'
                        ? 'bg-[#1c3a2d] text-white border-[#1c3a2d]'
                        : 'bg-white text-[#1e2420] border-[#e5dfd3]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 mb-1" />
                    <span>MB WAY</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBookingPaymentType('multibanco')}
                    className={`p-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center cursor-pointer transition-all ${
                      bookingPaymentType === 'multibanco'
                        ? 'bg-[#1c3a2d] text-white border-[#1c3a2d]'
                        : 'bg-white text-[#1e2420] border-[#e5dfd3]'
                    }`}
                  >
                    <Building className="w-4 h-4 mb-1" />
                    <span>Multibanco</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBookingPaymentType('cartao')}
                    className={`p-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center cursor-pointer transition-all ${
                      bookingPaymentType === 'cartao'
                        ? 'bg-[#1c3a2d] text-white border-[#1c3a2d]'
                        : 'bg-white text-[#1e2420] border-[#e5dfd3]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 mb-1" />
                    <span>Cartão</span>
                  </button>
                </div>

                {bookingPaymentType === 'mbway' && (
                  <div className="mt-2.5">
                    <input
                      type="tel"
                      required
                      placeholder="Teu número MB WAY (ex: 912 345 678)"
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] font-mono focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setSelectedRideForBooking(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer transition-colors"
                >
                  Confirmar Reserva ({(selectedRideForBooking.pricePerHorse * 1.05).toFixed(2)} €)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: PUBLICAR VAGAS NO MEU CAMIÃO */}
      {showCreateRideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-[#e5dfd3] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#1c3a2d]" />
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Publicar Vagas no Meu Camião
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateRideModal(false)}
                className="p-1.5 text-[#5c645e] hover:text-[#1e2420] rounded-lg hover:bg-[#f1ede4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRideSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Cidade de Origem *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Lisboa (SHP), Golegã, Porto..."
                    value={newOriginCity}
                    onChange={(e) => setNewOriginCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Região de Origem *
                  </label>
                  <select
                    value={newOriginRegion}
                    onChange={(e) => setNewOriginRegion(e.target.value as Region)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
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
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Cidade de Destino *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Vilamoura, Vejer, Coimbra..."
                    value={newDestinationCity}
                    onChange={(e) => setNewDestinationCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Região de Destino *
                  </label>
                  <select
                    value={newDestinationRegion}
                    onChange={(e) => setNewDestinationRegion(e.target.value as Region)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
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
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Concurso Oficial Associado (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: CSI Vilamoura Spring Tour, CSN-A Sociedade Hípica Portuguesa..."
                  value={newAssociatedComp}
                  onChange={(e) => setNewAssociatedComp(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Data de Partida *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Quinta, 27 Nov"
                    value={newDepartureDate}
                    onChange={(e) => setNewDepartureDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Hora Estimada
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 06:30"
                    value={newDepartureTime}
                    onChange={(e) => setNewDepartureTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Data Regresso (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Domingo, 30 Nov"
                    value={newReturnDate}
                    onChange={(e) => setNewReturnDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Tipo de Veículo
                  </label>
                  <select
                    value={newVehicleType}
                    onChange={(e) => setNewVehicleType(e.target.value as TransportVehicleType)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="Camião Grande (5 a 9 Cavalos)">Camião Grande (5 a 9)</option>
                    <option value="Camião Médio (3 a 4 Cavalos)">Camião Médio (3 a 4)</option>
                    <option value="Van / Carrinha de 2 Cavalos">Van 2 Cavalos</option>
                    <option value="Reboque / Trailer">Reboque / Trailer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Vagas Livres *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={newAvailableSpots}
                    onChange={(e) => setNewAvailableSpots(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Preço por Vaga (€) *
                  </label>
                  <input
                    type="number"
                    min={30}
                    value={newPricePerHorse}
                    onChange={(e) => setNewPricePerHorse(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Modelo do Veículo
                </label>
                <input
                  type="text"
                  placeholder="Ex: Scania R450 EquiTrek com Living ou Renault Master Theault"
                  value={newVehicleModel}
                  onChange={(e) => setNewVehicleModel(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Notas sobre a Viagem
                </label>
                <textarea
                  rows={2}
                  placeholder="Descreve as paragens planeadas, rampa de acesso, se levas tratador, etc..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowCreateRideModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#9a5b32] hover:bg-[#854d28] text-white text-xs font-semibold rounded-xl cursor-pointer shadow-xs transition-colors"
                >
                  Publicar Viagem
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PEDIR TRANSPORTE DE CAVALO */}
      {showCreateRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#1c3a2d]" />
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Pedir Cotação de Transporte
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateRequestModal(false)}
                className="p-1 text-[#5c645e] hover:text-[#1e2420] rounded-lg hover:bg-[#f1ede4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequestSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Origem do Cavalo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Cascais, Golegã, Vilamoura..."
                  value={reqOrigin}
                  onChange={(e) => setReqOrigin(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Destino Pretendido *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Coimbra, Vejer, Madrid..."
                  value={reqDestination}
                  onChange={(e) => setReqDestination(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Data Pretendida *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 28 Nov"
                    value={reqTargetDate}
                    onChange={(e) => setReqTargetDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Cavalos a Levar
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={reqHorsesCount}
                    onChange={(e) => setReqHorsesCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Nível de Urgência
                  </label>
                  <select
                    value={reqUrgency}
                    onChange={(e) => setReqUrgency(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] bg-white focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="Concurso">Concurso</option>
                    <option value="Normal">Normal</option>
                    <option value="Urgente / Hospitalar">Urgente / Hospitalar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Orçamento (€/cavalo)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 120 € - 150 €"
                    value={reqBudget}
                    onChange={(e) => setReqBudget(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Notas para o Transportador
                </label>
                <textarea
                  rows={2}
                  placeholder="Cavalo manso a viajar, precisa de espaço para 1 baú..."
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
                <button
                  type="button"
                  onClick={() => setShowCreateRequestModal(false)}
                  className="px-3 py-2 text-xs font-semibold text-[#5c645e] hover:text-[#1e2420] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-xl cursor-pointer shadow-xs transition-colors"
                >
                  Publicar Pedido
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
