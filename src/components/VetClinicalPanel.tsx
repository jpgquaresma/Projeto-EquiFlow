import React, { useEffect, useMemo, useState } from 'react';
import {
  Stethoscope,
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

export interface VetClient {
  id: string;
  vetId: string;
  name: string;
  phone: string;
  email?: string;
  stableLocation?: string;
  horses: string;
  notes?: string;
  createdAt: string;
}

export type VetTreatmentStatus = 'Agendado' | 'Em Curso' | 'Concluído';

export interface VetTreatment {
  id: string;
  vetId: string;
  horseName: string;
  clientName: string;
  clientPhone?: string;
  type:
    | 'Consulta'
    | 'Fisioterapia / Osteopatia'
    | 'Urgência 24h'
    | 'Vacinação'
    | 'Claudicação / Ortopedia'
    | 'Odontologia'
    | 'Reabilitação'
    | 'Outro';
  date: string;
  nextDate?: string;
  diagnosis: string;
  treatment: string;
  medication?: string;
  price?: number;
  status: VetTreatmentStatus;
  createdAt: string;
}

interface VetClinicalPanelProps {
  vetId: string;
  vetName: string;
}

const TREATMENT_TYPES: VetTreatment['type'][] = [
  'Consulta',
  'Fisioterapia / Osteopatia',
  'Urgência 24h',
  'Vacinação',
  'Claudicação / Ortopedia',
  'Odontologia',
  'Reabilitação',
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

export const VetClinicalPanel: React.FC<VetClinicalPanelProps> = ({ vetId, vetName }) => {
  const [activeTab, setActiveTab] = useState<'treatments' | 'clients'>('treatments');
  const [allClients, setAllClients] = useState<VetClient[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('equiflow_vet_clients');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });
  const [allTreatments, setAllTreatments] = useState<VetTreatment[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('equiflow_vet_treatments');
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | VetTreatmentStatus>('Todos');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Treatment modal state
  const [showTreatmentModal, setShowTreatmentModal] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<VetTreatment | null>(null);
  const [tHorse, setTHorse] = useState('');
  const [tClient, setTClient] = useState('');
  const [tClientPhone, setTClientPhone] = useState('');
  const [tType, setTType] = useState<VetTreatment['type']>('Consulta');
  const [tDate, setTDate] = useState(new Date().toISOString().split('T')[0]);
  const [tNextDate, setTNextDate] = useState('');
  const [tDiagnosis, setTDiagnosis] = useState('');
  const [tTreatment, setTTreatment] = useState('');
  const [tMedication, setTMedication] = useState('');
  const [tPrice, setTPrice] = useState<string>('');
  const [tStatus, setTStatus] = useState<VetTreatmentStatus>('Em Curso');

  // Client modal state
  const [showClientModal, setShowClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<VetClient | null>(null);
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

  // Load from Upstash Redis on mount
  useEffect(() => {
    let active = true;
    const mountStartedAt = Date.now();
    void fetchAllStoreBucketsFromCloud().then((res) => {
      if (!active || !res.ok || lastMutationAtRef.current > mountStartedAt) return;
      if (Array.isArray(res.data.vetClients)) {
        const list = res.data.vetClients as VetClient[];
        setAllClients(list);
        if (typeof window !== 'undefined') {
          localStorage.setItem('equiflow_vet_clients', JSON.stringify(list));
        }
      }
      if (Array.isArray(res.data.vetTreatments)) {
        const list = res.data.vetTreatments as VetTreatment[];
        setAllTreatments(list);
        if (typeof window !== 'undefined') {
          localStorage.setItem('equiflow_vet_treatments', JSON.stringify(list));
        }
      }
    });
    return () => {
      active = false;
    };
  }, [vetId]);

  const myClients = useMemo(
    () => allClients.filter((c) => c.vetId === vetId),
    [allClients, vetId]
  );

  const myTreatments = useMemo(
    () => allTreatments.filter((t) => t.vetId === vetId),
    [allTreatments, vetId]
  );

  const persistClients = async (nextAll: VetClient[]) => {
    lastMutationAtRef.current = Date.now();
    setAllClients(nextAll);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_vet_clients', JSON.stringify(nextAll));
    }
    const mine = nextAll.filter((c) => c.vetId === vetId);
    const res = await saveStoreBucketToCloud('vetClients', mine, { ownerField: 'vetId', ownerId: vetId });
    if (!res.ok) {
      flashNotice('Guardado localmente — sem ligação para sincronizar na cloud.');
    }
  };

  const persistTreatments = async (nextAll: VetTreatment[]) => {
    lastMutationAtRef.current = Date.now();
    setAllTreatments(nextAll);
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_vet_treatments', JSON.stringify(nextAll));
    }
    const mine = nextAll.filter((t) => t.vetId === vetId);
    const res = await saveStoreBucketToCloud('vetTreatments', mine, { ownerField: 'vetId', ownerId: vetId });
    if (!res.ok) {
      flashNotice('Guardado localmente — sem ligação para sincronizar na cloud.');
    }
  };

  const openNewTreatmentModal = (prefillClient?: VetClient) => {
    setEditingTreatment(null);
    setTHorse('');
    setTClient(prefillClient?.name || '');
    setTClientPhone(prefillClient?.phone || '');
    setTType('Consulta');
    setTDate(new Date().toISOString().split('T')[0]);
    setTNextDate('');
    setTDiagnosis('');
    setTTreatment('');
    setTMedication('');
    setTPrice('');
    setTStatus('Em Curso');
    setShowTreatmentModal(true);
  };

  const openEditTreatmentModal = (item: VetTreatment) => {
    setEditingTreatment(item);
    setTHorse(item.horseName);
    setTClient(item.clientName);
    setTClientPhone(item.clientPhone || '');
    setTType(item.type);
    setTDate(item.date);
    setTNextDate(item.nextDate || '');
    setTDiagnosis(item.diagnosis);
    setTTreatment(item.treatment);
    setTMedication(item.medication || '');
    setTPrice(item.price !== undefined ? String(item.price) : '');
    setTStatus(item.status);
    setShowTreatmentModal(true);
  };

  const handleSaveTreatment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tHorse.trim() || !tTreatment.trim()) return;

    const matchedClient = myClients.find(
      (c) => c.name.trim().toLowerCase() === tClient.trim().toLowerCase()
    );
    const parsedPrice = tPrice.trim() !== '' && Number.isFinite(Number(tPrice)) ? Number(tPrice) : undefined;

    if (editingTreatment) {
      const updated: VetTreatment = {
        ...editingTreatment,
        horseName: tHorse.trim(),
        clientName: tClient.trim() || 'Cliente Particular',
        clientPhone: tClientPhone.trim() || matchedClient?.phone || '',
        type: tType,
        date: tDate,
        nextDate: tNextDate.trim() || undefined,
        diagnosis: tDiagnosis.trim() || tType,
        treatment: tTreatment.trim(),
        medication: tMedication.trim() || undefined,
        price: parsedPrice,
        status: tStatus,
      };
      const nextAll = allTreatments.map((t) => (t.id === updated.id ? updated : t));
      await persistTreatments(nextAll);
      flashNotice(`Tratamento de "${updated.horseName}" atualizado e guardado na base de dados!`);
    } else {
      const created: VetTreatment = {
        id: `vet-treat-${Date.now()}`,
        vetId,
        horseName: tHorse.trim(),
        clientName: tClient.trim() || 'Cliente Particular',
        clientPhone: tClientPhone.trim() || matchedClient?.phone || '',
        type: tType,
        date: tDate,
        nextDate: tNextDate.trim() || undefined,
        diagnosis: tDiagnosis.trim() || tType,
        treatment: tTreatment.trim(),
        medication: tMedication.trim() || undefined,
        price: parsedPrice,
        status: tStatus,
        createdAt: new Date().toISOString(),
      };
      await persistTreatments([created, ...allTreatments]);
      flashNotice(`Tratamento de "${created.horseName}" guardado na base de dados!`);
    }
    setShowTreatmentModal(false);
  };

  const handleQuickStatusToggle = async (item: VetTreatment) => {
    const order: VetTreatmentStatus[] = ['Agendado', 'Em Curso', 'Concluído'];
    const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
    const nextAll = allTreatments.map((t) => (t.id === item.id ? { ...t, status: nextStatus } : t));
    await persistTreatments(nextAll);
    flashNotice(`Estado de "${item.horseName}" alterado para ${nextStatus}.`);
  };

  const handleDeleteTreatment = async (id: string) => {
    const nextAll = allTreatments.filter((t) => t.id !== id);
    await persistTreatments(nextAll);
    flashNotice('Tratamento eliminado.');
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

  const openEditClientModal = (client: VetClient) => {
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
      const updated: VetClient = {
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
      const created: VetClient = {
        id: `vet-client-${Date.now()}`,
        vetId,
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

  const filteredTreatments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return myTreatments.filter((t) => {
      if (statusFilter !== 'Todos' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.horseName.toLowerCase().includes(q) ||
        t.clientName.toLowerCase().includes(q) ||
        t.diagnosis.toLowerCase().includes(q) ||
        t.treatment.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q)
      );
    });
  }, [myTreatments, searchTerm, statusFilter]);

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
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
            <Stethoscope className="w-3 h-3" />
            Gestão Clínica &amp; Fisioterapia Equina
          </span>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#1e2420] mt-1">
            Tratamentos dos Cavalos &amp; Lista de Clientes
          </h2>
          <p className="text-xs text-[#5c645e]">
            Registo privado e guardado na cloud — só tu tens acesso aos teus clientes e fichas clínicas.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('treatments')}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'treatments'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'bg-[#f9f7f2] text-[#5c645e] border border-[#e5dfd3] hover:text-[#1e2420]'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Tratamentos ({myTreatments.length})</span>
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
              activeTab === 'treatments'
                ? 'Pesquisar por cavalo, cliente, diagnóstico ou tratamento...'
                : 'Pesquisar cliente por nome, cavalo, estábulo ou telefone...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d]"
          />
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'treatments' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | VetTreatmentStatus)}
              className="px-2.5 py-2 rounded-xl border border-[#e5dfd3] bg-white text-xs font-semibold text-[#1e2420]"
            >
              <option value="Todos">Todos os estados</option>
              <option value="Agendado">Agendado</option>
              <option value="Em Curso">Em Curso</option>
              <option value="Concluído">Concluído</option>
            </select>
          )}

          <button
            type="button"
            onClick={() =>
              activeTab === 'treatments' ? openNewTreatmentModal() : openNewClientModal()
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{activeTab === 'treatments' ? 'Novo Tratamento' : 'Novo Cliente'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: LISTA DE TRATAMENTOS DOS CAVALOS */}
      {activeTab === 'treatments' && (
        <div className="space-y-3">
          {filteredTreatments.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#f9f7f2] border border-dashed border-[#d8d0c0] text-center space-y-2">
              <p className="text-sm font-semibold text-[#1e2420]">
                Ainda não tens tratamentos registados
              </p>
              <p className="text-xs text-[#5c645e]">
                Adiciona consultas, sessões de fisioterapia, vacinas, urgências e planos de reabilitação dos cavalos.
              </p>
              <button
                type="button"
                onClick={() => openNewTreatmentModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1c3a2d] text-white text-xs font-bold cursor-pointer mt-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registar Primeiro Tratamento</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredTreatments.map((item) => {
                const waNum = formatWhatsAppNumber(item.clientPhone);
                const waText = encodeURIComponent(
                  `Olá ${item.clientName}! Resumo clínico EquiFlow (${vetName}):\n🐴 Cavalo: ${item.horseName}\n📅 Data: ${item.date}\n🩺 Tipo: ${item.type}\n📋 Diagnóstico: ${item.diagnosis}\n💊 Tratamento: ${item.treatment}${item.medication ? `\nMedicação: ${item.medication}` : ''}${item.nextDate ? `\n🔁 Próxima revisão: ${item.nextDate}` : ''}`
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
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#e5dfd3] text-[#1c3a2d]">
                              {item.type}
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
                            item.status === 'Concluído'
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
                          <strong>Diagnóstico / Motivo:</strong> {item.diagnosis}
                        </p>
                        <p>
                          <strong>Tratamento:</strong> {item.treatment}
                        </p>
                        {item.medication && (
                          <p className="text-rose-800">
                            <strong>Medicação:</strong> {item.medication}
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
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`https://wa.me/${waNum}?text=${waText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Enviar Resumo</span>
                        </a>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTreatmentModal(item)}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-[#1c3a2d] hover:bg-[#ede8dc] cursor-pointer"
                          title="Editar tratamento"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTreatment(item.id)}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Eliminar tratamento"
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
                Guarda os teus clientes, contactos, estábulos e cavalos acompanhados para acesso rápido em qualquer consulta.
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
                const count = myTreatments.filter(
                  (t) => t.clientName.trim().toLowerCase() === client.name.trim().toLowerCase()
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
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#e5dfd3] text-[#1c3a2d]">
                          🩺 {count} tratamento(s)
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
                            <strong>Notas:</strong> {client.notes}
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
                          onClick={() => openNewTreatmentModal(client)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1c3a2d] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tratamento</span>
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

      {/* MODAL: ADICIONAR / EDITAR TRATAMENTO */}
      {showTreatmentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                🩺 {editingTreatment ? 'Editar Tratamento do Cavalo' : 'Novo Tratamento de Cavalo'}
              </h3>
              <button type="button" onClick={() => setShowTreatmentModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form onSubmit={handleSaveTreatment} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Nome do Cavalo *</label>
                  <input
                    required
                    value={tHorse}
                    onChange={(e) => setTHorse(e.target.value)}
                    placeholder="Ex: Cornet de Semilly"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cliente / Proprietário *</label>
                  <input
                    required
                    value={tClient}
                    onChange={(e) => setTClient(e.target.value)}
                    placeholder="Nome do cliente"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Tipo</label>
                  <select
                    value={tType}
                    onChange={(e) => setTType(e.target.value as VetTreatment['type'])}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  >
                    {TREATMENT_TYPES.map((tp) => (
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
                    value={tDate}
                    onChange={(e) => setTDate(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Próxima Revisão</label>
                  <input
                    type="date"
                    value={tNextDate}
                    onChange={(e) => setTNextDate(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Diagnóstico / Motivo *</label>
                <input
                  required
                  value={tDiagnosis}
                  onChange={(e) => setTDiagnosis(e.target.value)}
                  placeholder="Ex: Contratura lombar, claudicação anterior esq., vacina anual..."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Tratamento Efetuado *</label>
                <textarea
                  required
                  rows={2}
                  value={tTreatment}
                  onChange={(e) => setTTreatment(e.target.value)}
                  placeholder="Descrição do tratamento, sessão de fisioterapia, infiltração, plano de trabalho..."
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Medicação / Recomendações (Opcional)</label>
                <input
                  value={tMedication}
                  onChange={(e) => setTMedication(e.target.value)}
                  placeholder="Ex: Anti-inflamatório 5 dias + 48h passo à mão"
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">WhatsApp do Cliente</label>
                  <input
                    value={tClientPhone}
                    onChange={(e) => setTClientPhone(e.target.value)}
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
                    value={tPrice}
                    onChange={(e) => setTPrice(e.target.value)}
                    placeholder="Ex: 100"
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Estado</label>
                  <select
                    value={tStatus}
                    onChange={(e) => setTStatus(e.target.value as VetTreatmentStatus)}
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  >
                    <option value="Agendado">Agendado</option>
                    <option value="Em Curso">Em Curso</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#f1ede4]">
                <button
                  type="button"
                  onClick={() => setShowTreatmentModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] font-semibold text-[#5c645e] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold cursor-pointer"
                >
                  Guardar Tratamento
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
                <label className="block font-semibold mb-1">Notas Clínicas / Observações</label>
                <textarea
                  rows={2}
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  placeholder="Histórico, alergias, preferências..."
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
