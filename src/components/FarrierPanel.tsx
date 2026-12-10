import React, { useEffect, useMemo, useState } from 'react';
import {
  Hammer,
  Users,
  Plus,
  Trash2,
  Edit3,
  Phone,
  MessageCircle,
  Calendar,
  Search,
  CheckCircle2,
  Clock,
  X,
  MapPin,
} from 'lucide-react';
import {
  fetchAllStoreBucketsFromCloud,
  saveStoreBucketToCloud,
} from '../services/cloudStore';

export interface FarrierClient {
  id: string;
  farrierId: string;
  name: string;
  phone: string;
  email?: string;
  stableLocation?: string;
  horses: string;
  notes?: string;
  createdAt: string;
}

export type FarrierShoeingStatus = 'Agendada' | 'Em Curso' | 'Concluída';

export interface FarrierShoeing {
  id: string;
  farrierId: string;
  horseName: string;
  clientName: string;
  clientPhone?: string;
  shoeingType:
    | 'Ferração Normal (4 pés)'
    | 'Ferração a Quente'
    | 'Ferração Ortopédica'
    | 'Aparo / Descalço (Trim)'
    | 'Só Mãos (2 pés)'
    | 'Reparação Urgente em Concurso'
    | 'Palmilhas / Silicone'
    | 'Outro';
  date: string;
  nextDate?: string;
  hoofCondition: string;
  shoeDetails: string;
  notes?: string;
  price?: number;
  status: FarrierShoeingStatus;
  createdAt: string;
}

interface FarrierPanelProps {
  farrierId: string;
  farrierName: string;
}

const SHOEING_TYPES: FarrierShoeing['shoeingType'][] = [
  'Ferração Normal (4 pés)',
  'Ferração a Quente',
  'Ferração Ortopédica',
  'Aparo / Descalço (Trim)',
  'Só Mãos (2 pés)',
  'Reparação Urgente em Concurso',
  'Palmilhas / Silicone',
  'Outro',
];

function formatWhatsAppNumber(raw?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 9 && (digits.startsWith('9') || digits.startsWith('2'))) {
    return `351${digits}`;
  }
  if (digits.length === 9 && (digits.startsWith('6') || digits.startsWith('7'))) {
    return `34${digits}`;
  }
  return digits;
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(baseIso || Date.now());
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export const FarrierPanel: React.FC<FarrierPanelProps> = ({ farrierId, farrierName }) => {
  const [activeTab, setActiveTab] = useState<'shoeings' | 'clients'>('shoeings');
  const [allClients, setAllClients] = useState<FarrierClient[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('equiflow_farrier_clients');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });
  const [allShoeings, setAllShoeings] = useState<FarrierShoeing[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('equiflow_farrier_shoeings');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | FarrierShoeingStatus>('Todos');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Shoeing modal state
  const [showShoeingModal, setShowShoeingModal] = useState(false);
  const [editingShoeing, setEditingShoeing] = useState<FarrierShoeing | null>(null);
  const [sHorse, setSHorse] = useState('');
  const [sClient, setSClient] = useState('');
  const [sClientPhone, setSClientPhone] = useState('');
  const [sType, setSType] = useState<FarrierShoeing['shoeingType']>('Ferração Normal (4 pés)');
  const [sDate, setSDate] = useState(new Date().toISOString().split('T')[0]);
  const [sNextDate, setSNextDate] = useState(addDaysIso(new Date().toISOString().split('T')[0], 42));
  const [sHoofCondition, setSHoofCondition] = useState('');
  const [sShoeDetails, setSShoeDetails] = useState('');
  const [sNotes, setSNotes] = useState('');
  const [sPrice, setSPrice] = useState<string>('');
  const [sStatus, setSStatus] = useState<FarrierShoeingStatus>('Concluída');

  // Client modal state
  const [showClientModal, setShowClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<FarrierClient | null>(null);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cStable, setCStable] = useState('');
  const [cHorses, setCHorses] = useState('');
  const [cNotes, setCNotes] = useState('');

  const flashNotice = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const lastMutationAtRef = React.useRef<number>(0);

  useEffect(() => {
    let active = true;
    const mountStartedAt = Date.now();
    void fetchAllStoreBucketsFromCloud().then((res) => {
      if (!active || !res.ok || lastMutationAtRef.current > mountStartedAt) return;
      if (Array.isArray(res.data.farrierClients)) {
        const list = res.data.farrierClients as FarrierClient[];
        setAllClients(list);
        if (typeof window !== 'undefined') {
          localStorage.setItem('equiflow_farrier_clients', JSON.stringify(list));
        }
      }
      if (Array.isArray(res.data.farrierShoeings)) {
        const list = res.data.farrierShoeings as FarrierShoeing[];
        setAllShoeings(list);
        if (typeof window !== 'undefined') {
          localStorage.setItem('equiflow_farrier_shoeings', JSON.stringify(list));
        }
      }
    });
    return () => {
      active = false;
    };
  }, [farrierId]);

  const myClients = useMemo(
    () => allClients.filter((c) => c.farrierId === farrierId),
    [allClients, farrierId]
  );

  const myShoeings = useMemo(
    () => allShoeings.filter((s) => s.farrierId === farrierId),
    [allShoeings, farrierId]
  );

  const persistClients = async (nextAll: FarrierClient[]) => {
    lastMutationAtRef.current = Date.now();
    setAllClients(nextAll);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_farrier_clients', JSON.stringify(nextAll));
    }
    const mine = nextAll.filter((c) => c.farrierId === farrierId);
    const res = await saveStoreBucketToCloud('farrierClients', mine, { ownerField: 'farrierId', ownerId: farrierId });
    if (!res.ok) {
      flashNotice('Guardado localmente — sem ligação para sincronizar na cloud.');
    }
  };

  const persistShoeings = async (nextAll: FarrierShoeing[]) => {
    lastMutationAtRef.current = Date.now();
    setAllShoeings(nextAll);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_farrier_shoeings', JSON.stringify(nextAll));
    }
    const mine = nextAll.filter((s) => s.farrierId === farrierId);
    const res = await saveStoreBucketToCloud('farrierShoeings', mine, { ownerField: 'farrierId', ownerId: farrierId });
    if (!res.ok) {
      flashNotice('Guardado localmente — sem ligação para sincronizar na cloud.');
    }
  };

  const openNewShoeingModal = (prefillClient?: FarrierClient) => {
    const today = new Date().toISOString().split('T')[0];
    setEditingShoeing(null);
    setSHorse('');
    setSClient(prefillClient?.name || '');
    setSClientPhone(prefillClient?.phone || '');
    setSType('Ferração Normal (4 pés)');
    setSDate(today);
    setSNextDate(addDaysIso(today, 42));
    setSHoofCondition('');
    setSShoeDetails('');
    setSNotes('');
    setSPrice('');
    setSStatus('Concluída');
    setShowShoeingModal(true);
  };

  const openEditShoeingModal = (item: FarrierShoeing) => {
    setEditingShoeing(item);
    setSHorse(item.horseName);
    setSClient(item.clientName);
    setSClientPhone(item.clientPhone || '');
    setSType(item.shoeingType);
    setSDate(item.date);
    setSNextDate(item.nextDate || '');
    setSHoofCondition(item.hoofCondition);
    setSShoeDetails(item.shoeDetails);
    setSNotes(item.notes || '');
    setSPrice(item.price !== undefined ? String(item.price) : '');
    setSStatus(item.status);
    setShowShoeingModal(true);
  };

  const handleSaveShoeing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sHorse.trim() || !sShoeDetails.trim()) return;

    const matchedClient = myClients.find(
      (c) => c.name.trim().toLowerCase() === sClient.trim().toLowerCase()
    );
    const parsedPrice = sPrice.trim() !== '' && Number.isFinite(Number(sPrice)) ? Number(sPrice) : undefined;

    if (editingShoeing) {
      const updated: FarrierShoeing = {
        ...editingShoeing,
        horseName: sHorse.trim(),
        clientName: sClient.trim() || 'Cliente Particular',
        clientPhone: sClientPhone.trim() || matchedClient?.phone || '',
        shoeingType: sType,
        date: sDate,
        nextDate: sNextDate.trim() || undefined,
        hoofCondition: sHoofCondition.trim() || 'Saudáveis',
        shoeDetails: sShoeDetails.trim(),
        notes: sNotes.trim() || undefined,
        price: parsedPrice,
        status: sStatus,
      };
      const nextAll = allShoeings.map((s) => (s.id === updated.id ? updated : s));
      await persistShoeings(nextAll);
      flashNotice(`Ferração de "${updated.horseName}" atualizada e guardada na base de dados!`);
    } else {
      const created: FarrierShoeing = {
        id: `farrier-shoe-${Date.now()}`,
        farrierId,
        horseName: sHorse.trim(),
        clientName: sClient.trim() || 'Cliente Particular',
        clientPhone: sClientPhone.trim() || matchedClient?.phone || '',
        shoeingType: sType,
        date: sDate,
        nextDate: sNextDate.trim() || undefined,
        hoofCondition: sHoofCondition.trim() || 'Saudáveis',
        shoeDetails: sShoeDetails.trim(),
        notes: sNotes.trim() || undefined,
        price: parsedPrice,
        status: sStatus,
        createdAt: new Date().toISOString(),
      };
      await persistShoeings([created, ...allShoeings]);
      flashNotice(`Ferração de "${created.horseName}" guardada na base de dados!`);
    }
    setShowShoeingModal(false);
  };

  const handleQuickStatusToggle = async (item: FarrierShoeing) => {
    const order: FarrierShoeingStatus[] = ['Agendada', 'Em Curso', 'Concluída'];
    const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
    const nextAll = allShoeings.map((s) => (s.id === item.id ? { ...s, status: nextStatus } : s));
    await persistShoeings(nextAll);
    flashNotice(`Estado da ferração de "${item.horseName}" alterado para ${nextStatus}.`);
  };

  const handleDeleteShoeing = async (id: string) => {
    const nextAll = allShoeings.filter((s) => s.id !== id);
    await persistShoeings(nextAll);
    flashNotice('Registo de ferração eliminado.');
  };

  const openNewClientModal = () => {
    setEditingClient(null);
    setCName('');
    setCPhone('');
    setCEmail('');
    setCStable('');
    setCHorses('');
    setCNotes('');
    setShowClientModal(true);
  };

  const openEditClientModal = (client: FarrierClient) => {
    setEditingClient(client);
    setCName(client.name);
    setCPhone(client.phone);
    setCEmail(client.email || '');
    setCStable(client.stableLocation || '');
    setCHorses(client.horses);
    setCNotes(client.notes || '');
    setShowClientModal(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;

    if (editingClient) {
      const updated: FarrierClient = {
        ...editingClient,
        name: cName.trim(),
        phone: cPhone.trim(),
        email: cEmail.trim() || undefined,
        stableLocation: cStable.trim() || undefined,
        horses: cHorses.trim() || 'Por preencher',
        notes: cNotes.trim() || undefined,
      };
      const nextAll = allClients.map((c) => (c.id === updated.id ? updated : c));
      await persistClients(nextAll);
      flashNotice(`Cliente "${updated.name}" atualizado na base de dados!`);
    } else {
      const created: FarrierClient = {
        id: `farrier-client-${Date.now()}`,
        farrierId,
        name: cName.trim(),
        phone: cPhone.trim(),
        email: cEmail.trim() || undefined,
        stableLocation: cStable.trim() || undefined,
        horses: cHorses.trim() || 'Por preencher',
        notes: cNotes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      await persistClients([created, ...allClients]);
      flashNotice(`Cliente "${created.name}" adicionado à tua lista!`);
    }
    setShowClientModal(false);
  };

  const handleDeleteClient = async (id: string) => {
    const nextAll = allClients.filter((c) => c.id !== id);
    await persistClients(nextAll);
    flashNotice('Cliente removido da lista.');
  };

  const filteredShoeings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return myShoeings.filter((s) => {
      if (statusFilter !== 'Todos' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.horseName.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        s.hoofCondition.toLowerCase().includes(q) ||
        s.shoeDetails.toLowerCase().includes(q) ||
        s.shoeingType.toLowerCase().includes(q)
      );
    });
  }, [myShoeings, searchTerm, statusFilter]);

  const filteredClients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return myClients;
    return myClients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.horses.toLowerCase().includes(q) ||
        (c.stableLocation || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [myClients, searchTerm]);

  return (
    <section className="bg-white rounded-2xl border border-[#e5dfd3] p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#f1ede4]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a5b32] bg-[#9a5b32]/10 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
            <Hammer className="w-3 h-3" />
            Gestão de Ferração &amp; Cascos
          </span>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#1e2420] mt-1">
            Ferrações dos Cavalos &amp; Lista de Clientes
          </h2>
          <p className="text-xs text-[#5c645e]">
            Registo privado e guardado na cloud — controla datas de ferração, tipo de ferraduras, cascos e clientes.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('shoeings')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'shoeings'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:text-[#1e2420]'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>Ferrações ({myShoeings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('clients')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'clients'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:text-[#1e2420]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Clientes ({myClients.length})</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Search + Primary Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5c645e] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              activeTab === 'shoeings'
                ? 'Pesquisar por cavalo, cliente, tipo de ferradura ou cascos...'
                : 'Pesquisar cliente por nome, cavalo, estábulo ou telefone...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d]"
          />
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'shoeings' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | FarrierShoeingStatus)}
              className="px-2.5 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs font-semibold text-[#1e2420]"
            >
              <option value="Todos">Todos os estados</option>
              <option value="Agendada">Agendada</option>
              <option value="Em Curso">Em Curso</option>
              <option value="Concluída">Concluída</option>
            </select>
          )}

          <button
            type="button"
            onClick={() =>
              activeTab === 'shoeings' ? openNewShoeingModal() : openNewClientModal()
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{activeTab === 'shoeings' ? 'Nova Ferração' : 'Novo Cliente'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: LISTA DE FERRAÇÕES DOS CAVALOS */}
      {activeTab === 'shoeings' && (
        <div className="space-y-3">
          {filteredShoeings.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#f9f7f2] border border-dashed border-[#d8d0c0] text-center space-y-2">
              <p className="text-sm font-semibold text-[#1e2420]">
                Ainda não tens ferrações registadas
              </p>
              <p className="text-xs text-[#5c645e]">
                Regista cada ferração, tipo de ferraduras, estado dos cascos e a data da próxima ferração (ciclo de 6 semanas).
              </p>
              <button
                type="button"
                onClick={() => openNewShoeingModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1c3a2d] text-white text-xs font-bold cursor-pointer mt-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registar Primeira Ferração</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredShoeings.map((item) => {
                const waNum = formatWhatsAppNumber(item.clientPhone);
                const waText = encodeURIComponent(
                  `Olá ${item.clientName}! Resumo de ferração EquiFlow (${farrierName}):\n🐴 Cavalo: ${item.horseName}\n📅 Data: ${item.date}\n🔨 Serviço: ${item.shoeingType}\n🦶 Cascos: ${item.hoofCondition}\n⚙️ Ferraduras / Trabalho: ${item.shoeDetails}${item.nextDate ? `\n🔁 Próxima ferração prevista: ${item.nextDate}` : ''}${item.notes ? `\n📝 Notas: ${item.notes}` : ''}`
                );
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2]/60 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-[#1e2420]">🐴 {item.horseName}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#e5dfd3] text-[#9a5b32]">
                              {item.shoeingType}
                            </span>
                          </div>
                          <p className="text-xs text-[#5c645e] mt-0.5">
                            Cliente: <strong className="text-[#1e2420]">{item.clientName}</strong>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleQuickStatusToggle(item)}
                          title="Clica para mudar estado"
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer shrink-0 ${
                            item.status === 'Concluída'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : item.status === 'Em Curso'
                              ? 'bg-amber-100 text-amber-900 border border-amber-200'
                              : 'bg-sky-100 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {item.status}
                        </button>
                      </div>

                      <div className="text-xs text-[#1e2420] space-y-1 bg-white p-2.5 rounded-lg border border-[#ede8dc]">
                        <p>
                          <strong>Estado dos Cascos:</strong> {item.hoofCondition}
                        </p>
                        <p>
                          <strong>Ferraduras / Trabalho:</strong> {item.shoeDetails}
                        </p>
                        {item.notes && (
                          <p className="text-[#5c645e]">
                            <strong>Notas:</strong> {item.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5c645e]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {item.date}
                        </span>
                        {item.nextDate && (
                          <span className="inline-flex items-center gap-1 text-amber-800 font-semibold">
                            <Clock className="w-3 h-3" /> Próxima: {item.nextDate}
                          </span>
                        )}
                        {item.price !== undefined && (
                          <span className="font-bold text-[#1c3a2d]">{item.price} €</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#e5dfd3] flex items-center justify-between gap-2">
                      <a
                        href={`https://wa.me/${waNum}?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>Enviar Resumo</span>
                      </a>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditShoeingModal(item)}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-[#1c3a2d] hover:bg-[#ede8dc] cursor-pointer"
                          title="Editar ferração"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteShoeing(item.id)}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Eliminar ferração"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LISTA DE CLIENTES */}
      {activeTab === 'clients' && (
        <div className="space-y-3">
          {filteredClients.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#f9f7f2] border border-dashed border-[#d8d0c0] text-center space-y-2">
              <p className="text-sm font-semibold text-[#1e2420]">
                Ainda não tens clientes na tua lista
              </p>
              <p className="text-xs text-[#5c645e]">
                Guarda os teus clientes, contactos, estábulos e cavalos que ferras para gerir facilmente as próximas visitas.
              </p>
              <button
                type="button"
                onClick={openNewClientModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1c3a2d] text-white text-xs font-bold cursor-pointer mt-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Primeiro Cliente</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredClients.map((client) => {
                const count = myShoeings.filter(
                  (s) => s.clientName.trim().toLowerCase() === client.name.trim().toLowerCase()
                ).length;
                const waNum = formatWhatsAppNumber(client.phone);
                return (
                  <div
                    key={client.id}
                    className="p-4 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2]/60 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-sm text-[#1e2420]">{client.name}</h3>
                          {client.stableLocation && (
                            <p className="text-xs text-[#5c645e] flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-[#9a5b32]" />
                              <span>{client.stableLocation}</span>
                            </p>
                          )}
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#e5dfd3] text-[#9a5b32]">
                          🔨 {count} ferração(ões)
                        </span>
                      </div>

                      <div className="text-xs bg-white p-2.5 rounded-lg border border-[#ede8dc] space-y-1">
                        <p>
                          <strong>🐴 Cavalos:</strong> {client.horses}
                        </p>
                        {client.phone && (
                          <p>
                            <strong>📞 Telefone:</strong> {client.phone}
                          </p>
                        )}
                        {client.email && (
                          <p>
                            <strong>✉️ Email:</strong> {client.email}
                          </p>
                        )}
                        {client.notes && (
                          <p className="text-[#5c645e]">
                            <strong>Notas de Cascos/Ferração:</strong> {client.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#e5dfd3] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        {waNum && (
                          <a
                            href={`https://wa.me/${waNum}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        {client.phone && (
                          <a
                            href={`tel:${client.phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#e5dfd3] text-[#1c3a2d] hover:bg-[#ede8dc] text-[11px] font-semibold"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Ligar</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openNewShoeingModal(client)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1c3a2d] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Ferração</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditClientModal(client)}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-[#1c3a2d] hover:bg-[#ede8dc] cursor-pointer"
                          title="Editar cliente"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(client.id)}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Remover cliente"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADICIONAR / EDITAR FERRAÇÃO */}
      {showShoeingModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                🔨 {editingShoeing ? 'Editar Ferração do Cavalo' : 'Nova Ferração de Cavalo'}
              </h3>
              <button type="button" onClick={() => setShowShoeingModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form onSubmit={handleSaveShoeing} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Nome do Cavalo *</label>
                  <input
                    required
                    value={sHorse}
                    onChange={(e) => setSHorse(e.target.value)}
                    placeholder="Ex: Cornet de Semilly"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cliente / Proprietário *</label>
                  <input
                    required
                    value={sClient}
                    onChange={(e) => setSClient(e.target.value)}
                    placeholder="Nome do cliente"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Tipo de Ferração</label>
                  <select
                    value={sType}
                    onChange={(e) => setSType(e.target.value as FarrierShoeing['shoeingType'])}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  >
                    {SHOEING_TYPES.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Data *</label>
                  <input
                    type="date"
                    required
                    value={sDate}
                    onChange={(e) => {
                      setSDate(e.target.value);
                      if (!editingShoeing) setSNextDate(addDaysIso(e.target.value, 42));
                    }}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Próxima Ferração</label>
                  <input
                    type="date"
                    value={sNextDate}
                    onChange={(e) => setSNextDate(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Estado dos Cascos *</label>
                <input
                  required
                  value={sHoofCondition}
                  onChange={(e) => setSHoofCondition(e.target.value)}
                  placeholder="Ex: Cascos saudáveis, ligeira secura nos talões, quarto anterior dir...."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Ferraduras / Trabalho Efetuado *</label>
                <textarea
                  required
                  rows={2}
                  value={sShoeDetails}
                  onChange={(e) => setSShoeDetails(e.target.value)}
                  placeholder="Ex: Ferraduras alumínio nº 2 com palmilhas silicone nas mãos, ferro atrás..."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Observações / Recomendações (Opcional)</label>
                <input
                  value={sNotes}
                  onChange={(e) => setSNotes(e.target.value)}
                  placeholder="Ex: Aplicar óleo nos cascos 3x/semana, rever em 5 semanas"
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">WhatsApp do Cliente</label>
                  <input
                    value={sClientPhone}
                    onChange={(e) => setSClientPhone(e.target.value)}
                    placeholder="+351 9..."
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Valor (€)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={sPrice}
                    onChange={(e) => setSPrice(e.target.value)}
                    placeholder="Ex: 90"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Estado</label>
                  <select
                    value={sStatus}
                    onChange={(e) => setSStatus(e.target.value as FarrierShoeingStatus)}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  >
                    <option value="Agendada">Agendada</option>
                    <option value="Em Curso">Em Curso</option>
                    <option value="Concluída">Concluída</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#f1ede4]">
                <button
                  type="button"
                  onClick={() => setShowShoeingModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] font-semibold text-[#5c645e] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold cursor-pointer"
                >
                  Guardar Ferração
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADICIONAR / EDITAR CLIENTE */}
      {showClientModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                👥 {editingClient ? 'Editar Cliente' : 'Adicionar Novo Cliente'}
              </h3>
              <button type="button" onClick={() => setShowClientModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Nome do Cliente / Proprietário *</label>
                <input
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Ex: João Silva / Centro Hípico..."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Telemóvel / WhatsApp *</label>
                  <input
                    required
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="+351 9..."
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Email (Opcional)</label>
                  <input
                    type="email"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="cliente@email.pt"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Estábulo / Localização</label>
                <input
                  value={cStable}
                  onChange={(e) => setCStable(e.target.value)}
                  placeholder="Ex: SHP Lisboa, Golegã, Matosinhos..."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Cavalos do Cliente *</label>
                <input
                  required
                  value={cHorses}
                  onChange={(e) => setCHorses(e.target.value)}
                  placeholder="Ex: Cornet, Estrela, Diamant"
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Notas de Cascos / Ferração</label>
                <textarea
                  rows={2}
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  placeholder="Ex: Nº de ferraduras, ciclo de 5/6 semanas, observações..."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#f1ede4]">
                <button
                  type="button"
                  onClick={() => setShowClientModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] font-semibold text-[#5c645e] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold cursor-pointer"
                >
                  Guardar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
