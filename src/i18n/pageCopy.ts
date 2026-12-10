import type { AppLanguage } from '../types/equiflow';

export const INSTAGRAM_COPY: Record<
  AppLanguage,
  {
    copyBioLink: string;
    linkCopied: string;
    verified: string;
    regionLine: string;
    introPrefix: string;
    introBold: string;
    introSuffix: string;
    statProsLabel: string;
    statVerifiedTitle: string;
    statVerifiedLabel: string;
    statCompsLabel: string;
    euTrustPill: string;
    promoBadge: string;
    promoHeadline: string;
    promoSubPrefix: string;
    promoSubBold: string;
    promoSubSuffix: string;
    riders: string;
    grooms: string;
    farriers: string;
    vets: string;
    slots10: string;
    slots5: string;
    promoRiderDesc: string;
    promoGroomDesc: string;
    promoFarrierDesc: string;
    promoVetDesc: string;
    spotsLeft6: string;
    spotsLeft4: string;
    spotsLeft2: string;
    formTagPromo: string;
    formTagNormal: string;
    formTitlePromo: string;
    formTitleNormal: string;
    formSubPromo: string;
    formSubNormal: string;
    successTitlePromo: string;
    successTitleNormal: string;
    whatsappBtn: string;
    whatsappHint: string;
    anotherReg: string;
    fullName: string;
    fullNamePh: string;
    phone: string;
    email: string;
    nifLabel: string;
    nifPh: string;
    nifValid: string;
    nifInvalid: string;
    createPass: string;
    createPassPh: string;
    confirmPass: string;
    confirmPassPh: string;
    profileQuestion: string;
    optRider: string;
    optGroom: string;
    optFarrier: string;
    optVet: string;
    optCoach: string;
    optTransport: string;
    optCenter: string;
    regionLabel: string;
    cityLabel: string;
    cityPh: string;
    notesLabel: string;
    notesPh: string;
    gdprPrefix: string;
    gdprPrivacy: string;
    gdprAnd: string;
    gdprTerms: string;
    gdprSuffix: string;
    submitBtn: string;
    submittingBtn: string;
    euBoxTitle: string;
    euBoxBody: string;
    insideAppHeading: string;
    vetCardTitle: string;
    vetCardSub: string;
    vetCardBody: string;
    compCardTitle: string;
    compCardSub: string;
    inAppTag: string;
    whatsappSupportTitle: string;
    whatsappSupportSub: string;
    communityFooterNote: string;
    platformSub: string;
    privacyLink: string;
    termsLink: string;
    complaintsBook: string;
    bioLinkLabel: string;
  }
> = {
  pt: {
    copyBioLink: 'Copiar Link da Bio',
    linkCopied: 'Link Copiado!',
    verified: '✓ Verificado',
    regionLine: 'Portugal & Espanha',
    introPrefix: 'A plataforma equestre exclusiva para ',
    introBold: 'Cavaleiros, Grooms, Ferradores e Veterinários',
    introSuffix: '. Faz a tua inscrição abaixo para fazeres parte da comunidade oficial.',
    statProsLabel: 'Profissionais Reais',
    statVerifiedTitle: 'Verificado',
    statVerifiedLabel: 'Cartão Cidadão',
    statCompsLabel: 'Concursos 2026',
    euTrustPill: '🇪🇺 Dados protegidos segundo as normas da União Europeia (RGPD)',
    promoBadge: 'Oferta Especial de Pré-Lançamento',
    promoHeadline: 'Garante 1 Mês VIP 100% Grátis no Lançamento Oficial!',
    promoSubPrefix: 'Inscreve-te agora para teres ',
    promoSubBold: 'Acesso Prioritário',
    promoSubSuffix: ' antes de toda a gente e receberes oferta de membro fundador exclusiva:',
    riders: '🐴 Cavaleiros',
    grooms: '🧰 Grooms',
    farriers: '🔨 Ferradores',
    vets: '🩺 Veterinários',
    slots10: '10 VAGAS',
    slots5: '5 VAGAS',
    promoRiderDesc: '1 Mês EquiFlow Team VIP Grátis',
    promoGroomDesc: '1 Mês Destaque VIP no Catálogo',
    promoFarrierDesc: 'Perfil Verificado Prioritário',
    promoVetDesc: 'Selo SOS Emergência 24h Grátis',
    spotsLeft6: 'Restam apenas 6 vagas',
    spotsLeft4: 'Restam apenas 4 vagas',
    spotsLeft2: 'Restam apenas 2 vagas',
    formTagPromo: 'Lista de Espera VIP • 1º Mês Grátis',
    formTagNormal: 'Registo Oficial EquiFlow',
    formTitlePromo: 'Garante a tua Vaga de Fundador',
    formTitleNormal: 'Faz o teu Registo na EquiFlow',
    formSubPromo: 'Preenche os teus dados abaixo. Assim que a tua conta for validada terás o teu 1º mês VIP garantido de graça!',
    formSubNormal: 'Preenche os teus dados abaixo para entrares na comunidade equestre EquiFlow em Portugal e Espanha.',
    successTitlePromo: 'Concluiu o seu cadastro — 1º Mês VIP Garantido! 👑',
    successTitleNormal: 'Cadastro Concluído com Sucesso! 🛡️',
    whatsappBtn: 'Avisar o Gestor no WhatsApp (Ativação Mais Rápida)',
    whatsappHint: 'Envia uma mensagem direta para acelerar a aprovação da tua conta!',
    anotherReg: '+ Fazer outra inscrição',
    fullName: 'Nome Completo *',
    fullNamePh: 'Ex: João Pereira',
    phone: 'Telemóvel / WhatsApp *',
    email: 'Email *',
    nifLabel: 'NIF (Portugal) ou DNI/NIE (Espanha) *',
    nifPh: 'Ex: 245678910 (9 dígitos PT)',
    nifValid: '✓ Válido',
    nifInvalid: '✗ NIF inválido',
    createPass: 'Criar Palavra-passe *',
    createPassPh: 'Mínimo 6 caracteres',
    confirmPass: 'Confirmar Palavra-passe *',
    confirmPassPh: 'Repete a palavra-passe',
    profileQuestion: 'Qual é o teu Perfil? *',
    optRider: '🏇 Cavaleiro / Proprietário',
    optGroom: '🧰 Groom / Tratador de Concurso',
    optFarrier: '🔨 Ferrador',
    optVet: '🩺 Veterinário / Fisioterapeuta Equino',
    optCoach: '🏆 Coach Equestre',
    optTransport: '🚛 Transporte de Cavalos (DGAV)',
    optCenter: '🏡 Centro Hípico / Coudelaria',
    regionLabel: 'Região Principal *',
    cityLabel: 'Cidade ou Centro Equestre',
    cityPh: 'Ex: Cascais, Vilamoura, Golegã...',
    notesLabel: 'Notas ou o que procuras (opcional)',
    notesPh: 'Ex: Procuro groom para CSN de Vilamoura / Tenho disponibilidade para fins de semana',
    gdprPrefix: 'Li e aceito a ',
    gdprPrivacy: 'Política de Privacidade (RGPD)',
    gdprAnd: ' e os ',
    gdprTerms: 'Termos e Condições',
    gdprSuffix: ' da EquiFlow (dados alojados na União Europeia). *',
    submitBtn: 'Submeter Cadastro Oficial (Gratuito)',
    submittingBtn: 'A submeter cadastro...',
    euBoxTitle: '🇪🇺 Dados protegidos segundo as normas da União Europeia (RGPD)',
    euBoxBody: 'Os teus dados pessoais e NIF ficam encriptados e alojados na União Europeia, nunca são expostos publicamente e podes exportá-los ou eliminá-los a qualquer momento.',
    insideAppHeading: '✨ O que vais encontrar dentro da App EquiFlow',
    vetCardTitle: 'Urgência Veterinária 24h',
    vetCardSub: 'Veterinários e clínicas de serviço em Portugal e Espanha',
    vetCardBody: 'Acesso direto a veterinários equinos de urgência 24h por região, disponível assim que a tua conta for aprovada na plataforma.',
    compCardTitle: 'Concursos FEP / FEI (Vilamoura, SHP, Vejer)',
    compCardSub: 'Datas oficiais, contratação de grooms, transporte e vagas Work',
    inAppTag: 'Na App',
    whatsappSupportTitle: 'Falar no WhatsApp com o Gestor',
    whatsappSupportSub: 'Dúvidas, parcerias e apoio direto aos membros',
    communityFooterNote: 'Rede equestre verificada em Portugal e Espanha — apenas profissionais, cavaleiros e transportadores reais validados pela EquiFlow.',
    platformSub: 'Plataforma Equestre Portugal & Espanha',
    privacyLink: 'Política de Privacidade (RGPD)',
    termsLink: 'Termos',
    complaintsBook: 'Livro de Reclamações Eletrónico',
    bioLinkLabel: 'Link para colocares na Bio do Instagram:',
  },
  es: {
    copyBioLink: 'Copiar Enlace de Bio',
    linkCopied: '¡Enlace Copiado!',
    verified: '✓ Verificado',
    regionLine: 'España & Portugal',
    introPrefix: 'La plataforma ecuestre exclusiva para ',
    introBold: 'Jinetes, Mozos/Grooms, Herradores y Veterinarios',
    introSuffix: '. Regístrate abajo para formar parte de la comunidad oficial.',
    statProsLabel: 'Profesionales Reales',
    statVerifiedTitle: 'Verificado',
    statVerifiedLabel: 'DNI / Identidad',
    statCompsLabel: 'Concursos 2026',
    euTrustPill: '🇪🇺 Datos protegidos según la normativa de la Unión Europea (RGPD)',
    promoBadge: 'Oferta Especial de Prelanzamiento',
    promoHeadline: '¡Consigue 1 Mes VIP 100% Gratis en el Lanzamiento Oficial!',
    promoSubPrefix: 'Regístrate ahora para tener ',
    promoSubBold: 'Acceso Prioritario',
    promoSubSuffix: ' antes que nadie y recibir la oferta exclusiva de miembro fundador:',
    riders: '🐴 Jinetes',
    grooms: '🧰 Mozos / Grooms',
    farriers: '🔨 Herradores',
    vets: '🩺 Veterinarios',
    slots10: '10 PLAZAS',
    slots5: '5 PLAZAS',
    promoRiderDesc: '1 Mes EquiFlow Team VIP Gratis',
    promoGroomDesc: '1 Mes Destacado VIP en Catálogo',
    promoFarrierDesc: 'Perfil Verificado Prioritario',
    promoVetDesc: 'Sello SOS Urgencias 24h Gratis',
    spotsLeft6: 'Quedan solo 6 plazas',
    spotsLeft4: 'Quedan solo 4 plazas',
    spotsLeft2: 'Quedan solo 2 plazas',
    formTagPromo: 'Lista de Espera VIP • 1er Mes Gratis',
    formTagNormal: 'Registro Oficial EquiFlow',
    formTitlePromo: 'Asegura tu Plaza de Fundador',
    formTitleNormal: 'Crea tu Cuenta en EquiFlow',
    formSubPromo: 'Completa tus datos abajo. ¡En cuanto validemos tu cuenta tendrás tu 1er mes VIP gratis asegurado!',
    formSubNormal: 'Completa tus datos abajo para unirte a la comunidad ecuestre EquiFlow en España y Portugal.',
    successTitlePromo: 'Registro completado — ¡1er Mes VIP Garantizado! 👑',
    successTitleNormal: '¡Registro Completado con Éxito! 🛡️',
    whatsappBtn: 'Avisar al Gestor por WhatsApp (Activación Más Rápida)',
    whatsappHint: '¡Envía un mensaje directo para agilizar la aprobación de tu cuenta!',
    anotherReg: '+ Hacer otro registro',
    fullName: 'Nombre Completo *',
    fullNamePh: 'Ej: Carlos Mendoza',
    phone: 'Teléfono / WhatsApp *',
    email: 'Correo Electrónico *',
    nifLabel: 'DNI/NIE (España) o NIF (Portugal) *',
    nifPh: 'Ej: 12345678Z (DNI/NIE ES) o 9 dígitos PT',
    nifValid: '✓ Válido',
    nifInvalid: '✗ DNI/NIF inválido',
    createPass: 'Crear Contraseña *',
    createPassPh: 'Mínimo 6 caracteres',
    confirmPass: 'Confirmar Contraseña *',
    confirmPassPh: 'Repite la contraseña',
    profileQuestion: '¿Cuál es tu Perfil? *',
    optRider: '🏇 Jinete / Propietario',
    optGroom: '🧰 Mozo de Cuadra / Groom de Concurso',
    optFarrier: '🔨 Herrador',
    optVet: '🩺 Veterinario / Fisioterapeuta Equino',
    optCoach: '🏆 Coach Ecuestre',
    optTransport: '🚛 Transporte de Caballos',
    optCenter: '🏡 Centro Hípico / Yeguada',
    regionLabel: 'Región Principal *',
    cityLabel: 'Ciudad o Centro Ecuestre',
    cityPh: 'Ej: Vejer, Madrid, Barcelona, Vilamoura...',
    notesLabel: 'Notas o lo que buscas (opcional)',
    notesPh: 'Ej: Busco groom para Sunshine Tour / Disponible fines de semana',
    gdprPrefix: 'He leído y acepto la ',
    gdprPrivacy: 'Política de Privacidad (RGPD)',
    gdprAnd: ' y los ',
    gdprTerms: 'Términos y Condiciones',
    gdprSuffix: ' de EquiFlow (datos alojados en la Unión Europea). *',
    submitBtn: 'Enviar Registro Oficial (Gratis)',
    submittingBtn: 'Enviando registro...',
    euBoxTitle: '🇪🇺 Datos protegidos según las normas de la Unión Europea (RGPD)',
    euBoxBody: 'Tus datos personales y DNI/NIF están cifrados y alojados en la Unión Europea, nunca se exponen públicamente y puedes exportarlos o eliminarlos en cualquier momento.',
    insideAppHeading: '✨ Qué encontrarás dentro de la App EquiFlow',
    vetCardTitle: 'Urgencia Veterinaria 24h',
    vetCardSub: 'Veterinarios y clínicas de guardia en España y Portugal',
    vetCardBody: 'Acceso directo a veterinarios equinos de urgencia 24h por región, disponible en cuanto se apruebe tu cuenta.',
    compCardTitle: 'Concursos FEI / RFHE / FEP (Vejer, Oliva, Vilamoura)',
    compCardSub: 'Fechas oficiales, contratación de grooms, transporte y ofertas Work',
    inAppTag: 'En la App',
    whatsappSupportTitle: 'Hablar por WhatsApp con el Gestor',
    whatsappSupportSub: 'Dudas, colaboraciones y soporte directo a miembros',
    communityFooterNote: 'Red ecuestre verificada en España y Portugal — solo profesionales, jinetes y transportistas reales validados por EquiFlow.',
    platformSub: 'Plataforma Ecuestre España & Portugal',
    privacyLink: 'Política de Privacidad (RGPD)',
    termsLink: 'Términos',
    complaintsBook: 'Libro de Reclamaciones Electrónico',
    bioLinkLabel: 'Enlace para colocar en la Bio de Instagram:',
  },
  en: {
    copyBioLink: 'Copy Bio Link',
    linkCopied: 'Link Copied!',
    verified: '✓ Verified',
    regionLine: 'Portugal & Spain',
    introPrefix: 'The exclusive equestrian platform for ',
    introBold: 'Riders, Grooms, Farriers & Equine Vets',
    introSuffix: '. Sign up below to join our verified Iberian community.',
    statProsLabel: 'Real Professionals',
    statVerifiedTitle: 'Verified',
    statVerifiedLabel: 'ID Checked',
    statCompsLabel: '2026 Shows',
    euTrustPill: '🇪🇺 Data protected under European Union standards (GDPR)',
    promoBadge: 'Pre-Launch Founders Offer',
    promoHeadline: 'Get 1 Month VIP 100% Free at Official Launch!',
    promoSubPrefix: 'Sign up now to get ',
    promoSubBold: 'Priority Access',
    promoSubSuffix: ' ahead of launch and unlock your exclusive founder perks:',
    riders: '🐴 Riders',
    grooms: '🧰 Grooms',
    farriers: '🔨 Farriers',
    vets: '🩺 Equine Vets',
    slots10: '10 SPOTS',
    slots5: '5 SPOTS',
    promoRiderDesc: '1 Month EquiFlow Team VIP Free',
    promoGroomDesc: '1 Month VIP Featured Profile',
    promoFarrierDesc: 'Priority Verified Profile',
    promoVetDesc: 'Free 24/7 Emergency Vet Badge',
    spotsLeft6: 'Only 6 spots left',
    spotsLeft4: 'Only 4 spots left',
    spotsLeft2: 'Only 2 spots left',
    formTagPromo: 'VIP Waitlist • 1st Month Free',
    formTagNormal: 'Official EquiFlow Registration',
    formTitlePromo: 'Claim Your Founder Spot',
    formTitleNormal: 'Join EquiFlow Today',
    formSubPromo: 'Fill in your details below. Once your account is approved, your 1st VIP month is guaranteed free!',
    formSubNormal: 'Fill in your details below to join the EquiFlow equestrian community in Portugal & Spain.',
    successTitlePromo: 'Registration Complete — 1st Month VIP Guaranteed! 👑',
    successTitleNormal: 'Registration Completed Successfully! 🛡️',
    whatsappBtn: 'Message Manager on WhatsApp (Faster Approval)',
    whatsappHint: 'Send a quick message to speed up your account approval!',
    anotherReg: '+ Submit another registration',
    fullName: 'Full Name *',
    fullNamePh: 'e.g. John Smith',
    phone: 'Phone / WhatsApp *',
    email: 'Email *',
    nifLabel: 'Tax ID — NIF (Portugal) or DNI/NIE (Spain) *',
    nifPh: 'e.g. 245678910 (PT) or 12345678Z (ES)',
    nifValid: '✓ Valid',
    nifInvalid: '✗ Invalid ID',
    createPass: 'Create Password *',
    createPassPh: 'Minimum 6 characters',
    confirmPass: 'Confirm Password *',
    confirmPassPh: 'Repeat password',
    profileQuestion: 'What is your Profile? *',
    optRider: '🏇 Rider / Horse Owner',
    optGroom: '🧰 Show Groom / Stable Hand',
    optFarrier: '🔨 Farrier',
    optVet: '🩺 Equine Vet / Physiotherapist',
    optCoach: '🏆 Equestrian Coach',
    optTransport: '🚛 Horse Transport',
    optCenter: '🏡 Equestrian Center / Stud',
    regionLabel: 'Primary Region *',
    cityLabel: 'City or Equestrian Center',
    cityPh: 'e.g. Vilamoura, Cascais, Vejer, Madrid...',
    notesLabel: 'Notes or what you are looking for (optional)',
    notesPh: 'e.g. Looking for a groom for Vilamoura Tour / Available on weekends',
    gdprPrefix: 'I have read and accept the ',
    gdprPrivacy: 'Privacy Policy (GDPR)',
    gdprAnd: ' and ',
    gdprTerms: 'Terms & Conditions',
    gdprSuffix: ' of EquiFlow (data hosted in the European Union). *',
    submitBtn: 'Submit Official Registration (Free)',
    submittingBtn: 'Submitting registration...',
    euBoxTitle: '🇪🇺 Data protected under European Union standards (GDPR)',
    euBoxBody: 'Your personal data and Tax ID are encrypted and hosted in the European Union, never exposed publicly, and you can export or delete them at any time.',
    insideAppHeading: '✨ What you will find inside the EquiFlow App',
    vetCardTitle: '24/7 Equine Vet Emergency',
    vetCardSub: 'On-call vets and clinics across Portugal & Spain',
    vetCardBody: 'Direct access to 24/7 emergency equine vets by region as soon as your account is approved.',
    compCardTitle: 'FEI / FEP Shows (Vilamoura, SHP, Vejer)',
    compCardSub: 'Official show dates, groom hiring, horse transport & Work jobs',
    inAppTag: 'In App',
    whatsappSupportTitle: 'Chat with Manager on WhatsApp',
    whatsappSupportSub: 'Questions, partnerships & direct member support',
    communityFooterNote: 'Verified equestrian network in Portugal & Spain — only real professionals, riders and transporters validated by EquiFlow.',
    platformSub: 'Equestrian Platform Portugal & Spain',
    privacyLink: 'Privacy Policy (GDPR)',
    termsLink: 'Terms',
    complaintsBook: 'Electronic Complaints Book (PT)',
    bioLinkLabel: 'Link to place in your Instagram Bio:',
  },
};

export const ACCESS_GATE_COPY: Record<
  AppLanguage,
  {
    pendingBadge: string;
    pendingTitle: (name: string) => string;
    pendingBodyPrefix: string;
    pendingBodyBold: string;
    pendingBodySuffix: string;
    roleLabel: string;
    checkingBtn: string;
    checkApprovalBtn: string;
    reservedBadge: string;
    heroPrefix: string;
    heroBold: string;
    heroSuffix: string;
    lockNote: string;
    foundersTitle: string;
    foundersTag: string;
    foundersSub: string;
    foundersPriority: string;
    registerBtnTitle: string;
    freeTag: string;
    registerBtnSub: string;
    loginBtnTitle: string;
    loginBtnSub: string;
    whyTitle: string;
    card1Title: string;
    card1Desc: string;
    card2Title: string;
    card2Desc: string;
    card3Title: string;
    card3Desc: string;
    card4Title: string;
    card4Desc: string;
  }
> = {
  pt: {
    pendingBadge: '⏳ Cadastro Sob Análise',
    pendingTitle: (name) => `Olá, ${name}! O teu pedido foi recebido.`,
    pendingBodyPrefix: 'Por motivos de segurança e integridade do setor equestre em Portugal e Espanha, ',
    pendingBodyBold: 'todos os novos membros são validados pelo Gestor da Plataforma',
    pendingBodySuffix: ' antes de terem acesso total.',
    roleLabel: 'Função',
    checkingBtn: 'A verificar...',
    checkApprovalBtn: 'Verificar Aprovação',
    reservedBadge: 'Acesso Reservado • Comunidade Equestre Verificada',
    heroPrefix: 'A plataforma oficial de contratação e gestão para ',
    heroBold: 'Cavaleiros, Grooms, Ferradores, Veterinários e Transporte',
    heroSuffix: ' em Portugal & Espanha.',
    lockNote: 'Para proteger os dados, contactos e valores da comunidade, o acesso ao catálogo exige cadastro prévio.',
    foundersTitle: 'Oferta Fundadores: 1 Mês VIP 100% Grátis!',
    foundersTag: 'Vagas Limitadas',
    foundersSub: 'Para os 1ºs 10 Cavaleiros, 10 Grooms, 5 Ferradores e 5 Veterinários inscritos.',
    foundersPriority: '⚡ Prioridade no Lançamento',
    registerBtnTitle: 'Fazer Cadastro / Criar Conta',
    freeTag: 'Gratuito',
    registerBtnSub: 'Registo para Cavaleiros, Tratadores, Veterinários, Ferradores e Coudelarias',
    loginBtnTitle: 'Já tenho conta / Iniciar Sessão',
    loginBtnSub: 'Entra com o teu email e palavra-passe para acederes à plataforma',
    whyTitle: 'Porquê fazer parte da EquiFlow?',
    card1Title: '100% Verificado',
    card1Desc: 'Cartão de Cidadão, NIF e dados validados segundo as normas da União Europeia (RGPD).',
    card2Title: 'EquiFlow Team',
    card2Desc: 'Gere cavalos, horários, alimentação e stock em tempo real com os teus tratadores.',
    card3Title: 'Transporte & Concursos',
    card3Desc: 'Partilha viagens de camião e encontra grooms para concursos FEP e FEI.',
    card4Title: 'Contacto Direto',
    card4Desc: 'Reserva com transparência, valores por cavalo e taxa fixa de serviço de 3,50 €.',
  },
  es: {
    pendingBadge: '⏳ Registro en Revisión',
    pendingTitle: (name) => `¡Hola, ${name}! Hemos recibido tu solicitud.`,
    pendingBodyPrefix: 'Por seguridad e integridad del sector ecuestre en España y Portugal, ',
    pendingBodyBold: 'todos los nuevos miembros son validados por el Gestor de la Plataforma',
    pendingBodySuffix: ' antes de obtener acceso completo.',
    roleLabel: 'Perfil',
    checkingBtn: 'Comprobando...',
    checkApprovalBtn: 'Comprobar Aprobación',
    reservedBadge: 'Acceso Reservado • Comunidad Ecuestre Verificada',
    heroPrefix: 'La plataforma oficial de contratación y gestión para ',
    heroBold: 'Jinetes, Mozos/Grooms, Herradores, Veterinarios y Transporte',
    heroSuffix: ' en España y Portugal.',
    lockNote: 'Para proteger los datos, contactos y tarifas de la comunidad, el acceso al catálogo requiere registro previo.',
    foundersTitle: 'Oferta Fundadores: ¡1 Mes VIP 100% Gratis!',
    foundersTag: 'Plazas Limitadas',
    foundersSub: 'Para los primeros 10 Jinetes, 10 Grooms, 5 Herradores y 5 Veterinarios registrados.',
    foundersPriority: '⚡ Prioridad en el Lanzamiento',
    registerBtnTitle: 'Registrarse / Crear Cuenta',
    freeTag: 'Gratis',
    registerBtnSub: 'Registro para Jinetes, Mozos/Grooms, Veterinarios, Herradores y Centros Hípicos',
    loginBtnTitle: 'Ya tengo cuenta / Iniciar Sesión',
    loginBtnSub: 'Entra con tu correo y contraseña para acceder a la plataforma',
    whyTitle: '¿Por qué formar parte de EquiFlow?',
    card1Title: '100% Verificado',
    card1Desc: 'Identidad, DNI/NIF y datos protegidos según la normativa de la Unión Europea (RGPD).',
    card2Title: 'EquiFlow Team',
    card2Desc: 'Gestiona caballos, horarios, alimentación y stock en tiempo real con tus mozos.',
    card3Title: 'Transporte & Concursos',
    card3Desc: 'Comparte viajes en camión y encuentra grooms para concursos FEI y nacionales.',
    card4Title: 'Contacto Directo',
    card4Desc: 'Reserva con transparencia, tarifas por caballo y tasa fija de servicio de 3,50 €.',
  },
  en: {
    pendingBadge: '⏳ Registration Under Review',
    pendingTitle: (name) => `Hello, ${name}! Your request has been received.`,
    pendingBodyPrefix: 'For the safety and trust of the equestrian community in Portugal & Spain, ',
    pendingBodyBold: 'all new members are verified by the Platform Manager',
    pendingBodySuffix: ' before receiving full access.',
    roleLabel: 'Role',
    checkingBtn: 'Checking...',
    checkApprovalBtn: 'Check Approval Status',
    reservedBadge: 'Members Only • Verified Equestrian Community',
    heroPrefix: 'The official hiring and management platform for ',
    heroBold: 'Riders, Grooms, Farriers, Equine Vets & Horse Transport',
    heroSuffix: ' in Portugal & Spain.',
    lockNote: 'To protect member privacy, contacts and rates, catalog access requires prior registration.',
    foundersTitle: 'Founders Offer: 1 Month VIP 100% Free!',
    foundersTag: 'Limited Spots',
    foundersSub: 'For the first 10 Riders, 10 Grooms, 5 Farriers and 5 Equine Vets who join.',
    foundersPriority: '⚡ Launch Priority',
    registerBtnTitle: 'Sign Up / Create Account',
    freeTag: 'Free',
    registerBtnSub: 'Registration for Riders, Grooms, Equine Vets, Farriers & Equestrian Centers',
    loginBtnTitle: 'I already have an account / Log In',
    loginBtnSub: 'Sign in with your email and password to access the platform',
    whyTitle: 'Why join EquiFlow?',
    card1Title: '100% Verified',
    card1Desc: 'Identity, Tax ID and personal data protected under European Union GDPR standards.',
    card2Title: 'EquiFlow Team',
    card2Desc: 'Manage horses, schedules, feeding and stable stock in real time with your grooms.',
    card3Title: 'Transport & Shows',
    card3Desc: 'Share horse truck routes and book grooms for FEI and national competitions.',
    card4Title: 'Direct Booking',
    card4Desc: 'Transparent per-horse groom rates and a fixed €3.50 EquiFlow booking fee.',
  },
};

export const LOGIN_COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    emailLabel: string;
    emailPh: string;
    passLabel: string;
    submit: string;
    submitting: string;
    noAccount: string;
    registerLink: string;
  }
> = {
  pt: {
    title: 'Iniciar Sessão',
    subtitle: 'Acede à tua área correspondente ao teu perfil.',
    emailLabel: 'Email *',
    emailPh: 'teu.email@exemplo.pt',
    passLabel: 'Palavra-passe *',
    submit: 'Entrar na Conta',
    submitting: 'A validar credenciais...',
    noAccount: 'Ainda não tens perfil?',
    registerLink: 'Fazer Novo Cadastro aqui',
  },
  es: {
    title: 'Iniciar Sesión',
    subtitle: 'Accede al área correspondiente a tu perfil.',
    emailLabel: 'Correo Electrónico *',
    emailPh: 'tu.correo@ejemplo.es',
    passLabel: 'Contraseña *',
    submit: 'Entrar en la Cuenta',
    submitting: 'Validando credenciales...',
    noAccount: '¿Todavía no tienes cuenta?',
    registerLink: 'Crear Nuevo Registro aquí',
  },
  en: {
    title: 'Sign In',
    subtitle: 'Access your personalized EquiFlow dashboard.',
    emailLabel: 'Email *',
    emailPh: 'your.email@example.com',
    passLabel: 'Password *',
    submit: 'Sign In',
    submitting: 'Verifying credentials...',
    noAccount: 'Don’t have an account yet?',
    registerLink: 'Create a New Account here',
  },
};

export const FOOTER_COPY: Record<
  AppLanguage,
  {
    brandLine: string;
    privacy: string;
    terms: string;
    cookies: string;
    complaints: string;
    cookieBarPrefix: string;
    cookieBarMid: string;
    cookieBarEnd: string;
    cookieBarLink: string;
    cookieBarOk: string;
  }
> = {
  pt: {
    brandLine: 'Portugal & Espanha • Dados alojados na União Europeia (RGPD)',
    privacy: 'Política de Privacidade (RGPD)',
    terms: 'Termos e Condições',
    cookies: 'Cookies',
    complaints: 'Livro de Reclamações Eletrónico',
    cookieBarPrefix: '🔒 A ',
    cookieBarMid: ' utiliza apenas armazenamento local essencial para manter a tua sessão (sem cookies de publicidade ou tracking). Os dados são alojados na ',
    cookieBarEnd: 'União Europeia (RGPD)',
    cookieBarLink: 'Política de Privacidade & Cookies',
    cookieBarOk: 'Compreendi',
  },
  es: {
    brandLine: 'España & Portugal • Datos alojados en la Unión Europea (RGPD)',
    privacy: 'Política de Privacidad (RGPD)',
    terms: 'Términos y Condiciones',
    cookies: 'Cookies',
    complaints: 'Libro de Reclamaciones Electrónico',
    cookieBarPrefix: '🔒 ',
    cookieBarMid: ' utiliza únicamente almacenamiento local esencial para mantener tu sesión (sin cookies de publicidad ni rastreo). Tus datos se alojan en la ',
    cookieBarEnd: 'Unión Europea (RGPD)',
    cookieBarLink: 'Política de Privacidad & Cookies',
    cookieBarOk: 'Entendido',
  },
  en: {
    brandLine: 'Portugal & Spain • Data hosted in the European Union (GDPR)',
    privacy: 'Privacy Policy (GDPR)',
    terms: 'Terms & Conditions',
    cookies: 'Cookies',
    complaints: 'Electronic Complaints Book (PT)',
    cookieBarPrefix: '🔒 ',
    cookieBarMid: ' uses only strictly necessary local storage to keep you signed in (no advertising or tracking cookies). All data is hosted in the ',
    cookieBarEnd: 'European Union (GDPR)',
    cookieBarLink: 'Privacy Policy & Cookies',
    cookieBarOk: 'Got it',
  },
};
