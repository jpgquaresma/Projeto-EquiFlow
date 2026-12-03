import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Bell,
  Compass,
  Briefcase,
  Truck,
  CalendarDays,
  MessageSquare,
  CheckCircle2,
  Shield,
  Copy,
  Share2,
  Sparkles,
  Crown,
} from 'lucide-react';

interface PromoScene {
  id: number;
  shortTitle: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
}

const SCENES: PromoScene[] = [
  {
    id: 0,
    shortTitle: '1. App EquiFlow',
    badge: 'Identidade EquiFlow • Portugal & Espanha',
    title: 'Toda a gestão do seu estábulo num só telemóvel',
    description:
      'A mesma interface simples e intuitiva da EquiFlow, pensada para Cavaleiros e Tratadores trabalharem em sincronia total.',
    highlights: [
      'Acesso rápido a Grooms, Work, Transporte, Social e Team',
      'Atualizações em tempo real entre Cavaleiro e Tratador',
      'Funciona em qualquer telemóvel como app nativa (PWA)',
    ],
  },
  {
    id: 1,
    shortTitle: '2. Planeador',
    badge: 'Planeador Semanal Colaborativo',
    title: 'Organize cada dia de treino e maneio da semana',
    description:
      'Agende trabalho montado, guia, paddock, banhos ou descanso. Quando o tratador conclui uma tarefa, o cavaleiro vê logo no telemóvel.',
    highlights: [
      'Vista semanal de Segunda a Domingo por cavalo',
      'Edição partilhada entre Cavaleiro e Tratador',
      'Registo automático de quem concluiu cada tarefa',
    ],
  },
  {
    id: 2,
    shortTitle: '3. Cavalos & Stock',
    badge: 'Fichas Completas & Alertas',
    title: 'Saúde, ferrador, vacinas e ração sempre sob controlo',
    description:
      'Cada cavalo tem a sua ficha completa com histórico veterinário, datas de ferração, plano alimentar e controlo de stock do estábulo.',
    highlights: [
      'Alertas de vacinas, desparasitação e ferração',
      'Plano de ração e suplementos visível para o tratador',
      'Gestão de feno, ração e material de estábulo',
    ],
  },
  {
    id: 3,
    shortTitle: '4. Concursos',
    badge: 'Competition Hub • Checklist',
    title: 'Prepare a carrinha de concurso sem esquecer nada',
    description:
      'Crie checklists por concurso e acompanhe em direto o que já está carregado na carrinha: passaportes, arreios, botas e ração.',
    highlights: [
      'Checklist interativa Pendente → Preparado → Carregado',
      'Cavaleiro e Tratador validam itens em tempo real',
      'Tudo pronto antes de sair para o concurso',
    ],
  },
  {
    id: 4,
    shortTitle: '5. Código Equipa',
    badge: 'Acesso Gratuito para Tratadores',
    title: 'Envie o código da equipa e sincronize tudo de imediato',
    description:
      'O Cavaleiro partilha o código único por WhatsApp. O Tratador entra 100% grátis e todas as alterações aparecem para ambos.',
    highlights: [
      'Tratadores entram gratuitamente com o código do Cavaleiro',
      'Partilha em 1 toque diretamente no WhatsApp',
      'Todas as alterações sincronizadas para toda a equipa',
    ],
  },
];

const SCENE_DURATION_MS = 5000;
const TOTAL_DURATION_MS = SCENES.length * SCENE_DURATION_MS;

export const EquiFlowVipPromoPlayer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= TOTAL_DURATION_MS) {
          setIsPlaying(false);
          return TOTAL_DURATION_MS;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const currentSceneIndex = Math.min(
    SCENES.length - 1,
    Math.floor(elapsedMs / SCENE_DURATION_MS)
  );
  const currentScene = SCENES[currentSceneIndex];
  const progressPct = Math.min(100, (elapsedMs / TOTAL_DURATION_MS) * 100);
  const isFinished = elapsedMs >= TOTAL_DURATION_MS;

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  const handleStartOrToggle = () => {
    if (!hasStarted) {
      setHasStarted(true);
      setElapsedMs(0);
      setIsPlaying(true);
      return;
    }
    if (isFinished) {
      setElapsedMs(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleSelectScene = (index: number) => {
    setHasStarted(true);
    setElapsedMs(index * SCENE_DURATION_MS);
    setIsPlaying(true);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHasStarted(true);
    setElapsedMs(Math.floor(ratio * TOTAL_DURATION_MS));
    setIsPlaying(true);
  };

  // Sub-progress within current scene (0..1) for subtle inner animations
  const sceneProgress = (elapsedMs % SCENE_DURATION_MS) / SCENE_DURATION_MS;

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0e2118] via-[#1c3a2d] to-[#12271e] shadow-xl border border-[#1c3a2d]/30 select-none">
      {/* Ambient EquiFlow gold & emerald studio glow */}
      <div className="absolute -left-24 -top-24 w-72 h-72 rounded-full bg-[#b98b48]/20 blur-3xl pointer-events-none" />
      <div className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />

      {/* Top Brand Watermark Bar */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-3.5 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <img
            src="/images/equiflow-logo.png"
            alt="EquiFlow"
            className="w-6 h-6 rounded-md object-cover border border-white/20"
          />
          <span className="font-display font-bold text-xs sm:text-sm text-[#f9f7f2] tracking-tight">
            EquiFlow <span className="text-[#d4af37]">Team VIP</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-white/80">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Apresentação Oficial
          </span>
        </div>

        <span className="text-[11px] font-mono text-white/70">
          {formatTime(elapsedMs)} / {formatTime(TOTAL_DURATION_MS)}
        </span>
      </div>

      {/* Main Cinema Stage: Left Editorial Copy + Right Exact EquiFlow Phone Mockup */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center px-4 sm:px-7 py-5 sm:py-6 min-h-[420px]">
        {/* Left Column: Dynamic Scene Copy */}
        <div className="lg:col-span-6 space-y-3.5 text-left order-2 lg:order-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b98b48]/25 border border-[#d4af37]/40 text-[#f6e3a8] text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{currentScene.badge}</span>
          </div>

          <h3 className="font-display text-xl sm:text-2xl lg:text-[26px] font-bold text-[#f9f7f2] leading-tight transition-all duration-300">
            {currentScene.title}
          </h3>

          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            {currentScene.description}
          </p>

          <ul className="space-y-2 pt-1">
            {currentScene.highlights.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-white/90"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Chapter pills */}
          <div className="flex flex-wrap gap-1.5 pt-2">
            {SCENES.map((scene, idx) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => handleSelectScene(idx)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  idx === currentSceneIndex
                    ? 'bg-[#d4af37] text-[#142a20] shadow-xs'
                    : 'bg-white/10 text-white/75 hover:bg-white/20'
                }`}
              >
                {scene.shortTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Exact EquiFlow App inside Realistic Phone Frame */}
        <div className="lg:col-span-6 flex justify-center order-1 lg:order-2">
          <div className="relative w-[258px] sm:w-[276px] rounded-[34px] bg-[#111613] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] border-[3px] border-[#3b4a42]">
            {/* Phone Speaker / Dynamic Island */}
            <div className="w-20 h-4 bg-[#0a0d0b] rounded-full mx-auto mb-1.5 flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1f2c25]" />
              <span className="w-7 h-1 rounded-full bg-[#1f2c25]" />
            </div>

            {/* Phone Screen: EXACT EquiFlow App Identity (#f9f7f2 cream + #1c3a2d forest green + #9a5b32 leather) */}
            <div className="bg-[#f9f7f2] rounded-[24px] overflow-hidden border border-[#e5dfd3] flex flex-col h-[410px] text-[#1e2420] relative">
              {/* 1. EXACT EquiFlow Mobile Top Header */}
              <div className="bg-[#f9f7f2] border-b border-[#e5dfd3] px-2.5 pt-2 pb-1.5 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <img
                      src="/images/equiflow-logo.png"
                      alt="EquiFlow"
                      className="w-6 h-6 rounded-md object-cover border border-emerald-950/20"
                    />
                    <div>
                      <div className="font-display font-bold text-[11px] leading-none text-[#1e2420]">
                        EquiFlow
                      </div>
                      <div className="text-[7px] uppercase tracking-wider font-bold text-[#5c645e] mt-0.5">
                        🏆 EquiFlow Team
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="relative p-1 rounded-md bg-[#1c3a2d]/10 text-[#1c3a2d]">
                      <Bell className="w-2.5 h-2.5 text-[#9a5b32]" />
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500" />
                    </div>
                    <div className="px-1.5 py-0.5 rounded-md bg-white border border-[#e5dfd3] text-[8px] font-bold text-[#1e2420] flex items-center gap-0.5">
                      <span>🏇</span>
                      <span>Cavaleiro</span>
                    </div>
                  </div>
                </div>

                {/* 2. EXACT Mobile 5-Pillar Sector Strip */}
                <div className="flex items-center gap-1 mt-1.5 overflow-hidden">
                  <span className="px-1.5 py-0.5 rounded bg-[#ede8dc] text-[#5c645e] text-[7px] font-bold whitespace-nowrap">
                    🐴 Grooms
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#ede8dc] text-[#5c645e] text-[7px] font-bold whitespace-nowrap">
                    💼 Work
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#ede8dc] text-[#5c645e] text-[7px] font-bold whitespace-nowrap">
                    🚛 Transporte
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#9a5b32] text-white text-[7px] font-bold whitespace-nowrap shadow-2xs">
                    🏆 Team
                  </span>
                </div>
              </div>

              {/* 3. Dynamic App Body Matching Each Scene */}
              <div className="flex-1 p-2.5 space-y-2 overflow-hidden">
                {/* SCENE 0: EquiFlow Team Overview */}
                {currentSceneIndex === 0 && (
                  <div className="space-y-2 animate-fade-in">
                    <div className="rounded-xl bg-gradient-to-r from-[#1c3a2d] to-[#244b3a] p-2.5 text-white space-y-1 shadow-xs">
                      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/15 text-[7px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>EquiFlow Team • Gestão Colaborativa</span>
                      </div>
                      <div className="font-display font-bold text-[11px] leading-snug">
                        Planeador, Cavalos, Equipa & Concursos
                      </div>
                      <div className="text-[8px] text-white/75">
                        Cavaleiro e Tratador sincronizados em tempo real.
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 space-y-0.5">
                        <div className="text-xs">📅</div>
                        <div className="text-[9px] font-bold text-[#1e2420]">Planeador</div>
                        <div className="text-[7px] text-[#5c645e]">Treinos da semana</div>
                      </div>
                      <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 space-y-0.5">
                        <div className="text-xs">🐴</div>
                        <div className="text-[9px] font-bold text-[#1e2420]">Cavalos</div>
                        <div className="text-[7px] text-[#5c645e]">Vacinas & Ferrador</div>
                      </div>
                      <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 space-y-0.5">
                        <div className="text-xs">🏆</div>
                        <div className="text-[9px] font-bold text-[#1e2420]">Concursos</div>
                        <div className="text-[7px] text-[#5c645e]">Checklist carrinha</div>
                      </div>
                      <div className="bg-emerald-50 rounded-lg border border-emerald-200 p-2 space-y-0.5">
                        <div className="text-xs">🔑</div>
                        <div className="text-[9px] font-bold text-[#1c3a2d]">Código Equipa</div>
                        <div className="text-[7px] text-emerald-800">Tratador grátis</div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[8px] font-bold text-[#1c3a2d]">
                          Sincronização Ativa
                        </span>
                      </div>
                      <span className="text-[7px] font-semibold text-[#9a5b32] bg-[#9a5b32]/10 px-1.5 py-0.5 rounded">
                        Cavaleiro ↔ Tratador
                      </span>
                    </div>
                  </div>
                )}

                {/* SCENE 1: Planeador Semanal */}
                {currentSceneIndex === 1 && (
                  <div className="space-y-2 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#1c3a2d]">
                        📅 Planeador Semanal
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#1c3a2d] text-white text-[7px] font-bold">
                        + Agendar
                      </span>
                    </div>

                    <div className="grid grid-cols-7 gap-0.5 text-center">
                      {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
                        <div
                          key={i}
                          className={`py-1 rounded text-[7px] font-bold ${
                            i === 2
                              ? 'bg-[#1c3a2d] text-white'
                              : 'bg-white border border-[#e5dfd3] text-[#5c645e]'
                          }`}
                        >
                          {d}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[7px] font-bold">
                            🏇 Trabalho Montado
                          </span>
                          <span className="text-[7px] text-[#5c645e] font-semibold">09:00 • 45m</span>
                        </div>
                        <div className="text-[9px] font-bold text-[#1e2420]">
                          Cavalo #1 • Obstáculos ligeiros
                        </div>
                        <div className="flex items-center justify-between text-[7px]">
                          <span className="text-[#5c645e]">Agendado pelo Cavaleiro</span>
                          <span
                            className={`font-bold transition-all ${
                              sceneProgress > 0.35 ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {sceneProgress > 0.35 ? '✓ Concluído' : '⏳ Planeado'}
                          </span>
                        </div>
                      </div>

                      <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[7px] font-bold">
                            🔄 Trabalho à Guia
                          </span>
                          <span className="text-[7px] text-[#5c645e] font-semibold">11:30 • 25m</span>
                        </div>
                        <div className="text-[9px] font-bold text-[#1e2420]">
                          Cavalo #2 • Aquecimento + Paddock
                        </div>
                        <div className="text-[7px] text-emerald-700 font-semibold">
                          ✓ Atualizado pelo Tratador agora
                        </div>
                      </div>

                      <div className="bg-[#1c3a2d]/10 rounded-lg px-2 py-1.5 flex items-center gap-1.5 text-[7px] font-semibold text-[#1c3a2d]">
                        <Bell className="w-3 h-3 text-[#9a5b32] shrink-0" />
                        <span>Notificação enviada automaticamente ao Tratador</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 2: Fichas dos Cavalos & Stock */}
                {currentSceneIndex === 2 && (
                  <div className="space-y-2 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#1c3a2d]">
                        🐴 Ficha do Cavalo & Stock
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[7px] font-bold">
                        Em Dia ✓
                      </span>
                    </div>

                    <div className="bg-white rounded-xl border border-[#e5dfd3] p-2.5 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[#1c3a2d] text-[#f9f7f2] flex items-center justify-center text-sm shrink-0">
                          🐴
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-[#1e2420]">
                            Cavalo de Desporto
                          </div>
                          <div className="text-[7px] text-[#5c645e]">
                            Saltos de Obstáculos • Box 04
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[7px]">
                        <div className="p-1.5 rounded bg-[#f9f7f2] border border-[#e5dfd3]">
                          <div className="text-[#5c645e]">Vacinas FEI</div>
                          <div className="font-bold text-emerald-700">✓ Atualizadas</div>
                        </div>
                        <div className="p-1.5 rounded bg-[#f9f7f2] border border-[#e5dfd3]">
                          <div className="text-[#5c645e]">Próximo Ferrador</div>
                          <div className="font-bold text-[#9a5b32]">Em 12 dias</div>
                        </div>
                      </div>

                      <div className="p-1.5 rounded bg-amber-50 border border-amber-200 text-[7px] space-y-0.5">
                        <div className="font-bold text-amber-900">🥕 Plano Alimentar</div>
                        <div className="text-amber-800">
                          Manhã: 2kg Ração + Eletrólitos • Noite: 2kg + Feno
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg border border-[#e5dfd3] p-2 flex items-center justify-between text-[8px]">
                      <span className="font-bold text-[#1e2420]">📦 Stock de Ração & Feno</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[7px]">
                        85% disponível
                      </span>
                    </div>
                  </div>
                )}

                {/* SCENE 3: Competition Hub Checklist */}
                {currentSceneIndex === 3 && (
                  <div className="space-y-2 animate-fade-in">
                    <div className="rounded-xl bg-[#9a5b32] text-white p-2.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] font-bold uppercase tracking-wider text-amber-100">
                          🏆 Competition Hub
                        </span>
                        <span className="text-[7px] bg-white/20 px-1.5 py-0.5 rounded font-bold">
                          Checklist Carrinha
                        </span>
                      </div>
                      <div className="text-[10px] font-bold">Concurso Nacional • Fim de Semana</div>
                    </div>

                    <div className="bg-white rounded-xl border border-[#e5dfd3] p-2 space-y-1.5">
                      {[
                        { label: 'Passaporte FEI & Boletim Vacinas', done: true },
                        { label: 'Selas, Cabeçadas & Protetores', done: true },
                        { label: 'Ração, Feno & Baldes (3 dias)', done: sceneProgress > 0.25 },
                        { label: 'Kit Primeiros Socorros & Gelo', done: sceneProgress > 0.55 },
                      ].map((row, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-[8px] py-0.5 border-b border-[#f1ede4] last:border-0"
                        >
                          <span
                            className={
                              row.done
                                ? 'line-through text-[#5c645e]'
                                : 'font-semibold text-[#1e2420]'
                            }
                          >
                            {row.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[7px] font-bold ${
                              row.done
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {row.done ? 'Carregado ✓' : 'Pendente'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[7px] font-bold text-[#1c3a2d]">
                        <span>Progresso da Carrinha</span>
                        <span>{sceneProgress > 0.55 ? '100%' : sceneProgress > 0.25 ? '75%' : '50%'}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#e5dfd3] overflow-hidden">
                        <div
                          className="h-full bg-[#1c3a2d] transition-all duration-500"
                          style={{
                            width: sceneProgress > 0.55 ? '100%' : sceneProgress > 0.25 ? '75%' : '50%',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* SCENE 4: Código da Equipa (Cavaleiro -> Tratador) */}
                {currentSceneIndex === 4 && (
                  <div className="space-y-2 animate-fade-in">
                    <div className="rounded-xl bg-gradient-to-r from-[#1c3a2d] to-[#244b3a] p-2.5 text-white space-y-2">
                      <div className="flex items-center gap-1.5 text-[8px] text-emerald-300 font-bold">
                        <Shield className="w-3 h-3" />
                        <span>Associação de Equipa</span>
                      </div>
                      <div className="text-[9px] text-white/90 leading-snug">
                        Envie o código ao seu Tratador. Todas as alterações aparecem para ambos!
                      </div>
                      <div className="bg-black/25 border border-white/20 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                        <span className="font-mono font-black text-xs tracking-widest text-amber-300">
                          EF-TEAM-94
                        </span>
                        <Copy className="w-3 h-3 text-white/80" />
                      </div>
                      <div className="w-full py-1.5 rounded-lg bg-[#25D366] text-white text-[8px] font-bold flex items-center justify-center gap-1 shadow-xs">
                        <Share2 className="w-3 h-3" />
                        <span>Enviar Código no WhatsApp</span>
                      </div>
                    </div>

                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2 space-y-1">
                      <div className="flex items-center gap-1 text-[8px] font-bold text-emerald-900">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Tratador Associado com Sucesso</span>
                      </div>
                      <p className="text-[7px] text-emerald-800 leading-snug">
                        Acesso 100% gratuito para o Tratador. Treinos, cavalos e checklists sincronizados em direto.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. EXACT EquiFlow Mobile Bottom Nav Bar */}
              <div className="bg-white border-t border-[#e5dfd3] px-1 py-1.5 grid grid-cols-5 items-center text-center shrink-0">
                {[
                  { label: 'Explorar', icon: <Compass className="w-3 h-3" />, active: false },
                  { label: 'Work', icon: <Briefcase className="w-3 h-3" />, active: false },
                  { label: 'Transporte', icon: <Truck className="w-3 h-3" />, active: false },
                  { label: 'Concursos', icon: <CalendarDays className="w-3 h-3" />, active: currentSceneIndex === 3 },
                  { label: 'Mensagens', icon: <MessageSquare className="w-3 h-3" />, active: false },
                ].map((nav) => (
                  <div
                    key={nav.label}
                    className={`flex flex-col items-center gap-0.5 ${
                      nav.active ? 'text-[#1c3a2d] font-bold' : 'text-[#76817a]'
                    }`}
                  >
                    {nav.icon}
                    <span className="text-[6.5px] leading-none">{nav.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Player Bottom Control Bar */}
      <div className="relative z-10 bg-black/35 backdrop-blur-md px-4 sm:px-6 py-3 border-t border-white/10 space-y-2">
        {/* Progress Bar */}
        <div
          onClick={handleProgressClick}
          className="w-full h-2 bg-white/20 rounded-full overflow-hidden cursor-pointer relative group"
          title="Avançar no vídeo"
        >
          <div
            className="h-full bg-gradient-to-r from-[#d4af37] to-emerald-400 transition-all duration-100 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStartOrToggle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#1c3a2d] hover:bg-[#f1ede4] font-bold text-xs transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pausar</span>
                </>
              ) : isFinished ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ver Novamente</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Reproduzir</span>
                </>
              )}
            </button>

            <span className="text-[11px] text-white/75 hidden sm:inline">
              {currentScene.shortTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#f6e3a8] font-semibold">
            <Crown className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>EquiFlow Team VIP</span>
          </div>
        </div>
      </div>

      {/* Initial Play Overlay before first click */}
      {!hasStarted && (
        <div
          onClick={handleStartOrToggle}
          className="absolute inset-0 z-20 bg-[#0d1f17]/75 backdrop-blur-[2px] flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-[#0d1f17]/65 p-6 text-center"
        >
          <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#d4af37] to-[#b98b48] text-[#142a20] flex items-center justify-center shadow-2xl hover:scale-105 transition-transform mb-4 border-4 border-white/25">
            <Play className="w-8 h-8 ml-1 fill-current" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[#f6e3a8] text-[11px] font-bold mb-2">
            <img
              src="/images/equiflow-logo.png"
              alt="EquiFlow"
              className="w-4 h-4 rounded-sm object-cover"
            />
            <span>Vídeo Oficial • Identidade EquiFlow</span>
          </div>
          <span className="font-display font-bold text-xl sm:text-2xl text-white drop-shadow-md">
            Assistir à Apresentação do EquiFlow Team
          </span>
          <span className="text-xs text-white/80 mt-1.5 max-w-md drop-shadow">
            Veja exatamente como a app funciona no telemóvel: planeador semanal, fichas de cavalos, checklist de concursos e código para o tratador.
          </span>
        </div>
      )}
    </div>
  );
};
