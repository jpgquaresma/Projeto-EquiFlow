import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Plus,
  Truck,
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Search,
  Calculator,
  TrendingDown,
  MapPin,
  Clock,
  X,
  Edit2,
  Trash2,
  Info,
  ExternalLink,
  Phone,
} from 'lucide-react';
import type { StockItem, StockCategory, Horse } from '../types/equiflow';

interface EquiFlowStockManagementViewProps {
  horsesCount: number;
  horses?: Horse[];
  stockItems?: StockItem[];
  onChangeStockItems?: (items: StockItem[]) => void;
}

const CATEGORY_CONFIG: Record<
  StockCategory,
  { label: string; icon: string; badgeColor: string; borderColor: string; bgLight: string }
> = {
  feno: {
    label: 'Feno & Forragem',
    icon: '🌾',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    borderColor: 'border-amber-300',
    bgLight: 'bg-amber-50/50',
  },
  palha: {
    label: 'Palha & Camas',
    icon: '🛏️',
    badgeColor: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    borderColor: 'border-yellow-300',
    bgLight: 'bg-yellow-50/50',
  },
  racao: {
    label: 'Ração & Cereais',
    icon: '🥣',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    borderColor: 'border-emerald-300',
    bgLight: 'bg-emerald-50/50',
  },
  suplementos: {
    label: 'Suplementos',
    icon: '🧪',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
    borderColor: 'border-purple-300',
    bgLight: 'bg-purple-50/50',
  },
  material: {
    label: 'Material Equestre',
    icon: '🧰',
    badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
    borderColor: 'border-blue-300',
    bgLight: 'bg-blue-50/50',
  },
};

export const EquiFlowStockManagementView: React.FC<EquiFlowStockManagementViewProps> = ({
  horsesCount,
  horses = [],
  stockItems: externalStockItems,
  onChangeStockItems,
}) => {
  // ---------------------------------------------------------------------------
  // State with Cloud (Team Workspace) + LocalStorage Persistence
  // ---------------------------------------------------------------------------
  const [internalStockItems, setInternalStockItems] = useState<StockItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('equiflow_team_stock');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed.filter((s: StockItem) => s && !String(s.id).startsWith('stk-'));
          }
        } catch {}
      }
    }
    return [];
  });

  const stockItems = externalStockItems !== undefined ? externalStockItems : internalStockItems;
  const setStockItems = (updater: StockItem[] | ((prev: StockItem[]) => StockItem[])) => {
    const next = typeof updater === 'function' ? updater(stockItems) : updater;
    setInternalStockItems(next);
    if (onChangeStockItems) {
      onChangeStockItems(next);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('equiflow_team_stock', JSON.stringify(stockItems));
    }
  }, [stockItems]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'todas' | StockCategory>('todas');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showForecastCalculator, setShowForecastCalculator] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [selectedItemForDelivery, setSelectedItemForDelivery] = useState<StockItem | null>(null);

  // Delivery Modal Form
  const [deliveryQty, setDeliveryQty] = useState<number>(50);
  const [deliverySupplierNotes, setDeliverySupplierNotes] = useState('');

  // Forecast Calculator Form
  const activeHorses = horsesCount > 0 ? horsesCount : Math.max(horses.length, 4);
  const [calcDays, setCalcDays] = useState<number>(30);
  const [calcHayKgPerHorse, setCalcHayKgPerHorse] = useState<number>(9); // 9kg feno/dia
  const [calcFeedKgPerHorse, setCalcFeedKgPerHorse] = useState<number>(4); // 4kg ração/dia
  const [calcBeddingBalesPerWeek, setCalcBeddingBalesPerWeek] = useState<number>(1.5); // 1.5 fardos palha/cavalo/semana

  // Form State for Add / Edit Item
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<StockCategory>('feno');
  const [formQuantity, setFormQuantity] = useState<number>(30);
  const [formUnit, setFormUnit] = useState<StockItem['unit']>('fardos');
  const [formMinThreshold, setFormMinThreshold] = useState<number>(15);
  const [formDailyAvg, setFormDailyAvg] = useState<number>(2.5);
  const [formCostPerUnit, setFormCostPerUnit] = useState<number>(5.5);
  const [formSupplierName, setFormSupplierName] = useState('');
  const [formSupplierPhone, setFormSupplierPhone] = useState('');
  const [formSupplierUrl, setFormSupplierUrl] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const normalizeOrderUrl = (raw?: string): string | null => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  // ---------------------------------------------------------------------------
  // Calculations & Analytics
  // ---------------------------------------------------------------------------
  const getDaysRemaining = (item: StockItem): number => {
    if (item.dailyConsumptionAverage <= 0) return 999;
    return Math.floor(item.currentQuantity / item.dailyConsumptionAverage);
  };

  const getStockStatus = (item: StockItem): 'critico' | 'atencao' | 'saudavel' => {
    const days = getDaysRemaining(item);
    if (item.currentQuantity <= item.minThreshold || days <= 6) return 'critico';
    if (days <= 14) return 'atencao';
    return 'saudavel';
  };

  // Critical Low Stock Items (for alerts & WhatsApp reorders)
  const criticalItems = stockItems.filter((i) => getStockStatus(i) === 'critico');
  const warningItems = stockItems.filter((i) => getStockStatus(i) === 'atencao');

  // Filtered List
  const filteredItems = stockItems.filter((item) => {
    if (selectedCategory !== 'todas' && item.category !== selectedCategory) return false;
    if (onlyLowStock && getStockStatus(item) === 'saudavel') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchSupplier = item.supplierName.toLowerCase().includes(q);
      const matchLocation = item.location?.toLowerCase().includes(q) ?? false;
      return matchName || matchSupplier || matchLocation;
    }
    return true;
  });

  // Totals
  const totalStockValue = stockItems.reduce((acc, curr) => acc + curr.currentQuantity * curr.costPerUnit, 0);
  const estimatedMonthlyExpense = stockItems.reduce((acc, curr) => {
    const dailyCost = curr.dailyConsumptionAverage * curr.costPerUnit;
    return acc + dailyCost * 30;
  }, 0);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory('feno');
    setFormQuantity(40);
    setFormUnit('fardos');
    setFormMinThreshold(15);
    setFormDailyAvg(3.0);
    setFormCostPerUnit(5.5);
    setFormSupplierName('');
    setFormSupplierPhone('');
    setFormSupplierUrl('');
    setFormLocation('');
    setFormNotes('');
    setShowAddModal(true);
  };

  const handleOpenEditModal = (item: StockItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormQuantity(item.currentQuantity);
    setFormUnit(item.unit);
    setFormMinThreshold(item.minThreshold);
    setFormDailyAvg(item.dailyConsumptionAverage);
    setFormCostPerUnit(item.costPerUnit);
    setFormSupplierName(item.supplierName);
    setFormSupplierPhone(item.supplierPhone);
    setFormSupplierUrl(item.supplierUrl || '');
    setFormLocation(item.location || '');
    setFormNotes(item.notes || '');
    setShowAddModal(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Introduza o nome do artigo.');
      return;
    }

    const cleanUrl = formSupplierUrl.trim() || undefined;
    const cleanPhone = formSupplierPhone.trim();

    if (editingItem) {
      setStockItems((prev) =>
        prev.map((item) =>
          item.id === editingItem.id
            ? {
                ...item,
                name: formName.trim(),
                category: formCategory,
                currentQuantity: Number(formQuantity),
                unit: formUnit,
                minThreshold: Number(formMinThreshold),
                dailyConsumptionAverage: Number(formDailyAvg),
                costPerUnit: Number(formCostPerUnit),
                supplierName: formSupplierName.trim() || 'Fornecedor Local',
                supplierPhone: cleanPhone,
                supplierUrl: cleanUrl,
                location: formLocation.trim() || undefined,
                notes: formNotes.trim() || undefined,
              }
            : item
        )
      );
      showToast(`Artigo "${formName}" atualizado com sucesso!`);
    } else {
      const newItem: StockItem = {
        id: `stock-${Date.now()}`,
        name: formName.trim(),
        category: formCategory,
        currentQuantity: Number(formQuantity),
        unit: formUnit,
        minThreshold: Number(formMinThreshold),
        dailyConsumptionAverage: Number(formDailyAvg),
        costPerUnit: Number(formCostPerUnit),
        supplierName: formSupplierName.trim() || 'Fornecedor Local',
        supplierPhone: cleanPhone,
        supplierUrl: cleanUrl,
        location: formLocation.trim() || undefined,
        lastRestockedDate: 'Hoje',
        notes: formNotes.trim() || undefined,
      };
      setStockItems((prev) => [newItem, ...prev]);
      showToast(`Novo artigo "${formName}" adicionado ao stock! 📦`);
    }

    setShowAddModal(false);
  };

  const handleDeleteItem = (id: string, name: string) => {
    if (confirm(`Tem a certeza que deseja eliminar "${name}" do inventário?`)) {
      setStockItems((prev) => prev.filter((i) => i.id !== id));
      showToast(`Artigo "${name}" removido.`);
    }
  };

  const handleQuickAdjustQty = (id: string, delta: number) => {
    setStockItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const next = Math.max(0, item.currentQuantity + delta);
          return { ...item, currentQuantity: next };
        }
        return item;
      })
    );
  };

  // Register Incoming Delivery (+ Load from truck)
  const handleOpenDeliveryModal = (item?: StockItem) => {
    const target = item || stockItems[0];
    setSelectedItemForDelivery(target);
    setDeliveryQty(target.category === 'feno' || target.category === 'palha' ? 60 : 20);
    setDeliverySupplierNotes('');
    setShowDeliveryModal(true);
  };

  const handleConfirmDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForDelivery || deliveryQty <= 0) return;

    setStockItems((prev) =>
      prev.map((item) => {
        if (item.id === selectedItemForDelivery.id) {
          const newQty = item.currentQuantity + Number(deliveryQty);
          return {
            ...item,
            currentQuantity: newQty,
            lastRestockedDate: 'Hoje',
            notes: deliverySupplierNotes.trim()
              ? `${item.notes ? item.notes + ' • ' : ''}Entrega +${deliveryQty} ${item.unit} (${deliverySupplierNotes.trim()})`
              : item.notes,
          };
        }
        return item;
      })
    );

    showToast(`Entrega registada: +${deliveryQty} ${selectedItemForDelivery.unit} de "${selectedItemForDelivery.name}"! 🚛`);
    setShowDeliveryModal(false);
  };

  // Register Daily Consumption (- 1 day consumption across active horses)
  const handleRegisterDailyConsumption = () => {
    if (
      confirm(
        `Registar o consumo diário de hoje para toda a coudelaria (${activeHorses} cavalos)?\n\nIrá abater as médias diárias de feno, palha e ração do inventário atual.`
      )
    ) {
      setStockItems((prev) =>
        prev.map((item) => {
          if (item.dailyConsumptionAverage > 0) {
            const consumed = item.dailyConsumptionAverage;
            const next = Math.max(0, Math.round((item.currentQuantity - consumed) * 10) / 10);
            return { ...item, currentQuantity: next };
          }
          return item;
        })
      );
      showToast(`Consumo de hoje registado para ${activeHorses} cavalos! 🐴`);
    }
  };

  // Open WhatsApp with pre-formatted supplier order message
  const handleSendWhatsAppOrder = (item: StockItem) => {
    const suggestedOrder = Math.max(
      item.minThreshold * 2,
      Math.ceil(item.dailyConsumptionAverage * 30)
    );
    const text = encodeURIComponent(
      `Olá ${item.supplierName}! Da coudelaria EquiFlow Team (${activeHorses} cavalos) gostaríamos de encomendar com urgência:\n\n📦 Artigo: ${item.name}\n🔢 Quantidade pretendida: ${suggestedOrder} ${item.unit}\n📍 Local de Descarga: ${item.location || 'Celeiro Principal'}\n\nConsegue agendar a entrega para esta semana e confirmar o valor? Muito obrigado!`
    );
    const cleanPhone = item.supplierPhone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
  };

  // ---------------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-5 z-50 bg-[#1c3a2d] text-white px-5 py-3 rounded-2xl shadow-2xl border border-emerald-400/40 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* TOP HEADER: GESTÃO DE STOCK & FORRAGEM */}
      <div className="bg-gradient-to-r from-[#142a20] via-[#1c3a2d] to-[#254d3a] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-emerald-900/40 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#d4af37]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold uppercase tracking-wider text-emerald-300 border border-white/15 shadow-xs">
              <Boxes className="w-4 h-4 text-[#d4af37]" />
              <span>Gestão de Coudelaria • Fardos, Ração & Material</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
              <span>Inventário de Stock & Ponto de Encomenda</span>
            </h2>
            <p className="text-white/85 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Controlo exato de fardos de feno, palha, sacos de ração e material equestre. Calcule o consumo médio diário para os seus <strong>{activeHorses} cavalos</strong> e saiba com antecedência a data ideal para encomendar ao fornecedor.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRegisterDailyConsumption}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all cursor-pointer border border-white/20 shadow-xs"
              title="Abater o consumo médio de hoje de feno, palha e ração de todos os cavalos"
            >
              <TrendingDown className="w-4 h-4 text-amber-300" />
              <span>⚡ Registar Consumo do Dia</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenDeliveryModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#d4af37] hover:bg-[#c29d2f] text-[#1c3a2d] text-xs font-extrabold transition-all cursor-pointer shadow-md"
              title="Registar nova carga de camião ou entrega de fardos/rações"
            >
              <Truck className="w-4 h-4" />
              <span>+ Registar Entrega</span>
            </button>

            <button
              type="button"
              onClick={() => setShowForecastCalculator(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600/40 hover:bg-emerald-600/60 text-white text-xs font-bold transition-all cursor-pointer border border-emerald-400/30"
              title="Calcular previsão de fardos e rações necessários para 30 ou 60 dias"
            >
              <Calculator className="w-4 h-4 text-emerald-300" />
              <span>Calculadora Mensal</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-[#1c3a2d] hover:bg-emerald-50 text-xs font-bold transition-all cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4 text-emerald-800" />
              <span>Novo Artigo</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 HIGHLIGHT METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Cavalos Alimentados */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5dfd3] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#76817a]">
              Cavalos na Coudelaria
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#1c3a2d]/10 text-[#1c3a2d] flex items-center justify-center font-bold">
              🐴
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-extrabold text-2xl text-[#1c3a2d]">
              {activeHorses}
            </span>
            <span className="text-xs text-[#5c645e]">cavalos ativos</span>
          </div>
          <p className="text-[11px] text-[#76817a] mt-1">
            Base para o cálculo do consumo diário
          </p>
        </div>

        {/* Card 2: Fardos de Feno em Armazém */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5dfd3] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#76817a]">
              Fardos de Feno Total
            </span>
            <span className="text-xl">🌾</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-extrabold text-2xl text-[#1c3a2d]">
              {stockItems
                .filter((i) => i.category === 'feno')
                .reduce((a, c) => a + c.currentQuantity, 0)}{' '}
            </span>
            <span className="text-xs text-[#5c645e]">fardos em stock</span>
          </div>
          <p className="text-[11px] text-[#76817a] mt-1">
            Média coudelaria: ~{(activeHorses * 0.45).toFixed(1)} fardos/dia
          </p>
        </div>

        {/* Card 3: Sacos de Ração em Silo */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5dfd3] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#76817a]">
              Ração & Granulado
            </span>
            <span className="text-xl">🥣</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-extrabold text-2xl text-[#1c3a2d]">
              {stockItems
                .filter((i) => i.category === 'racao')
                .reduce((a, c) => a + c.currentQuantity, 0)}{' '}
            </span>
            <span className="text-xs text-[#5c645e]">sacos 20-25kg</span>
          </div>
          <p className="text-[11px] text-[#76817a] mt-1">
            Consumo médio: ~{(activeHorses * 0.2).toFixed(1)} sacos/dia
          </p>
        </div>

        {/* Card 4: Alertas de Encomenda Urgente */}
        <div
          className={`rounded-2xl p-4 sm:p-5 border shadow-xs transition-all ${
            criticalItems.length > 0
              ? 'bg-rose-50/80 border-rose-300 text-rose-950'
              : 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {criticalItems.length > 0 ? '⚠️ Pedir ao Fornecedor' : '✅ Stock Equilibrado'}
            </span>
            <AlertTriangle
              className={`w-5 h-5 ${criticalItems.length > 0 ? 'text-rose-600 animate-pulse' : 'text-emerald-600'}`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display font-extrabold text-2xl">
              {criticalItems.length}
            </span>
            <span className="text-xs font-semibold">artigos em alerta</span>
          </div>
          <p className="text-[11px] mt-1 opacity-80">
            {criticalItems.length > 0
              ? 'Stock abaixo do ponto de encomenda!'
              : 'Todas as reservas cobrem mais de 14 dias'}
          </p>
        </div>
      </div>

      {/* FINANCIAL & EXPENSE ESTIMATE STRIP */}
      <div className="bg-[#ede8dc]/80 rounded-2xl p-3.5 px-5 border border-[#ded8cb] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1e2420]">
        <div className="flex items-center gap-2">
          <span className="text-base">💶</span>
          <span>
            Valor Total de Stock Armazenado:{' '}
            <strong className="text-[#1c3a2d] font-bold">
              {totalStockValue.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-base">📊</span>
          <span>
            Previsão de Gasto Médio Coudelaria ({activeHorses} cavalos):{' '}
            <strong className="text-emerald-800 font-bold">
              ~{estimatedMonthlyExpense.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €/mês
            </strong>
          </span>
        </div>
      </div>

      {/* SMART ALERT: QUANDO TEM DE SE PEDIR (URGENT REORDER LIST) */}
      {criticalItems.length > 0 && (
        <div className="bg-gradient-to-r from-rose-500/15 via-rose-500/10 to-amber-500/10 border-2 border-rose-400 rounded-3xl p-5 sm:p-6 shadow-md text-[#1e2420] animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-rose-300/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg text-rose-950">
                  🚨 Quando tem de pedir: {criticalItems.length} artigo(s) a esgotar em menos de 7 dias!
                </h3>
                <p className="text-xs text-rose-800">
                  Faça a encomenda hoje para garantir que o camião descarrega a tempo no estábulo.
                </p>
              </div>
            </div>
            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-rose-600 text-white shadow-xs shrink-0">
              Ação Imediata Recomendada
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {criticalItems.map((item) => {
              const days = getDaysRemaining(item);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 border border-rose-200 shadow-sm flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200">
                        {CATEGORY_CONFIG[item.category].icon} {CATEGORY_CONFIG[item.category].label}
                      </span>
                      <span className="text-xs font-extrabold text-rose-600 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Acaba em {days} dia{days === 1 ? '' : 's'}!
                      </span>
                    </div>

                    <h4 className="font-display font-bold text-sm text-[#1e2420] mt-2">
                      {item.name}
                    </h4>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs bg-[#f9f7f2] p-2 rounded-xl">
                      <div>
                        <span className="text-[10px] text-[#76817a] block">Stock Restante</span>
                        <strong className="text-rose-700 text-sm">
                          {item.currentQuantity} {item.unit}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#76817a] block">Consumo Médio</span>
                        <span className="font-semibold text-[#1e2420]">
                          {item.dailyConsumptionAverage} {item.unit}/dia
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Supplier & Direct Order Buttons (Site + WhatsApp) */}
                  <div className="pt-2 border-t border-[#f1ede4] space-y-2">
                    <div className="text-[11px] text-[#5c645e] flex items-center justify-between gap-2">
                      <span className="truncate">🏢 {item.supplierName}</span>
                      {item.supplierPhone && (
                        <span className="font-medium text-emerald-800 shrink-0">{item.supplierPhone}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {normalizeOrderUrl(item.supplierUrl) && (
                        <a
                          href={normalizeOrderUrl(item.supplierUrl) || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                          title="Abrir site/loja online para comprar este produto"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#d4af37]" />
                          <span>Comprar no Site</span>
                        </a>
                      )}
                      {item.supplierPhone && (
                        <button
                          type="button"
                          onClick={() => handleSendWhatsAppOrder(item)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                          title="Enviar mensagem WhatsApp pré-escrita de encomenda com quantidades calculadas"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Pedir p/ WhatsApp</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenDeliveryModal(item)}
                        className="py-2 px-2.5 rounded-xl bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] font-bold text-xs transition-all cursor-pointer"
                        title="Registar descarga de nova carga já recebida"
                      >
                        + Carga
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FILTER BAR & SEARCH */}
      <div className="bg-white rounded-2xl p-4 border border-[#e5dfd3] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#76817a]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar feno, ração, maravalha, fornecedor, celeiro..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] focus:outline-none focus:border-[#1c3a2d] text-[#1e2420]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#76817a] hover:text-[#1e2420]"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Toggle for Low Stock */}
          <button
            type="button"
            onClick={() => setOnlyLowStock(!onlyLowStock)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
              onlyLowStock
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-[#f9f7f2] text-[#5c645e] border-[#e5dfd3] hover:text-[#1e2420]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Apenas Stock Baixo ({criticalItems.length + warningItems.length})</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar text-xs">
          <button
            type="button"
            onClick={() => setSelectedCategory('todas')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCategory === 'todas'
                ? 'bg-[#1c3a2d] text-white shadow-2xs'
                : 'bg-[#f9f7f2] text-[#5c645e] hover:text-[#1e2420] border border-[#e5dfd3]'
            }`}
          >
            Todos ({stockItems.length})
          </button>

          {(Object.keys(CATEGORY_CONFIG) as StockCategory[]).map((cat) => {
            const count = stockItems.filter((i) => i.category === cat).length;
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#1c3a2d] text-white shadow-2xs'
                    : 'bg-[#f9f7f2] text-[#5c645e] hover:text-[#1e2420] border border-[#e5dfd3]'
                }`}
              >
                <span>{CATEGORY_CONFIG[cat].icon}</span>
                <span>{CATEGORY_CONFIG[cat].label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20' : 'bg-[#e5dfd3]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STOCK INVENTORY GRID */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#e5dfd3] p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#f9f7f2] text-[#76817a] flex items-center justify-center mx-auto text-2xl">
            📦
          </div>
          <h3 className="font-display font-bold text-lg text-[#1e2420]">
            Nenhum artigo encontrado
          </h3>
          <p className="text-xs text-[#5c645e] max-w-sm mx-auto">
            Não foram encontrados produtos com os filtros selecionados.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('todas');
              setSearchQuery('');
              setOnlyLowStock(false);
            }}
            className="text-xs font-bold text-[#1c3a2d] hover:underline"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const days = getDaysRemaining(item);
            const status = getStockStatus(item);
            const maxCapacity = Math.max(item.minThreshold * 2.5, item.currentQuantity * 1.2, 50);
            const fillPct = Math.min(100, Math.round((item.currentQuantity / maxCapacity) * 100));

            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl p-5 border border-[#e5dfd3] shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden"
              >
                {/* Status Indicator Stripe */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 ${
                    status === 'critico'
                      ? 'bg-rose-500'
                      : status === 'atencao'
                      ? 'bg-amber-400'
                      : 'bg-emerald-500'
                  }`}
                />

                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${CATEGORY_CONFIG[item.category].badgeColor}`}
                    >
                      {CATEGORY_CONFIG[item.category].icon} {CATEGORY_CONFIG[item.category].label}
                    </span>

                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        status === 'critico'
                          ? 'bg-rose-100 text-rose-800'
                          : status === 'atencao'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {status === 'critico' ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          <span>Esgota em {days}d</span>
                        </>
                      ) : status === 'atencao' ? (
                        <>
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>{days} dias</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{days > 365 ? 'Estável' : `${days} dias`}</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Title & Location */}
                  <h3 className="font-display font-bold text-base text-[#142a20] mt-2.5 leading-snug">
                    {item.name}
                  </h3>

                  {item.location && (
                    <div className="text-[11px] text-[#76817a] flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#b98b48]" />
                      <span>{item.location}</span>
                    </div>
                  )}

                  {/* Stock Quantity & Progress Bar */}
                  <div className="mt-4 p-3.5 bg-[#fdfcf9] rounded-2xl border border-[#f1ede4] space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#76817a] font-medium">Quantidade Atual:</span>
                      <div>
                        <strong
                          className={`font-display text-xl font-extrabold ${
                            status === 'critico' ? 'text-rose-600' : 'text-[#1c3a2d]'
                          }`}
                        >
                          {item.currentQuantity}
                        </strong>
                        <span className="text-xs text-[#5c645e] ml-1 font-semibold">
                          {item.unit}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-[#e5dfd3] h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          status === 'critico'
                            ? 'bg-rose-500'
                            : status === 'atencao'
                            ? 'bg-amber-400'
                            : 'bg-emerald-600'
                        }`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#76817a]">
                      <span>Mínimo Alerta: {item.minThreshold} {item.unit}</span>
                      <span>Média: {item.dailyConsumptionAverage} {item.unit}/dia</span>
                    </div>
                  </div>

                  {/* Pricing and Value */}
                  <div className="mt-3 flex items-center justify-between text-xs text-[#5c645e] px-1">
                    <span>
                      Custo Unitário: <strong>{item.costPerUnit.toFixed(2)} €</strong>/{item.unit}
                    </span>
                    <span>
                      Valor Total: <strong>{(item.currentQuantity * item.costPerUnit).toFixed(2)} €</strong>
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-[11px] text-[#76817a] mt-2.5 line-clamp-2 italic px-1">
                      "{item.notes}"
                    </p>
                  )}
                </div>

                {/* Footer Controls & Supplier Action */}
                <div className="pt-3 border-t border-[#f1ede4] space-y-3">
                  {/* Plus / Minus Quick Buttons */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] font-bold text-sm flex items-center justify-center transition-colors cursor-pointer"
                        title="Subtrair 1 unidade (consumo)"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustQty(item.id, 1)}
                        className="w-7 h-7 rounded-lg bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] font-bold text-sm flex items-center justify-center transition-colors cursor-pointer"
                        title="Adicionar 1 unidade"
                      >
                        +1
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenDeliveryModal(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1c3a2d] text-white hover:bg-[#142a20] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                        title="Registar nova entrega deste artigo"
                      >
                        <Truck className="w-3 h-3 text-[#d4af37]" />
                        <span>+ Carga</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 text-[#76817a] hover:text-[#1c3a2d] hover:bg-[#f1ede4] rounded-lg transition-colors cursor-pointer"
                        title="Editar artigo"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id, item.name)}
                        className="p-1.5 text-[#76817a] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar artigo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Supplier Direct Order Actions (Site + WhatsApp / Ligar) */}
                  <div className="bg-[#f9f7f2] p-2.5 rounded-xl border border-[#f1ede4] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-[#76817a] uppercase font-bold block">Fornecedor</span>
                        <p className="text-xs font-semibold text-[#1e2420] truncate">{item.supplierName}</p>
                      </div>
                      {item.supplierPhone && (
                        <a
                          href={`tel:${item.supplierPhone.replace(/\s+/g, '')}`}
                          className="p-1.5 rounded-lg bg-white border border-[#e5dfd3] text-[#1c3a2d] hover:bg-[#ede8dc] transition-colors shrink-0"
                          title={`Ligar para ${item.supplierPhone}`}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {normalizeOrderUrl(item.supplierUrl) && (
                        <a
                          href={normalizeOrderUrl(item.supplierUrl) || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                          title="Abrir o site onde compras este produto"
                        >
                          <ExternalLink className="w-3 h-3 text-[#d4af37]" />
                          <span>Comprar no Site</span>
                        </a>
                      )}
                      {item.supplierPhone && (
                        <button
                          type="button"
                          onClick={() => handleSendWhatsAppOrder(item)}
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-all cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                          title="Enviar pedido automático via WhatsApp"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </button>
                      )}
                      {!normalizeOrderUrl(item.supplierUrl) && !item.supplierPhone && (
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(item)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-dashed border-[#c7bfb0] text-[#5c645e] hover:text-[#1c3a2d] hover:border-[#1c3a2d] text-[11px] font-semibold cursor-pointer"
                        >
                          + Associar nº ou site de compra
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: REGISTO DE ENTREGA (+ CARGA DO CAMIÃO) */}
      {/* ======================================================== */}
      {showDeliveryModal && selectedItemForDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-2xl max-w-md w-full p-6 text-[#1e2420] animate-fade-in relative">
            <button
              type="button"
              onClick={() => setShowDeliveryModal(false)}
              className="absolute top-5 right-5 text-[#76817a] hover:text-[#1e2420] p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#1c3a2d] text-[#d4af37] flex items-center justify-center shadow-md shrink-0">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#142a20]">
                  Registar Nova Entrega
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Adicionar carga entregue pelo fornecedor ao armazém.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmDelivery} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#1e2420] block mb-1">
                  Artigo a Receber:
                </label>
                <select
                  value={selectedItemForDelivery.id}
                  onChange={(e) => {
                    const found = stockItems.find((i) => i.id === e.target.value);
                    if (found) setSelectedItemForDelivery(found);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] font-semibold text-[#1e2420]"
                >
                  {stockItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {CATEGORY_CONFIG[item.category].icon} {item.name} (Atual: {item.currentQuantity} {item.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1e2420] block mb-1">
                  Quantidade Descarregada ({selectedItemForDelivery.unit}):
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={deliveryQty}
                  onChange={(e) => setDeliveryQty(Number(e.target.value))}
                  className="w-full px-3 py-2 text-base font-bold text-[#1c3a2d] rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  required
                />
                <span className="text-[11px] text-[#76817a] mt-1 block">
                  Novo total após descarga:{' '}
                  <strong className="text-emerald-700">
                    {selectedItemForDelivery.currentQuantity + Number(deliveryQty)}{' '}
                    {selectedItemForDelivery.unit}
                  </strong>
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1e2420] block mb-1">
                  Notas da Guia / Fatura (Opcional):
                </label>
                <input
                  type="text"
                  value={deliverySupplierNotes}
                  onChange={(e) => setDeliverySupplierNotes(e.target.value)}
                  placeholder="Ex: Guia nº 4021 • Lote de corte de Outubro"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Fornecedor: <strong>{selectedItemForDelivery.supplierName}</strong> ({selectedItemForDelivery.supplierPhone})
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeliveryModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#5c645e] hover:bg-stone-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1c3a2d] to-[#274839] hover:from-[#142a20] hover:to-[#1e3b2e] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Confirmar Entrada</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: CALCULADORA DE PREVISÃO DE ENCOMENDA MENSAL */}
      {/* ======================================================== */}
      {showForecastCalculator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full p-6 sm:p-7 text-[#1e2420] animate-fade-in relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowForecastCalculator(false)}
              className="absolute top-5 right-5 text-[#76817a] hover:text-[#1e2420] p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#9a5b32] to-[#c5a880] text-white flex items-center justify-center shadow-md shrink-0">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#142a20]">
                  Calculadora Equestre de Forragem & Ração
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Previsão exata de quanto tem de pedir para {activeHorses} cavalos.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 bg-[#fdfcf9] p-3.5 rounded-2xl border border-[#e5dfd3]">
                <div>
                  <label className="text-[11px] font-bold text-[#1e2420] block mb-1">
                    Cavalos Ativos:
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={activeHorses}
                    disabled
                    className="w-full px-3 py-1.5 text-xs font-bold bg-[#ede8dc] rounded-xl text-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#1e2420] block mb-1">
                    Dias de Previsão:
                  </label>
                  <select
                    value={calcDays}
                    onChange={(e) => setCalcDays(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-xl border border-[#e5dfd3] bg-white text-[#1e2420]"
                  >
                    <option value={15}>15 dias (2 semanas)</option>
                    <option value={30}>30 dias (1 mês completo)</option>
                    <option value={60}>60 dias (2 meses)</option>
                    <option value={90}>90 dias (Trimestre)</option>
                  </select>
                </div>
              </div>

              {/* Rations Parameters */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#5c645e]">🌾 Feno por Cavalo/Dia (kg):</span>
                  <input
                    type="number"
                    min="4"
                    max="18"
                    step="0.5"
                    value={calcHayKgPerHorse}
                    onChange={(e) => setCalcHayKgPerHorse(Number(e.target.value))}
                    className="w-20 px-2 py-1 text-center font-bold rounded-lg border border-[#e5dfd3]"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#5c645e]">🥣 Ração por Cavalo/Dia (kg):</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    value={calcFeedKgPerHorse}
                    onChange={(e) => setCalcFeedKgPerHorse(Number(e.target.value))}
                    className="w-20 px-2 py-1 text-center font-bold rounded-lg border border-[#e5dfd3]"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#5c645e]">🛏️ Fardos de Palha por Semana/Cavalo:</span>
                  <input
                    type="number"
                    min="0.5"
                    max="4"
                    step="0.5"
                    value={calcBeddingBalesPerWeek}
                    onChange={(e) => setCalcBeddingBalesPerWeek(Number(e.target.value))}
                    className="w-20 px-2 py-1 text-center font-bold rounded-lg border border-[#e5dfd3]"
                  />
                </div>
              </div>

              {/* RESULTS PREDICTION BOX */}
              {(() => {
                const totalHayKg = activeHorses * calcHayKgPerHorse * calcDays;
                const totalHayBales = Math.ceil(totalHayKg / 20); // 20kg por fardo
                const totalFeedKg = activeHorses * calcFeedKgPerHorse * calcDays;
                const totalFeedBags = Math.ceil(totalFeedKg / 25); // 25kg por saco
                const totalStrawBales = Math.ceil(
                  (activeHorses * calcBeddingBalesPerWeek * calcDays) / 7
                );

                const estHayCost = totalHayBales * 5.5;
                const estFeedCost = totalFeedBags * 19.5;
                const estStrawCost = totalStrawBales * 3.8;
                const totalCost = estHayCost + estFeedCost + estStrawCost;

                return (
                  <div className="bg-gradient-to-br from-[#1c3a2d] to-[#142a20] rounded-2xl p-5 text-white space-y-3 shadow-lg">
                    <div className="flex items-center justify-between border-b border-white/15 pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#d4af37]">
                        📦 Encomenda Recomendada ({calcDays} Dias)
                      </span>
                      <span className="text-xs text-white/80">{activeHorses} Cavalos</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center pt-1">
                      <div className="bg-white/10 rounded-xl p-2.5">
                        <span className="text-lg">🌾</span>
                        <strong className="block text-xl font-extrabold text-[#f5e1a4]">
                          {totalHayBales}
                        </strong>
                        <span className="text-[10px] text-white/80">Fardos Feno (20kg)</span>
                      </div>

                      <div className="bg-white/10 rounded-xl p-2.5">
                        <span className="text-lg">🥣</span>
                        <strong className="block text-xl font-extrabold text-emerald-300">
                          {totalFeedBags}
                        </strong>
                        <span className="text-[10px] text-white/80">Sacos Ração (25kg)</span>
                      </div>

                      <div className="bg-white/10 rounded-xl p-2.5">
                        <span className="text-lg">🛏️</span>
                        <strong className="block text-xl font-extrabold text-amber-300">
                          {totalStrawBales}
                        </strong>
                        <span className="text-[10px] text-white/80">Fardos Palha</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs">
                      <span className="text-white/80">Custo Total Estimado de Forragem:</span>
                      <strong className="text-base text-[#d4af37]">
                        ~ {totalCost.toLocaleString('pt-PT', { minimumFractionDigits: 2 })} €
                      </strong>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowForecastCalculator(false)}
                  className="w-full py-2.5 rounded-xl bg-[#1c3a2d] text-white font-bold text-xs hover:bg-[#142a20] transition-colors cursor-pointer"
                >
                  Concluído
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: ADICIONAR / EDITAR ARTIGO DE STOCK */}
      {/* ======================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-2xl max-w-lg w-full p-6 sm:p-7 text-[#1e2420] animate-fade-in relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="absolute top-5 right-5 text-[#76817a] hover:text-[#1e2420] p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-[#1c3a2d] text-white flex items-center justify-center shadow-md shrink-0">
                <Boxes className="w-6 h-6 text-[#d4af37]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#142a20]">
                  {editingItem ? 'Editar Artigo de Stock' : 'Adicionar Novo Artigo de Stock'}
                </h3>
                <p className="text-xs text-[#5c645e]">
                  Preencha os detalhes de consumo, limites e fornecedor.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#1e2420] block mb-1">
                  Nome do Artigo / Produto:
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Feno de Azevém Extra 20kg"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] font-semibold text-[#1e2420]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1e2420] block mb-1">
                    Categoria:
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as StockCategory)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] font-semibold"
                  >
                    <option value="feno">🌾 Feno & Forragem</option>
                    <option value="palha">🛏️ Palha & Cama</option>
                    <option value="racao">🥣 Ração & Cereais</option>
                    <option value="suplementos">🧪 Suplementos</option>
                    <option value="material">🧰 Material Equestre</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#1e2420] block mb-1">
                    Unidade de Medida:
                  </label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value as StockItem['unit'])}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9] font-semibold"
                  >
                    <option value="fardos">Fardos</option>
                    <option value="sacos">Sacos</option>
                    <option value="kg">Quilogramas (kg)</option>
                    <option value="unidades">Unidades</option>
                    <option value="baldes">Baldes</option>
                    <option value="litros">Litros</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#fdfcf9] p-3.5 rounded-2xl border border-[#e5dfd3]">
                <div>
                  <label className="text-[11px] font-bold text-[#1e2420] block mb-1">
                    Qtd. Atual:
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-[#e5dfd3] bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-rose-700 block mb-1">
                    Limite Mínimo:
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formMinThreshold}
                    onChange={(e) => setFormMinThreshold(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-[#e5dfd3] bg-white text-rose-700"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#1e2420] block mb-1">
                    Consumo Médio/Dia:
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formDailyAvg}
                    onChange={(e) => setFormDailyAvg(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-[#e5dfd3] bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1e2420] block mb-1">
                    Custo por Unidade (€):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.05"
                    value={formCostPerUnit}
                    onChange={(e) => setFormCostPerUnit(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#1e2420] block mb-1">
                    Localização no Estábulo:
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Ex: Celeiro Ala Norte"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1e2420] block mb-1">
                    Nome do Fornecedor / Loja:
                  </label>
                  <input
                    type="text"
                    value={formSupplierName}
                    onChange={(e) => setFormSupplierName(e.target.value)}
                    placeholder="Ex: Forragens do Ribatejo ou Decathlon"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#1e2420] block mb-1">
                    Telemóvel / WhatsApp (Opcional):
                  </label>
                  <input
                    type="tel"
                    value={formSupplierPhone}
                    onChange={(e) => setFormSupplierPhone(e.target.value)}
                    placeholder="Ex: +351 912 345 678"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1e2420] block mb-1">
                  🔗 Site / Link onde Comprar (Opcional):
                </label>
                <input
                  type="text"
                  value={formSupplierUrl}
                  onChange={(e) => setFormSupplierUrl(e.target.value)}
                  placeholder="Ex: https://lojaequestre.pt/produto-racao"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                />
                <p className="text-[10px] text-[#5c645e] mt-1">
                  Podes associar o número de telemóvel, o link do site onde compras, ou ambos para fazeres o pedido em 1 clique!
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1e2420] block mb-1">
                  Notas & Instruções (Opcional):
                </label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Instruções de armazenagem, lote, dosagens..."
                  rows={2}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e5dfd3] bg-[#fdfcf9]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#5c645e] hover:bg-stone-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{editingItem ? 'Guardar Alterações' : 'Adicionar ao Stock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
