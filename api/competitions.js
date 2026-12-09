const COMPETITIONS_KEY = 'equiflow:competitions:v1';
const REGISTRATIONS_HASH_KEY = 'equiflow:registrations:v1';

const OFFICIAL_FEP_FEI_2027_FEED = [
  // === PORTUGAL — CALENDÁRIO OFICIAL FEP 2027 (SALTOS DE OBSTÁCULOS) ===
  {
    id: 'fep-2027-01-08-chp',
    name: 'Centro Hípico do Porto — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '08/01/2027 – 10/01/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Provas oficiais FEP CSN B e CSN CN (Outdoor) em Matosinhos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-01-15-shp',
    name: 'Sociedade Hípica Portuguesa — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Sociedade Hípica Portuguesa, Lisboa',
    region: 'Lisboa & Tejo',
    dates: '15/01/2027 – 17/01/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) na Sociedade Hípica Portuguesa.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-01-30-alter',
    name: 'EPDR Alter do Chão — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Alter do Chão',
    region: 'Alentejo',
    dates: '30/01/2027 – 31/01/2027',
    organizer: 'ESCOLA PROFISSIONAL DE DESENVOLVIMENTO RURAL DE ALTER DO CHÃO',
    contactEmail: 'geral@epdrac.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) em Alter do Chão.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-01-30-chn',
    name: 'Clube Hípico do Norte — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '30/01/2027 – 31/01/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) no Clube Hípico do Norte, Esposende.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-02-05-chp',
    name: 'Centro Hípico do Porto — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '05/02/2027 – 07/02/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) em Matosinhos.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-02-19-golega',
    name: 'Tempus de Ficção (Golegã) — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Golegã',
    region: 'Ribatejo / Golegã',
    dates: '19/02/2027 – 21/02/2027',
    organizer: 'TEMPUS DE FICÇÃO',
    contactEmail: 'a.ponces@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) na Golegã.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-02-26-shp',
    name: 'Sociedade Hípica Portuguesa — CSN A',
    discipline: 'Saltos de Obstáculos (CSN A)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'SHP - Lisboa',
    region: 'Lisboa & Tejo',
    dates: '26/02/2027 – 28/02/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A (Outdoor) no Hipódromo do Campo Grande, Lisboa.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-02-27-chn',
    name: 'Clube Hípico do Norte — CSN B (Indoor)',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Indoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '27/02/2027 – 28/02/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B em picadeiro coberto (Indoor) em Esposende.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-01-vilamoura',
    name: 'Grand Prix Vilamoura — CSI 5* / CSI 3* / CSI 1* / CSIYH1*',
    discipline: 'Saltos de Obstáculos (CSI5* / CSI3* / CSI1* / CSIYH1*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 5* • CSI 3* • CSI 1* • CSIYH1* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura',
    region: 'Algarve / Vilamoura',
    dates: '01/03/2027 – 07/03/2027',
    organizer: 'GRAND PRIX',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    prizeMoney: 'GP CSI5* 1,60m',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Semana 1 internacional em Vilamoura com CSI 5*, CSI 3*, CSI 1* e CSIYH1* (Outdoor).',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-05-chp',
    name: 'Centro Hípico do Porto — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '05/03/2027 – 07/03/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) em Matosinhos.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-08-vilamoura',
    name: 'Grand Prix Vilamoura — CSI 4* / CSI 1* / CSIYH1*',
    discipline: 'Saltos de Obstáculos (CSI4* / CSI1* / CSIYH1*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 4* • CSI 1* • CSIYH1* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura',
    region: 'Algarve / Vilamoura',
    dates: '08/03/2027 – 14/03/2027',
    organizer: 'GRAND PRIX',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Semana 2 internacional em Vilamoura com CSI 4*, CSI 1* e CSIYH1* (Outdoor).',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-13-chn',
    name: 'Clube Hípico do Norte — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '13/03/2027 – 14/03/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) em Esposende.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-15-vilamoura',
    name: 'Grand Prix Vilamoura — CSI 4* / CSI 1* / CSIYH1* (Semana 3)',
    discipline: 'Saltos de Obstáculos (CSI4* / CSI1* / CSIYH1*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 4* • CSI 1* • CSIYH1* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura',
    region: 'Algarve / Vilamoura',
    dates: '15/03/2027 – 21/03/2027',
    organizer: 'GRAND PRIX',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Semana 3 internacional em Vilamoura com CSI 4*, CSI 1* e CSIYH1* (Outdoor).',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-19-shp',
    name: 'Sociedade Hípica Portuguesa — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Sociedade Hípica Portuguesa, Lisboa',
    region: 'Lisboa & Tejo',
    dates: '19/03/2027 – 21/03/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) na Sociedade Hípica Portuguesa.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-19-golega',
    name: 'Tempus de Ficção (Golegã) — CSN A & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN A / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Golegã',
    region: 'Ribatejo / Golegã',
    dates: '19/03/2027 – 21/03/2027',
    organizer: 'TEMPUS DE FICÇÃO',
    contactEmail: 'a.ponces@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A e CSN CN (Outdoor) na Golegã.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-03-20-pontelima',
    name: 'FG Events — Ponte de Lima — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Ponte de Lima',
    region: 'Porto & Norte',
    dates: '20/03/2027 – 21/03/2027',
    organizer: 'FG - Events, Lda',
    contactEmail: 'cevl@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) em Ponte de Lima.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-02-chp',
    name: 'Centro Hípico do Porto — CSN A & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN A / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '02/04/2027 – 04/04/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A e CSN CN (Outdoor) em Matosinhos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-09-shp',
    name: 'Sociedade Hípica Portuguesa — CSN A',
    discipline: 'Saltos de Obstáculos (CSN A)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'SHP - Lisboa',
    region: 'Lisboa & Tejo',
    dates: '09/04/2027 – 11/04/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A (Outdoor) na SHP - Lisboa.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-10-chn',
    name: 'Clube Hípico do Norte — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '10/04/2027 – 11/04/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) em Esposende.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-16-chp',
    name: 'Centro Hípico do Porto — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '16/04/2027 – 18/04/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) em Matosinhos.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-16-golega',
    name: 'Tempus de Ficção (Golegã) — CSN A & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN A / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Golegã',
    region: 'Ribatejo / Golegã',
    dates: '16/04/2027 – 18/04/2027',
    organizer: 'TEMPUS DE FICÇÃO',
    contactEmail: 'a.ponces@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A e CSN CN (Outdoor) na Golegã.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-22-arouca',
    name: 'Quintãs Equestrian Center (Arouca) — CSI 2*',
    discipline: 'Saltos de Obstáculos (CSI 2*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 2* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Arouca',
    region: 'Porto & Norte',
    dates: '22/04/2027 – 25/04/2027',
    organizer: 'NETTAPUS TOURISM, LDA - QUINTÃS EQUESTRIAN CENTER',
    contactEmail: 'jalexandre.1961@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional CSI 2* (Outdoor) no Quintãs Equestrian Center, Arouca.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-23-ekwosjm',
    name: 'EKWOSJM (EPADRV) — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'EPADRV - EKWOSJM',
    region: 'Centro / Coimbra & Leiria',
    dates: '23/04/2027 – 25/04/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) em EPADRV - EKWOSJM.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-29-arouca',
    name: 'Quintãs Equestrian Center (Arouca) — CSI 3*',
    discipline: 'Saltos de Obstáculos (CSI 3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 3* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Arouca',
    region: 'Porto & Norte',
    dates: '29/04/2027 – 02/05/2027',
    organizer: 'NETTAPUS TOURISM, LDA - QUINTÃS EQUESTRIAN CENTER',
    contactEmail: 'jalexandre.1961@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional CSI 3* (Outdoor) no Quintãs Equestrian Center, Arouca.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-30-oudinot',
    name: 'GQHorses — Jardim Oudinot — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Jardim Oudinot',
    region: 'Centro / Coimbra & Leiria',
    dates: '30/04/2027 – 02/05/2027',
    organizer: 'GQHorses',
    contactEmail: 'goncalo@gqhorses.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) no Jardim Oudinot.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-30-coimbra',
    name: 'Centro Hípico de Coimbra — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Coimbra',
    region: 'Centro / Coimbra & Leiria',
    dates: '30/04/2027 – 02/05/2027',
    organizer: 'CENTRO HÍPICO DE COIMBRA',
    contactEmail: 'secretaria@chipico.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) no Centro Hípico de Coimbra.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-04-30-quintagata',
    name: 'EKWOSJM — Quinta da Gata — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Centro Equestre Couto Pereira - Quinta da Gata',
    region: 'Centro / Coimbra & Leiria',
    dates: '30/04/2027 – 02/05/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) na Quinta da Gata.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-01-cascais',
    name: 'Mutable Storm — Cascais — CSN E',
    discipline: 'Saltos de Obstáculos (CSN E)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN E • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Cascais',
    region: 'Lisboa & Tejo',
    dates: '01/05/2027 – 02/05/2027',
    organizer: 'MUTABLE STORM - LDA',
    contactEmail: 'acarvalhomartins2@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN E (Outdoor) em Cascais.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-01-ovibeja',
    name: 'EquiEvents — OVIBEJA — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'OVIBEJA, Beja',
    region: 'Alentejo',
    dates: '01/05/2027 – 02/05/2027',
    organizer: 'EQUIEVENTS, Lda',
    contactEmail: 'ruirosado@equievents.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) integrado na OVIBEJA.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-05-pontelima',
    name: 'FG Events — Ponte de Lima — CSI 1* / PRNA / CSN CN',
    discipline: 'Saltos de Obstáculos (CSI 1* / PRNA / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 1* • PRNA • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Ponte de Lima',
    region: 'Porto & Norte',
    dates: '05/05/2027 – 09/05/2027',
    organizer: 'FG - Events, Lda',
    contactEmail: 'cevl@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional CSI 1* (05–09/05), PRNA e CSN CN (06–09/05) em Ponte de Lima.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-07-rilvas',
    name: 'Rilvas Equestrian (Ota) — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Ota',
    region: 'Lisboa & Tejo',
    dates: '07/05/2027 – 09/05/2027',
    organizer: 'RILVAS EQUESTRIAN, LDA.',
    contactEmail: 'rilvasequestrian@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) na Ota.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-07-ekwosjm-mouroes',
    name: 'EKWOSJM — Hipódromo dos Mourões — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Hipódromo dos Mourões',
    region: 'Centro / Coimbra & Leiria',
    dates: '07/05/2027 – 09/05/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) no Hipódromo dos Mourões.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-07-golega',
    name: 'Tempus de Ficção (Golegã) — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Golegã',
    region: 'Ribatejo / Golegã',
    dates: '07/05/2027 – 09/05/2027',
    organizer: 'TEMPUS DE FICÇÃO',
    contactEmail: 'a.ponces@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) na Golegã.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-14-barcelos',
    name: 'Centro Hípico Irmão Pedro Coelho (Barcelos) — CSI 1* & PRNA',
    discipline: 'Saltos de Obstáculos (CSI 1* / PRNA)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 1* • PRNA • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Barcelos',
    region: 'Porto & Norte',
    dates: '14/05/2027 – 16/05/2027',
    organizer: 'CENTRO HÍPICO IRMÃO PEDRO COELHO',
    contactEmail: 'geral@chirpc.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional CSI 1* e Provas Nacionais PRNA (Outdoor) em Barcelos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-14-gqhorses',
    name: 'GQHorses — Jardim Oudinot — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Jardim Oudinot',
    region: 'Centro / Coimbra & Leiria',
    dates: '14/05/2027 – 16/05/2027',
    organizer: 'GQHorses',
    contactEmail: 'goncalo@gqhorses.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) no Jardim Oudinot.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-21-gqhorses',
    name: 'GQHorses — Jardim Oudinot — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Jardim Oudinot',
    region: 'Centro / Coimbra & Leiria',
    dates: '21/05/2027 – 23/05/2027',
    organizer: 'GQHorses',
    contactEmail: 'goncalo@gqhorses.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) no Jardim Oudinot.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-21-shp-csio3',
    name: 'Sociedade Hípica Portuguesa (Lisboa) — CSIO 3*',
    discipline: 'Saltos de Obstáculos (CSIO 3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSIO 3* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'SHP - Lisboa',
    region: 'Lisboa & Tejo',
    dates: '21/05/2027 – 23/05/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional Oficial CSIO 3* (Outdoor) na Sociedade Hípica Portuguesa, Lisboa.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-28-ekwosjm',
    name: 'EKWOSJM (EPADRV) — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'EPADRV - EKWOSJM',
    region: 'Centro / Coimbra & Leiria',
    dates: '28/05/2027 – 30/05/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) na EPADRV - EKWOSJM.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-05-28-golega',
    name: 'Tempus de Ficção (Golegã) — CSN A & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN A / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Golegã',
    region: 'Ribatejo / Golegã',
    dates: '28/05/2027 – 30/05/2027',
    organizer: 'TEMPUS DE FICÇÃO',
    contactEmail: 'a.ponces@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A e CSN CN (Outdoor) na Golegã.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-03-pedras-salgadas',
    name: 'Centro Hípico Pedras Salgadas — CSI 2* & PRNA',
    discipline: 'Saltos de Obstáculos (CSI 2* / PRNA)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 2* • PRNA • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Pedras Salgadas',
    region: 'Porto & Norte',
    dates: '03/06/2027 – 06/06/2027',
    organizer: 'CENTRO HÍPICO PEDRAS SALGADAS',
    contactEmail: 'hipicopedrassalgadas@cm-vpaguiar.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional CSI 2* e Provas Nacionais PRNA (Outdoor) em Pedras Salgadas.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-03-chn-clubes',
    name: 'Clube Hípico do Norte (Esposende) — CN Clubes',
    discipline: 'Saltos de Obstáculos (CN Clubes)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CN',
    levelLabel: 'CN Clubes • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '03/06/2027 – 06/06/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Campeonato Nacional de Clubes (Outdoor) no Clube Hípico do Norte, Esposende.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-04-coimbra',
    name: 'Centro Hípico de Coimbra — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Coimbra',
    region: 'Centro / Coimbra & Leiria',
    dates: '04/06/2027 – 06/06/2027',
    organizer: 'CENTRO HÍPICO DE COIMBRA',
    contactEmail: 'secretaria@chipico.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) no Centro Hípico de Coimbra.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-10-chp-csi2',
    name: 'Centro Hípico do Porto (Matosinhos) — CSI 2*',
    discipline: 'Saltos de Obstáculos (CSI 2*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 2* • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '10/06/2027 – 13/06/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Internacional CSI 2* (Outdoor) no Centro Hípico do Porto, Matosinhos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-11-shp',
    name: 'Sociedade Hípica Portuguesa — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Sociedade Hípica Portuguesa, Lisboa',
    region: 'Lisboa & Tejo',
    dates: '11/06/2027 – 13/06/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) na Sociedade Hípica Portuguesa.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-12-santarem',
    name: 'Equievents — Feira Nacional da Agricultura (Santarém) — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Feira Nacional da Agricultura - Santarém',
    region: 'Ribatejo / Golegã',
    dates: '12/06/2027 – 13/06/2027',
    organizer: 'EQUIEVENTS, Lda',
    contactEmail: 'ruirosado@equievents.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) integrado na Feira Nacional da Agricultura em Santarém.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-18-ekwosjm-mouroes',
    name: 'EKWOSJM — Hipódromo dos Mourões — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Hipódromo dos Mourões',
    region: 'Centro / Coimbra & Leiria',
    dates: '18/06/2027 – 20/06/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) no Hipódromo dos Mourões.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-18-ekwosjm-quintadolago',
    name: 'EKWOSJM — Centro Hípico Quinta do Lago — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Centro Hípico Quinta do Lago',
    region: 'Algarve / Vilamoura',
    dates: '18/06/2027 – 20/06/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) no Centro Hípico Quinta do Lago.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-18-golega',
    name: 'Tempus de Ficção (Golegã) — CSN A & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN A / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Golegã',
    region: 'Ribatejo / Golegã',
    dates: '18/06/2027 – 20/06/2027',
    organizer: 'TEMPUS DE FICÇÃO',
    contactEmail: 'a.ponces@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A e CSN CN (Outdoor) na Golegã.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-25-gqhorses-ilhavo',
    name: 'GQHorses (Ílhavo) — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Ílhavo',
    region: 'Centro / Coimbra & Leiria',
    dates: '25/06/2027 – 27/06/2027',
    organizer: 'GQHorses',
    contactEmail: 'goncalo@gqhorses.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) em Ílhavo.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-06-25-chn',
    name: 'Clube Hípico do Norte (Esposende) — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '25/06/2027 – 27/06/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) em Esposende.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-02-coimbra',
    name: 'Centro Hípico de Coimbra — CSN A',
    discipline: 'Saltos de Obstáculos (CSN A)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Coimbra',
    region: 'Centro / Coimbra & Leiria',
    dates: '02/07/2027 – 04/07/2027',
    organizer: 'CENTRO HÍPICO DE COIMBRA',
    contactEmail: 'secretaria@chipico.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A (Outdoor) em Coimbra.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-02-gqhorses-ilhavo',
    name: 'GQHorses (Ílhavo) — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Ílhavo',
    region: 'Centro / Coimbra & Leiria',
    dates: '02/07/2027 – 04/07/2027',
    organizer: 'GQHorses',
    contactEmail: 'goncalo@gqhorses.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) em Ílhavo.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-02-chn-csi2',
    name: 'Clube Hípico do Norte (Esposende) — CSI 2* & PRNA (Semana 1)',
    discipline: 'Saltos de Obstáculos (CSI 2* / PRNA)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 2* • PRNA • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '02/07/2027 – 04/07/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Semana 1 do circuito internacional CSI 2* e PRNA (Outdoor) em Esposende.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-09-shp',
    name: 'Sociedade Hípica Portuguesa — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Sociedade Hípica Portuguesa, Lisboa',
    region: 'Lisboa & Tejo',
    dates: '09/07/2027 – 11/07/2027',
    organizer: 'SOCIEDADE HIPICA PORTUGUESA',
    contactPhone: '+351 217 817 410',
    contactEmail: 'n.costa@sociedadehipica.pt',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) na Sociedade Hípica Portuguesa.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-09-chn-csi2',
    name: 'Clube Hípico do Norte (Esposende) — CSI 2* & PRNA (Semana 2)',
    discipline: 'Saltos de Obstáculos (CSI 2* / PRNA)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 2* • PRNA • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '09/07/2027 – 11/07/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Semana 2 do circuito internacional CSI 2* e PRNA (Outdoor) em Esposende.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-09-ekwosjm',
    name: 'EKWOSJM (EPADRV) — CSN C & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN C / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'EPADRV - EKWOSJM',
    region: 'Centro / Coimbra & Leiria',
    dates: '09/07/2027 – 11/07/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C e CSN CN (Outdoor) na EPADRV - EKWOSJM.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-10-almeida',
    name: "Picadeiro d'El Rey (Almeida) — CSN C",
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Almeida',
    region: 'Centro / Coimbra & Leiria',
    dates: '10/07/2027 – 11/07/2027',
    organizer: "PICADEIRO D'EL REY",
    contactEmail: 'picadeirodelrey@cm-almeida.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: "Concurso Nacional CSN C (Outdoor) no Picadeiro d'El Rey em Almeida.",
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-16-gqhorses-ilhavo',
    name: 'GQHorses (Ílhavo) — CSN B',
    discipline: 'Saltos de Obstáculos (CSN B)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Ílhavo',
    region: 'Centro / Coimbra & Leiria',
    dates: '16/07/2027 – 18/07/2027',
    organizer: 'GQHorses',
    contactEmail: 'goncalo@gqhorses.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B (Outdoor) em Ílhavo.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-16-chn-csi2',
    name: 'Clube Hípico do Norte (Esposende) — CSI 2* & PRNA (Semana 3)',
    discipline: 'Saltos de Obstáculos (CSI 2* / PRNA)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI 2* • PRNA • Outdoor',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Esposende',
    region: 'Porto & Norte',
    dates: '16/07/2027 – 18/07/2027',
    organizer: 'CLUBE HIPICO DO NORTE',
    contactEmail: 'geral@chn.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Semana 3 do circuito internacional CSI 2* e PRNA (Outdoor) em Esposende.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-16-ekwosjm',
    name: 'EKWOSJM (EPADRV) — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'EPADRV - EKWOSJM',
    region: 'Centro / Coimbra & Leiria',
    dates: '16/07/2027 – 18/07/2027',
    organizer: 'EKWOSJM SERVIÇOS EQUESTRES, UNIPESSOAL LDA',
    contactEmail: 'ekwosjm@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) na EPADRV - EKWOSJM.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-23-chp',
    name: 'Centro Hípico do Porto — CSN A & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN A / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN A • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Matosinhos',
    region: 'Porto & Norte',
    dates: '23/07/2027 – 25/07/2027',
    organizer: 'CENTRO HÍPICO DO PORTO',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN A e CSN CN (Outdoor) em Matosinhos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-24-soito',
    name: 'Associação Hípica Amigos do Cavalo (Soito) — CSN C',
    discipline: 'Saltos de Obstáculos (CSN C)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-C',
    levelLabel: 'CSN C • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Soito',
    region: 'Centro / Coimbra & Leiria',
    dates: '24/07/2027',
    organizer: 'ASSOCIAÇÃO HIPICA AMIGOS DO CAVALO',
    contactEmail: 'ahacavalo@gmail.com',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN C (Outdoor) no Soito.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-07-30-pontelima',
    name: 'FG Events — Ponte de Lima — CSN B & CSN CN',
    discipline: 'Saltos de Obstáculos (CSN B / CSN CN)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-B',
    levelLabel: 'CSN B • CSN CN • Outdoor',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Ponte de Lima',
    region: 'Porto & Norte',
    dates: '30/07/2027 – 01/08/2027',
    organizer: 'FG - Events, Lda',
    contactEmail: 'cevl@sapo.pt',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Concurso Nacional CSN B e CSN CN (Outdoor) em Ponte de Lima.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },

  // === ESPANHA — CIRCUITOS IBÉRICOS FEI 2027 ===
  {
    id: 'fep-2027-sunshine-tour',
    name: 'Andalucía Sunshine Tour 2027 (XXXIII Edição — CSI4* / CSIO)',
    discipline: 'Saltos de Obstáculos (CSI / RFHE)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI4* / CSIO / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Dehesa de Montenmedio, Vejer de la Frontera',
    region: 'Espanha — Andaluzia (Vejer / Sunshine Tour)',
    dates: '14/01/2027 – 21/03/2027',
    organizer: 'Andalucía Sunshine Tour / RFHE / FEI',
    contactPhone: '+34 956 447 125',
    contactEmail: 'sunshinetour@sunshinetour.net',
    website: 'https://www.sunshinetour.net',
    officialUrl: 'https://www.sunshinetour.net',
    description: 'XXXIII edição do circuito internacional de inverno em Montenmedio (Vejer de la Frontera).',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-met-spring-1',
    name: 'Mediterranean Equestrian Tour — Spring MET I–IV 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI3* / CSI2* / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '12/01/2027 – 25/04/2027',
    organizer: 'MET Oliva Nova / FEI',
    contactPhone: '+34 962 963 909',
    contactEmail: 'metshowoffice@olivanova.com',
    website: 'https://metolivanova.com',
    officialUrl: 'https://metolivanova.com',
    description: 'Spring MET I (12–31 Jan), MET II (09–28 Fev), MET III (09–28 Mar) e MET IV (06–25 Abr) em Oliva Nova.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
];

function setHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (req.body !== null && typeof req.body === 'object') {
      return req.body;
    }
    throw new SyntaxError('Invalid JSON');
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  return raw ? JSON.parse(raw) : {};
}

async function redisPipeline(env, commands) {
  const baseUrl = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!baseUrl || !token) {
    throw new Error('UPSTASH_NOT_CONFIGURED');
  }
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Upstash Redis HTTP ${res.status}${errText ? `: ${errText}` : ''}`);
  }
  return res.json();
}

function isRaide(comp) {
  const text = `${comp?.discipline || ''} ${comp?.name || ''}`.toLowerCase();
  return text.includes('raide') || text.includes('endurance');
}

const MONTH_MAP = {
  jan: 0, janeiro: 0, enero: 0, january: 0,
  fev: 1, fevereiro: 1, feb: 1, febrero: 1, february: 1,
  mar: 2, marco: 2, 'março': 2, marzo: 2, march: 2,
  abr: 3, abril: 3, apr: 3, april: 3,
  mai: 4, maio: 4, may: 4, mayo: 4,
  jun: 5, junho: 5, junio: 5, june: 5,
  jul: 6, julho: 6, julio: 6, july: 6,
  ago: 7, agosto: 7, aug: 7, august: 7,
  set: 8, setembro: 8, sep: 8, sept: 8, septiembre: 8, september: 8,
  out: 9, outubro: 9, oct: 9, octubre: 9, october: 9,
  nov: 10, novembro: 10, noviembre: 10, november: 10,
  dez: 11, dezembro: 11, dec: 11, dic: 11, diciembre: 11, december: 11,
};

function parseCompetitionEndDate(datesStr) {
  const raw = String(datesStr || '').trim();
  if (!raw) return null;

  // 1. DD/MM/YYYY or DD-MM-YYYY (pick the LAST match so ranges use the end date)
  const dmyMatches = [...raw.matchAll(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/g)];
  if (dmyMatches.length > 0) {
    const last = dmyMatches[dmyMatches.length - 1];
    const day = Number(last[1]);
    const month = Number(last[2]) - 1;
    const year = Number(last[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month, day, 23, 59, 59, 999));
    }
  }

  // 2. YYYY-MM-DD (pick the LAST ISO date)
  const isoMatches = [...raw.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)];
  if (isoMatches.length > 0) {
    const last = isoMatches[isoMatches.length - 1];
    const year = Number(last[1]);
    const month = Number(last[2]) - 1;
    const day = Number(last[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return new Date(Date.UTC(year, month, day, 23, 59, 59, 999));
    }
  }

  // 3. Text month names e.g. "08–10 Jan 2027" or "30 Jul – 01 Ago 2027"
  const yearMatch = raw.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    const tokens = raw.toLowerCase().match(/(\d{1,2})\s+([a-zç]+)/g);
    if (tokens && tokens.length > 0) {
      const lastToken = tokens[tokens.length - 1];
      const parts = lastToken.match(/(\d{1,2})\s+([a-zç]+)/);
      if (parts) {
        const day = Number(parts[1]);
        const month = MONTH_MAP[parts[2]];
        if (month !== undefined && day >= 1 && day <= 31) {
          return new Date(Date.UTC(year, month, day, 23, 59, 59, 999));
        }
      }
    }
  }

  return null;
}

function isCompetitionExpired(comp, nowMs = Date.now()) {
  const endDate = parseCompetitionEndDate(comp?.dates);
  if (!endDate) return false;
  return endDate.getTime() < nowMs;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadCompetitions(env) {
  const [getRes] = await redisPipeline(env, [['GET', COMPETITIONS_KEY]]);
  if (!getRes?.result) return { initialized: false, list: [] };
  try {
    const parsed = typeof getRes.result === 'string' ? JSON.parse(getRes.result) : getRes.result;
    const rawList = Array.isArray(parsed) ? parsed : [];
    const list = rawList.filter((c) => !isRaide(c) && !isCompetitionExpired(c));
    if (list.length !== rawList.length) {
      // Auto-purge expired/invalid competitions from Redis immediately
      await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(list)]]).catch(() => {});
    }
    return { initialized: true, list };
  } catch {
    return { initialized: true, list: [] };
  }
}

async function sendCompetitionsEmailDigest(env, competitionsList) {
  const brevoKey = String(env.BREVO_API_KEY || '').trim();
  if (!brevoKey) {
    return { sentCount: 0, failedCount: 0, totalRecipients: 0, reason: 'brevo_not_configured' };
  }

  const [hvalsRes] = await redisPipeline(env, [['HVALS', REGISTRATIONS_HASH_KEY]]);
  const rawValues = Array.isArray(hvalsRes?.result) ? hvalsRes.result : [];
  const recipientsMap = new Map();
  for (const entry of rawValues) {
    if (!entry) continue;
    try {
      const u = typeof entry === 'string' ? JSON.parse(entry) : entry;
      const email = typeof u?.email === 'string' ? u.email.trim().toLowerCase() : '';
      if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && u.accessStatus !== 'bloqueado') {
        if (!recipientsMap.has(email)) {
          recipientsMap.set(email, { email, name: String(u.name || 'Membro EquiFlow').trim() });
        }
      }
    } catch {
      // ignore malformed record
    }
  }

  const recipients = Array.from(recipientsMap.values());
  if (recipients.length === 0) {
    return { sentCount: 0, failedCount: 0, totalRecipients: 0, reason: 'no_recipients' };
  }

  const senderEmail = String(env.EMAIL_FROM || 'carolquaresminha@gmail.com').trim();
  const senderName = String(env.EMAIL_FROM_NAME || 'EquiFlow Oficial').trim();
  const topComps = competitionsList.slice(0, 14);

  const compRowsHtml = topComps
    .map(
      (c) => `
      <li style="margin-bottom:10px;padding:10px 12px;background:#f9f7f2;border:1px solid #e5dfd3;border-radius:10px;list-style:none;">
        <strong style="color:#1c3a2d;font-size:14px;">🏆 ${escapeHtml(c.name)}</strong><br/>
        <span style="color:#5c645e;font-size:12px;">📅 ${escapeHtml(c.dates)} • 📍 ${escapeHtml(c.location)}</span><br/>
        ${c.contactPhone || c.contactEmail ? `<span style="color:#1c3a2d;font-size:11px;">📞 ${escapeHtml(c.contactPhone || '—')} • ✉️ ${escapeHtml(c.contactEmail || '—')}</span>` : ''}
      </li>`
    )
    .join('');

  const subject = `🏆 Calendário Desportivo FEP / FEI 2027 (${topComps.length} provas) — EquiFlow`;

  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2420;background:#ffffff;border:1px solid #e5dfd3;border-radius:16px;overflow:hidden;">
        <div style="background:#1c3a2d;color:#ffffff;padding:24px;text-align:center;">
          <h1 style="margin:0;font-size:22px;color:#d4af37;">EquiFlow — Calendário FEP / FEI 2027</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#e5dfd3;">Datas oficiais, contactos e candidaturas de tratadores</p>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.55;">
          <p>Olá <strong>${escapeHtml(recipient.name)}</strong>,</p>
          <p>O <strong>Calendário Desportivo FEP / FEI 2027</strong> já está disponível na EquiFlow com datas oficiais e contactos das organizações. Os tratadores já se podem candidatar diretamente a cada concurso para que os cavaleiros os encontrem!</p>
          <ul style="padding:0;margin:16px 0;">${compRowsHtml}</ul>
          <div style="text-align:center;margin:24px 0 12px;">
            <a href="https://equiflow-pt.vercel.app" style="display:inline-block;padding:12px 24px;background:#1c3a2d;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:bold;font-size:14px;">
              Abrir Calendário na EquiFlow
            </a>
          </div>
          <p style="font-size:11px;color:#5c645e;margin-top:20px;border-top:1px solid #e5dfd3;padding-top:12px;">
            Recebeste este email por estares inscrito na EquiFlow (RGPD • União Europeia).
          </p>
        </div>
      </div>`;

    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: recipient.email, name: recipient.name }],
          subject,
          htmlContent,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    } catch {
      failedCount += 1;
    }
  }

  return { sentCount, failedCount, totalRecipients: recipients.length };
}

export default async function handler(req, res) {
  setHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const env = process.env;

  try {
    if (req.method === 'GET') {
      const { initialized, list } = await loadCompetitions(env);
      return sendJson(res, 200, { ok: true, initialized, competitions: list });
    }

    const parsedUrl = new URL(req.url || '/api/competitions', 'http://localhost');
    const action = String(parsedUrl.searchParams.get('action') || req.query?.action || '').toLowerCase();

    // Public/member Groom application to a specific competition (no Admin PIN required)
    if (req.method === 'POST' && (action === 'apply-groom' || action === 'remove-groom')) {
      const body = await readJsonBody(req);
      const competitionId = String(body?.competitionId || '').trim();
      if (!competitionId) {
        return sendJson(res, 400, { ok: false, error: 'competitionId obrigatório' });
      }
      const { list } = await loadCompetitions(env);
      const targetIdx = list.findIndex((c) => c.id === competitionId);
      if (targetIdx === -1) {
        return sendJson(res, 404, { ok: false, error: 'Concurso não encontrado' });
      }

      const comp = list[targetIdx];
      const currentCandidates = Array.isArray(comp.groomCandidates) ? comp.groomCandidates : [];

      if (action === 'remove-groom') {
        const groomId = String(body?.groomId || '').trim();
        const nextCandidates = currentCandidates.filter((g) => g.groomId !== groomId && g.id !== groomId);
        const updatedComp = {
          ...comp,
          groomCandidates: nextCandidates,
          availableProsCount: nextCandidates.length,
        };
        const nextList = list.map((c, idx) => (idx === targetIdx ? updatedComp : c));
        await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(nextList)]]);
        return sendJson(res, 200, { ok: true, competition: updatedComp, competitions: nextList });
      }

      const raw = body?.candidate || {};
      const groomName = String(raw.groomName || '').trim();
      const groomId = String(raw.groomId || `groom-${Date.now()}`).trim();
      if (!groomName) {
        return sendJson(res, 400, { ok: false, error: 'Nome do tratador obrigatório' });
      }

      const candidate = {
        id: String(raw.id || `cand-${Date.now()}`),
        groomId,
        groomName,
        phone: String(raw.phone || '').trim(),
        email: String(raw.email || '').trim(),
        pricePerHorse: Math.max(0, Number(raw.pricePerHorse) || 35),
        maxHorses: Math.max(1, Math.min(20, Math.floor(Number(raw.maxHorses) || 3))),
        notes: String(raw.notes || '').trim().slice(0, 300),
        createdAtIso: new Date().toISOString(),
      };

      const nextCandidates = [
        candidate,
        ...currentCandidates.filter((g) => g.groomId !== groomId),
      ];
      const updatedComp = {
        ...comp,
        groomCandidates: nextCandidates,
        availableProsCount: nextCandidates.length,
      };
      const nextList = list.map((c, idx) => (idx === targetIdx ? updatedComp : c));
      await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(nextList)]]);
      return sendJson(res, 200, { ok: true, competition: updatedComp, competitions: nextList });
    }

    // Admin-protected operations below
    const expectedPin = String(env.ADMIN_PIN || '1304').trim();
    const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
    if (!providedPin || providedPin !== expectedPin) {
      return sendJson(res, 401, { ok: false, error: 'PIN de administrador inválido ou em falta' });
    }

    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      if (!Array.isArray(body?.competitions)) {
        return sendJson(res, 400, { ok: false, error: 'competitions must be an array' });
      }
      const cleanList = body.competitions.filter((c) => !isRaide(c) && !isCompetitionExpired(c));
      await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(cleanList)]]);
      return sendJson(res, 200, { ok: true, competitions: cleanList });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const sendEmails = Boolean(body?.sendEmails || action === 'notify');
      const { list: existing } = await loadCompetitions(env);

      let addedCount = 0;
      let merged = [...existing];

      if (action === 'sync' || !action) {
        const byId = new Map(merged.map((c) => [String(c.id), c]));
        // Only keep upcoming/active 2027 entries (automatically skip past competitions)
        const activeFeed = OFFICIAL_FEP_FEI_2027_FEED.filter((item) => !isCompetitionExpired(item));
        const updatedFeed = activeFeed.map((item) => {
          const prev = byId.get(item.id);
          if (!prev) {
            addedCount += 1;
            return { ...item, groomCandidates: [] };
          }
          return {
            ...item,
            groomCandidates: Array.isArray(prev.groomCandidates) ? prev.groomCandidates : [],
            availableProsCount: Array.isArray(prev.groomCandidates)
              ? prev.groomCandidates.length
              : prev.availableProsCount || 0,
          };
        });

        const feedIds = new Set(OFFICIAL_FEP_FEI_2027_FEED.map((f) => f.id));
        const customAdminComps = merged.filter(
          (c) =>
            !isCompetitionExpired(c) &&
            !feedIds.has(String(c.id)) &&
            !String(c.id).startsWith('fep-2027-') &&
            !String(c.id).startsWith('comp-')
        );
        merged = [...updatedFeed, ...customAdminComps];
        await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(merged)]]);
      }

      let emailReport = null;
      if (sendEmails) {
        emailReport = await sendCompetitionsEmailDigest(env, merged);
      }

      return sendJson(res, 200, {
        ok: true,
        addedCount,
        totalCount: merged.length,
        competitions: merged,
        emailReport,
      });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Competitions storage error',
    });
  }
}
