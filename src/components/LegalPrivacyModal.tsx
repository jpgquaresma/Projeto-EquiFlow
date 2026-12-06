import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, FileText, Cookie, Globe, Mail, CheckCircle2 } from 'lucide-react';

export type LegalTab = 'privacy' | 'terms' | 'cookies';

interface LegalPrivacyModalProps {
  isOpen: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalPrivacyModal: React.FC<LegalPrivacyModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-2xl w-full max-w-2xl my-auto overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1c3a2d] to-[#244b3a] px-5 sm:px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#d4af37]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg leading-tight">
                Privacidade, RGPD e Termos Legais
              </h2>
              <p className="text-[11px] text-white/75">
                Conformidade com o Regulamento (UE) 2016/679 (RGPD) — Portugal &amp; Espanha
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#e5dfd3] bg-[#f9f7f2] px-4 pt-2 gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'border-[#1c3a2d] text-[#1c3a2d] bg-white'
                : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Política de Privacidade (RGPD)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'terms'
                ? 'border-[#1c3a2d] text-[#1c3a2d] bg-white'
                : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Termos e Condições</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cookies')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'cookies'
                ? 'border-[#1c3a2d] text-[#1c3a2d] bg-white'
                : 'border-transparent text-[#5c645e] hover:text-[#1e2420]'
            }`}
          >
            <Cookie className="w-3.5 h-3.5" />
            <span>Cookies &amp; Armazenamento</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 max-h-[68vh] overflow-y-auto space-y-4 text-xs sm:text-sm text-[#353d37] leading-relaxed">
          {activeTab === 'privacy' && (
            <>
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
                <Globe className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Dados alojados na União Europeia:</strong> a base de dados principal da
                  EquiFlow está alojada na <strong>Irlanda (UE)</strong> e os emails transacionais
                  são enviados através da <strong>Brevo (França, UE)</strong>. Os dados privados
                  (NIF, email, telemóvel e palavra-passe encriptada) nunca são expostos em listas
                  públicas.
                </div>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  1. Responsável pelo Tratamento
                </h3>
                <p>
                  A plataforma <strong>EquiFlow</strong> é responsável pelo tratamento dos teus
                  dados pessoais recolhidos através de{' '}
                  <span className="font-mono text-xs">equiflow-pt.vercel.app</span>. Para qualquer
                  questão relacionada com privacidade ou proteção de dados, contacta-nos através de{' '}
                  <a
                    href="mailto:carolquaresminha@gmail.com"
                    className="text-[#1c3a2d] font-semibold underline"
                  >
                    carolquaresminha@gmail.com
                  </a>{' '}
                  ou WhatsApp <strong>+351 939 210 794</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  2. Dados Recolhidos e Finalidades
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Identificação e Contacto</strong> (nome, email, telemóvel, cidade/região):
                    criação e gestão da conta, contacto em reservas e notificações do serviço.
                  </li>
                  <li>
                    <strong>NIF (Portugal) ou DNI/NIE (Espanha)</strong>: prevenção de contas falsas,
                    segurança da comunidade equestre e cumprimento de obrigações fiscais/faturação.
                  </li>
                  <li>
                    <strong>Palavra-passe</strong>: guardada exclusivamente sob forma encriptada
                    (hash SHA-256), nunca em texto simples.
                  </li>
                  <li>
                    <strong>Perfil Profissional / Equipa</strong> (foto, competências, apresentação,
                    gestão de cavalos e stock no EquiFlow Team): funcionamento das funcionalidades
                    contratadas pelo utilizador.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  3. Base Legal do Tratamento (Art. 6.º RGPD)
                </h3>
                <p>
                  Tratamos os teus dados com base no teu <strong>consentimento explícito</strong> no
                  momento do registo (com registo da data/hora de consentimento), na{' '}
                  <strong>execução do contrato</strong> de utilização da plataforma e no{' '}
                  <strong>cumprimento de obrigações legais</strong> (nomeadamente fiscais).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  4. Subcontratantes e Localização dos Dados
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Upstash Redis (Irlanda — UE)</strong>: armazenamento seguro de registos,
                    reservas e equipas.
                  </li>
                  <li>
                    <strong>Brevo (França — UE)</strong>: envio de emails transacionais de boas-vindas
                    e confirmação.
                  </li>
                  <li>
                    <strong>Stripe (UE / PCI-DSS)</strong>: processamento seguro de pagamentos
                    (Cartão / MB WAY). A EquiFlow não armazena números de cartão bancário.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  5. Prazo de Conservação
                </h3>
                <p>
                  Os teus dados são conservados enquanto mantiveres a tua conta ativa na EquiFlow.
                  Podes eliminar a tua conta a qualquer momento diretamente em{' '}
                  <strong>O Meu Perfil → Privacidade &amp; Dados (RGPD)</strong>, sendo os dados
                  removidos de imediato da base de dados (salvo registos de faturação cuja
                  conservação seja exigida por lei fiscal).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  6. Os Teus Direitos (Art. 15.º a 22.º RGPD)
                </h3>
                <p>
                  Tens direito a aceder aos teus dados, retificá-los, solicitar o seu apagamento
                  (&quot;direito ao esquecimento&quot;), limitar ou opor-te ao tratamento, retirar o
                  consentimento e receber uma cópia portátil dos teus dados em formato JSON. Podes
                  exercer estes direitos diretamente em <strong>O Meu Perfil</strong> ou por email.
                </p>
                <p className="text-[11px] text-[#5c645e]">
                  Tens ainda o direito de apresentar reclamação junto da autoridade de controlo: em
                  Portugal a <strong>CNPD</strong> (Comissão Nacional de Proteção de Dados —{' '}
                  <span className="underline">cnpd.pt</span>) e em Espanha a <strong>AEPD</strong>{' '}
                  (Agencia Española de Protección de Datos —{' '}
                  <span className="underline">aepd.es</span>).
                </p>
              </section>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  1. Objeto da Plataforma
                </h3>
                <p>
                  A <strong>EquiFlow</strong> é uma plataforma digital que liga cavaleiros,
                  proprietários e centros hípicos a profissionais equestres (grooms/tratadores,
                  ferradores, veterinários e transportadores) em Portugal e Espanha, oferecendo
                  ainda ferramentas de gestão de equipa (<strong>EquiFlow Team</strong>).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  2. Registo, Verificação e Veracidade
                </h3>
                <p>
                  Cada utilizador compromete-se a fornecer informações verdadeiras, incluindo um
                  NIF (PT) ou DNI/NIE (ES) válido. A administração da EquiFlow reserva-se o direito
                  de aprovar, recusar ou suspender contas que violem a segurança ou integridade da
                  comunidade.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  3. Preços, Taxa de Serviço e Subscrição VIP
                </h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Os valores dos serviços de Grooms/Tratadores são definidos{' '}
                    <strong>por cavalo</strong> pelos próprios profissionais.
                  </li>
                  <li>
                    A EquiFlow aplica uma <strong>taxa fixa de serviço de 3,50 €</strong> por
                    reserva confirmada na plataforma.
                  </li>
                  <li>
                    O acesso ao <strong>EquiFlow Team</strong> para cavaleiros funciona mediante
                    subscrição VIP mensal (podendo beneficiar de campanhas promocionais de 1.º mês
                    gratuito). Tratadores convidados através do código único do cavaleiro acedem
                    gratuitamente à respetiva equipa.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  4. Privacidade das Equipas
                </h3>
                <p>
                  Cada cavaleiro VIP possui um código exclusivo e um espaço isolado na nuvem. O
                  cavaleiro é responsável por partilhar o seu código apenas com tratadores de
                  confiança, podendo gerar um novo código a qualquer momento.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  5. Livro de Reclamações Eletrónico e Resolução de Litígios (RAL)
                </h3>
                <p>
                  Nos termos do Decreto-Lei n.º 156/2005 (alterado pelo DL n.º 74/2017), os
                  utilizadores podem apresentar reclamações através do{' '}
                  <a
                    href="https://www.livroreclamacoes.pt/Inicio/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1c3a2d] font-bold underline"
                  >
                    Livro de Reclamações Eletrónico (livroreclamacoes.pt)
                  </a>
                  . Em caso de litígio de consumo em Portugal (Lei n.º 144/2015), o consumidor pode
                  recorrer a uma Entidade de Resolução Alternativa de Litígios de Consumo (RAL),
                  consultável no Portal do Consumidor (
                  <a
                    href="https://www.consumidor.gov.pt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1c3a2d] font-semibold underline"
                  >
                    consumidor.gov.pt
                  </a>
                  ).
                </p>
              </section>
            </>
          )}

          {activeTab === 'cookies' && (
            <>
              <div className="p-3.5 rounded-2xl bg-[#f9f7f2] border border-[#e5dfd3] flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Sem cookies de publicidade ou rastreamento:</strong> a EquiFlow{' '}
                  <strong>não utiliza</strong> cookies de publicidade, pixels de terceiros nem
                  rastreamento comportamental entre sites.
                </div>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-bold text-[#1e2420] text-sm">
                  Armazenamento Estritamente Necessário (Diretiva ePrivacy)
                </h3>
                <p>
                  Utilizamos apenas armazenamento local técnico (<code>localStorage</code>,{' '}
                  <code>sessionStorage</code> e cache PWA do Service Worker) estritamente necessário
                  para:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Manter a tua sessão iniciada na aplicação;</li>
                  <li>Guardar temporariamente preferências de interface e acesso offline;</li>
                  <li>
                    Lembrar que já tomaste conhecimento deste aviso de privacidade e armazenamento.
                  </li>
                </ul>
                <p className="text-[11px] text-[#5c645e]">
                  Podes limpar este armazenamento a qualquer momento nas definições do teu navegador
                  ou ao terminar sessão na EquiFlow.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#f9f7f2] border-t border-[#e5dfd3] flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#5c645e]">
            <Mail className="w-3.5 h-3.5 text-[#1c3a2d]" />
            <span>Contacto RGPD: carolquaresminha@gmail.com</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Compreendi
          </button>
        </div>
      </div>
    </div>
  );
};
