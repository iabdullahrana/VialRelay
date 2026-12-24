import { DrugCategory, LoanStatus, LoanUrgency, UserRole } from '../enums/domain.enums.js';

export const DEMO_DEFAULT_PASSWORD = 'VialRelay@2026!';

export interface HospitalSeed {
  key: string;
  name: string;
  licenseNo: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
}

export const HOSPITAL_SEEDS: HospitalSeed[] = [
  {
    key: 'mayo',
    name: 'Mayo Teaching Hospital',
    licenseNo: 'PK-PB-LHR-001',
    city: 'Lahore',
    address: 'Hospital Road, Anarkali, Lahore',
    lat: 31.5714,
    lng: 74.3168,
    phone: '+92-42-99211101',
  },
  {
    key: 'services',
    name: 'Services Institute Medical Center',
    licenseNo: 'PK-PB-LHR-002',
    city: 'Lahore',
    address: 'Ghaus-ul-Azam Jail Road, Lahore',
    lat: 31.5398,
    lng: 74.3361,
    phone: '+92-42-99203402',
  },
  {
    key: 'pims',
    name: 'PIMS Tertiary Care Center',
    licenseNo: 'PK-IC-ISB-003',
    city: 'Islamabad',
    address: 'Sector G-8/3, Ibn-e-Sina Road, Islamabad',
    lat: 33.7026,
    lng: 73.0551,
    phone: '+92-51-9261170',
  },
  {
    key: 'holyfamily',
    name: 'Holy Family Hospital',
    licenseNo: 'PK-PB-RWP-004',
    city: 'Rawalpindi',
    address: 'Satellite Town Block F, Rawalpindi',
    lat: 33.6353,
    lng: 73.0715,
    phone: '+92-51-9290321',
  },
  {
    key: 'allied',
    name: 'Allied Teaching Hospital',
    licenseNo: 'PK-PB-FSD-005',
    city: 'Faisalabad',
    address: 'Sargodha Road, Civil Lines, Faisalabad',
    lat: 31.4485,
    lng: 73.0846,
    phone: '+92-41-9210082',
  },
  {
    key: 'nishtar',
    name: 'Nishtar Medical Hospital',
    licenseNo: 'PK-PB-MUX-006',
    city: 'Multan',
    address: 'Nishtar Road, Gillani Colony, Multan',
    lat: 30.2019,
    lng: 71.4526,
    phone: '+92-61-9200231',
  },
];

export interface UserSeed {
  key: string;
  fullName: string;
  email: string;
  role: UserRole;
  hospitalKey: string | null;
}

export const USER_SEEDS: UserSeed[] = [
  {
    key: 'admin',
    fullName: 'Dr. Ayesha Siddiqui (Network Regulator)',
    email: 'admin@vialrelay.org',
    role: UserRole.NETWORK_ADMIN,
    hospitalKey: null,
  },
  {
    key: 'pharma_mayo',
    fullName: 'Salman Tariq (Chief ER Pharmacist)',
    email: 'pharma.mayo@vialrelay.org',
    role: UserRole.PHARMACIST,
    hospitalKey: 'mayo',
  },
  {
    key: 'pharma_services',
    fullName: 'Hina Mehmood (Biologics Pharmacist)',
    email: 'pharma.services@vialrelay.org',
    role: UserRole.PHARMACIST,
    hospitalKey: 'services',
  },
  {
    key: 'pharma_pims',
    fullName: 'Bilal Farooq (Emergency Pharmacist)',
    email: 'pharma.pims@vialrelay.org',
    role: UserRole.PHARMACIST,
    hospitalKey: 'pims',
  },
  {
    key: 'pharma_holyfamily',
    fullName: 'Sana Javed (Clinical Pharmacist)',
    email: 'pharma.holyfamily@vialrelay.org',
    role: UserRole.PHARMACIST,
    hospitalKey: 'holyfamily',
  },
  {
    key: 'pharma_allied',
    fullName: 'Usman Ghani (Inpatient Pharmacist)',
    email: 'pharma.allied@vialrelay.org',
    role: UserRole.PHARMACIST,
    hospitalKey: 'allied',
  },
  {
    key: 'pharma_nishtar',
    fullName: 'Zainab Raza (Toxicology Pharmacist)',
    email: 'pharma.nishtar@vialrelay.org',
    role: UserRole.PHARMACIST,
    hospitalKey: 'nishtar',
  },
];

export interface DrugSeed {
  code: string;
  genericName: string;
  category: DrugCategory;
  storageTemp: string;
  unitLabel: string;
  description: string;
}

export const DRUG_SEEDS: DrugSeed[] = [
  {
    code: 'ASV-POLY-10ML',
    genericName: 'Polyvalent Snake Antivenom (Equine)',
    category: DrugCategory.ANTIVENOM,
    storageTemp: '2°C to 8°C',
    unitLabel: 'vial',
    description: 'Lyophilized equine F(ab)2 immunoglobulin against Big Four venomous snakes.',
  },
  {
    code: 'HRIG-300IU',
    genericName: 'Human Rabies Immunoglobulin 300 IU/2mL',
    category: DrugCategory.IMMUNOGLOBULIN,
    storageTemp: '2°C to 8°C',
    unitLabel: 'vial',
    description: 'Immediate passive rabies post-exposure prophylaxis for Category III bites.',
  },
  {
    code: 'BAT-HEPTA-20ML',
    genericName: 'Botulinum Antitoxin Heptavalent (A–G)',
    category: DrugCategory.ANTITOXIN,
    storageTemp: '-15°C to -25°C',
    unitLabel: 'vial',
    description: 'Ultra-rare heptavalent equine antitoxin for confirmed neuroparalytic botulism.',
  },
  {
    code: 'DAT-10000IU',
    genericName: 'Diphtheria Antitoxin Equine 10,000 IU',
    category: DrugCategory.ANTITOXIN,
    storageTemp: '2°C to 8°C',
    unitLabel: 'ampoule',
    description: 'Acute neutralization of circulating Corynebacterium diphtheriae exotoxin.',
  },
  {
    code: 'TIG-250IU',
    genericName: 'Human Tetanus Immunoglobulin 250 IU',
    category: DrugCategory.IMMUNOGLOBULIN,
    storageTemp: '2°C to 8°C',
    unitLabel: 'syringe',
    description: 'Passive tetanus immunity for contaminated trauma wounds.',
  },
  {
    code: 'RHOGAM-300MCG',
    genericName: 'Anti-D (Rho) Immunoglobulin 300 mcg',
    category: DrugCategory.IMMUNOGLOBULIN,
    storageTemp: '2°C to 8°C',
    unitLabel: 'syringe',
    description: 'Prevention of Rh isoimmunization in obstetric emergencies.',
  },
  {
    code: 'DIGIFAB-40MG',
    genericName: 'Digoxin Immune Fab (Ovine) 40 mg',
    category: DrugCategory.OTHER,
    storageTemp: '2°C to 8°C',
    unitLabel: 'vial',
    description: 'Life-threatening cardiac glycoside toxicity reversal.',
  },
  {
    code: 'SCORP-ASV-5ML',
    genericName: 'Scorpion Venom Antiserum Polyvalent',
    category: DrugCategory.ANTIVENOM,
    storageTemp: '2°C to 8°C',
    unitLabel: 'vial',
    description: 'Specific F(ab)2 antivenom for severe autonomic scorpion envenomation.',
  },
];

export interface BatchSeed {
  hospitalKey: string;
  drugCode: string;
  lotNumber: string;
  expiresInDays: number;
  unitsAvailable: number;
  unitsReserved: number;
  storageBay: string;
}

const EXPIRY_OFFSETS_DAYS = [
  8, 11, 13, 18, 24, 31, 39, 46, 53, 59, 68, 75, 88, 96, 110, 125, 140, 155, 170, 185, 200, 215,
  230, 245, 260, 275, 290, 305, 320, 332, 345, 355, 365, 375, 385, 12, 27, 44, 102, 210,
];

export const BATCH_SEEDS: BatchSeed[] = EXPIRY_OFFSETS_DAYS.map((days, idx) => {
  const hospital = HOSPITAL_SEEDS[idx % HOSPITAL_SEEDS.length];
  const drug = DRUG_SEEDS[idx % DRUG_SEEDS.length];
  const lotSeq = String(101 + idx).padStart(3, '0');
  const bayLetter = ['A', 'B', 'C', 'D'][idx % 4];
  return {
    hospitalKey: hospital.key,
    drugCode: drug.code,
    lotNumber: `VR-${drug.code.slice(0, 4)}-26${lotSeq}`,
    expiresInDays: days,
    unitsAvailable: 4 + ((idx * 3) % 18),
    unitsReserved: idx === 1 ? 4 : idx === 2 ? 3 : 0,
    storageBay: `COLD-${bayLetter}${(idx % 6) + 1}`,
  };
});

export interface LoanSeed {
  refCode: string;
  borrowerKey: string;
  lenderKey: string;
  batchIndex: number;
  requesterUserKey: string;
  approverUserKey: string | null;
  units: number;
  status: LoanStatus;
  urgency: LoanUrgency;
  dueInDays: number;
  clinicalNote: string;
  rejectionReason?: string;
  settlement?: {
    replacementLot: string;
    replacementExpiresInDays: number;
    notes: string;
  };
}

export const LOAN_SEEDS: LoanSeed[] = [
  {
    refCode: 'VR-2026-00101',
    borrowerKey: 'services',
    lenderKey: 'mayo',
    batchIndex: 0,
    requesterUserKey: 'pharma_services',
    approverUserKey: null,
    units: 4,
    status: LoanStatus.REQUESTED,
    urgency: LoanUrgency.CRITICAL,
    dueInDays: 14,
    clinicalNote: 'ER trauma bay: neurotoxic snakebite pediatric admission, stock depleted.',
  },
  {
    refCode: 'VR-2026-00102',
    borrowerKey: 'mayo',
    lenderKey: 'services',
    batchIndex: 1,
    requesterUserKey: 'pharma_mayo',
    approverUserKey: 'pharma_services',
    units: 4,
    status: LoanStatus.ACCEPTED,
    urgency: LoanUrgency.CRITICAL,
    dueInDays: 10,
    clinicalNote: 'Category III stray canine bite cluster (3 patients in ER triage).',
  },
  {
    refCode: 'VR-2026-00103',
    borrowerKey: 'holyfamily',
    lenderKey: 'pims',
    batchIndex: 2,
    requesterUserKey: 'pharma_holyfamily',
    approverUserKey: 'pharma_pims',
    units: 2,
    status: LoanStatus.IN_TRANSIT,
    urgency: LoanUrgency.CRITICAL,
    dueInDays: 14,
    clinicalNote: 'ICU suspected foodborne botulism respiratory compromise; cold courier en route.',
  },
  {
    refCode: 'VR-2026-00104',
    borrowerKey: 'allied',
    lenderKey: 'holyfamily',
    batchIndex: 3,
    requesterUserKey: 'pharma_allied',
    approverUserKey: 'pharma_holyfamily',
    units: 3,
    status: LoanStatus.OUTSTANDING,
    urgency: LoanUrgency.HIGH,
    dueInDays: 9,
    clinicalNote: 'Confirmed pharyngeal diphtheria isolation ward case.',
  },
  {
    refCode: 'VR-2026-00105',
    borrowerKey: 'nishtar',
    lenderKey: 'allied',
    batchIndex: 4,
    requesterUserKey: 'pharma_nishtar',
    approverUserKey: 'pharma_allied',
    units: 5,
    status: LoanStatus.OUTSTANDING,
    urgency: LoanUrgency.HIGH,
    dueInDays: -3, // Overdue IOU for dashboard alerts
    clinicalNote: 'Agricultural crush trauma tetanus prophylaxis stockout.',
  },
  {
    refCode: 'VR-2026-00106',
    borrowerKey: 'pims',
    lenderKey: 'holyfamily',
    batchIndex: 9,
    requesterUserKey: 'pharma_pims',
    approverUserKey: 'pharma_holyfamily',
    units: 3,
    status: LoanStatus.SETTLED,
    urgency: LoanUrgency.HIGH,
    dueInDays: 7,
    clinicalNote: 'Obstetric emergency Rh-negative sensitization prevention.',
    settlement: {
      replacementLot: 'VR-HRIG-REPL-901',
      replacementExpiresInDays: 390,
      notes: 'Replaced unit-for-unit from fresh federal procurement shipment.',
    },
  },
  {
    refCode: 'VR-2026-00107',
    borrowerKey: 'services',
    lenderKey: 'allied',
    batchIndex: 10,
    requesterUserKey: 'pharma_services',
    approverUserKey: 'pharma_allied',
    units: 2,
    status: LoanStatus.SETTLED,
    urgency: LoanUrgency.CRITICAL,
    dueInDays: 7,
    clinicalNote: 'CCU acute digoxin overdose arrhythmia reversal.',
    settlement: {
      replacementLot: 'VR-BAT-REPL-902',
      replacementExpiresInDays: 410,
      notes: 'Cold-chain seal verified at 4.1°C upon receiving dock inspection.',
    },
  },
  {
    refCode: 'VR-2026-00108',
    borrowerKey: 'mayo',
    lenderKey: 'nishtar',
    batchIndex: 11,
    requesterUserKey: 'pharma_mayo',
    approverUserKey: 'pharma_nishtar',
    units: 4,
    status: LoanStatus.SETTLED,
    urgency: LoanUrgency.ROUTINE,
    dueInDays: 12,
    clinicalNote: 'Pediatric scorpion envenomation transfer patient.',
    settlement: {
      replacementLot: 'VR-DAT-REPL-903',
      replacementExpiresInDays: 420,
      notes: 'Settled in full and signed off by receiving pharmacist.',
    },
  },
  {
    refCode: 'VR-2026-00109',
    borrowerKey: 'nishtar',
    lenderKey: 'mayo',
    batchIndex: 6,
    requesterUserKey: 'pharma_nishtar',
    approverUserKey: 'pharma_mayo',
    units: 3,
    status: LoanStatus.REJECTED,
    urgency: LoanUrgency.ROUTINE,
    dueInDays: 14,
    clinicalNote: 'Buffer replenishment request prior to monsoon surge.',
    rejectionReason: 'Remaining vials held for active local CCU toxicology admission.',
  },
  {
    refCode: 'VR-2026-00110',
    borrowerKey: 'holyfamily',
    lenderKey: 'services',
    batchIndex: 7,
    requesterUserKey: 'pharma_holyfamily',
    approverUserKey: null,
    units: 2,
    status: LoanStatus.CANCELLED,
    urgency: LoanUrgency.HIGH,
    dueInDays: 14,
    clinicalNote: 'Cancelled after closer batch located at PIMS within 8 km.',
  },
  {
    refCode: 'VR-2026-00111',
    borrowerKey: 'pims',
    lenderKey: 'mayo',
    batchIndex: 8,
    requesterUserKey: 'pharma_pims',
    approverUserKey: null,
    units: 6,
    status: LoanStatus.REQUESTED,
    urgency: LoanUrgency.HIGH,
    dueInDays: 14,
    clinicalNote: 'Viper envenomation coagulopathy referral from rural clinic.',
  },
  {
    refCode: 'VR-2026-00112',
    borrowerKey: 'allied',
    lenderKey: 'services',
    batchIndex: 13,
    requesterUserKey: 'pharma_allied',
    approverUserKey: 'pharma_services',
    units: 3,
    status: LoanStatus.OUTSTANDING,
    urgency: LoanUrgency.CRITICAL,
    dueInDays: 5,
    clinicalNote: 'Emergency anti-D coverage during distributor transit delay.',
  },
];
