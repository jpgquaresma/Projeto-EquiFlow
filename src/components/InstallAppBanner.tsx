import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Smartphone, Monitor } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const InstallAppBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [selectedPlatformTab, setSelectedPlatformTab] = useState<'desktop' | 'android' | 'ios'>('desktop');

  useEffect(() => {
    // Check if already running in standalone mode (PWA installed)
    const isInStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isInStandaloneMode) {
      setIsStandalone(true);
      return;
    }

    // Check device type
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    const isAndroidDevice = /android/.test(userAgent);
    setIsIOS(isIosDevice);

    if (isIosDevice) {
      setSelectedPlatformTab('ios');
    } else if (isAndroidDevice) {
      setSelectedPlatformTab('android');
    } else {
      setSelectedPlatformTab('desktop');
    }

    // Capture beforeinstallprompt if browser fires it
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsVisible(false);
        }
        setDeferredPrompt(null);
      } catch {
        setShowInstructionsModal(true);
      }
    } else {
      // If browser doesn't support direct prompt, open friendly visual instructions!
      setShowInstructionsModal(true);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setShowInstructionsModal(false);
  };

  if (isStandalone || !isVisible) {
    return null;
  }

  return (
    <>
      {/* Floating Banner */}
      <div className="fixed top-2 left-3 right-3 z-50 md:top-auto md:bottom-4 md:right-4 md:left-auto md:w-[410px] animate-fade-in">
        <div className="bg-[#173326] text-white p-3.5 rounded-2xl shadow-2xl border border-[#b58438]/40 flex items-center gap-3 backdrop-blur-lg">
          {/* App Icon thumbnail */}
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1b3f2f] to-[#0c1d15] border border-[#b58438]/50 p-1.5 shrink-0 flex items-center justify-center shadow-md">
            <Smartphone className="w-6 h-6 text-[#f5e1a4]" />
          </div>

          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-white tracking-wide flex items-center gap-1.5">
              <span>Instalar EquiFlow</span>
              <span className="px-1.5 py-0.2 bg-[#b58438] text-[9px] font-extrabold rounded-full text-[#173326] uppercase">
                App
              </span>
            </h4>
            <p className="text-[11px] text-[#f1ede4]/80 leading-tight truncate">
              {isIOS
                ? 'Adicionar ao ecrã do iPhone / iPad'
                : 'Acesso direto no PC, Android ou iPhone'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 bg-[#b58438] hover:bg-[#d4af37] text-[#173326] font-bold text-xs rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Instalar</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Fechar"
              className="p-1 text-[#f1ede4]/60 hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Visual Instructions Modal for ALL Platforms (Desktop, Android, iOS) */}
      {showInstructionsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-[#1e2420] shadow-2xl animate-fade-in relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowInstructionsModal(false)}
              className="absolute top-4 right-4 p-2 text-[#76817a] hover:text-[#1e2420] rounded-full hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173326] flex items-center justify-center text-[#f5e1a4] shadow-md shrink-0">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#173326]">
                  Como Instalar a Aplicação EquiFlow
                </h3>
                <p className="text-xs text-[#76817a]">
                  Segue os passos para o teu dispositivo:
                </p>
              </div>
            </div>

            {/* Platform Selector Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-[#f9f7f2] p-1 rounded-xl border border-[#e5dfd3] mb-4">
              <button
                type="button"
                onClick={() => setSelectedPlatformTab('desktop')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                  selectedPlatformTab === 'desktop'
                    ? 'bg-[#173326] text-white shadow-xs'
                    : 'text-[#5c645e] hover:text-[#1e2420]'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>PC / Portátil</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPlatformTab('android')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                  selectedPlatformTab === 'android'
                    ? 'bg-[#173326] text-white shadow-xs'
                    : 'text-[#5c645e] hover:text-[#1e2420]'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Android</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPlatformTab('ios')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                  selectedPlatformTab === 'ios'
                    ? 'bg-[#173326] text-white shadow-xs'
                    : 'text-[#5c645e] hover:text-[#1e2420]'
                }`}
              >
                <Share className="w-4 h-4" />
                <span>iPhone / iPad</span>
              </button>
            </div>

            {/* Tab 1: PC / Laptop (Chrome / Edge) */}
            {selectedPlatformTab === 'desktop' && (
              <div className="space-y-3">
                <div className="bg-[#f9f7f2] p-4 rounded-2xl border border-[#e5dfd3] space-y-2.5 text-xs text-[#3d4540]">
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <strong>No Google Chrome ou Microsoft Edge:</strong>
                      <p className="mt-0.5 text-[#5c645e]">
                        Repara no ícone de instalar [🖥️⬇️] que aparece na barra de endereço (no canto direito, ao lado da estrela de favoritos).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <strong>Ou através do Menu do Navegador:</strong>
                      <p className="mt-0.5 text-[#5c645e]">
                        Clica nos 3 pontos verticais (⋮) no canto superior direito do Chrome ➔ seleciona <strong>«Instalar EquiFlow...»</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                      ✓
                    </span>
                    <div>
                      <strong>Já tens o atalho no Ambiente de Trabalho!</strong>
                      <p className="mt-0.5 text-emerald-800 font-semibold">
                        Podes também abrir diretamente o ícone <strong>EquiFlow.lnk</strong> ou <strong>Abrir EquiFlow.bat</strong> no teu Ambiente de Trabalho do Windows.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Android (Chrome) */}
            {selectedPlatformTab === 'android' && (
              <div className="space-y-3">
                <ol className="space-y-3 text-xs text-[#3d4540] bg-[#f9f7f2] p-4 rounded-2xl border border-[#e5dfd3]">
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                      1
                    </span>
                    <span>
                      No <strong>Google Chrome</strong>, toca no menu dos 3 pontos <strong>(⋮)</strong> no canto superior direito.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                      2
                    </span>
                    <span>
                      Toca em <strong>«Instalar aplicação»</strong> ou <strong>«Adicionar ao ecrã principal»</strong>.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                      3
                    </span>
                    <span>
                      Confirma em <strong>«Instalar»</strong>. O ícone do EquiFlow aparecerá com os teus outros apps!
                    </span>
                  </li>
                </ol>
              </div>
            )}

            {/* Tab 3: iPhone / iPad (Safari) */}
            {selectedPlatformTab === 'ios' && (
              <div className="space-y-3">
                <ol className="space-y-3 text-xs text-[#3d4540] bg-[#f9f7f2] p-4 rounded-2xl border border-[#e5dfd3]">
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                      1
                    </span>
                    <span>
                      No navegador <strong>Safari</strong>, toca no botão <strong>Partilhar</strong>{' '}
                      <Share className="w-3.5 h-3.5 inline text-[#007AFF] mx-0.5" /> (o quadrado com uma seta para cima na barra inferior).
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                      2
                    </span>
                    <span>
                      Desliza o menu para baixo e escolhe <strong>«Ecrã principal»</strong>{' '}
                      <PlusSquare className="w-3.5 h-3.5 inline text-[#173326] mx-0.5" />.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#173326] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                      3
                    </span>
                    <span>
                      Toca em <strong>«Adicionar»</strong> no canto superior direito. Fica instalado como app nativa!
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInstructionsModal(false)}
              className="mt-4 w-full py-2.5 bg-[#173326] hover:bg-[#0f2219] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs"
            >
              Compreendi / Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
};
