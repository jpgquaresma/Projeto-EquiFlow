import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Share2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Users,
  Shield,
  Activity,
  Award,
  Copy,
  CheckSquare,
  Phone,
  Mail,
  X,
  Send,
  RefreshCw,
  Edit3,
  Trash2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Crown,
  Play,
  Film,
  Lock,
  Boxes,
  Bell,
  CreditCard,
  Printer,
  MessageCircle,
} from 'lucide-react';
import { EquiFlowStockManagementView } from './EquiFlowStockManagementView';
import {
  printHorseDossier,
  shareHorseDossier,
  openHorseWhatsAppShare,
} from '../utils/horseDossierExport';
import type {
  Horse,
  CompetitionResult,
  VaccineRecord,
  MedicalRecord,
  FarrierRecord,
  DailyLogEntry,
  TeamMember,
  CompetitionHubEvent,
  ActivityType,
  UserSession,
  ChecklistItem,
  TeamNotification,
  StockItem,
} from '../types/equiflow';

interface EquiFlowTeamViewProps {
  userSession: UserSession;
  horses: Horse[];
  dailyLogs: DailyLogEntry[];
  teamMembers: TeamMember[];
  competitionEvents: CompetitionHubEvent[];
  teamNotifications?: TeamNotification[];
  stockItems?: StockItem[];
  onChangeStockItems?: (items: StockItem[]) => void;
  onAddHorse: (horse: Horse) => void;
  onUpdateHorse?: (horse: Horse) => void;
  onAddDailyLog: (log: DailyLogEntry) => void;
  onUpdateDailyLog?: (log: DailyLogEntry) => void;
  onDeleteDailyLog?: (logId: string) => void;
  onAddTeamMember: (member: TeamMember) => void;
  onCreateCompetitionEvent: (event: CompetitionHubEvent) => void;
  onUpdateChecklist: (eventId: string, checklist: ChecklistItem[]) => void;
  onAddNotification?: (notif: TeamNotification) => void;
  onMarkNotificationRead?: (id: string) => void;
  currentSubTab?: TeamSubTab;
  onSelectSubTab?: (subTab: TeamSubTab) => void;
  onSubscribeVip?: (phone: string) => void;
  teamCode?: string;
  teamOwnerName?: string;
  onRotateTeamCode?: () => Promise<void> | void;
  onJoinTeamWithCode?: (code: string) => Promise<{ ok: boolean; ownerName?: string; error?: string }>;
}

export type TeamSubTab = 'weekly' | 'horses' | 'daily' | 'stock' | 'competitions' | 'team' | 'calendar';

export const EquiFlowTeamView: React.FC<EquiFlowTeamViewProps> = ({
  userSession,
  horses,
  dailyLogs,
  teamMembers,
  competitionEvents,
  teamNotifications = [],
  stockItems,
  onChangeStockItems,
  onAddHorse,
  onUpdateHorse,
  onAddDailyLog,
  onUpdateDailyLog,
  onDeleteDailyLog,
  onAddTeamMember,
  onCreateCompetitionEvent,
  onUpdateChecklist,
  onAddNotification: _onAddNotification,
  onMarkNotificationRead,
  currentSubTab,
  onSelectSubTab,
  onSubscribeVip,
  teamCode: externalTeamCode,
  teamOwnerName,
  onRotateTeamCode,
  onJoinTeamWithCode,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<TeamSubTab>('weekly');
  const activeSubTab = currentSubTab !== undefined ? currentSubTab : internalSubTab;
  const setActiveSubTab = (tab: TeamSubTab) => {
    setInternalSubTab(tab);
    if (onSelectSubTab) onSelectSubTab(tab);
  };
  const [selectedHorseForModal, setSelectedHorseForModal] = useState<Horse | null>(null);
  const activeModalHorse = selectedHorseForModal
    ? horses.find((h) => h.id === selectedHorseForModal.id) || selectedHorseForModal
    : null;
  const [showAddHorseCompForm, setShowAddHorseCompForm] = useState(false);
  const [hcEventName, setHcEventName] = useState('');
  const [hcDate, setHcDate] = useState(new Date().toISOString().split('T')[0]);
  const [hcLocation, setHcLocation] = useState('');
  const [hcCategory, setHcCategory] = useState('');
  const [hcRiderName, setHcRiderName] = useState('');
  const [hcFaults, setHcFaults] = useState<number>(0);
  const [hcTime, setHcTime] = useState('');
  const [hcRanking, setHcRanking] = useState('');
  const [hcNotes, setHcNotes] = useState('');
  const [dossierShareNotice, setDossierShareNotice] = useState<string | null>(null);

  const triggerShareHorse = async (horse: Horse) => {
    const res = await shareHorseDossier(horse);
    if (res.ok) {
      setDossierShareNotice(
        res.method === 'clipboard'
          ? `Ficha completa de ${horse.name} copiada! Cola no WhatsApp, email ou onde quiseres.`
          : `Ficha completa de ${horse.name} pronta a partilhar!`
      );
      setTimeout(() => setDossierShareNotice(null), 3500);
    }
  };

  const handleAddHorseCompetition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalHorse || !hcEventName.trim() || !hcCategory.trim()) return;
    const newResult: CompetitionResult = {
      id: `comp-res-${Date.now()}`,
      eventName: hcEventName.trim(),
      date: hcDate || new Date().toISOString().split('T')[0],
      location: hcLocation.trim() || undefined,
      classCategory: hcCategory.trim(),
      riderName: hcRiderName.trim() || activeModalHorse.riderName || userSession.name,
      faults: Number.isFinite(Number(hcFaults)) ? Math.max(0, Number(hcFaults)) : 0,
      time: hcTime.trim() || undefined,
      ranking: hcRanking.trim() || undefined,
      notes: hcNotes.trim() || undefined,
    };
    const updatedHorse: Horse = {
      ...activeModalHorse,
      competitionHistory: [newResult, ...(activeModalHorse.competitionHistory || [])],
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
    setHcEventName('');
    setHcLocation('');
    setHcCategory('');
    setHcFaults(0);
    setHcTime('');
    setHcRanking('');
    setHcNotes('');
    setShowAddHorseCompForm(false);
    setDossierShareNotice(`Concurso "${newResult.eventName}" guardado na ficha de ${activeModalHorse.name}!`);
    setTimeout(() => setDossierShareNotice(null), 3000);
  };

  const handleRemoveHorseCompetition = (compId: string) => {
    if (!activeModalHorse) return;
    const updatedHorse: Horse = {
      ...activeModalHorse,
      competitionHistory: (activeModalHorse.competitionHistory || []).filter((c) => c.id !== compId),
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
  };

  // Editable Vet, Farrier, Vaccines, Treatments & Shoeings inside Horse Dossier
  const [editingVet, setEditingVet] = useState(false);
  const [vetNameInput, setVetNameInput] = useState('');
  const [vetPhoneInput, setVetPhoneInput] = useState('');

  const [editingFarrier, setEditingFarrier] = useState(false);
  const [farrierNameInput, setFarrierNameInput] = useState('');
  const [farrierPhoneInput, setFarrierPhoneInput] = useState('');

  const [showAddVaccineForm, setShowAddVaccineForm] = useState(false);
  const [vacName, setVacName] = useState('');
  const [vacDate, setVacDate] = useState(new Date().toISOString().split('T')[0]);
  const [vacNextDate, setVacNextDate] = useState('');
  const [vacVet, setVacVet] = useState('');
  const [vacStatus, setVacStatus] = useState<VaccineRecord['status']>('Válida');

  const [showAddMedicalForm, setShowAddMedicalForm] = useState(false);
  const [medDate, setMedDate] = useState(new Date().toISOString().split('T')[0]);
  const [medType, setMedType] = useState<MedicalRecord['type']>('Consulta');
  const [medVet, setMedVet] = useState('');
  const [medDiagnosis, setMedDiagnosis] = useState('');
  const [medTreatment, setMedTreatment] = useState('');
  const [medMedication, setMedMedication] = useState('');

  const [showAddFarrierForm, setShowAddFarrierForm] = useState(false);
  const [farDate, setFarDate] = useState(new Date().toISOString().split('T')[0]);
  const [farNextDate, setFarNextDate] = useState('');
  const [farNameRec, setFarNameRec] = useState('');
  const [farShoeingType, setFarShoeingType] = useState('');
  const [farHoofCondition, setFarHoofCondition] = useState('');
  const [farNotes, setFarNotes] = useState('');

  const flashDossierNotice = (msg: string) => {
    setDossierShareNotice(msg);
    setTimeout(() => setDossierShareNotice(null), 3200);
  };

  const handleSaveVetContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalHorse) return;
    const updatedHorse: Horse = {
      ...activeModalHorse,
      vetName: vetNameInput.trim() || activeModalHorse.vetName,
      vetPhone: vetPhoneInput.trim(),
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
    setEditingVet(false);
    flashDossierNotice('Veterinário habitual atualizado e guardado na cloud!');
  };

  const handleSaveFarrierContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalHorse) return;
    const updatedHorse: Horse = {
      ...activeModalHorse,
      farrierName: farrierNameInput.trim() || activeModalHorse.farrierName,
      farrierPhone: farrierPhoneInput.trim(),
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
    setEditingFarrier(false);
    flashDossierNotice('Ferrador habitual atualizado e guardado na cloud!');
  };

  const handleAddVaccine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalHorse || !vacName.trim()) return;
    const newVac: VaccineRecord = {
      id: `vac-${Date.now()}`,
      name: vacName.trim(),
      dateAdministered: vacDate || new Date().toISOString().split('T')[0],
      nextDueDate: vacNextDate || 'A definir',
      veterinarian: vacVet.trim() || activeModalHorse.vetName || 'Veterinário',
      status: vacStatus,
    };
    const updatedHorse: Horse = {
      ...activeModalHorse,
      vaccines: [newVac, ...(activeModalHorse.vaccines || [])],
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
    setVacName('');
    setVacNextDate('');
    setShowAddVaccineForm(false);
    flashDossierNotice(`Vacina "${newVac.name}" registada na ficha de ${activeModalHorse.name}!`);
  };

  const handleRemoveVaccine = (vacId: string) => {
    if (!activeModalHorse) return;
    const updatedHorse: Horse = {
      ...activeModalHorse,
      vaccines: (activeModalHorse.vaccines || []).filter((v) => v.id !== vacId),
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
  };

  const handleAddMedicalRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalHorse || !medDiagnosis.trim() || !medTreatment.trim()) return;
    const newMed: MedicalRecord = {
      id: `med-${Date.now()}`,
      date: medDate || new Date().toISOString().split('T')[0],
      type: medType,
      veterinarian: medVet.trim() || activeModalHorse.vetName || 'Veterinário',
      diagnosis: medDiagnosis.trim(),
      treatment: medTreatment.trim(),
      currentMedication: medMedication.trim() || undefined,
    };
    const updatedHorse: Horse = {
      ...activeModalHorse,
      medicalHistory: [newMed, ...(activeModalHorse.medicalHistory || [])],
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
    setMedDiagnosis('');
    setMedTreatment('');
    setMedMedication('');
    setShowAddMedicalForm(false);
    flashDossierNotice(`Tratamento (${newMed.type}) guardado na ficha de ${activeModalHorse.name}!`);
  };

  const handleRemoveMedicalRecord = (medId: string) => {
    if (!activeModalHorse) return;
    const updatedHorse: Horse = {
      ...activeModalHorse,
      medicalHistory: (activeModalHorse.medicalHistory || []).filter((m) => m.id !== medId),
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
  };

  const handleAddFarrierRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalHorse || !farShoeingType.trim()) return;
    const newFar: FarrierRecord = {
      id: `far-${Date.now()}`,
      date: farDate || new Date().toISOString().split('T')[0],
      nextDate: farNextDate || 'Daqui a 6 semanas',
      farrierName: farNameRec.trim() || activeModalHorse.farrierName || 'Ferrador',
      shoeingType: farShoeingType.trim(),
      hoofCondition: farHoofCondition.trim() || 'Boa',
      notes: farNotes.trim() || undefined,
    };
    const updatedHorse: Horse = {
      ...activeModalHorse,
      farrierHistory: [newFar, ...(activeModalHorse.farrierHistory || [])],
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
    setFarShoeingType('');
    setFarHoofCondition('');
    setFarNotes('');
    setFarNextDate('');
    setShowAddFarrierForm(false);
    flashDossierNotice(`Registo de ferragem guardado na ficha de ${activeModalHorse.name}!`);
  };

  const handleRemoveFarrierRecord = (farId: string) => {
    if (!activeModalHorse) return;
    const updatedHorse: Horse = {
      ...activeModalHorse,
      farrierHistory: (activeModalHorse.farrierHistory || []).filter((f) => f.id !== farId),
    };
    onUpdateHorse?.(updatedHorse);
    setSelectedHorseForModal(updatedHorse);
  };
  const [showNewHorseModal, setShowNewHorseModal] = useState(false);
  const [newHorsePhoto, setNewHorsePhoto] = useState('');
  const [newHorseOwner, setNewHorseOwner] = useState('');
  const [newHorseRider, setNewHorseRider] = useState('');
  const [newHorseGroom, setNewHorseGroom] = useState('');
  const [editingHorse, setEditingHorse] = useState<Horse | null>(null);
  const [editHorsePhoto, setEditHorsePhoto] = useState('');
  const [editHorseOwner, setEditHorseOwner] = useState('');
  const [editHorseRider, setEditHorseRider] = useState('');
  const [editHorseGroom, setEditHorseGroom] = useState('');

  const openNewHorseModal = () => {
    setNewHorsePhoto('');
    setNewHorseOwner('');
    setNewHorseRider('');
    setNewHorseGroom('');
    setShowNewHorseModal(true);
  };

  const openEditHorseModal = (horse: Horse) => {
    setEditingHorse(horse);
    setEditHorsePhoto(horse.photo || '');
    setEditHorseOwner(horse.ownerName === 'A atribuir' ? '' : horse.ownerName || '');
    setEditHorseRider(horse.riderName === 'A atribuir' ? '' : horse.riderName || '');
    setEditHorseGroom(horse.groomName === 'A atribuir' ? '' : horse.groomName || '');
  };

  const teamPeopleSuggestions = Array.from(
    new Set(
      [
        userSession.name,
        ...teamMembers.map((m) => m.name),
        ...horses.map((h) => h.riderName),
        ...horses.map((h) => h.groomName),
        ...horses.map((h) => h.ownerName),
      ]
        .map((n) => (n || '').trim())
        .filter((n) => n.length > 0 && n !== 'A atribuir')
    )
  );

  const handleHorsePhotoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    onDone: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onDone(canvas.toDataURL('image/jpeg', 0.8));
        } else if (typeof reader.result === 'string') {
          onDone(reader.result);
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };
  const [showNewLogModal, setShowNewLogModal] = useState(false);
  const [showNewMemberModal, setShowNewMemberModal] = useState(false);
  const [showNewCompetitionModal, setShowNewCompetitionModal] = useState(false);
  const [newCompSelectedHorseIds, setNewCompSelectedHorseIds] = useState<string[]>([]);
  const [newCompCustomHorses, setNewCompCustomHorses] = useState<string[]>([]);
  const [newCompCustomHorseInput, setNewCompCustomHorseInput] = useState('');
  const [newCompClassesInput, setNewCompClassesInput] = useState('1.20m, 1.30m');
  const [newCompPackItems, setNewCompPackItems] = useState<
    Array<{ item: string; category: ChecklistItem['category'] }>
  >([
    { item: 'Passaportes FEI e vacinas atualizadas', category: 'Documentos' },
    { item: 'Selas, cabeçadas e proteções de concurso', category: 'Selas & Arreios' },
    { item: 'Fardos de feno, ração e eletrólitos', category: 'Alimentação' },
  ]);
  const [newCompPackInput, setNewCompPackInput] = useState('');
  const [newCompPackCategory, setNewCompPackCategory] = useState<ChecklistItem['category']>('Selas & Arreios');

  const openNewCompetitionModal = () => {
    setNewCompSelectedHorseIds(horses.map((h) => h.id));
    setNewCompCustomHorses([]);
    setNewCompCustomHorseInput('');
    setNewCompClassesInput('1.20m, 1.30m');
    setNewCompPackItems([
      { item: 'Passaportes FEI e vacinas atualizadas', category: 'Documentos' },
      { item: 'Selas, cabeçadas e proteções de concurso', category: 'Selas & Arreios' },
      { item: 'Fardos de feno, ração e eletrólitos', category: 'Alimentação' },
    ]);
    setNewCompPackInput('');
    setNewCompPackCategory('Selas & Arreios');
    setShowNewCompetitionModal(true);
  };
  const [activeHorseDossierTab, setActiveHorseDossierTab] = useState<
    'identificacao' | 'saude' | 'ferrador' | 'alimentacao' | 'treino' | 'documentos'
  >('identificacao');

  // Collaborative editing state for Daily Logs / Work
  const [editingLog, setEditingLog] = useState<DailyLogEntry | null>(null);

  // New Checklist Item Modal state for Competition Hub
  const [activeChecklistModalEventId, setActiveChecklistModalEventId] = useState<string | null>(null);
  const [competitionChecklistFilter, setCompetitionChecklistFilter] = useState<Record<string, 'todos' | 'pendente' | 'preparado' | 'local'>>({});

  // Weekly Planner state
  const [weeklyHorseFilter, setWeeklyHorseFilter] = useState<string>('todos');
  const [weekOffset, setWeekOffset] = useState<number>(0); // 0 = current week, -1 = previous, +1 = next
  const [quickDateForModal, setQuickDateForModal] = useState<string>('');

  // Groom Notification Engine State
  const [notifyGroomAuto, setNotifyGroomAuto] = useState(true);
  const [simulatedPushNotification, setSimulatedPushNotification] = useState<{
    title: string;
    body: string;
    time: string;
  } | null>(null);

  // Filters for daily log timeline
  const [dailyFilterHorse, setDailyFilterHorse] = useState<string>('todos');
  const [dailyFilterActivity, setDailyFilterActivity] = useState<string>('todos');

  // VIP Subscription state (Cavaleiro paga mensalidade, tratador entra grátis com código)
  const [showVipModal, setShowVipModal] = useState(false);
  const [showJoinWithCodeModal, setShowJoinWithCodeModal] = useState(false);
  const isVipInitial =
    userSession.role === 'admin' ||
    userSession.isVip === true ||
    userSession.vipSubscription?.active === true ||
    (userSession.role === 'tratador' && Boolean(userSession.teamCodeJoined));
  const [vipSubscribed, setVipSubscribed] = useState(isVipInitial);

  React.useEffect(() => {
    const isNowVip =
      userSession.role === 'admin' ||
      userSession.isVip === true ||
      userSession.vipSubscription?.active === true ||
      (userSession.role === 'tratador' && Boolean(userSession.teamCodeJoined));
    setVipSubscribed(isNowVip);
  }, [userSession]);

  const [vipPhone, setVipPhone] = useState('918 765 432');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinSuccessMsg, setJoinSuccessMsg] = useState<string | null>(null);
  const [joinErrorMsg, setJoinErrorMsg] = useState<string | null>(null);
  const [isJoiningCode, setIsJoiningCode] = useState(false);
  const [isRotatingCode, setIsRotatingCode] = useState(false);

  // Promotional video player state
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  const toggleVideoPlay = () => {
    if (videoRef.current) {
      if (isPlayingVideo) {
        videoRef.current.pause();
        setIsPlayingVideo(false);
      } else {
        videoRef.current.play();
        setIsPlayingVideo(true);
      }
    }
  };

  const handleInterceptAction = (action: () => void) => {
    if (!vipSubscribed) {
      if (userSession.role === 'tratador') {
        setShowJoinWithCodeModal(true);
      } else {
        setShowVipModal(true);
      }
      return;
    }
    action();
  };

  // Team Access Code state (unique per Cavaleiro, synced with Upstash Redis)
  const [localTeamCode, setLocalTeamCode] = useState(() => externalTeamCode || 'EF-TEAM-...');
  const teamCode = externalTeamCode || localTeamCode;
  const [codeCopied, setCodeCopied] = useState(false);

  const handleRotateCodeClick = async () => {
    if (isRotatingCode) return;
    setIsRotatingCode(true);
    try {
      if (onRotateTeamCode) {
        await onRotateTeamCode();
      } else {
        setLocalTeamCode(`EF-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`);
      }
    } finally {
      setIsRotatingCode(false);
    }
  };

  // Quick Daily Log Form (Diário)
  const [quickHorseId, setQuickHorseId] = useState(horses[0]?.id || '');
  const [quickActivity, setQuickActivity] = useState<ActivityType>('montado');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickDuration, setQuickDuration] = useState<number>(45);

  const handleCopyCode = (code: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code);
    }
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2500);
  };

  const handleShareWhatsApp = (code: string, contextName: string) => {
    const text = `🏆 Olá! Entra na minha equipa privada no EquiFlow Team (${contextName}).\nUsa o meu código único de acesso: *${code}*\nAcede diretamente à gestão dos nossos cavalos e tarefas: https://equiflow-pt.vercel.app/?code=${code}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleQuickSubmitLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vipSubscribed) {
      if (userSession.role === 'tratador') {
        setShowJoinWithCodeModal(true);
      } else {
        setShowVipModal(true);
      }
      return;
    }
    const horse = horses.find((h) => h.id === quickHorseId);
    if (!horse) return;

    const newEntry: DailyLogEntry = {
      id: `log-${Date.now()}`,
      horseId: horse.id,
      horseName: horse.name,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
      activityType: quickActivity,
      authorName: userSession.name,
      authorRole: userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro',
      notes: quickNotes.trim() || 'Atividade registada no diário de estábulo.',
      durationMinutes: quickDuration > 0 ? quickDuration : undefined,
      status: 'concluido',
    };

    onAddDailyLog(newEntry);
    setQuickNotes('');

    if (notifyGroomAuto) {
      const targetLabel = userSession.role === 'tratador' ? (teamOwnerName || 'Cavaleiro') : 'Tratador';
      setSimulatedPushNotification({
        title: `🔔 Notificação enviada para ${targetLabel}`,
        body: `${horse.name}: "${newEntry.notes}"`,
        time: 'Agora',
      });
      setTimeout(() => setSimulatedPushNotification(null), 6000);
    }
  };

  // Toggle or Complete a planned task
  const handleToggleTaskCompleted = (entry: DailyLogEntry) => {
    if (!vipSubscribed) {
      if (userSession.role === 'tratador') {
        setShowJoinWithCodeModal(true);
      } else {
        setShowVipModal(true);
      }
      return;
    }
    if (!onUpdateDailyLog) return;
    const updated: DailyLogEntry = {
      ...entry,
      status: entry.status === 'concluido' ? 'planeado' : 'concluido',
      lastEditedBy: `${userSession.name} (${userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro'})`,
    };
    onUpdateDailyLog(updated);
  };

  // Add Item to Competition Checklist
  const handleAddChecklistItem = (
    eventId: string,
    item: string,
    category: ChecklistItem['category'],
    assignedTo: string,
    horseName?: string
  ) => {
    if (!vipSubscribed) {
      setShowVipModal(true);
      return;
    }
    const evt = competitionEvents.find((e) => e.id === eventId);
    if (!evt) return;

    const newItem: ChecklistItem = {
      id: `chk-${Date.now()}`,
      item,
      category,
      assignedTo,
      horseName: horseName || undefined,
      status: 'Pendente',
    };

    onUpdateChecklist(eventId, [...evt.checklist, newItem]);
    setActiveChecklistModalEventId(null);
  };

  // Remove Item from Competition Checklist
  const handleDeleteChecklistItem = (eventId: string, itemId: string) => {
    const evt = competitionEvents.find((e) => e.id === eventId);
    if (!evt) return;
    onUpdateChecklist(
      eventId,
      evt.checklist.filter((i) => i.id !== itemId)
    );
  };

  const getActivityBadge = (type: ActivityType) => {
    const config: Record<ActivityType, { label: string; icon: string; bg: string; text: string }> = {
      guia: { label: 'Trabalho à Guia', icon: '🔄', bg: 'bg-blue-50', text: 'text-blue-700' },
      montado: { label: 'Trabalho Montado', icon: '🏇', bg: 'bg-emerald-50', text: 'text-emerald-700' },
      paddock: { label: 'Paddock / Relva', icon: '🌿', bg: 'bg-green-50', text: 'text-green-700' },
      passeio: { label: 'Passeio à Mão', icon: '🚶‍♂️', bg: 'bg-amber-50', text: 'text-amber-700' },
      lavado: { label: 'Lavagem & Banho', icon: '🚿', bg: 'bg-cyan-50', text: 'text-cyan-700' },
      escovado: { label: 'Escovado & Cuidado', icon: '✨', bg: 'bg-purple-50', text: 'text-purple-700' },
      alimentacao: { label: 'Alimentação / Ração', icon: '🥕', bg: 'bg-orange-50', text: 'text-orange-700' },
      medicacao: { label: 'Medicação / Pasta', icon: '💊', bg: 'bg-rose-50', text: 'text-rose-700' },
      tratamento: { label: 'Tratamento / Fisioterapia', icon: '🩹', bg: 'bg-indigo-50', text: 'text-indigo-700' },
      descanso: { label: 'Dia de Descanso', icon: '🛌', bg: 'bg-stone-100', text: 'text-stone-700' },
    };
    const c = config[type] || config.descanso;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
        <span>{c.icon}</span>
        <span>{c.label}</span>
      </span>
    );
  };

  // Week calculation (Monday through Sunday)
  const getWeekDates = (offset: number) => {
    // Reference date: Wednesday 18 Nov 2026
    const baseDate = new Date(2026, 10, 18); // Nov is 10 (0-indexed)
    baseDate.setDate(baseDate.getDate() + offset * 7);

    // Find Monday of this week (baseDate.getDay() is 3 for Wed; Monday is day 1)
    const day = baseDate.getDay();
    const diffToMonday = baseDate.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(baseDate.setDate(diffToMonday));

    const weekDays = [];
    const dayNames = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    const shortNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const isToday = iso === '2026-11-18';
      weekDays.push({
        fullName: dayNames[i],
        shortName: shortNames[i],
        dateStr: iso,
        dayNumber: d.getDate(),
        monthNumber: d.getMonth() + 1,
        isToday,
      });
    }

    return weekDays;
  };

  const currentWeekDays = getWeekDates(weekOffset);
  const weekStartStr = `${currentWeekDays[0].dayNumber}/${currentWeekDays[0].monthNumber}`;
  const weekEndStr = `${currentWeekDays[6].dayNumber}/${currentWeekDays[6].monthNumber}/2026`;

  // Filtered daily logs for timeline
  const filteredDailyLogs = dailyLogs.filter((entry) => {
    if (dailyFilterHorse !== 'todos' && entry.horseId !== dailyFilterHorse) return false;
    if (dailyFilterActivity !== 'todos' && entry.activityType !== dailyFilterActivity) return false;
    return true;
  });

  // Calculate stats for the selected horse/week
  const weekEntries = dailyLogs.filter((l) => {
    if (weeklyHorseFilter !== 'todos' && l.horseId !== weeklyHorseFilter) return false;
    return currentWeekDays.some((w) => w.dateStr === l.date);
  });

  const weekDoneCount = weekEntries.filter((l) => l.status === 'concluido' || !l.status).length;
  const weekPlannedCount = weekEntries.filter((l) => l.status === 'planeado').length;
  const weekRiddenCount = weekEntries.filter((l) => l.activityType === 'montado').length;
  const weekGuiaOrPaddock = weekEntries.filter((l) => l.activityType === 'guia' || l.activityType === 'paddock').length;

  return (
    <div className="space-y-6 relative">
      {/* 📱 Real-Time Simulated Push Notification Overlay */}
      {simulatedPushNotification && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4 animate-bounce shadow-2xl">
          <div className="bg-[#12281e] text-white rounded-2xl p-4 border-2 border-[#d4af37] shadow-2xl flex items-start gap-3 backdrop-blur-md">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#9a5b32] to-[#c5a880] text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0">
              🐴
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#d4af37]">
                  EquiFlow Team • Notificação de Maneio
                </span>
                <span className="text-[10px] text-white/60">{simulatedPushNotification.time}</span>
              </div>
              <h4 className="text-xs font-bold text-white mt-0.5">
                {simulatedPushNotification.title}
              </h4>
              <p className="text-[11px] text-white/90 mt-1 leading-snug">
                {simulatedPushNotification.body}
              </p>
              <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-white/15 text-[10px]">
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span>✓</span> Enviado para Inês Magalhães (+351 939 210 794)
                </span>
                <button
                  type="button"
                  onClick={() => setSimulatedPushNotification(null)}
                  className="text-white/60 hover:text-white underline cursor-pointer"
                >
                  Dispensar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Banner / Header for EquiFlow Team */}
      <div className="bg-gradient-to-r from-[#1c3a2d] via-[#244b3a] to-[#1c3a2d] rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg border border-[#315846]">
        <div className="absolute right-0 top-0 w-80 h-full opacity-10 pointer-events-none flex items-center justify-end pr-8">
          <span className="text-[140px] font-display font-black leading-none">EF</span>
        </div>

        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f9f7f2]/15 text-[#f9f7f2] text-xs font-semibold border border-white/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>EquiFlow Team • Gestão Equestre Colaborativa</span>
            </div>

            {/* VIP Status Pill — only shown when user does NOT yet have VIP */}
            {!vipSubscribed && (userSession.role === 'cavaleiro' || userSession.role === 'admin') && (
              <button
                type="button"
                onClick={() => setShowVipModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer shadow-xs bg-rose-500 text-white hover:bg-rose-600"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>⚠️ Ativar VIP (29 € / mês)</span>
              </button>
            )}
            {userSession.role === 'tratador' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-semibold">
                <span>🐴 Tratador: Acesso 100% Gratuito</span>
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#f9f7f2]">
            Planeador Semanal, Cavalos, Equipa & Concursos
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Área colaborativa para <strong>Cavaleiros</strong> e <strong>Tratadores</strong>. Toda a equipa pode agendar,
            registar e editar os treinos da semana, controlar o que falta levar para os concursos e partilhar códigos de acesso.
          </p>

          {/* Subscription / Association Info Banner */}
          {!vipSubscribed ? (
            <div className="mt-4 p-3 bg-white/10 backdrop-blur-md rounded-xl border border-white/15 text-xs text-white/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Tens um <strong>código de equipa</strong>? Entra 100% grátis! Ou ativa o <strong>EquiFlow Team VIP</strong> (Cavaleiro ou Tratador) para gerares o teu código único e partilhares com a tua equipa.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowJoinWithCodeModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer shadow-xs"
                >
                  🔑 Inserir Código
                </button>
                <button
                  type="button"
                  onClick={() => setShowVipModal(true)}
                  className="text-amber-300 hover:text-white font-semibold underline text-xs cursor-pointer"
                >
                  Ativar VIP (29 € / mês)
                </button>
              </div>
            </div>
          ) : Boolean(userSession.teamCodeJoined) ? (
            <div className="mt-4 p-3 bg-white/10 backdrop-blur-md rounded-xl border border-white/15 text-xs text-white/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  Equipa sincronizada{teamOwnerName ? ` com ${teamOwnerName}` : ''}: todas as alterações feitas no planeador, cavalos, stock e diário aparecem automaticamente para toda esta equipa.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowJoinWithCodeModal(true)}
                className="text-amber-300 hover:text-white font-semibold underline text-xs cursor-pointer shrink-0"
              >
                🔑 Inserir Outro Código
              </button>
            </div>
          ) : (
            <div className="mt-4 p-3.5 bg-white/10 backdrop-blur-md rounded-xl border border-white/20 text-xs text-white/90 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Users className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>
                    Partilha o <strong>teu código exclusivo de equipa</strong> (único para a tua conta) com quem quiseres — Cavaleiros ou Tratadores entram na tua equipa e ficam sincronizados em tempo real.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowJoinWithCodeModal(true)}
                  className="text-amber-300 hover:text-white font-semibold underline text-[11px] cursor-pointer shrink-0"
                >
                  🔑 Entrar noutro código
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-black/20 px-3.5 py-2 rounded-xl border border-white/20 text-xs">
                  <span className="text-white/70">O Teu Código Único:</span>
                  <span className="font-mono font-bold tracking-wider text-amber-300 text-sm">{teamCode}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(teamCode)}
                    className="ml-1 text-white hover:text-amber-300 transition-colors cursor-pointer"
                    title="Copiar Código"
                  >
                    {codeCopied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(teamCode, 'Cavalos & Estábulo')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer"
                >
                  <span>Partilhar Código no WhatsApp</span>
                  <Share2 className="w-3.5 h-3.5" />
                </button>

                {onRotateTeamCode && (
                  <button
                    type="button"
                    onClick={() => void onRotateTeamCode()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition-all cursor-pointer"
                    title="Gerar um novo código exclusivo para a tua equipa"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Gerar Novo Código</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Session indicator */}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-xs text-white/60">
              Sessão: <strong>{userSession.name}</strong> ({userSession.role === 'cavaleiro' ? 'Cavaleiro' : userSession.role === 'tratador' ? 'Tratador' : 'Administrador'})
            </span>
          </div>
        </div>
      </div>

      {/* PROMOTIONAL VIDEO & PAYWALL GATEWAY (WHEN NOT VIP / DEMO MODE) */}
      {!vipSubscribed && (
        <section className="bg-white rounded-2xl border-2 border-amber-300/80 p-6 sm:p-8 shadow-md space-y-6 relative overflow-hidden">
          {/* Decorative background glow */}
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#f1ede4] pb-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-2">
                <Film className="w-3.5 h-3.5" />
                <span>Vídeo Oficial de Apresentação • EquiFlow Team VIP</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1e2420]">
                Veja Como o EquiFlow Team Transforma a Gestão dos Seus Cavalos
              </h2>
              <p className="text-sm text-[#5c645e] mt-1 max-w-2xl leading-relaxed">
                Esta secção é exclusiva para membros VIP. Assista ao vídeo de apresentação e descubra como organizar treinos semanais, controlar a saúde dos animais e coordenar a equipa e concursos num só lugar.
              </p>
            </div>

            {/* Quick CTA Box: BOTH Code Entry (for anyone) AND VIP Subscription (to generate own unique code) */}
            <div className="bg-[#f9f7f2] p-4 rounded-xl border border-[#e5dfd3] shrink-0 text-center space-y-2.5 w-full sm:w-72">
              <span className="text-[11px] uppercase font-bold text-[#1c3a2d] tracking-wider block">
                Entrar com Código ou Criar a Tua Equipa
              </span>
              <button
                type="button"
                onClick={() => setShowJoinWithCodeModal(true)}
                className="w-full py-2.5 px-4 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Users className="w-4 h-4 text-emerald-300" />
                <span>🔑 Inserir Código de Equipa (Grátis)</span>
              </button>
              <div className="text-[10px] text-[#5c645e] font-semibold uppercase">ou gera o teu código único</div>
              <button
                type="button"
                onClick={() => setShowVipModal(true)}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Crown className="w-4 h-4" />
                <span>Ativar VIP (29 € / mês)</span>
              </button>
            </div>
          </div>

          {/* Official Cinematic Promotional Video Player (Cavaleiros, Ferradores, Tratadores & EquiFlow App) */}
          <div className="relative rounded-2xl overflow-hidden bg-[#0e2118] shadow-xl aspect-video max-h-[480px] mx-auto border-2 border-[#1c3a2d]/30 group">
            <video
              ref={videoRef}
              poster="/images/hero.jpg"
              className="w-full h-full object-cover"
              playsInline
              preload="metadata"
              controls={isPlayingVideo}
              onPause={() => {
                if (videoRef.current && videoRef.current.ended) {
                  setIsPlayingVideo(false);
                }
              }}
              onEnded={() => setIsPlayingVideo(false)}
            >
              <source src="/videos/equiflow-promo-vip-v3.mp4" type="video/mp4" />
              O seu navegador não suporta a reprodução deste vídeo.
            </video>

            {/* Branded EquiFlow Overlay Play Button when not yet started */}
            {!isPlayingVideo && (
              <div
                onClick={toggleVideoPlay}
                className="absolute inset-0 bg-gradient-to-t from-[#0e2118]/85 via-[#1c3a2d]/55 to-[#0e2118]/45 backdrop-blur-[1px] flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-[#0e2118]/40 p-6 text-center"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1c3a2d]/90 border border-[#d4af37]/50 text-[#f6e3a8] text-[11px] font-bold mb-4 shadow-md">
                  <img
                    src="/images/equiflow-logo.png"
                    alt="EquiFlow"
                    className="w-4 h-4 rounded-sm object-cover"
                  />
                  <span>EquiFlow • O Mundo Equestre Numa Só App</span>
                </div>
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#d4af37] to-[#b98b48] text-[#142a20] flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform mb-4 border-4 border-white/30">
                  <Play className="w-8 h-8 ml-1 fill-current" />
                </div>
                <span className="font-display font-bold text-xl sm:text-2xl text-white drop-shadow-md">
                  Assistir ao Vídeo Oficial EquiFlow
                </span>
                <span className="text-xs text-white/85 mt-1.5 max-w-md drop-shadow">
                  Cavaleiros, Ferradores e Tratadores ligados em tempo real através da app EquiFlow.
                </span>
              </div>
            )}
          </div>

          {/* 4 Feature highlight pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-1">
              <span className="text-base">🐴</span>
              <h4 className="font-semibold text-xs text-[#1e2420]">Fichas Completas</h4>
              <p className="text-[11px] text-[#5c645e]">Identificação, vacinas, ferrador e alimentação com alertas.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-1">
              <span className="text-base">📅</span>
              <h4 className="font-semibold text-xs text-[#1e2420]">Planeador Semanal</h4>
              <p className="text-[11px] text-[#5c645e]">Edição partilhada entre o cavaleiro e toda a equipa de tratadores.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-1">
              <span className="text-base">🏆</span>
              <h4 className="font-semibold text-xs text-[#1e2420]">Competition Hub</h4>
              <p className="text-[11px] text-[#5c645e]">Checklist de carrinha: o que levar e o que falta carregar.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="text-base">🔑</span>
              <h4 className="font-semibold text-xs text-amber-900">Acesso Gratuito Grooms</h4>
              <p className="text-[11px] text-amber-800">Os tratadores entram com o código do cavaleiro sem pagar nada.</p>
            </div>
          </div>

          {/* Detailed Explanation of What EquiFlow Team Is (Shown instead of Team tools until VIP/Code active) */}
          <div className="bg-[#f9f7f2] p-5 sm:p-6 rounded-2xl border border-[#e5dfd3] space-y-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1c3a2d]">
                <Lock className="w-4 h-4 text-[#9a5b32]" />
                <span>O que é o EquiFlow Team?</span>
              </div>
              <p className="text-xs sm:text-sm text-[#4a554f] leading-relaxed">
                O <strong>EquiFlow Team</strong> é o espaço privado de gestão diária da tua coudelaria ou equipa equestre. Foi criado para eliminar a confusão de mensagens perdidas e manter <strong>Cavaleiros e Tratadores 100% sincronizados em tempo real</strong>:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#4a554f]">
              <div className="bg-white p-3.5 rounded-xl border border-[#e5dfd3]">
                <strong className="text-[#1e2420] block mb-0.5">📅 Planeador Semanal & Diário de Estábulo</strong>
                Agenda trabalho montado, guia, paddock, banhos e descanso. Quando o tratador conclui uma tarefa, o cavaleiro recebe logo notificação na app.
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-[#e5dfd3]">
                <strong className="text-[#1e2420] block mb-0.5">🐴 Fichas Completas & Controlo de Stock</strong>
                Vacinas, datas de ferrador, ração e stock do estábulo com alertas automáticos e encomenda em 1 clique por WhatsApp ou site da loja.
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-[#e5dfd3]">
                <strong className="text-[#1e2420] block mb-0.5">🏆 Competition Hub (Checklists de Concurso)</strong>
                Lista partilhada do que falta carregar na carrinha antes de cada prova para não ficar nada esquecido.
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-[#e5dfd3]">
                <strong className="text-[#1e2420] block mb-0.5">🔐 Privacidade Total por Código Único</strong>
                Cada cavaleiro recebe o seu código exclusivo para enviar aos seus tratadores (que entram 100% grátis). Ninguém fora da tua equipa vê os teus cavalos.
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#e5dfd3]">
              <span className="text-xs text-[#5c645e]">
                Qualquer pessoa (Cavaleiro ou Tratador) pode introduzir um código recebido ou ativar o VIP para gerar o seu próprio código único.
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowJoinWithCodeModal(true)}
                  className="px-4 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  🔑 Inserir Código (Grátis)
                </button>
                <button
                  type="button"
                  onClick={() => setShowVipModal(true)}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  👑 Ativar VIP &amp; Gerar Código
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ALL TEAM FUNCTIONALITIES — STRICTLY HIDDEN UNLESS USER HAS ACTIVE VIP OR VALID TEAM CODE */}
      {vipSubscribed && (
      <>
      {/* Internal Navigation Tabs inside EquiFlow Team */}
      <div className="bg-white rounded-xl border border-[#e5dfd3] p-1.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          {/* 1. NOVO: Planeador Semanal de Trabalho */}
          <button
            type="button"
            onClick={() => setActiveSubTab('weekly')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'weekly'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <CalendarDays className="w-4 h-4 text-amber-400" />
            <span>Calendário da Semana</span>
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-white/20 text-inherit font-bold">
              {weekEntries.length}
            </span>
          </button>

          {/* 2. Os Meus Cavalos */}
          <button
            type="button"
            onClick={() => setActiveSubTab('horses')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'horses'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <span>🐴</span>
            <span>Os Meus Cavalos</span>
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-white/20 text-inherit font-bold">
              {horses.length}
            </span>
          </button>

          {/* 3. Gestão Diária (Diário) */}
          <button
            type="button"
            onClick={() => setActiveSubTab('daily')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'daily'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Diário de Estábulo</span>
          </button>

          {/* NOVO: Gestão de Stock, Fardos, Ração & Material */}
          <button
            type="button"
            onClick={() => setActiveSubTab('stock')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'stock'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <Boxes className="w-4 h-4 text-[#d4af37]" />
            <span>Stock & Fardos / Ração</span>
          </button>

          {/* 4. Competition Hub */}
          <button
            type="button"
            onClick={() => setActiveSubTab('competitions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'competitions'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <Award className="w-4 h-4 text-amber-500" />
            <span>Concursos & O Que Levar</span>
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-white/20 text-inherit font-bold">
              {competitionEvents.length}
            </span>
          </button>

          {/* 5. A Minha Equipa */}
          <button
            type="button"
            onClick={() => setActiveSubTab('team')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'team'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>A Minha Equipa</span>
          </button>

          {/* 6. Calendário & Alertas */}
          <button
            type="button"
            onClick={() => setActiveSubTab('calendar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeSubTab === 'calendar'
                ? 'bg-[#1c3a2d] text-white shadow-xs'
                : 'text-[#5c645e] hover:text-[#1e2420] hover:bg-[#f1ede4]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Alertas Clínicos</span>
          </button>
        </div>

        {/* Action Button based on subtab */}
        <div className="flex items-center gap-2">
          {activeSubTab === 'weekly' && (
            <button
              type="button"
              onClick={() =>
                handleInterceptAction(() => {
                  setQuickDateForModal(new Date().toISOString().split('T')[0]);
                  setShowNewLogModal(true);
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Agendar / Registar Trabalho</span>
            </button>
          )}

          {activeSubTab === 'horses' && (
            <button
              type="button"
              onClick={() => handleInterceptAction(() => openNewHorseModal())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Cavalo</span>
            </button>
          )}

          {activeSubTab === 'daily' && (
            <button
              type="button"
              onClick={() => handleInterceptAction(() => setShowNewLogModal(true))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Registar Atividade</span>
            </button>
          )}

          {activeSubTab === 'competitions' && (
            <button
              type="button"
              onClick={() => handleInterceptAction(openNewCompetitionModal)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Concurso</span>
            </button>
          )}

          {activeSubTab === 'team' && (
            <button
              type="button"
              onClick={() => handleInterceptAction(() => setShowNewMemberModal(true))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Convidar Membro</span>
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. NOVO SUBTAB: CALENDÁRIO DA SEMANA (PLANEADOR DE TRABALHO) */}
      {/* ======================================================== */}
      {activeSubTab === 'weekly' && (
        <div className="space-y-6">
          {/* Week controls & Horse selector */}
          <div className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#1c3a2d]/10 text-[#1c3a2d]">
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Semana: {weekStartStr} a {weekEndStr}</span>
                </span>
                {weekOffset === 0 && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Semana Atual
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl font-bold text-[#1e2420]">
                Organização do Trabalho Semanal do Cavalo
              </h2>
              <p className="text-xs text-[#5c645e]">
                Veja o que o cavalo fez a semana toda e planeie os próximos treinos. Cavaleiro e Tratador podem editar qualquer dia.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Horse Selector Filter */}
              <div className="flex items-center gap-1.5 bg-[#f9f7f2] p-1.5 rounded-xl border border-[#d8d2c5]">
                <span className="text-xs font-semibold text-[#5c645e] pl-1.5">Cavalo:</span>
                <select
                  value={weeklyHorseFilter}
                  onChange={(e) => setWeeklyHorseFilter(e.target.value)}
                  className="text-xs font-semibold px-2 py-1 bg-white rounded-lg border border-[#d8d2c5] text-[#1e2420] focus:outline-none"
                >
                  <option value="todos">🐴 Todos os Cavalos</option>
                  {horses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.stableName})
                    </option>
                  ))}
                </select>
              </div>

              {/* Week Navigation */}
              <div className="flex items-center gap-1 bg-[#f9f7f2] p-1 rounded-xl border border-[#d8d2c5]">
                <button
                  type="button"
                  onClick={() => setWeekOffset((prev) => prev - 1)}
                  className="p-1.5 hover:bg-white rounded-lg text-[#1e2420] transition-colors cursor-pointer"
                  title="Semana Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset(0)}
                  className="px-2.5 py-1 text-xs font-semibold hover:bg-white rounded-lg text-[#1e2420] transition-colors cursor-pointer"
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset((prev) => prev + 1)}
                  className="p-1.5 hover:bg-white rounded-lg text-[#1e2420] transition-colors cursor-pointer"
                  title="Semana Seguinte"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Weekly Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-2xs">
              <span className="text-[11px] text-[#5c645e] block font-medium">Trabalhos Realizados</span>
              <span className="font-display text-xl font-bold text-emerald-700">{weekDoneCount} registos</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-2xs">
              <span className="text-[11px] text-[#5c645e] block font-medium">Treinos Planeados</span>
              <span className="font-display text-xl font-bold text-amber-700">{weekPlannedCount} sessões</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-2xs">
              <span className="text-[11px] text-[#5c645e] block font-medium">Trabalho Montado</span>
              <span className="font-display text-xl font-bold text-[#1c3a2d]">{weekRiddenCount} dias</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#e5dfd3] shadow-2xs">
              <span className="text-[11px] text-[#5c645e] block font-medium">Guia & Paddock</span>
              <span className="font-display text-xl font-bold text-blue-700">{weekGuiaOrPaddock} vezes</span>
            </div>
          </div>

          {/* 7 Days of the Week Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
            {currentWeekDays.map((day) => {
              // Entries for this day
              const entriesForDay = dailyLogs.filter((l) => {
                if (weeklyHorseFilter !== 'todos' && l.horseId !== weeklyHorseFilter) return false;
                return l.date === day.dateStr;
              });

              return (
                <div
                  key={day.dateStr}
                  className={`bg-white rounded-2xl border transition-all flex flex-col justify-between overflow-hidden shadow-2xs ${
                    day.isToday
                      ? 'border-[#1c3a2d] ring-2 ring-[#1c3a2d]/20 bg-gradient-to-b from-[#f4f8f5] to-white'
                      : 'border-[#e5dfd3]'
                  }`}
                >
                  {/* Day Header */}
                  <div
                    className={`p-3 border-b flex items-center justify-between ${
                      day.isToday ? 'bg-[#1c3a2d] text-white' : 'bg-[#f9f7f2] text-[#1e2420] border-[#f1ede4]'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold block uppercase tracking-wide">
                        {day.fullName}
                      </span>
                      <span className={`text-[11px] ${day.isToday ? 'text-white/80' : 'text-[#5c645e]'}`}>
                        {day.dayNumber}/{day.monthNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {day.isToday && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400 text-[#142a20]">
                          HOJE
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          day.isToday ? 'bg-white/20 text-white' : 'bg-[#e5dfd3] text-[#1e2420]'
                        }`}
                      >
                        {entriesForDay.length}
                      </span>
                    </div>
                  </div>

                  {/* Day Content */}
                  <div className="p-2.5 flex-1 space-y-2 min-h-[180px]">
                    {entriesForDay.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center p-3 text-center text-[11px] text-[#8c948e] italic">
                        <span>Sem tarefas agendadas</span>
                      </div>
                    ) : (
                      entriesForDay.map((entry) => {
                        const isDone = entry.status === 'concluido' || !entry.status;
                        return (
                          <div
                            key={entry.id}
                            className={`p-2 rounded-xl border text-xs space-y-1.5 transition-all group ${
                              isDone
                                ? 'bg-white border-[#e5dfd3] hover:border-[#1c3a2d]'
                                : 'bg-amber-50/70 border-amber-200 hover:border-amber-400'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <div>
                                {weeklyHorseFilter === 'todos' && (
                                  <span className="font-display font-bold text-[11px] text-[#1c3a2d] block leading-tight">
                                    {entry.horseName}
                                  </span>
                                )}
                                <div className="mt-0.5">
                                  {getActivityBadge(entry.activityType)}
                                </div>
                              </div>

                              {/* Toggle completion status button */}
                              <button
                                type="button"
                                onClick={() => handleToggleTaskCompleted(entry)}
                                className={`p-1 rounded-md transition-colors cursor-pointer ${
                                  isDone
                                    ? 'text-emerald-600 hover:bg-emerald-50'
                                    : 'text-amber-700 hover:bg-amber-100'
                                }`}
                                title={isDone ? 'Concluído (clique para marcar como planeado)' : 'Marcar como Concluído'}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <Clock className="w-4 h-4 text-amber-600" />
                                )}
                              </button>
                            </div>

                            <p className="text-[11px] text-[#3d443f] line-clamp-2 leading-tight">
                              {entry.notes}
                            </p>

                            <div className="pt-1 border-t border-[#f1ede4] flex items-center justify-between text-[10px] text-[#5c645e]">
                              <span>
                                {entry.durationMinutes ? `⏱️ ${entry.durationMinutes}m • ` : ''}
                                {entry.authorName.split(' ')[0]}
                              </span>

                              {/* Edit & Delete Action Buttons (Toda a equipa pode editar) */}
                              <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => setEditingLog(entry)}
                                  className="p-1 hover:text-[#1c3a2d] hover:bg-[#f1ede4] rounded transition-colors cursor-pointer"
                                  title="Editar registo (Cavaleiro / Tratador)"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                {onDeleteDailyLog && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteDailyLog(entry.id)}
                                    className="p-1 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                    title="Eliminar registo"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {entry.lastEditedBy && (
                              <div className="text-[9px] text-[#8c948e] italic">
                                Editado: {entry.lastEditedBy}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Day Footer Action */}
                  <div className="p-2 border-t border-[#f1ede4] bg-[#f9f7f2]">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickDateForModal(day.dateStr);
                        setShowNewLogModal(true);
                      }}
                      className="w-full py-1 px-2 text-[11px] font-semibold text-[#1c3a2d] hover:bg-white rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer border border-transparent hover:border-[#d8d2c5]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Agendar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. SUBTAB: OS MEUS CAVALOS                                */}
      {/* ======================================================== */}
      {activeSubTab === 'horses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1e2420]">
                Efetivo Equestre da Equipa
              </h2>
              <p className="text-xs sm:text-sm text-[#5c645e] mt-0.5">
                Consulte o histórico de saúde, ferrador, alimentação, treinos e resultados de cada cavalo.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#5c645e]">
                Total: <strong>{horses.length} cavalos registados</strong>
              </span>
              <button
                type="button"
                onClick={() => openNewHorseModal()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Adicionar Cavalo</span>
              </button>
            </div>
          </div>

          {horses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-10 text-center space-y-4 max-w-lg mx-auto shadow-xs">
              <div className="w-14 h-14 rounded-full bg-[#1c3a2d]/10 text-[#1c3a2d] flex items-center justify-center mx-auto text-2xl">
                🐴
              </div>
              <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                Ainda não tens cavalos registados
              </h3>
              <p className="text-xs sm:text-sm text-[#5c645e]">
                Adiciona o teu primeiro cavalo para acompanhar planos de alimentação, vacinas, ferrador e treinos da equipa.
              </p>
              <button
                type="button"
                onClick={() => openNewHorseModal()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar Primeiro Cavalo</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {horses.map((horse) => {
              const pendingVaccine = horse.vaccines.find((v) => v.status === 'A expirar' || v.status === 'Expirada');
              return (
                <div
                  key={horse.id}
                  className="bg-white rounded-2xl border border-[#e5dfd3] overflow-hidden hover:shadow-md transition-all flex flex-col group"
                >
                  {/* Photo Header */}
                  <div className="relative h-48 bg-[#1c3a2d]/5 overflow-hidden">
                    <img
                      src={horse.photo}
                      alt={horse.name}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/hero.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

                    {/* Gender badge */}
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 backdrop-blur-xs text-[#1e2420] shadow-xs">
                        {horse.gender} • {horse.age} anos
                      </span>
                    </div>

                    {/* Status badge */}
                    {pendingVaccine && (
                      <div className="absolute top-3 right-3">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white shadow-xs flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Vacina a expirar</span>
                        </span>
                      </div>
                    )}

                    {/* Horse Name Overlay */}
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <h3 className="font-display text-lg font-bold leading-tight">
                        {horse.name}
                      </h3>
                      <p className="text-xs text-white/80">
                        {horse.breed} • Nome de estábulo: "{horse.stableName}"
                      </p>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-[#f1ede4]">
                        <span className="text-[#5c645e]">Proprietário:</span>
                        <span className="font-semibold text-[#1e2420]">{horse.ownerName}</span>
                      </div>
                      <div className="flex items-center justify-between pb-2 border-b border-[#f1ede4]">
                        <span className="text-[#5c645e]">Cavaleiro:</span>
                        <span className="font-semibold text-[#1e2420]">{horse.riderName}</span>
                      </div>
                      <div className="flex items-center justify-between pb-2 border-b border-[#f1ede4]">
                        <span className="text-[#5c645e]">Tratador habitual:</span>
                        <span className="font-semibold text-[#1e2420]">{horse.groomName}</span>
                      </div>
                      <div className="flex items-center justify-between pb-2 border-b border-[#f1ede4]">
                        <span className="text-[#5c645e]">Próxima Ferragem:</span>
                        <span className="font-semibold text-[#1e2420]">
                          {horse.farrierHistory[0]?.nextDate || 'Por agendar'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pb-2 border-b border-[#f1ede4]">
                        <span className="text-[#5c645e]">Concursos registados:</span>
                        <span className="font-bold text-[#1c3a2d]">
                          🏆 {horse.competitionHistory?.length || 0} concurso(s)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#5c645e]">Microchip:</span>
                        <span className="font-mono text-[#5c645e]">{horse.microchip}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-3 border-t border-[#f1ede4] flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedHorseForModal(horse);
                          setActiveHorseDossierTab('identificacao');
                          setShowAddHorseCompForm(false);
                        }}
                        className="flex-1 py-2 px-3 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Ver Ficha</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditHorseModal(horse)}
                        className="p-2 bg-emerald-50 hover:bg-emerald-100 text-[#1c3a2d] border border-emerald-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        title="Editar Dados do Cavalo, Cavaleiro e Tratador"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedHorseForModal(horse);
                          setActiveHorseDossierTab('treino');
                          setHcRiderName(horse.riderName || userSession.name);
                          setShowAddHorseCompForm(true);
                        }}
                        className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        title="Registar Concurso do Cavalo"
                      >
                        <Award className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => printHorseDossier(horse)}
                        className="p-2 bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        title="Imprimir / Guardar PDF da Ficha Completa"
                      >
                        <Printer className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerShareHorse(horse)}
                        className="p-2 bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        title="Partilhar Ficha Completa do Cavalo"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setQuickHorseId(horse.id);
                          setShowNewLogModal(true);
                        }}
                        className="p-2 bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1e2420] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        title="Registar Atividade Diária"
                      >
                        <Plus className="w-4 h-4" />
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

      {/* ======================================================== */}
      {/* 3. SUBTAB: GESTÃO DIÁRIA (DIÁRIO DE ESTÁBULO)             */}
      {/* ======================================================== */}
      {activeSubTab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Quick logger box for groom/rider */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#1c3a2d]/10 text-[#1c3a2d] flex items-center justify-center">
                    <Activity className="w-4 h-4" />
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#1e2420]">
                    Registo Rápido Diário
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Em direto
                </span>
              </div>

              <form onSubmit={handleQuickSubmitLog} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Selecionar Cavalo *
                  </label>
                  <select
                    value={quickHorseId}
                    onChange={(e) => setQuickHorseId(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#d8d2c5] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d]"
                  >
                    {horses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.stableName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Tipo de Atividade Realizada *
                  </label>
                  <select
                    value={quickActivity}
                    onChange={(e) => setQuickActivity(e.target.value as ActivityType)}
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#d8d2c5] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="montado">🏇 Trabalho Montado</option>
                    <option value="guia">🔄 Trabalho à Guia</option>
                    <option value="paddock">🌿 Ida ao Paddock</option>
                    <option value="passeio">🚶‍♂️ Passeio à Mão</option>
                    <option value="lavado">🚿 Banho / Lavagem</option>
                    <option value="escovado">✨ Escovado & Cuidado</option>
                    <option value="alimentacao">🥕 Alimentação / Suplementos</option>
                    <option value="medicacao">💊 Medicação Administrada</option>
                    <option value="tratamento">🩹 Tratamento / Fisioterapia</option>
                    <option value="descanso">🛌 Dia de Descanso</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Duração estimada (minutos)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="300"
                    step="5"
                    value={quickDuration}
                    onChange={(e) => setQuickDuration(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-[#d8d2c5] bg-[#f9f7f2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Observações & Detalhes
                  </label>
                  <textarea
                    rows={3}
                    value={quickNotes}
                    onChange={(e) => setQuickNotes(e.target.value)}
                    placeholder="Ex: Respondeu muito bem às transições; aplicou-se gel refrescante nos tendões; comeu a ração toda..."
                    className="w-full text-xs p-3 rounded-lg border border-[#d8d2c5] bg-[#f9f7f2] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>

                <div className="bg-[#f9f7f2] p-2.5 rounded-lg border border-[#e5dfd3] text-[11px] text-[#5c645e] flex items-center justify-between">
                  <span>Autor registado:</span>
                  <span className="font-semibold text-[#1e2420]">{userSession.name}</span>
                </div>

                {/* Auto-Notification Toggle */}
                {userSession.role !== 'tratador' && (
                  <div className="bg-emerald-50/80 border border-emerald-300 rounded-xl p-3 space-y-1.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyGroomAuto}
                        onChange={(e) => setNotifyGroomAuto(e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-emerald-950">
                        🔔 Notificar Tratador Imediatamente
                      </span>
                    </label>
                    <p className="text-[10px] text-emerald-800 pl-6 leading-tight">
                      Dispara alerta na App, SMS/WhatsApp para <strong>+351 939 210 794</strong> e Email para <strong>ines.magalhaes@equiflow.pt</strong>.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publicar no Diário & Notificar</span>
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Chronological timeline of activities with collaborative edit */}
          <div className="lg:col-span-8 space-y-4">
            {/* 🔔 Central de Notificações de Maneio (Cavaleiro ➔ Tratadores) */}
            {teamNotifications && teamNotifications.length > 0 && (
              <div className="bg-gradient-to-r from-[#1c3a2d]/10 via-[#274839]/5 to-amber-500/10 border-2 border-[#1c3a2d]/30 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#1c3a2d] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      🔔
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#142a20] flex items-center gap-2">
                        <span>Central de Notificações de Maneio</span>
                        <span className="text-[10px] bg-rose-500 text-white font-extrabold px-1.5 py-0.2 rounded-full">
                          {teamNotifications.filter((n) => !n.isRead).length} Pendente(s)
                        </span>
                      </h4>
                      <p className="text-[11px] text-[#5c645e]">
                        Instruções enviadas pelo Cavaleiro diretamente para o telemóvel e email dos Tratadores.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full hidden sm:inline-block">
                    ✓ Canais: App + WhatsApp + Email
                  </span>
                </div>

                <div className="space-y-2">
                  {teamNotifications.slice(0, 3).map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 ${
                        notif.isRead
                          ? 'bg-white/80 border-[#e5dfd3] opacity-75'
                          : 'bg-white border-amber-300 shadow-2xs'
                      }`}
                    >
                      <div className="space-y-0.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#1e2420]">{notif.title}</span>
                          <span className="text-[10px] text-[#5c645e]">({notif.timestamp})</span>
                          {!notif.isRead && (
                            <span className="text-[9px] bg-amber-500 text-black font-extrabold px-1 rounded uppercase">
                              Novo
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4a554f] leading-snug">{notif.message}</p>
                        <p className="text-[10px] text-[#8c948e]">
                          Atribuído por: <strong>{notif.authorName}</strong> ➔ Destinatário: <strong>{notif.targetMemberName || 'Tratadora Inês Magalhães'}</strong> ({notif.targetPhone || '+351 939 210 794'})
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {notif.targetPhone && (
                          <a
                            href={`https://wa.me/${notif.targetPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                              `Olá ${notif.targetMemberName}! O Cavaleiro ${notif.authorName} enviou a seguinte instrução para ${notif.horseName}:\n\n📋 "${notif.message}"\n\nPor favor confirma na app EquiFlow.`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 text-[10px] font-extrabold transition-all"
                            title="Disparar WhatsApp para o telemóvel do tratador"
                          >
                            <span>📲 WhatsApp</span>
                          </a>
                        )}

                        {notif.targetEmail && (
                          <a
                            href={`mailto:${notif.targetEmail}?subject=${encodeURIComponent(notif.title)}&body=${encodeURIComponent(
                              `Olá ${notif.targetMemberName},\n\nO Cavaleiro ${notif.authorName} enviou a seguinte instrução:\nCavalo: ${notif.horseName}\nInstrução: ${notif.message}\n\nAcede à app EquiFlow para marcares como concluído.`
                            )}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 text-[10px] font-bold transition-all"
                            title="Enviar Email"
                          >
                            <Mail className="w-3 h-3 text-blue-600" />
                            <span>Email</span>
                          </a>
                        )}

                        {!notif.isRead && onMarkNotificationRead && (
                          <button
                            type="button"
                            onClick={() => onMarkNotificationRead(notif.id)}
                            className="px-2 py-1 rounded-lg bg-white border border-[#e5dfd3] hover:bg-[#f1ede4] text-[#1e2420] text-[10px] font-bold transition-all cursor-pointer"
                            title="Marcar como lida"
                          >
                            ✓ Lida
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-semibold text-base text-[#1e2420]">
                  Timeline Diária do Estábulo
                </h3>
                <p className="text-xs text-[#5c645e]">
                  O proprietário e o cavaleiro podem consultar e editar o que foi feito com cada cavalo.
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2">
                <select
                  value={dailyFilterHorse}
                  onChange={(e) => setDailyFilterHorse(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-[#d8d2c5] bg-[#f9f7f2]"
                >
                  <option value="todos">Todos os Cavalos</option>
                  {horses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>

                <select
                  value={dailyFilterActivity}
                  onChange={(e) => setDailyFilterActivity(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-[#d8d2c5] bg-[#f9f7f2]"
                >
                  <option value="todos">Todas Atividades</option>
                  <option value="montado">Trabalho Montado</option>
                  <option value="guia">Trabalho à Guia</option>
                  <option value="paddock">Paddock</option>
                  <option value="passeio">Passeio à Mão</option>
                  <option value="lavado">Lavagem</option>
                  <option value="medicacao">Medicação</option>
                  <option value="descanso">Descanso</option>
                </select>
              </div>
            </div>

            {/* List of entries */}
            <div className="space-y-3">
              {filteredDailyLogs.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#e5dfd3] p-8 text-center text-[#5c645e] text-xs">
                  Nenhum registo de atividade encontrado para os filtros selecionados.
                </div>
              ) : (
                filteredDailyLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-white rounded-xl border border-[#e5dfd3] p-4.5 hover:border-[#1c3a2d]/40 transition-colors shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#1e2420]">
                          {entry.horseName}
                        </span>
                        {getActivityBadge(entry.activityType)}
                        {entry.durationMinutes && (
                          <span className="text-[11px] text-[#5c645e] bg-[#f9f7f2] px-2 py-0.5 rounded-md border border-[#e5dfd3]">
                            ⏱️ {entry.durationMinutes} min
                          </span>
                        )}
                        {entry.status === 'planeado' ? (
                          <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md font-bold">
                            ⏳ Planeado
                          </span>
                        ) : (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-bold">
                            ✓ Concluído
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#3d443f] leading-relaxed">
                        {entry.notes}
                      </p>
                      {entry.lastEditedBy && (
                        <p className="text-[10px] text-[#8c948e] italic">
                          Última edição: {entry.lastEditedBy}
                        </p>
                      )}

                      {/* Notificar Tratadores Direct Actions */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#f1ede4]">
                        <span className="text-[10px] font-bold text-[#1c3a2d]">
                          📲 Notificar Tratador:
                        </span>
                        <a
                          href={`https://wa.me/351939210794?text=${encodeURIComponent(
                            `Olá Inês Magalhães! O Cavaleiro ${entry.authorName} registou uma nova instrução para o cavalo ${entry.horseName}:\n\n📋 "${entry.notes}" (${entry.date} às ${entry.time})\n\nPor favor confirma o maneio na plataforma EquiFlow.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 text-[10px] font-extrabold transition-all shadow-2xs"
                          title="Enviar notificação direta para o telemóvel da tratadora pelo WhatsApp"
                        >
                          <span>💬 WhatsApp (+351 939 210 794)</span>
                        </a>
                        <a
                          href={`mailto:ines.magalhaes@equiflow.pt?subject=${encodeURIComponent(
                            `EquiFlow Team: Nova instrução para ${entry.horseName}`
                          )}&body=${encodeURIComponent(
                            `Olá Inês,\n\nO Cavaleiro ${entry.authorName} adicionou uma nova instrução de trabalho na EquiFlow:\n\nCavalo: ${entry.horseName}\nData/Hora: ${entry.date} às ${entry.time}\nTipo: ${entry.activityType}\nNotas: ${entry.notes}\n\nAcede à plataforma EquiFlow para marcares como concluído.`
                          )}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 text-[10px] font-bold transition-all shadow-2xs"
                          title="Enviar email direto à tratadora"
                        >
                          <Mail className="w-3 h-3 text-blue-600" />
                          <span>Email</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setSimulatedPushNotification({
                              title: `🐴 Nova Instrução para ${entry.horseName}`,
                              body: `${entry.authorName}: "${entry.notes}"`,
                              time: 'Agora',
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 text-[10px] font-bold transition-all cursor-pointer"
                          title="Testar como a notificação push surge no telemóvel do tratador"
                        >
                          <Bell className="w-3 h-3 text-purple-600" />
                          <span>📱 Testar Push</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#f1ede4] gap-2">
                      <div className="text-left sm:text-right">
                        <div className="text-xs font-semibold text-[#1e2420]">
                          {entry.authorName}
                        </div>
                        <div className="text-[11px] text-[#5c645e]">
                          {entry.authorRole} • {entry.date} às {entry.time}
                        </div>
                      </div>

                      {/* Collaborative Edit & Delete actions */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingLog(entry)}
                          className="px-2 py-1 bg-[#f1ede4] hover:bg-[#1c3a2d] hover:text-white text-[#1e2420] text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                          title="Editar registo de trabalho"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                        {onDeleteDailyLog && (
                          <button
                            type="button"
                            onClick={() => onDeleteDailyLog(entry.id)}
                            className="p-1 hover:text-rose-600 hover:bg-rose-50 text-[#5c645e] rounded-lg transition-colors cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* NOVO SUBTAB: GESTÃO DE STOCK & FORRAGEM / ALIMENTAÇÃO      */}
      {/* ======================================================== */}
      {activeSubTab === 'stock' && (
        <EquiFlowStockManagementView
          horsesCount={horses.length}
          horses={horses}
          stockItems={stockItems}
          onChangeStockItems={onChangeStockItems}
        />
      )}

      {/* ======================================================== */}
      {/* 4. SUBTAB: COMPETITION HUB (O QUE LEVAR & CHECKLIST)      */}
      {/* ======================================================== */}
      {activeSubTab === 'competitions' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1e2420]">
                Competition Hub & Checklist de Material
              </h2>
              <p className="text-xs sm:text-sm text-[#5c645e]">
                Adiciona o concurso a que vais, escolhe os cavalos e prepara a lista completa do que levar com a tua equipa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleInterceptAction(openNewCompetitionModal)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Concurso &amp; O que levar</span>
            </button>
          </div>

          {competitionEvents.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-[#d8d2c5] p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display font-bold text-base text-[#1e2420]">
                  Ainda não tens nenhum concurso planeado
                </h3>
                <p className="text-xs text-[#5c645e] max-w-md mx-auto">
                  Adiciona o próximo concurso, seleciona os cavalos que vão e cria a checklist do material que o tratador e o cavaleiro têm de levar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleInterceptAction(openNewCompetitionModal)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar Concurso, Cavalos &amp; O que levar</span>
              </button>
            </div>
          ) : (
          <div className="space-y-6">
            {competitionEvents.map((evt) => {
              const currentFilter = competitionChecklistFilter[evt.id] || 'todos';
              const pendingCount = evt.checklist.filter((i) => i.status === 'Pendente').length;
              const preparedCount = evt.checklist.filter((i) => i.status === 'Preparado' || i.status === 'Carregado').length;
              const localCount = evt.checklist.filter((i) => i.status === 'No Local').length;

              const filteredChecklist = evt.checklist.filter((i) => {
                if (currentFilter === 'pendente') return i.status === 'Pendente';
                if (currentFilter === 'preparado') return i.status === 'Preparado' || i.status === 'Carregado';
                if (currentFilter === 'local') return i.status === 'No Local';
                return true;
              });

              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-2xl border border-[#e5dfd3] overflow-hidden shadow-xs space-y-6 p-6"
                >
                  {/* Event Header */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#f1ede4]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#1c3a2d]/10 text-[#1c3a2d]">
                          {evt.status}
                        </span>
                        <span className="text-xs text-[#5c645e]">
                          📅 {evt.startDate} até {evt.endDate}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#1e2420] mt-1">
                        {evt.name}
                      </h3>
                      <p className="text-xs text-[#5c645e] mt-0.5">
                        📍 {evt.location}
                      </p>
                    </div>

                    {/* Share Event Code via WhatsApp */}
                    <div className="flex items-center gap-2 bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <div className="text-right">
                        <span className="text-[10px] text-[#5c645e] font-semibold uppercase block">
                          Código do Concurso
                        </span>
                        <span className="font-mono font-bold text-sm text-[#1c3a2d]">
                          {evt.accessCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(evt.accessCode)}
                        className="p-2 bg-white border border-[#d8d2c5] rounded-lg text-xs hover:bg-[#f1ede4] cursor-pointer"
                        title="Copiar Código"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#1e2420]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareWhatsApp(evt.accessCode, evt.name)}
                        className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Convidar Equipa</span>
                      </button>
                    </div>
                  </div>

                  {/* Event Horses and Classes */}
                  <div>
                    <h4 className="font-display font-semibold text-sm text-[#1e2420] mb-3">
                      🏇 Cavalos Inscritos & Provas
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {evt.horses.map((h, idx) => (
                        <div key={idx} className="bg-[#f9f7f2] p-3.5 rounded-xl border border-[#e5dfd3] space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-display font-bold text-sm text-[#1e2420]">
                              {h.horseName}
                            </span>
                            <span className="text-xs text-[#5c645e]">
                              Cavaleiro: {h.riderName}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {h.classes.map((c, i) => (
                              <span key={i} className="text-[11px] bg-white border border-[#d8d2c5] text-[#1c3a2d] px-2 py-0.5 rounded-md font-medium">
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Checklist de Equipamento e Material: Tanto Tratador como Cavaleiro podem adicionar e editar */}
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="font-display font-semibold text-sm text-[#1e2420] flex items-center gap-2">
                          <CheckSquare className="w-4 h-4 text-[#1c3a2d]" />
                          <span>O Que Levar / Checklist do Concurso</span>
                        </h4>
                        <p className="text-xs text-[#5c645e]">
                          {pendingCount} itens em falta • {preparedCount} preparados/carregados • {localCount} no local
                        </p>
                      </div>

                      {/* Add Item Button: Tanto Tratador como Cavaleiro podem meter o que tem de levar */}
                      <button
                        type="button"
                        onClick={() => setActiveChecklistModalEventId(evt.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-xs self-start sm:self-auto"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ O Que Levar / Falta no Concurso</span>
                      </button>
                    </div>

                    {/* Filter buttons for checklist */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCompetitionChecklistFilter((prev) => ({ ...prev, [evt.id]: 'todos' }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          currentFilter === 'todos' ? 'bg-[#1c3a2d] text-white' : 'bg-[#f1ede4] text-[#5c645e]'
                        }`}
                      >
                        Todos ({evt.checklist.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompetitionChecklistFilter((prev) => ({ ...prev, [evt.id]: 'pendente' }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          currentFilter === 'pendente' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        ⚠️ O Que Falta ({pendingCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompetitionChecklistFilter((prev) => ({ ...prev, [evt.id]: 'preparado' }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          currentFilter === 'preparado' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-800'
                        }`}
                      >
                        📦 Preparado / Na Carrinha ({preparedCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompetitionChecklistFilter((prev) => ({ ...prev, [evt.id]: 'local' }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          currentFilter === 'local' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        ✓ No Concurso ({localCount})
                      </button>
                    </div>

                    {/* Checklist Items list */}
                    <div className="space-y-2">
                      {filteredChecklist.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#5c645e] bg-[#f9f7f2] rounded-xl">
                          Nenhum item com este filtro.
                        </div>
                      ) : (
                        filteredChecklist.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-[#f1ede4] bg-white hover:border-[#1c3a2d]/30 text-xs shadow-2xs group"
                          >
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  item.status === 'No Local'
                                    ? 'bg-emerald-500'
                                    : item.status === 'Carregado'
                                    ? 'bg-blue-500'
                                    : item.status === 'Preparado'
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500 animate-pulse'
                                }`}
                              />
                              <span className="font-semibold text-[#1e2420] text-sm sm:text-xs">{item.item}</span>
                              <span className="text-[10px] bg-[#f9f7f2] text-[#5c645e] px-2 py-0.5 rounded border border-[#e5dfd3]">
                                {item.category}
                              </span>
                              {item.horseName && (
                                <span className="text-[10px] bg-[#1c3a2d]/10 text-[#1c3a2d] px-2 py-0.5 rounded font-medium">
                                  🐴 {item.horseName}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#f1ede4]">
                              <span className="text-[#5c645e] text-[11px]">
                                Resp: <strong>{item.assignedTo}</strong>
                              </span>

                              {/* Status cycle button */}
                              <button
                                type="button"
                                onClick={() => {
                                  const nextStatusMap: Record<ChecklistItem['status'], ChecklistItem['status']> = {
                                    Pendente: 'Preparado',
                                    Preparado: 'Carregado',
                                    Carregado: 'No Local',
                                    'No Local': 'Pendente',
                                  };
                                  const updated = evt.checklist.map((ci) =>
                                    ci.id === item.id ? { ...ci, status: nextStatusMap[ci.status] } : ci
                                  );
                                  onUpdateChecklist(evt.id, updated);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                                  item.status === 'No Local'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.status === 'Carregado'
                                    ? 'bg-blue-100 text-blue-800'
                                    : item.status === 'Preparado'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {item.status === 'Pendente' ? '⚠️ Falta Levar ➔' : `${item.status} ➔`}
                              </button>

                              {/* Delete item button */}
                              <button
                                type="button"
                                onClick={() => handleDeleteChecklistItem(evt.id, item.id)}
                                className="p-1 text-[#8c948e] hover:text-rose-600 rounded transition-colors cursor-pointer"
                                title="Remover item da checklist"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. SUBTAB: A MINHA EQUIPA & CÓDIGOS DE ACESSO             */}
      {/* ======================================================== */}
      {activeSubTab === 'team' && (
        <div className="space-y-6">
          {/* VIP Business Model Explanation Card — hidden once VIP is active so it doesn't confuse active members */}
          {!vipSubscribed && (
            <div className="bg-gradient-to-r from-amber-50 to-amber-100/60 rounded-2xl border border-amber-200 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0 mt-0.5">
                  <Crown className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-display font-bold text-sm text-[#1e2420] flex items-center gap-2">
                    <span>Modelo VIP do EquiFlow Team: Como Funciona</span>
                    <span className="text-[11px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                      29 € / mês
                    </span>
                  </h4>
                  <p className="text-xs text-[#5c645e] leading-relaxed max-w-2xl">
                    O <strong>Cavaleiro</strong> paga a subscrição mensal para ter acesso VIP ao planeador e gestão dos cavalos.
                    Com o código da equipa, os <strong>tratadores, grooms e proprietários entram com acesso 100% gratuito</strong>,
                    sem precisarem de pagar qualquer mensalidade!
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {userSession.role === 'cavaleiro' || userSession.role === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => setShowVipModal(true)}
                    className="px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>Ativar VIP</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowJoinWithCodeModal(true)}
                    className="px-3.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Entrar com Código do Cavaleiro</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Code sharing highlight card — shown to Cavaleiro/Admin to associate Tratadores */}
          {(userSession.role === 'cavaleiro' || userSession.role === 'admin') && (
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Associação de Equipa em Tempo Real</span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#1e2420]">
                  Código para Associar os Seus Tratadores
                </h3>
                <p className="text-xs sm:text-sm text-[#5c645e] leading-relaxed">
                  Envie este código aos seus tratadores, grooms ou proprietários para ficarem associados à sua equipa.
                  Todas as alterações feitas nos treinos, cavalos, diário de estábulo e concursos aparecem automaticamente para o Cavaleiro e para o Tratador.
                </p>
              </div>

              <div className="md:col-span-4 bg-[#f9f7f2] p-4.5 rounded-xl border border-[#e5dfd3] text-center space-y-3">
                <span className="text-[11px] text-[#5c645e] font-semibold uppercase tracking-wider block">
                  Código Ativo
                </span>
                <div className="font-mono text-2xl font-black text-[#1c3a2d] tracking-widest bg-white py-2 px-3 rounded-lg border border-[#d8d2c5] flex items-center justify-center gap-2">
                  <span>{teamCode}</span>
                  <button
                    type="button"
                    onClick={handleRotateCodeClick}
                    disabled={isRotatingCode}
                    className="p-1 text-[#5c645e] hover:text-[#1c3a2d] rounded cursor-pointer disabled:opacity-50"
                    title="Gerar novo código único da equipa (invalida o anterior)"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRotatingCode ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(teamCode)}
                    className="px-3 py-1.5 bg-white hover:bg-[#f1ede4] border border-[#d8d2c5] text-[#1e2420] text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    {codeCopied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{codeCopied ? 'Copiado!' : 'Copiar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp(teamCode, 'Equipa & Estábulo')}
                    className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Members Roster */}
          <div className="space-y-4">
            <h3 className="font-display font-semibold text-base text-[#1e2420]">
              Membros Ativos & Níveis de Permissão ({teamMembers.length})
            </h3>

            {teamMembers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e5dfd3] p-8 text-center space-y-3">
                <span className="text-4xl">👥</span>
                <h4 className="font-semibold text-sm text-[#1e2420]">Nenhum membro na equipa ainda</h4>
                <p className="text-xs text-[#5c645e] max-w-sm mx-auto">
                  Adiciona tratadores, cavaleiros assistentes ou veterinários para partilhar tarefas e maneio.
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewMemberModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Primeiro Membro</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teamMembers.map((member) => (
                <div
                  key={member.id}
                  className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-display font-semibold text-base text-[#1e2420]">
                          {member.name}
                        </h4>
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#1c3a2d]/10 text-[#1c3a2d] mt-1">
                          {member.role}
                        </span>
                      </div>
                      <div className="w-9 h-9 rounded-full bg-[#f1ede4] flex items-center justify-center font-display font-bold text-sm text-[#1e2420]">
                        {member.name.charAt(0)}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-[#5c645e]">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#9a5b32]" />
                        <span>{member.phone}</span>
                      </div>
                      {member.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-[#9a5b32]" />
                          <span>{member.email}</span>
                        </div>
                      )}
                    </div>

                    {/* Permissions tags */}
                    <div className="pt-2 border-t border-[#f1ede4]">
                      <span className="text-[10px] uppercase font-bold text-[#5c645e] tracking-wider block mb-1.5">
                        Permissões Atribuídas:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {member.permissions.canLogDaily && (
                          <span className="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md font-medium">
                            ✓ Diário Estábulo
                          </span>
                        )}
                        {member.permissions.canEditMedical && (
                          <span className="text-[10px] bg-blue-50 text-blue-800 px-2 py-0.5 rounded-md font-medium">
                            ✓ Ficha Clínica
                          </span>
                        )}
                        {member.permissions.canEditFarrier && (
                          <span className="text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md font-medium">
                            ✓ Ferrador
                          </span>
                        )}
                        {member.permissions.canManageCompetitions && (
                          <span className="text-[10px] bg-purple-50 text-purple-800 px-2 py-0.5 rounded-md font-medium">
                            ✓ Concursos
                          </span>
                        )}
                        {member.permissions.canInviteMembers && (
                          <span className="text-[10px] bg-rose-50 text-rose-800 px-2 py-0.5 rounded-md font-medium">
                            ✓ Gerar Códigos
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#f1ede4] flex items-center justify-between text-xs text-[#5c645e]">
                    <span>Cavalos atribuídos:</span>
                    <span className="font-semibold text-[#1e2420]">
                      {member.assignedHorses.length} {member.assignedHorses.length === 1 ? 'cavalo' : 'cavalos'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. SUBTAB: CALENDÁRIO & ALERTAS INTEGRADOS                */}
      {/* ======================================================== */}
      {activeSubTab === 'calendar' && (
        <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#f1ede4]">
            <div>
              <h3 className="font-display text-xl font-bold text-[#1e2420]">
                Agenda Central & Notificações de Saúde
              </h3>
              <p className="text-xs text-[#5c645e] mt-0.5">
                Acompanhe concursos, vacinas, desparasitações e ferragens programadas para todo o efetivo.
              </p>
            </div>
          </div>

          {/* Alert cards for expiring items */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-800 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display font-bold text-sm text-amber-900">
                  Alerta de Vacinação: Cornet Star Boy
                </h4>
                <p className="text-xs text-amber-800 leading-relaxed">
                  Vacina <strong>Gripe Equina + Tétano</strong> expira a <strong>10/11/2026</strong>. Agendar reforço com o Dr. Afonso Henriques antes do próximo concurso.
                </p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-blue-100 text-blue-800 shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display font-bold text-sm text-blue-900">
                  Próxima Visita do Ferrador: 25/11/2026
                </h4>
                <p className="text-xs text-blue-800 leading-relaxed">
                  Mestre Joaquim Ferrador agendado para Cornet Star Boy e Baloubet Diamond (jogo de crampons para Vilamoura).
                </p>
              </div>
            </div>
          </div>

          {/* Agenda items list */}
          <div className="space-y-3">
            <h4 className="font-display font-semibold text-sm text-[#1e2420]">
              Compromissos dos Próximos 30 Dias
            </h4>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2]">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#1c3a2d] bg-white px-2.5 py-1 rounded-md border border-[#d8d2c5]">
                    25 Nov
                  </span>
                  <div>
                    <span className="font-bold text-[#1e2420] block">Ferrador no Estábulo</span>
                    <span className="text-[#5c645e]">Mestre Joaquim • Revisão de ferraduras para concurso</span>
                  </div>
                </div>
                <span className="font-semibold text-[#1c3a2d]">Estábulo Principal</span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2]">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#1c3a2d] bg-white px-2.5 py-1 rounded-md border border-[#d8d2c5]">
                    26-29 Nov
                  </span>
                  <div>
                    <span className="font-bold text-[#1e2420] block">Vilamoura Champions Tour (Semana 3)</span>
                    <span className="text-[#5c645e]">CSI2* 2 cavalos inscritos • Rodrigo Almeida & Inês Magalhães</span>
                  </div>
                </div>
                <span className="font-semibold text-[#1c3a2d]">Vilamoura</span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2]">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#1c3a2d] bg-white px-2.5 py-1 rounded-md border border-[#d8d2c5]">
                    01 Dez
                  </span>
                  <div>
                    <span className="font-bold text-[#1e2420] block">Ferrador Zimbro d'Atela</span>
                    <span className="text-[#5c645e]">Ferragem de rotina 6 semanas</span>
                  </div>
                </div>
                <span className="font-semibold text-[#1c3a2d]">Quinta Vale do Tejo</span>
              </div>
            </div>
          </div>
        </div>
      )}
      </>
      )}

      {/* ======================================================== */}
      {/* MODAL: EDITAR REGISTO DE TRABALHO (COLABORATIVO)         */}
      {/* ======================================================== */}
      {editingLog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#1c3a2d]" />
                <h3 className="font-display font-bold text-base text-[#1e2420]">
                  Editar Trabalho: {editingLog.horseName}
                </h3>
              </div>
              <button type="button" onClick={() => setEditingLog(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!onUpdateDailyLog) return;
                const form = e.target as HTMLFormElement;
                const fd = new FormData(form);

                const updated: DailyLogEntry = {
                  ...editingLog,
                  activityType: (fd.get('activityType') as ActivityType) || editingLog.activityType,
                  date: (fd.get('date') as string) || editingLog.date,
                  time: (fd.get('time') as string) || editingLog.time,
                  durationMinutes: Number(fd.get('durationMinutes')) || undefined,
                  notes: (fd.get('notes') as string) || editingLog.notes,
                  status: (fd.get('status') as any) || editingLog.status || 'concluido',
                  lastEditedBy: `${userSession.name} (${userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro'})`,
                };

                onUpdateDailyLog(updated);
                setEditingLog(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Estado da Atividade</label>
                <select name="status" defaultValue={editingLog.status || 'concluido'} className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value="concluido">✓ Concluído / Realizado</option>
                  <option value="planeado">⏳ Planeado / Agendado</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tipo de Trabalho</label>
                <select name="activityType" defaultValue={editingLog.activityType} className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value="montado">🏇 Trabalho Montado</option>
                  <option value="guia">🔄 Trabalho à Guia</option>
                  <option value="paddock">🌿 Ida ao Paddock</option>
                  <option value="passeio">🚶‍♂️ Passeio à Mão</option>
                  <option value="lavado">🚿 Banho / Lavagem</option>
                  <option value="escovado">✨ Escovado & Cuidado</option>
                  <option value="alimentacao">🥕 Alimentação / Suplementos</option>
                  <option value="medicacao">💊 Medicação Administrada</option>
                  <option value="tratamento">🩹 Tratamento / Fisioterapia</option>
                  <option value="descanso">🛌 Dia de Descanso</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Data</label>
                  <input name="date" type="date" defaultValue={editingLog.date} className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Duração (minutos)</label>
                  <input name="durationMinutes" type="number" defaultValue={editingLog.durationMinutes || 45} className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Observações & Notas de Treino</label>
                <textarea
                  name="notes"
                  rows={3}
                  defaultValue={editingLog.notes}
                  className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div className="bg-[#f9f7f2] p-2.5 rounded-lg border text-[11px] text-[#5c645e]">
                Registado originalmente por <strong>{editingLog.authorName}</strong>. A alteração ficará gravada em nome de <strong>{userSession.name}</strong>.
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLog(null)}
                  className="flex-1 py-2 bg-[#f1ede4] hover:bg-[#e5dfd3] font-semibold rounded-xl text-[#1e2420] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold rounded-xl cursor-pointer"
                >
                  Guardar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADICIONAR ITEM À CHECKLIST DO CONCURSO (O QUE LEVAR)*/}
      {/* ======================================================== */}
      {activeChecklistModalEventId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#1c3a2d]" />
                <h3 className="font-display font-bold text-base text-[#1e2420]">
                  O Que Levar / Falta no Concurso
                </h3>
              </div>
              <button type="button" onClick={() => setActiveChecklistModalEventId(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <p className="text-xs text-[#5c645e]">
              Tanto o cavaleiro como o tratador podem introduzir os equipamentos, rações ou documentos que precisam de ir na carrinha.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const fd = new FormData(form);
                const itemName = fd.get('item') as string;
                const cat = fd.get('category') as ChecklistItem['category'];
                const resp = fd.get('assignedTo') as string;
                const hName = fd.get('horseName') as string;

                if (!itemName) return;
                handleAddChecklistItem(activeChecklistModalEventId, itemName, cat, resp, hName);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">O que é preciso levar? *</label>
                <input
                  name="item"
                  required
                  placeholder="Ex: Selas de concurso, crampons, manta impermeável, 6 sacos ração..."
                  className="w-full p-2.5 border rounded-lg bg-[#f9f7f2]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Categoria do Equipamento *</label>
                <select name="category" className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value="Selas & Arreios">Selas & Arreios</option>
                  <option value="Têxtil & Mantas">Têxtil & Mantas</option>
                  <option value="Higiene & Farmácia">Higiene & Farmácia</option>
                  <option value="Alimentação">Alimentação & Suplementos</option>
                  <option value="Documentos">Documentos & Passaportes</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Responsável pela Tarefa *</label>
                <select name="assignedTo" defaultValue={userSession.name} className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value={userSession.name}>{userSession.name} ({userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro'})</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                  <option value="Tratador">Tratador Habitual</option>
                  <option value="Cavaleiro">Cavaleiro Responsável</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Para que cavalo? (Opcional)</label>
                <select name="horseName" className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value="">Geral do Concurso (Todos os cavalos)</option>
                  {horses.map((h) => (
                    <option key={h.id} value={h.name}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold rounded-xl text-xs cursor-pointer mt-2"
              >
                Adicionar à Checklist do Concurso
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: FICHA COMPLETA INDIVIDUAL DO CAVALO               */}
      {/* ======================================================== */}
      {selectedHorseForModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e5dfd3] my-8 flex flex-col">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-[#1c3a2d] to-[#254b3b] text-white flex items-start justify-between relative shrink-0">
              <div className="flex items-center gap-4">
                <img
                  src={(activeModalHorse || selectedHorseForModal).photo}
                  alt={(activeModalHorse || selectedHorseForModal).name}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/hero.jpg';
                  }}
                  className="w-16 h-16 rounded-xl object-cover border-2 border-white/30"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-xl sm:text-2xl font-bold">
                      {(activeModalHorse || selectedHorseForModal).name}
                    </h3>
                    <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-full font-semibold">
                      "{(activeModalHorse || selectedHorseForModal).stableName}"
                    </span>
                  </div>
                  <p className="text-xs text-white/80 mt-1">
                    {(activeModalHorse || selectedHorseForModal).breed} • {(activeModalHorse || selectedHorseForModal).gender} • {(activeModalHorse || selectedHorseForModal).age} anos • {(activeModalHorse || selectedHorseForModal).coat}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditHorseModal(activeModalHorse || selectedHorseForModal)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
                  title="Editar todos os dados deste cavalo"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar Cavalo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedHorseForModal(null)}
                  className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dossier Tabs */}
            <div className="border-b border-[#e5dfd3] bg-[#f9f7f2] px-6 flex flex-wrap gap-2 shrink-0">
              {[
                { id: 'identificacao', label: '1. Identificação' },
                { id: 'saude', label: '2. Veterinária & Saúde' },
                { id: 'ferrador', label: '3. Ferrador' },
                { id: 'alimentacao', label: '4. Alimentação' },
                {
                  id: 'treino',
                  label: `5. Concursos & Provas (${activeModalHorse?.competitionHistory?.length || 0})`,
                },
                { id: 'documentos', label: '6. Documentos' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveHorseDossierTab(tab.id as any)}
                  className={`py-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                    activeHorseDossierTab === tab.id
                      ? 'border-[#1c3a2d] text-[#1c3a2d]'
                      : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Dossier Content */}
            <div className="p-6 space-y-6 flex-1 text-xs">
              {/* 1. IDENTIFICAÇÃO */}
              {activeHorseDossierTab === 'identificacao' && activeModalHorse && (
                <div className="space-y-4">
                  {dossierShareNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{dossierShareNotice}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[#5c645e]">
                      Podes alterar qualquer dado deste cavalo, incluindo o Cavaleiro e o Tratador, quando quiseres.
                    </p>
                    <button
                      type="button"
                      onClick={() => openEditHorseModal(activeModalHorse)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar Identificação, Cavaleiro &amp; Tratador</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <span className="text-[#5c645e] block">Data de Nascimento:</span>
                      <span className="font-semibold text-[#1e2420] text-sm">{activeModalHorse.birthDate}</span>
                    </div>
                    <div className="bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <span className="text-[#5c645e] block">Número Microchip:</span>
                      <span className="font-mono font-semibold text-[#1e2420] text-sm">{activeModalHorse.microchip}</span>
                    </div>
                    <div className="bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <span className="text-[#5c645e] block">Passaporte / Livro:</span>
                      <span className="font-semibold text-[#1e2420] text-sm">{activeModalHorse.passportNumber}</span>
                    </div>
                    <div className="bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <span className="text-[#5c645e] block">Proprietário:</span>
                      <span className="font-semibold text-[#1e2420] text-sm">{activeModalHorse.ownerName}</span>
                    </div>
                    <div className="bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <span className="text-[#5c645e] block">Cavaleiro Responsável:</span>
                      <span className="font-semibold text-[#1e2420] text-sm">{activeModalHorse.riderName}</span>
                    </div>
                    <div className="bg-[#f9f7f2] p-3 rounded-xl border border-[#e5dfd3]">
                      <span className="text-[#5c645e] block">Tratador Habitual:</span>
                      <span className="font-semibold text-[#1e2420] text-sm">{activeModalHorse.groomName}</span>
                    </div>
                  </div>

                  {activeModalHorse.studbook && (
                    <div className="p-3 bg-white border border-[#e5dfd3] rounded-xl">
                      <span className="text-[#5c645e] block font-semibold mb-1">Livro Genealógico &amp; Ascendência:</span>
                      <p className="text-[#1e2420]">{activeModalHorse.studbook}</p>
                    </div>
                  )}
                </div>
              )}

              {/* 2. VETERINÁRIA & SAÚDE */}
              {activeHorseDossierTab === 'saude' && activeModalHorse && (
                <div className="space-y-6">
                  {dossierShareNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{dossierShareNotice}</span>
                    </div>
                  )}

                  {/* Vet contact (Editable) */}
                  <div className="bg-[#f9f7f2] p-4 rounded-xl border border-[#e5dfd3] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[#5c645e] block">Veterinário Habitual:</span>
                        <span className="font-semibold text-[#1e2420] text-sm">
                          {activeModalHorse.vetName || 'Não definido'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeModalHorse.vetPhone && (
                          <a
                            href={`tel:${activeModalHorse.vetPhone}`}
                            className="px-3 py-1.5 bg-[#1c3a2d] text-white rounded-lg font-semibold flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{activeModalHorse.vetPhone}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setVetNameInput(activeModalHorse.vetName || '');
                            setVetPhoneInput(activeModalHorse.vetPhone || '');
                            setEditingVet((prev) => !prev);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#d8d2c5] hover:border-[#1c3a2d] text-[#1e2420] font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#1c3a2d]" />
                          <span>{editingVet ? 'Cancelar' : 'Alterar Veterinário'}</span>
                        </button>
                      </div>
                    </div>

                    {editingVet && (
                      <form onSubmit={handleSaveVetContact} className="pt-2 border-t border-[#e5dfd3] grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={vetNameInput}
                          onChange={(e) => setVetNameInput(e.target.value)}
                          placeholder="Nome do Veterinário / Clínica"
                          className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                        />
                        <input
                          type="tel"
                          value={vetPhoneInput}
                          onChange={(e) => setVetPhoneInput(e.target.value)}
                          placeholder="Telemóvel (+351 ...)"
                          className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-2 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs cursor-pointer"
                        >
                          Guardar Veterinário
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Vaccines */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                        💉 Registo de Vacinas ({activeModalHorse.vaccines?.length || 0})
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setVacVet(activeModalHorse.vetName || '');
                          setShowAddVaccineForm((prev) => !prev);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showAddVaccineForm ? 'Fechar' : 'Adicionar Vacina'}</span>
                      </button>
                    </div>

                    {showAddVaccineForm && (
                      <form onSubmit={handleAddVaccine} className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Nome da Vacina *</label>
                            <input
                              type="text"
                              required
                              value={vacName}
                              onChange={(e) => setVacName(e.target.value)}
                              placeholder="Ex: Gripe Equina + Tétano / Rinopneumonia"
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Veterinário</label>
                            <input
                              type="text"
                              value={vacVet}
                              onChange={(e) => setVacVet(e.target.value)}
                              placeholder="Nome do veterinário"
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Data Administrada *</label>
                            <input
                              type="date"
                              required
                              value={vacDate}
                              onChange={(e) => setVacDate(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Próxima Dose</label>
                            <input
                              type="date"
                              value={vacNextDate}
                              onChange={(e) => setVacNextDate(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <select
                            value={vacStatus}
                            onChange={(e) => setVacStatus(e.target.value as VaccineRecord['status'])}
                            className="px-3 py-1.5 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          >
                            <option value="Válida">Válida</option>
                            <option value="A expirar">A expirar</option>
                            <option value="Expirada">Expirada</option>
                          </select>
                          <button
                            type="submit"
                            className="px-4 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs cursor-pointer"
                          >
                            Guardar Vacina
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {(!activeModalHorse.vaccines || activeModalHorse.vaccines.length === 0) ? (
                        <p className="text-[11px] text-[#5c645e] italic">Sem vacinas registadas.</p>
                      ) : (
                        activeModalHorse.vaccines.map((v) => (
                          <div key={v.id} className="p-3 rounded-xl border border-[#e5dfd3] bg-white flex items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-[#1e2420] block">{v.name}</span>
                              <span className="text-[#5c645e] text-[11px]">
                                Administrada: {v.dateAdministered} • Veterinário: {v.veterinarian}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                v.status === 'Válida' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                Próxima: {v.nextDueDate} ({v.status})
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveVaccine(v.id)}
                                className="p-1 rounded-lg text-[#5c645e] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Remover vacina"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Medical History & Treatments */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                        🩺 Tratamentos, Exames &amp; Histórico Clínico ({activeModalHorse.medicalHistory?.length || 0})
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setMedVet(activeModalHorse.vetName || '');
                          setShowAddMedicalForm((prev) => !prev);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showAddMedicalForm ? 'Fechar' : 'Adicionar Tratamento'}</span>
                      </button>
                    </div>

                    {showAddMedicalForm && (
                      <form onSubmit={handleAddMedicalRecord} className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Data *</label>
                            <input
                              type="date"
                              required
                              value={medDate}
                              onChange={(e) => setMedDate(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Tipo *</label>
                            <select
                              value={medType}
                              onChange={(e) => setMedType(e.target.value as MedicalRecord['type'])}
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            >
                              <option value="Consulta">Consulta</option>
                              <option value="Desparasitação">Desparasitação</option>
                              <option value="Exame / Raio-X">Exame / Raio-X</option>
                              <option value="Lesão">Lesão / Infiltração</option>
                              <option value="Cirurgia">Cirurgia</option>
                              <option value="Outro">Outro Tratamento (Fisioterapia, Osteopatia, Dentista...)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">Veterinário / Especialista</label>
                            <input
                              type="text"
                              value={medVet}
                              onChange={(e) => setMedVet(e.target.value)}
                              placeholder="Nome do vet ou terapeuta"
                              className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Diagnóstico / Motivo *</label>
                          <input
                            type="text"
                            required
                            value={medDiagnosis}
                            onChange={(e) => setMedDiagnosis(e.target.value)}
                            placeholder="Ex: Revisão dentária / Desparasitação / Tendinite membro anterior"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Tratamento Feito *</label>
                          <textarea
                            rows={2}
                            required
                            value={medTreatment}
                            onChange={(e) => setMedTreatment(e.target.value)}
                            placeholder="Descreve o tratamento efetuado, ondas de choque, infiltração, osteopatia, repouso..."
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs resize-none"
                          />
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            value={medMedication}
                            onChange={(e) => setMedMedication(e.target.value)}
                            placeholder="Medicação / dosagem (opcional)"
                            className="flex-1 px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs cursor-pointer shrink-0"
                          >
                            Guardar Tratamento
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {(!activeModalHorse.medicalHistory || activeModalHorse.medicalHistory.length === 0) ? (
                        <p className="text-[11px] text-[#5c645e] italic">
                          Sem tratamentos registados ainda. Carrega em &quot;Adicionar Tratamento&quot; para guardar todo o histórico.
                        </p>
                      ) : (
                        activeModalHorse.medicalHistory.map((m) => (
                          <div key={m.id} className="p-3 rounded-xl border border-[#e5dfd3] bg-white space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#1c3a2d]">{m.type} — {m.date}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[#5c645e]">{m.veterinarian}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMedicalRecord(m.id)}
                                  className="p-1 rounded-lg text-[#5c645e] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title="Remover tratamento"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-[#1e2420]"><strong>Diagnóstico / Motivo:</strong> {m.diagnosis}</p>
                            <p className="text-[#5c645e]"><strong>Tratamento feito:</strong> {m.treatment}</p>
                            {m.currentMedication && (
                              <p className="text-amber-800 bg-amber-50 px-2 py-1 rounded-lg text-[11px]">
                                💊 <strong>Medicação:</strong> {m.currentMedication}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. FERRADOR */}
              {activeHorseDossierTab === 'ferrador' && activeModalHorse && (
                <div className="space-y-4">
                  {dossierShareNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{dossierShareNotice}</span>
                    </div>
                  )}

                  {/* Farrier contact (Editable) */}
                  <div className="bg-[#f9f7f2] p-4 rounded-xl border border-[#e5dfd3] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[#5c645e] block">Ferrador Responsável:</span>
                        <span className="font-semibold text-[#1e2420] text-sm">
                          {activeModalHorse.farrierName || 'Não definido'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeModalHorse.farrierPhone && (
                          <a
                            href={`tel:${activeModalHorse.farrierPhone}`}
                            className="px-3 py-1.5 bg-[#1c3a2d] text-white rounded-lg font-semibold flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{activeModalHorse.farrierPhone}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setFarrierNameInput(activeModalHorse.farrierName || '');
                            setFarrierPhoneInput(activeModalHorse.farrierPhone || '');
                            setEditingFarrier((prev) => !prev);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#d8d2c5] hover:border-[#1c3a2d] text-[#1e2420] font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#1c3a2d]" />
                          <span>{editingFarrier ? 'Cancelar' : 'Alterar Ferrador'}</span>
                        </button>
                      </div>
                    </div>

                    {editingFarrier && (
                      <form onSubmit={handleSaveFarrierContact} className="pt-2 border-t border-[#e5dfd3] grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={farrierNameInput}
                          onChange={(e) => setFarrierNameInput(e.target.value)}
                          placeholder="Nome do Ferrador"
                          className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                        />
                        <input
                          type="tel"
                          value={farrierPhoneInput}
                          onChange={(e) => setFarrierPhoneInput(e.target.value)}
                          placeholder="Telemóvel (+351 ...)"
                          className="px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-2 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs cursor-pointer"
                        >
                          Guardar Ferrador
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Farrier History & Shoeing Treatments */}
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                      🔨 Histórico de Ferragens &amp; Cascos ({activeModalHorse.farrierHistory?.length || 0})
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setFarNameRec(activeModalHorse.farrierName || '');
                        setShowAddFarrierForm((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddFarrierForm ? 'Fechar' : 'Registar Ferragem'}</span>
                    </button>
                  </div>

                  {showAddFarrierForm && (
                    <form onSubmit={handleAddFarrierRecord} className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Data da Ferragem *</label>
                          <input
                            type="date"
                            required
                            value={farDate}
                            onChange={(e) => setFarDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Próxima Ferragem</label>
                          <input
                            type="date"
                            value={farNextDate}
                            onChange={(e) => setFarNextDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Ferrador</label>
                          <input
                            type="text"
                            value={farNameRec}
                            onChange={(e) => setFarNameRec(e.target.value)}
                            placeholder="Nome do ferrador"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Tipo de Ferradura / Trabalho *</label>
                          <input
                            type="text"
                            required
                            value={farShoeingType}
                            onChange={(e) => setFarShoeingType(e.target.value)}
                            placeholder="Ex: Ferragem a quente c/ palmilhas / Ortopédica / Aparagem"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Condição dos Cascos</label>
                          <input
                            type="text"
                            value={farHoofCondition}
                            onChange={(e) => setFarHoofCondition(e.target.value)}
                            placeholder="Ex: Cascos saudáveis / Secos / Fissura anterior direito"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={farNotes}
                          onChange={(e) => setFarNotes(e.target.value)}
                          placeholder="Notas / recomendações (ex: aplicar óleo de cascos 3x/semana)"
                          className="flex-1 px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold text-xs cursor-pointer shrink-0"
                        >
                          Guardar Ferragem
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2">
                    {(!activeModalHorse.farrierHistory || activeModalHorse.farrierHistory.length === 0) ? (
                      <p className="text-[11px] text-[#5c645e] italic">
                        Sem ferragens registadas ainda. Carrega em &quot;Registar Ferragem&quot; acima.
                      </p>
                    ) : (
                      activeModalHorse.farrierHistory.map((f) => (
                        <div key={f.id} className="p-4 rounded-xl border border-[#e5dfd3] bg-white space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#1e2420]">
                              Ferragem: {f.date} • {f.farrierName}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-semibold">
                                Próxima prevista: {f.nextDate}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveFarrierRecord(f.id)}
                                className="p-1 rounded-lg text-[#5c645e] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Remover ferragem"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-[#1e2420]"><strong>Tipo de ferradura:</strong> {f.shoeingType}</p>
                          <p className="text-[#5c645e]"><strong>Condição dos cascos:</strong> {f.hoofCondition}</p>
                          {f.notes && <p className="text-amber-800 bg-amber-50 p-2 rounded-lg">⚠️ {f.notes}</p>}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 4. ALIMENTAÇÃO */}
              {activeHorseDossierTab === 'alimentacao' && activeModalHorse && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[#5c645e]">
                      Plano alimentar, suplementos, alergias e notas especiais de maneio.
                    </p>
                    <button
                      type="button"
                      onClick={() => openEditHorseModal(activeModalHorse)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar Alimentação &amp; Maneio</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-[#e5dfd3] bg-white space-y-2">
                      <span className="font-semibold text-sm text-[#1e2420] block">🌾 Ração &amp; Feno</span>
                      <p><strong>Concentrado:</strong> {activeModalHorse.feedingPlan.concentrate}</p>
                      <p><strong>Forragem:</strong> {activeModalHorse.feedingPlan.forage}</p>
                      <p><strong>Refeições diárias:</strong> {activeModalHorse.feedingPlan.portionsPerDay} porções</p>
                      <p><strong>Horários:</strong> {activeModalHorse.feedingPlan.schedule}</p>
                    </div>

                    <div className="p-4 rounded-xl border border-[#e5dfd3] bg-white space-y-2">
                      <span className="font-semibold text-sm text-[#1e2420] block">🧪 Suplementação &amp; Alergias</span>
                      <p><strong>Suplementos:</strong> {activeModalHorse.feedingPlan.supplements}</p>
                      <p className="text-rose-700"><strong>Alergias:</strong> {activeModalHorse.feedingPlan.allergies}</p>
                      <p className="text-amber-800"><strong>Notas de Maneio:</strong> {activeModalHorse.feedingPlan.specialNotes}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. CONCURSOS & PROVAS (PALMARÉS DO CAVALO) */}
              {activeHorseDossierTab === 'treino' && activeModalHorse && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-sm text-[#1e2420]">
                        🏆 Histórico &amp; Palmarés de Concursos
                      </h4>
                      <p className="text-[11px] text-[#5c645e]">
                        Regista todos os concursos feitos com {activeModalHorse.name} — ficam guardados na nuvem e incluídos ao imprimir ou partilhar a ficha.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHcRiderName(activeModalHorse.riderName || userSession.name);
                        setShowAddHorseCompForm((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddHorseCompForm ? 'Fechar Formulário' : 'Registar Concurso'}</span>
                    </button>
                  </div>

                  {dossierShareNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{dossierShareNotice}</span>
                    </div>
                  )}

                  {showAddHorseCompForm && (
                    <form
                      onSubmit={handleAddHorseCompetition}
                      className="p-4 rounded-2xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Nome do Concurso *
                          </label>
                          <input
                            type="text"
                            required
                            value={hcEventName}
                            onChange={(e) => setHcEventName(e.target.value)}
                            placeholder="Ex: CSN-A Vilamoura / CSI2* Vejer"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Data *
                          </label>
                          <input
                            type="date"
                            required
                            value={hcDate}
                            onChange={(e) => setHcDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Local / Centro Hípico
                          </label>
                          <input
                            type="text"
                            value={hcLocation}
                            onChange={(e) => setHcLocation(e.target.value)}
                            placeholder="Ex: Vilamoura Equestrian Centre / SHP"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Prova / Altura / Categoria *
                          </label>
                          <input
                            type="text"
                            required
                            value={hcCategory}
                            onChange={(e) => setHcCategory(e.target.value)}
                            placeholder="Ex: 1,20m / 1,30m / Grande Prémio / Dressage"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Classificação / Resultado
                          </label>
                          <input
                            type="text"
                            value={hcRanking}
                            onChange={(e) => setHcRanking(e.target.value)}
                            placeholder="Ex: 1.º Lugar • Sem Faltas / 68,5%"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Cavaleiro
                          </label>
                          <input
                            type="text"
                            value={hcRiderName}
                            onChange={(e) => setHcRiderName(e.target.value)}
                            placeholder="Nome do cavaleiro"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Faltas / Penalizações
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={hcFaults}
                            onChange={(e) => setHcFaults(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                            Tempo (opcional)
                          </label>
                          <input
                            type="text"
                            value={hcTime}
                            onChange={(e) => setHcTime(e.target.value)}
                            placeholder="Ex: 64.20s"
                            className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#1e2420] mb-1">
                          Notas da Prova (opcional)
                        </label>
                        <input
                          type="text"
                          value={hcNotes}
                          onChange={(e) => setHcNotes(e.target.value)}
                          placeholder="Ex: Excelente resposta na água e oxer final"
                          className="w-full px-3 py-2 rounded-lg border border-[#e5dfd3] bg-white text-xs focus:outline-none focus:border-[#1c3a2d]"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddHorseCompForm(false)}
                          className="px-3 py-1.5 rounded-lg border border-[#e5dfd3] bg-white text-[#5c645e] text-xs font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold cursor-pointer"
                        >
                          Guardar Concurso
                        </button>
                      </div>
                    </form>
                  )}

                  {(!activeModalHorse.competitionHistory ||
                    activeModalHorse.competitionHistory.length === 0) ? (
                    <div className="p-6 rounded-2xl border border-dashed border-[#d8d2c5] bg-[#fdfcf9] text-center space-y-2">
                      <Award className="w-7 h-7 text-[#9a5b32] mx-auto opacity-70" />
                      <p className="text-xs font-semibold text-[#1e2420]">
                        Ainda não há concursos registados para {activeModalHorse.name}.
                      </p>
                      <p className="text-[11px] text-[#5c645e]">
                        Carrega em &quot;Registar Concurso&quot; acima para adicionar o histórico de provas e classificações.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {activeModalHorse.competitionHistory.map((c) => (
                        <div
                          key={c.id}
                          className="p-3.5 rounded-xl border border-[#e5dfd3] bg-white flex items-start justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <span className="font-bold text-[#1e2420] block">
                              {c.eventName} ({c.date})
                            </span>
                            <span className="text-[#5c645e] block">
                              {c.classCategory}
                              {c.location ? ` • ${c.location}` : ''} • Cavaleiro: {c.riderName}
                            </span>
                            {c.notes && (
                              <p className="text-[11px] text-[#5c645e] mt-1 italic">{c.notes}</p>
                            )}
                          </div>
                          <div className="flex items-start gap-2 shrink-0">
                            <div className="text-right">
                              <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg block">
                                {c.ranking || 'Concluído'}
                              </span>
                              <span className="text-[11px] text-[#5c645e] mt-0.5 block">
                                {c.faults} faltas {c.time ? `• ${c.time}` : ''}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveHorseCompetition(c.id)}
                              className="p-1.5 rounded-lg text-[#5c645e] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Remover concurso"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 6. DOCUMENTOS */}
              {activeHorseDossierTab === 'documentos' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-sm text-[#1e2420] block">Passaporte & Registo Oficial</span>
                      <span className="text-xs text-[#5c645e]">{selectedHorseForModal.passportNumber}</span>
                    </div>
                    <span className="text-xs px-3 py-1.5 bg-white border border-[#d8d2c5] rounded-lg font-semibold text-[#1c3a2d]">
                      Anexo Digital Ativo
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#f9f7f2] border-t border-[#e5dfd3] flex flex-wrap items-center justify-between gap-2 shrink-0">
              {activeModalHorse && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printHorseDossier(activeModalHorse)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#1c3a2d]/30 text-[#1c3a2d] hover:bg-[#1c3a2d] hover:text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerShareHorse(activeModalHorse)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#e5dfd3] text-[#1e2420] hover:bg-[#f1ede4] text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#1c3a2d]" />
                    <span>Partilhar Ficha</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openHorseWhatsAppShare(activeModalHorse)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelectedHorseForModal(null)}
                className="px-5 py-2 bg-[#1c3a2d] text-white font-semibold rounded-xl text-xs hover:bg-[#142a20] cursor-pointer ml-auto"
              >
                Fechar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NOVO CAVALO */}
      {showNewHorseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                🐴 Registar Novo Cavalo no EquiFlow Team
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewHorseModal(false);
                  setNewHorsePhoto('');
                }}
                className="cursor-pointer"
              >
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <datalist id="equiflow-team-people-new">
              {teamPeopleSuggestions.map((person) => (
                <option key={person} value={person} />
              ))}
            </datalist>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const fd = new FormData(form);
                const ownerInput = newHorseOwner.trim();
                const riderInput = newHorseRider.trim();
                const groomInput = newHorseGroom.trim();
                const photoUrlInput = ((fd.get('photo') as string) || '').trim();
                const newHorse: Horse = {
                  id: `horse-${Date.now()}`,
                  name: ((fd.get('name') as string) || '').trim() || 'Novo Cavalo',
                  stableName: ((fd.get('stableName') as string) || '').trim() || 'Sem apelido',
                  photo:
                    newHorsePhoto ||
                    photoUrlInput ||
                    'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=800&q=80',
                  birthDate: (fd.get('birthDate') as string) || '2020-01-01',
                  age: Number(fd.get('age')) || 6,
                  breed: ((fd.get('breed') as string) || '').trim() || 'Warmblood',
                  gender: (fd.get('gender') as any) || 'Castrado',
                  coat: ((fd.get('coat') as string) || '').trim() || 'Castanho',
                  microchip: ((fd.get('microchip') as string) || '').trim() || 'Por preencher',
                  studbook: ((fd.get('studbook') as string) || '').trim() || undefined,
                  ownerName: ownerInput || 'A atribuir',
                  riderName: riderInput || 'A atribuir',
                  groomName: groomInput || 'A atribuir',
                  passportNumber: ((fd.get('passportNumber') as string) || '').trim() || 'Por preencher',
                  vetName: ((fd.get('vetName') as string) || '').trim() || 'Dr. Veterinário',
                  vetPhone: ((fd.get('vetPhone') as string) || '').trim() || '',
                  farrierName: ((fd.get('farrierName') as string) || '').trim() || 'Mestre Ferrador',
                  farrierPhone: ((fd.get('farrierPhone') as string) || '').trim() || '',
                  feedingPlan: {
                    concentrate: ((fd.get('concentrate') as string) || '').trim() || '3 kg/dia',
                    forage: ((fd.get('forage') as string) || '').trim() || 'Feno à discrição',
                    portionsPerDay: Number(fd.get('portionsPerDay')) || 3,
                    schedule: ((fd.get('schedule') as string) || '').trim() || '08:00 • 13:00 • 19:30',
                    supplements: ((fd.get('supplements') as string) || '').trim() || 'Nenhum',
                    allergies: ((fd.get('allergies') as string) || '').trim() || 'Nenhuma',
                    specialNotes: ((fd.get('specialNotes') as string) || '').trim() || 'Sem notas especiais',
                  },
                  vaccines: [],
                  farrierHistory: [],
                  medicalHistory: [],
                  competitionHistory: [],
                };
                onAddHorse(newHorse);
                setNewHorsePhoto('');
                setNewHorseOwner('');
                setNewHorseRider('');
                setNewHorseGroom('');
                setShowNewHorseModal(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Nome Completo do Cavalo *</label>
                  <input name="name" required placeholder="Ex: Cornet de Semilly" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nome de Estábulo</label>
                  <input name="stableName" placeholder="Ex: Cornet" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2.5">
                <p className="font-bold text-[#1c3a2d] text-[11px] uppercase tracking-wide">
                  👤 Quem é o Cavaleiro, Tratador e Proprietário?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="font-semibold text-[#1e2420]">Cavaleiro</label>
                      {userSession.name && (
                        <button
                          type="button"
                          onClick={() => setNewHorseRider(userSession.name)}
                          className="text-[10px] font-bold text-[#1c3a2d] bg-white hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Sou eu
                        </button>
                      )}
                    </div>
                    <input
                      name="riderName"
                      list="equiflow-team-people-new"
                      value={newHorseRider}
                      onChange={(e) => setNewHorseRider(e.target.value)}
                      placeholder="Escreve o nome do cavaleiro"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="font-semibold text-[#1e2420]">Tratador</label>
                      {userSession.name && (
                        <button
                          type="button"
                          onClick={() => setNewHorseGroom(userSession.name)}
                          className="text-[10px] font-bold text-[#1c3a2d] bg-white hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Sou eu
                        </button>
                      )}
                    </div>
                    <input
                      name="groomName"
                      list="equiflow-team-people-new"
                      value={newHorseGroom}
                      onChange={(e) => setNewHorseGroom(e.target.value)}
                      placeholder="Escreve o nome do tratador"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="font-semibold text-[#1e2420]">Proprietário</label>
                      {userSession.name && (
                        <button
                          type="button"
                          onClick={() => setNewHorseOwner(userSession.name)}
                          className="text-[10px] font-bold text-[#1c3a2d] bg-white hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Sou eu
                        </button>
                      )}
                    </div>
                    <input
                      name="ownerName"
                      list="equiflow-team-people-new"
                      value={newHorseOwner}
                      onChange={(e) => setNewHorseOwner(e.target.value)}
                      placeholder="Escreve o nome do proprietário"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Raça *</label>
                  <input name="breed" required placeholder="KWPN, PSL, SF" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sexo *</label>
                  <select name="gender" defaultValue="Castrado" className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                    <option value="Garanhão">Garanhão</option>
                    <option value="Égua">Égua</option>
                    <option value="Castrado">Castrado</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Idade (anos)</label>
                  <input name="age" type="number" min={0} max={45} defaultValue={7} className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Pelagem</label>
                  <input name="coat" placeholder="Castanho, Tordilho" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Data de Nascimento</label>
                  <input name="birthDate" type="date" defaultValue="2020-01-01" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nº Microchip</label>
                  <input name="microchip" placeholder="985141..." className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Passaporte / FEI</label>
                  <input name="passportNumber" placeholder="FEI 106..." className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Livro Genealógico / Studbook (Opcional)</label>
                  <input name="studbook" placeholder="Ex: Pai x Mãe (KWPN)" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Foto do Cavalo (Carregar ou URL)</label>
                  <div className="flex items-center gap-2">
                    <input
                      name="photo"
                      value={newHorsePhoto}
                      onChange={(e) => setNewHorsePhoto(e.target.value)}
                      placeholder="https://... ou escolhe foto"
                      className="flex-1 p-2 border rounded-lg bg-[#f9f7f2]"
                    />
                    <label className="px-2.5 py-2 bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1c3a2d] font-semibold rounded-lg cursor-pointer shrink-0">
                      Foto
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleHorsePhotoUpload(e, setNewHorsePhoto)}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#5c645e]">
                Podes alterar todos os dados (cavaleiro, tratador, alimentação, veterinário, ferrador, foto, etc.) a qualquer momento depois de criar a ficha.
              </p>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1c3a2d] text-white font-semibold rounded-xl text-xs hover:bg-[#142a20] cursor-pointer mt-1"
              >
                Guardar e Criar Ficha
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR CAVALO (ALTERAR TUDO A QUALQUER MOMENTO) */}
      {editingHorse && (
        <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <div className="flex items-center gap-3">
                <img
                  src={editHorsePhoto || editingHorse.photo}
                  alt={editingHorse.name}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/hero.jpg';
                  }}
                  className="w-11 h-11 rounded-xl object-cover border border-[#e5dfd3]"
                />
                <div>
                  <h3 className="font-display font-bold text-base text-[#1e2420]">
                    ✏️ Editar Ficha do Cavalo: {editingHorse.name}
                  </h3>
                  <p className="text-[11px] text-[#5c645e]">
                    Altera qualquer campo — tudo fica guardado de imediato na base de dados da equipa.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingHorse(null)}
                className="cursor-pointer p-1 rounded-lg hover:bg-[#f1ede4]"
              >
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <datalist id="equiflow-team-people-edit">
              {teamPeopleSuggestions.map((person) => (
                <option key={person} value={person} />
              ))}
            </datalist>

            <form
              key={editingHorse.id}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const updatedHorse: Horse = {
                  ...editingHorse,
                  name: ((fd.get('name') as string) || '').trim() || editingHorse.name,
                  stableName: ((fd.get('stableName') as string) || '').trim() || editingHorse.stableName,
                  photo: editHorsePhoto.trim() || editingHorse.photo,
                  breed: ((fd.get('breed') as string) || '').trim() || editingHorse.breed,
                  gender: (fd.get('gender') as Horse['gender']) || editingHorse.gender,
                  age: Number(fd.get('age')) || editingHorse.age,
                  birthDate: (fd.get('birthDate') as string) || editingHorse.birthDate,
                  coat: ((fd.get('coat') as string) || '').trim() || editingHorse.coat,
                  microchip: ((fd.get('microchip') as string) || '').trim() || 'Por preencher',
                  passportNumber: ((fd.get('passportNumber') as string) || '').trim() || 'Por preencher',
                  studbook: ((fd.get('studbook') as string) || '').trim() || undefined,
                  ownerName: editHorseOwner.trim() || 'A atribuir',
                  riderName: editHorseRider.trim() || 'A atribuir',
                  groomName: editHorseGroom.trim() || 'A atribuir',
                  vetName: ((fd.get('vetName') as string) || '').trim() || 'Dr. Veterinário',
                  vetPhone: ((fd.get('vetPhone') as string) || '').trim(),
                  farrierName: ((fd.get('farrierName') as string) || '').trim() || 'Mestre Ferrador',
                  farrierPhone: ((fd.get('farrierPhone') as string) || '').trim(),
                  feedingPlan: {
                    concentrate: ((fd.get('concentrate') as string) || '').trim() || '3 kg/dia',
                    forage: ((fd.get('forage') as string) || '').trim() || 'Feno à discrição',
                    portionsPerDay: Math.max(1, Number(fd.get('portionsPerDay')) || 3),
                    schedule: ((fd.get('schedule') as string) || '').trim() || '08:00 • 13:00 • 19:30',
                    supplements: ((fd.get('supplements') as string) || '').trim() || 'Nenhum',
                    allergies: ((fd.get('allergies') as string) || '').trim() || 'Nenhuma',
                    specialNotes: ((fd.get('specialNotes') as string) || '').trim() || 'Sem notas especiais',
                  },
                };
                onUpdateHorse?.(updatedHorse);
                if (selectedHorseForModal && selectedHorseForModal.id === updatedHorse.id) {
                  setSelectedHorseForModal(updatedHorse);
                }
                setEditingHorse(null);
                flashDossierNotice(`Ficha de "${updatedHorse.name}" atualizada e guardada na base de dados!`);
              }}
              className="space-y-4 text-xs"
            >
              {/* Secção 1: Identificação */}
              <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-3">
                <p className="font-bold text-[#1c3a2d] text-[11px] uppercase tracking-wide">
                  1. Identificação &amp; Foto
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Nome Completo do Cavalo *</label>
                    <input
                      name="name"
                      required
                      defaultValue={editingHorse.name}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Nome de Estábulo</label>
                    <input
                      name="stableName"
                      defaultValue={editingHorse.stableName}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Raça *</label>
                    <input
                      name="breed"
                      required
                      defaultValue={editingHorse.breed}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Sexo</label>
                    <select
                      name="gender"
                      defaultValue={editingHorse.gender}
                      className="w-full p-2 border rounded-lg bg-white"
                    >
                      <option value="Garanhão">Garanhão</option>
                      <option value="Égua">Égua</option>
                      <option value="Castrado">Castrado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Idade (anos)</label>
                    <input
                      name="age"
                      type="number"
                      min={0}
                      max={45}
                      defaultValue={editingHorse.age}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Pelagem</label>
                    <input
                      name="coat"
                      defaultValue={editingHorse.coat}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Data de Nascimento</label>
                    <input
                      name="birthDate"
                      type="date"
                      defaultValue={editingHorse.birthDate}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Nº Microchip</label>
                    <input
                      name="microchip"
                      defaultValue={editingHorse.microchip}
                      className="w-full p-2 border rounded-lg bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Passaporte / FEI</label>
                    <input
                      name="passportNumber"
                      defaultValue={editingHorse.passportNumber}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Livro Genealógico / Studbook</label>
                    <input
                      name="studbook"
                      defaultValue={editingHorse.studbook || ''}
                      placeholder="Ex: Pai x Mãe (KWPN / PSL)"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Foto do Cavalo (URL ou Carregar)</label>
                    <div className="flex items-center gap-2">
                      <input
                        value={editHorsePhoto}
                        onChange={(e) => setEditHorsePhoto(e.target.value)}
                        placeholder="https://... ou carrega do dispositivo"
                        className="flex-1 p-2 border rounded-lg bg-white"
                      />
                      <label className="px-2.5 py-2 bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold rounded-lg cursor-pointer shrink-0">
                        Carregar
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleHorsePhotoUpload(e, setEditHorsePhoto)}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secção 2: Equipa Responsável */}
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
                <p className="font-bold text-[#1c3a2d] text-[11px] uppercase tracking-wide">
                  2. Equipa Responsável (Proprietário, Cavaleiro, Tratador, Vet &amp; Ferrador)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="font-semibold text-[#1e2420]">Cavaleiro Responsável</label>
                      {userSession.name && (
                        <button
                          type="button"
                          onClick={() => setEditHorseRider(userSession.name)}
                          className="text-[10px] font-bold text-[#1c3a2d] bg-white hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Sou eu
                        </button>
                      )}
                    </div>
                    <input
                      name="riderName"
                      list="equiflow-team-people-edit"
                      value={editHorseRider}
                      onChange={(e) => setEditHorseRider(e.target.value)}
                      placeholder="Escreve o nome do cavaleiro"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="font-semibold text-[#1e2420]">Tratador Habitual</label>
                      {userSession.name && (
                        <button
                          type="button"
                          onClick={() => setEditHorseGroom(userSession.name)}
                          className="text-[10px] font-bold text-[#1c3a2d] bg-white hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Sou eu
                        </button>
                      )}
                    </div>
                    <input
                      name="groomName"
                      list="equiflow-team-people-edit"
                      value={editHorseGroom}
                      onChange={(e) => setEditHorseGroom(e.target.value)}
                      placeholder="Escreve o nome do tratador"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="font-semibold text-[#1e2420]">Proprietário</label>
                      {userSession.name && (
                        <button
                          type="button"
                          onClick={() => setEditHorseOwner(userSession.name)}
                          className="text-[10px] font-bold text-[#1c3a2d] bg-white hover:bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Sou eu
                        </button>
                      )}
                    </div>
                    <input
                      name="ownerName"
                      list="equiflow-team-people-edit"
                      value={editHorseOwner}
                      onChange={(e) => setEditHorseOwner(e.target.value)}
                      placeholder="Escreve o nome do proprietário"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">Veterinário</label>
                      <input
                        name="vetName"
                        defaultValue={editingHorse.vetName}
                        placeholder="Dr. ..."
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Tel. Veterinário</label>
                      <input
                        name="vetPhone"
                        defaultValue={editingHorse.vetPhone}
                        placeholder="+351 9..."
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">Ferrador</label>
                      <input
                        name="farrierName"
                        defaultValue={editingHorse.farrierName}
                        placeholder="Nome do ferrador"
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Tel. Ferrador</label>
                      <input
                        name="farrierPhone"
                        defaultValue={editingHorse.farrierPhone}
                        placeholder="+351 9..."
                        className="w-full p-2 border rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Secção 3: Alimentação & Maneio */}
              <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-3">
                <p className="font-bold text-amber-900 text-[11px] uppercase tracking-wide">
                  3. Alimentação, Suplementos &amp; Notas de Maneio
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Concentrado / Ração</label>
                    <input
                      name="concentrate"
                      defaultValue={editingHorse.feedingPlan.concentrate}
                      placeholder="Ex: 3 kg/dia Havens Sport"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Forragem / Feno</label>
                    <input
                      name="forage"
                      defaultValue={editingHorse.feedingPlan.forage}
                      placeholder="Ex: Feno de azevém à discrição"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Refeições / dia</label>
                    <input
                      name="portionsPerDay"
                      type="number"
                      min={1}
                      max={8}
                      defaultValue={editingHorse.feedingPlan.portionsPerDay}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1">Horários das Refeições</label>
                    <input
                      name="schedule"
                      defaultValue={editingHorse.feedingPlan.schedule}
                      placeholder="Ex: 08:00 • 13:00 • 19:30"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Suplementos</label>
                    <input
                      name="supplements"
                      defaultValue={editingHorse.feedingPlan.supplements}
                      placeholder="Ex: Eletrólitos, condroprotetor..."
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Alergias</label>
                    <input
                      name="allergies"
                      defaultValue={editingHorse.feedingPlan.allergies}
                      placeholder="Ex: Nenhuma"
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Notas Especiais de Maneio</label>
                  <textarea
                    name="specialNotes"
                    rows={2}
                    defaultValue={editingHorse.feedingPlan.specialNotes}
                    placeholder="Cuidados na boxe, mantas, proteções, comportamento..."
                    className="w-full p-2 border rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f1ede4]">
                <button
                  type="button"
                  onClick={() => setEditingHorse(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#e5dfd3] text-[#5c645e] font-semibold hover:bg-[#f9f7f2] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold rounded-xl cursor-pointer shadow-xs"
                >
                  Guardar Todas as Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTAR / AGENDAR ATIVIDADE DIÁRIA NO ESTÁBULO */}
      {showNewLogModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                ⏱️ Registar ou Agendar Trabalho
              </h3>
              <button type="button" onClick={() => setShowNewLogModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const fd = new FormData(form);
                const hId = (fd.get('horseId') as string) || quickHorseId;
                const h = horses.find((item) => item.id === hId) || horses[0];
                const dateVal = (fd.get('date') as string) || quickDateForModal || new Date().toISOString().split('T')[0];
                const statusVal = (fd.get('status') as any) || 'concluido';

                const newEntry: DailyLogEntry = {
                  id: `log-${Date.now()}`,
                  horseId: h.id,
                  horseName: h.name,
                  date: dateVal,
                  time: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
                  activityType: (fd.get('activityType') as ActivityType) || 'montado',
                  authorName: userSession.name,
                  authorRole: userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro',
                  notes: (fd.get('notes') as string) || 'Atividade registada no calendário de trabalho.',
                  durationMinutes: Number(fd.get('durationMinutes')) || undefined,
                  status: statusVal,
                };
                onAddDailyLog(newEntry);
                setShowNewLogModal(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Selecionar Cavalo *</label>
                <select name="horseId" defaultValue={quickHorseId} className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  {horses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.stableName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Estado *</label>
                  <select name="status" defaultValue="concluido" className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                    <option value="concluido">✓ Já Realizado (Concluído)</option>
                    <option value="planeado">⏳ Agendar Futuro (Planeado)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Data *</label>
                  <input
                    name="date"
                    type="date"
                    defaultValue={quickDateForModal || new Date().toISOString().split('T')[0]}
                    required
                    className="w-full p-2 border rounded-lg bg-[#f9f7f2]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tipo de Trabalho / Atividade *</label>
                <select name="activityType" defaultValue="montado" className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value="montado">🏇 Trabalho Montado</option>
                  <option value="guia">🔄 Trabalho à Guia</option>
                  <option value="paddock">🌿 Ida ao Paddock</option>
                  <option value="passeio">🚶‍♂️ Passeio à Mão</option>
                  <option value="lavado">🚿 Banho / Lavagem</option>
                  <option value="escovado">✨ Escovado & Cuidado</option>
                  <option value="alimentacao">🥕 Alimentação / Suplementos</option>
                  <option value="medicacao">💊 Medicação Administrada</option>
                  <option value="tratamento">🩹 Tratamento / Fisioterapia</option>
                  <option value="descanso">🛌 Dia de Descanso</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Duração Estimada (minutos)</label>
                <input name="durationMinutes" type="number" defaultValue={45} className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
              </div>

              <div>
                <label className="block font-semibold mb-1">Observações & Notas de Maneio</label>
                <textarea name="notes" rows={3} placeholder="Notas do treino, piso, resposta às ajudas, medicação..." className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1c3a2d] text-white font-semibold rounded-xl text-xs hover:bg-[#142a20] cursor-pointer mt-2"
              >
                Registar na Semana de Trabalho
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO MEMBRO DA EQUIPA */}
      {showNewMemberModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <h3 className="font-display font-bold text-base text-[#1e2420]">
                Convidar Membro para a Equipa
              </h3>
              <button type="button" onClick={() => setShowNewMemberModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const fd = new FormData(form);
                const role = (fd.get('role') as any) || 'Tratador';
                const newMember: TeamMember = {
                  id: `tm-${Date.now()}`,
                  name: (fd.get('name') as string) || 'Novo Membro',
                  role,
                  phone: (fd.get('phone') as string) || '+351 900 000 000',
                  email: (fd.get('email') as string) || undefined,
                  assignedHorses: horses.map((h) => h.id),
                  permissions: {
                    canLogDaily: true,
                    canEditMedical: role === 'Veterinário' || role === 'Cavaleiro',
                    canEditFarrier: role === 'Ferrador',
                    canManageCompetitions: role === 'Cavaleiro' || role === 'Tratador',
                    canInviteMembers: role === 'Cavaleiro',
                  },
                };
                onAddTeamMember(newMember);
                setShowNewMemberModal(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Nome Completo *</label>
                <input name="name" required placeholder="Ex: Gonçalo Carvalho" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Função / Cargo *</label>
                <select name="role" className="w-full p-2 border rounded-lg bg-[#f9f7f2]">
                  <option value="Tratador">Tratador / Groom</option>
                  <option value="Cavaleiro">Cavaleiro</option>
                  <option value="Proprietário">Proprietário</option>
                  <option value="Veterinário">Veterinário</option>
                  <option value="Ferrador">Ferrador</option>
                  <option value="Treinador">Treinador</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Telemóvel (WhatsApp) *</label>
                <input name="phone" required placeholder="+351 9..." className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email (opcional)</label>
                <input name="email" type="email" placeholder="membro@email.com" className="w-full p-2 border rounded-lg bg-[#f9f7f2]" />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#1c3a2d] text-white font-semibold rounded-xl text-xs hover:bg-[#142a20] cursor-pointer mt-2"
              >
                Adicionar e Atribuir Permissões
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO CONCURSO / COMPETITION HUB */}
      {showNewCompetitionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-[#e5dfd3] my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <div>
                <h3 className="font-display font-bold text-base text-[#1e2420]">
                  🏆 Novo Concurso &amp; Lista do que Levar
                </h3>
                <p className="text-[11px] text-[#5c645e]">
                  Define o concurso, os cavalos que vão e todo o material a preparar.
                </p>
              </div>
              <button type="button" onClick={() => setShowNewCompetitionModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const fd = new FormData(form);
                const eventName = String(fd.get('name') || '').trim() || 'Concurso Nacional';
                const location = String(fd.get('location') || '').trim() || 'Portugal';
                const startDate = String(fd.get('startDate') || '') || new Date().toISOString().split('T')[0];
                const endDate = String(fd.get('endDate') || '') || startDate;
                const code = `EF-${eventName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase() || 'COMP'}-${Math.floor(10 + Math.random() * 89)}`;

                const parsedClasses = newCompClassesInput
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
                const classesList = parsedClasses.length > 0 ? parsedClasses : ['1.20m'];

                const selectedTeamHorses = horses
                  .filter((h) => newCompSelectedHorseIds.includes(h.id))
                  .map((h) => ({
                    horseId: h.id,
                    horseName: h.name,
                    classes: classesList,
                    riderName: h.riderName || userSession.name,
                  }));

                const extraCustomHorses = newCompCustomHorses.map((horseName, idx) => ({
                  horseId: `custom-horse-${Date.now()}-${idx}`,
                  horseName,
                  classes: classesList,
                  riderName: userSession.name,
                }));

                const pendingCustomHorse = newCompCustomHorseInput.trim();
                if (pendingCustomHorse) {
                  extraCustomHorses.push({
                    horseId: `custom-horse-${Date.now()}-last`,
                    horseName: pendingCustomHorse,
                    classes: classesList,
                    riderName: userSession.name,
                  });
                }

                const finalPackList = [...newCompPackItems];
                if (newCompPackInput.trim()) {
                  finalPackList.push({
                    item: newCompPackInput.trim(),
                    category: newCompPackCategory,
                  });
                }

                const newEvt: CompetitionHubEvent = {
                  id: `che-${Date.now()}`,
                  name: eventName,
                  location,
                  startDate,
                  endDate,
                  accessCode: code,
                  status: 'Próximo',
                  horses: [...selectedTeamHorses, ...extraCustomHorses],
                  teamMembers: [userSession.name],
                  checklist: finalPackList.map((entry, idx) => ({
                    id: `chk-${Date.now()}-${idx + 1}`,
                    item: entry.item,
                    category: entry.category,
                    assignedTo: userSession.name,
                    status: 'Pendente',
                  })),
                };
                onCreateCompetitionEvent(newEvt);
                setShowNewCompetitionModal(false);
              }}
              className="space-y-4 text-xs"
            >
              {/* 1. Dados do Concurso */}
              <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5">
                <div className="font-bold text-[#1c3a2d] uppercase tracking-wider text-[11px]">
                  1. Concurso que vais
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nome do Concurso *</label>
                  <input
                    name="name"
                    required
                    placeholder="Ex: CSN-A Vilamoura / CSI2* Vejer / SHP"
                    className="w-full p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Localização *</label>
                  <input
                    name="location"
                    required
                    placeholder="Ex: Vilamoura Equestrian Centre / Campo Grande, Lisboa"
                    className="w-full p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Data Início *</label>
                    <input
                      name="startDate"
                      type="date"
                      required
                      defaultValue={new Date().toISOString().split('T')[0]}
                      className="w-full p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Data Fim *</label>
                    <input
                      name="endDate"
                      type="date"
                      required
                      defaultValue={new Date().toISOString().split('T')[0]}
                      className="w-full p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Cavalos que vão */}
              <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5">
                <div className="font-bold text-[#1c3a2d] uppercase tracking-wider text-[11px]">
                  2. Cavalos que vão ao concurso
                </div>
                {horses.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {horses.map((h) => {
                      const checked = newCompSelectedHorseIds.includes(h.id);
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() =>
                            setNewCompSelectedHorseIds((prev) =>
                              prev.includes(h.id) ? prev.filter((id) => id !== h.id) : [...prev, h.id]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            checked
                              ? 'bg-[#1c3a2d] text-white border-[#1c3a2d]'
                              : 'bg-white text-[#1e2420] border-[#e5dfd3] hover:border-[#1c3a2d]'
                          }`}
                        >
                          <span>{checked ? '✓' : '+'}</span>
                          <span>🐴 {h.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Adicionar outro cavalo manualmente */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCompCustomHorseInput}
                    onChange={(e) => setNewCompCustomHorseInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newCompCustomHorseInput.trim()) {
                        e.preventDefault();
                        setNewCompCustomHorses((prev) => [...prev, newCompCustomHorseInput.trim()]);
                        setNewCompCustomHorseInput('');
                      }
                    }}
                    placeholder="Escreve o nome de outro cavalo (ex: Relâmpago)"
                    className="flex-1 p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCompCustomHorseInput.trim()) return;
                      setNewCompCustomHorses((prev) => [...prev, newCompCustomHorseInput.trim()]);
                      setNewCompCustomHorseInput('');
                    }}
                    className="px-3 py-2 rounded-lg bg-[#9a5b32] hover:bg-[#824b28] text-white font-bold cursor-pointer shrink-0"
                  >
                    + Cavalo
                  </button>
                </div>

                {newCompCustomHorses.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {newCompCustomHorses.map((hName, idx) => (
                      <span
                        key={`${hName}-${idx}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-950 font-semibold text-[11px]"
                      >
                        🐴 {hName}
                        <button
                          type="button"
                          onClick={() =>
                            setNewCompCustomHorses((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-amber-700 hover:text-rose-600 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1 text-[11px] text-[#5c645e]">
                    Provas / Alturas (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={newCompClassesInput}
                    onChange={(e) => setNewCompClassesInput(e.target.value)}
                    placeholder="Ex: 1.20m, 1.30m, Grande Prémio"
                    className="w-full p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              {/* 3. O que levar (Checklist) */}
              <div className="p-3.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] space-y-2.5">
                <div className="font-bold text-[#1c3a2d] uppercase tracking-wider text-[11px]">
                  3. O que levar ({newCompPackItems.length} itens)
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newCompPackInput}
                    onChange={(e) => setNewCompPackInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newCompPackInput.trim()) {
                        e.preventDefault();
                        setNewCompPackItems((prev) => [
                          ...prev,
                          { item: newCompPackInput.trim(), category: newCompPackCategory },
                        ]);
                        setNewCompPackInput('');
                      }
                    }}
                    placeholder="Ex: Casaca de concurso, caneleiras, baldes, kit vet..."
                    className="flex-1 p-2 border border-[#e5dfd3] rounded-lg bg-white focus:outline-none focus:border-[#1c3a2d]"
                  />
                  <select
                    value={newCompPackCategory}
                    onChange={(e) => setNewCompPackCategory(e.target.value as ChecklistItem['category'])}
                    className="p-2 border border-[#e5dfd3] rounded-lg bg-white text-xs"
                  >
                    <option value="Selas & Arreios">Selas &amp; Arreios</option>
                    <option value="Têxtil & Mantas">Têxtil &amp; Mantas</option>
                    <option value="Higiene & Farmácia">Higiene &amp; Farmácia</option>
                    <option value="Alimentação">Alimentação</option>
                    <option value="Documentos">Documentos</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCompPackInput.trim()) return;
                      setNewCompPackItems((prev) => [
                        ...prev,
                        { item: newCompPackInput.trim(), category: newCompPackCategory },
                      ]);
                      setNewCompPackInput('');
                    }}
                    className="px-3 py-2 rounded-lg bg-[#1c3a2d] hover:bg-[#142a20] text-white font-bold cursor-pointer shrink-0"
                  >
                    + Item
                  </button>
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {newCompPackItems.map((entry, idx) => (
                    <div
                      key={`${entry.item}-${idx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#e5dfd3]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-[#f1ede4] text-[#5c645e] text-[10px] font-semibold shrink-0">
                          {entry.category}
                        </span>
                        <span className="text-[#1e2420] font-medium truncate">{entry.item}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setNewCompPackItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-[#5c645e] hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                        title="Remover item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#1c3a2d] text-white font-bold rounded-xl text-xs sm:text-sm hover:bg-[#142a20] cursor-pointer shadow-sm"
              >
                Guardar Concurso, Cavalos &amp; Lista do que Levar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SUBSCRIÇÃO VIP DO CAVALEIRO (29 € / MÊS) */}
      {showVipModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-amber-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#1e2420]">
                    EquiFlow Team VIP — Subscrição Mensal
                  </h3>
                  <span className="text-[11px] text-amber-800 font-semibold">
                    Plano Exclusivo para Cavaleiros
                  </span>
                </div>
              </div>
              <button type="button" onClick={() => setShowVipModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            {/* Price badge & explanation */}
            <div className="bg-gradient-to-r from-amber-50 to-amber-100/60 p-4 rounded-xl border border-amber-200 space-y-2">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-amber-900 tracking-wider block">
                    Mensalidade de Cavaleiro
                  </span>
                  <span className="font-display text-3xl font-black text-[#1c3a2d]">
                    29,00 €
                    <span className="text-xs font-normal text-[#5c645e]"> / mês</span>
                  </span>
                </div>
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">
                  {vipSubscribed ? '✓ Subscrição Ativa' : 'Disponível'}
                </span>
              </div>
              <p className="text-xs text-[#3d443f] leading-relaxed">
                Ao subscrever o <strong>EquiFlow Team VIP</strong>, a sua mensalidade cobre toda a sua equipa.
                Gere o seu código exclusivo e os <strong>seus tratadores, grooms e ferradores entram 100% grátis</strong> sem pagarem rigorosamente nada.
              </p>
            </div>

            {/* Feature highlights */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#1e2420]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Gestão ilimitada de cavalos e fichas clínicas completas</span>
              </div>
              <div className="flex items-center gap-2 text-[#1e2420]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Planeador Semanal de trabalho colaborativo em tempo real</span>
              </div>
              <div className="flex items-center gap-2 text-[#1e2420]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Competition Hub com checklist de carrinha e provas</span>
              </div>
              <div className="flex items-center gap-2 text-[#1e2420]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span><strong>Acesso ilimitado e gratuito para todos os tratadores convidados via código</strong></span>
              </div>
            </div>

            {/* Stripe Global Payment Option */}
            <div className="p-4 bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-blue-50/80 rounded-xl border border-blue-200/90 space-y-2.5 shadow-2xs">
              <div>
                <span className="text-xs font-bold text-blue-950 block">
                  💳 Stripe Internacional (Cartão, Apple Pay &amp; Google Pay)
                </span>
                <span className="text-[11px] text-blue-800">
                  Ideal para cavaleiros em Portugal, Espanha e Europa. Subscrição mensal automática sem preocupações.
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch('/api/payments/stripe', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        amount: 29,
                        plan: 'team_vip',
                        planName: 'EquiFlow Team VIP - Cavaleiro (Ilimitado)',
                        isSubscription: true,
                        customerEmail: userSession.email,
                        customerName: userSession.name,
                        userId: userSession.id,
                        returnUrl: window.location.origin,
                      }),
                    });
                    const data = await res.json();
                    if (data.url) {
                      window.location.href = data.url;
                      return;
                    }
                  } catch (err) {
                    console.warn('Stripe checkout error:', err);
                  }
                  setVipSubscribed(true);
                  if (onSubscribeVip) onSubscribeVip('Stripe Card');
                  setShowVipModal(false);
                }}
                className="w-full py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pagar com Stripe (29,00 € / mês)</span>
              </button>
            </div>

            {/* Ou MB WAY */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-[#e5dfd3]"></div>
              <span className="flex-shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-[#5c645e]">
                ou pagar via MB WAY (Portugal)
              </span>
              <div className="flex-grow border-t border-[#e5dfd3]"></div>
            </div>

            {/* Payment Method / MB WAY */}
            <div className="p-4 bg-[#f9f7f2] rounded-xl border border-[#e5dfd3] space-y-3">
              <label className="block text-xs font-semibold text-[#1e2420]">
                Número de Telemóvel MB WAY
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <input
                    type="tel"
                    value={vipPhone}
                    onChange={(e) => setVipPhone(e.target.value)}
                    placeholder="918 765 432"
                    className="w-full p-2.5 text-xs rounded-lg border border-[#d8d2c5] bg-white font-mono font-semibold"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const phone = vipPhone.trim();

                    try {
                      const res = await fetch('/api/payments/stripe', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          amount: 29,
                          plan: 'team_vip',
                          planName: 'EquiFlow Team VIP — 30 Dias (MB WAY)',
                          isSubscription: false,
                          preferredMethod: 'mb_way',
                          customerEmail: userSession.email,
                          customerName: userSession.name,
                          userId: userSession.id,
                          returnUrl: window.location.origin,
                        }),
                      });
                      const data = await res.json();
                      if (data.url) {
                        window.location.href = data.url;
                        return;
                      }
                    } catch (err) {
                      console.warn('Stripe MB WAY checkout error:', err);
                    }

                    setVipSubscribed(true);
                    if (onSubscribeVip) {
                      onSubscribeVip(phone || 'MB WAY');
                    }
                    setShowVipModal(false);
                  }}
                  className="px-4 py-2.5 bg-[#9a5b32] hover:bg-[#834d2a] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Confirmar MB WAY
                </button>
              </div>
              <span className="text-[11px] text-[#5c645e] block">
                Renovação automática mensal. Pode cancelar ou alterar o método de pagamento a qualquer momento.
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowVipModal(false)}
                className="px-4 py-2 bg-[#f1ede4] hover:bg-[#e5dfd3] text-[#1e2420] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TRATADOR INSERE CÓDIGO VIP DO CAVALEIRO */}
      {showJoinWithCodeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#e5dfd3]">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1ede4]">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#1c3a2d]" />
                <h3 className="font-display font-bold text-base text-[#1e2420]">
                  Entrar com Código VIP da Equipa
                </h3>
              </div>
              <button type="button" onClick={() => setShowJoinWithCodeModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#5c645e]" />
              </button>
            </div>

            <p className="text-xs text-[#5c645e] leading-relaxed">
              O seu cavaleiro enviou-lhe um código de acesso VIP? Introduza-o aqui para se associar aos cavalos e concursos da equipa com <strong>acesso 100% gratuito</strong>.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanCode = joinCodeInput.trim().toUpperCase();
                if (!cleanCode || isJoiningCode) return;
                setJoinErrorMsg(null);
                setJoinSuccessMsg(null);
                setIsJoiningCode(true);
                try {
                  if (onJoinTeamWithCode) {
                    const res = await onJoinTeamWithCode(cleanCode);
                    if (!res.ok) {
                      setJoinErrorMsg(
                        res.error || 'Código inválido ou não encontrado. Confirma o código único com o teu Cavaleiro.'
                      );
                      return;
                    }
                    setJoinSuccessMsg(
                      `Associado com sucesso à equipa de ${res.ownerName || 'Cavaleiro'} (${cleanCode})!`
                    );
                    setTimeout(() => {
                      setJoinSuccessMsg(null);
                      setShowJoinWithCodeModal(false);
                    }, 1600);
                  }
                } finally {
                  setIsJoiningCode(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1 text-[#1e2420]">
                  Código Único do Cavaleiro (ex: EF-CARO-7K4M) *
                </label>
                <input
                  type="text"
                  required
                  value={joinCodeInput}
                  onChange={(e) => {
                    setJoinCodeInput(e.target.value.toUpperCase());
                    setJoinErrorMsg(null);
                  }}
                  placeholder="EF-XXXX-YYYY"
                  className="w-full p-2.5 border rounded-lg bg-[#f9f7f2] font-mono font-bold text-center text-sm uppercase tracking-wider"
                />
              </div>

              {joinErrorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold">
                  ⚠️ {joinErrorMsg}
                </div>
              )}

              {joinSuccessMsg && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{joinSuccessMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-[#1c3a2d] hover:bg-[#142a20] text-white font-semibold rounded-xl text-xs cursor-pointer mt-2"
              >
                Validar e Entrar na Equipa Grátis
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
