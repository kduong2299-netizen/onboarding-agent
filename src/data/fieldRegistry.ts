import {
  AppLanguage,
  FieldKey,
  FieldRegistryItem,
  JanzzRecord,
  JobMatchItem,
  MarketCode,
  OntologyChipOption,
  TierNumber,
} from '../types/onboarding';

export const MARKET_CONFIG: Record<
  MarketCode,
  {
    code: MarketCode;
    name: string;
    languages: { code: AppLanguage; label: string }[];
    defaultCity: string;
    sampleCvLabel: string;
    sampleCvText: string;
    currency: string;
  }
> = {
  CH: {
    code: 'CH',
    name: 'Switzerland',
    languages: [
      { code: 'en', label: 'English' },
      { code: 'de', label: 'Deutsch' },
      { code: 'fr', label: 'Français' },
      { code: 'it', label: 'Italiano' },
    ],
    defaultCity: 'Zurich, Switzerland',
    sampleCvLabel: 'Sample CV · Lukas Meier (Forklift & Logistics)',
    sampleCvText: `Lukas Meier
Bahnhofstrasse 42, 8400 Winterthur, Switzerland
Email: lukas.meier@bluewin.ch | Phone: +41 79 555 01 44
Nationality: Swiss (Permit C / Citizen)
Languages: German (Native), English (B2 Spoken, B1 Written)
Experience:
- Forklift & Warehouse Specialist at Coop Logistics (2021–2026, 5 years full-time)
- Delivery Driver Cat. B/C1 at Planzer Transport (2018–2021)
Skills: SUVA Forklift License, Pallet Jack, Inventory WMS, Cold-chain handling
Education: EFZ Logistiker (Vocational Diploma, Level 4)
Availability: Available as soon as possible, open to Zurich & Winterthur area.`,
    currency: 'CHF',
  },
  ID: {
    code: 'ID',
    name: 'Indonesia',
    languages: [
      { code: 'en', label: 'English' },
      { code: 'id', label: 'Bahasa Indonesia' },
    ],
    defaultCity: 'Jakarta, Indonesia',
    sampleCvLabel: 'Sample CV · Budi Santoso (Registered Nurse)',
    sampleCvText: `Budi Santoso
Jl. Sudirman No. 18, Jakarta Selatan, Indonesia
WhatsApp: +62 812 8890 4412 | budi.santoso.rn@gmail.com
Nationality: Indonesian
Authorized to work in Switzerland (B Permit sponsored track) & Indonesia STR Active
Experience:
- Registered Nurse (ICU & Emergency), RSUPN Dr. Cipto Mangunkusumo (2020–2026, 6 years)
Skills: Acute Care, Patient Triage, IV Therapy, Electronic Health Records, BLS/ACLS
Education: Bachelor of Nursing (S.Kep, Ners) - Universitas Indonesia
Languages: Bahasa Indonesia (Native), English (C1), German (B1)
Desired Role: Registered Nurse (Permanent, Full-time) in Switzerland or Jakarta.`,
    currency: 'IDR / CHF',
  },
  VN: {
    code: 'VN',
    name: 'Vietnam',
    languages: [
      { code: 'en', label: 'English' },
      { code: 'vi', label: 'Tiếng Việt' },
    ],
    defaultCity: 'Ho Chi Minh City, Vietnam',
    sampleCvLabel: 'Sample CV · Linh Nguyen (Fresh Graduate Developer)',
    sampleCvText: `Linh Nguyen
District 3, Ho Chi Minh City, Vietnam
Email: linh.nguyen.dev@gmail.com | Phone: +84 90 345 8821
Nationality: Vietnamese
Education: B.Sc. Software Engineering, Ho Chi Minh City University of Technology (Graduated 2026, GPA 3.7/4.0)
Note: Looking for my first full-time software role (no prior paid full-time work yet, completed 2 academic capstone projects).
Skills: TypeScript, React, Node.js, PostgreSQL, REST APIs
Languages: Vietnamese (Native), English (C1)
Availability: Available immediately, open to Hybrid or On-site in Ho Chi Minh City.`,
    currency: 'VND',
  },
};

export const FIELD_REGISTRY: FieldRegistryItem[] = [
  // PROFILE TIER 1
  {
    key: 'profileName',
    journey: 'profile',
    label: 'Unique profile name',
    purposePrompt: 'A short unique handle for your JANZZ profile.',
    defaultTier: 1,
    requiredInT1: true,
    groupOrder: 1,
  },
  {
    key: 'fullName',
    journey: 'profile',
    label: 'Full name',
    purposePrompt: 'Your legal or preferred name for employers.',
    defaultTier: 1,
    typedOnly: true,
    requiredInT1: true,
    groupOrder: 2,
  },
  {
    key: 'residence',
    journey: 'profile',
    label: 'Country & city',
    purposePrompt: 'Where are you based right now?',
    defaultTier: 1,
    requiredInT1: true,
    groupOrder: 3,
  },
  {
    key: 'contact',
    journey: 'profile',
    label: 'Contact (WhatsApp / Email)',
    purposePrompt: 'How should matched employers reach you?',
    defaultTier: 1,
    typedOnly: true,
    requiredInT1: true,
    groupOrder: 4,
  },

  // PROFILE TIER 2
  {
    key: 'streetState',
    journey: 'profile',
    label: 'Street & state / canton',
    purposePrompt: 'Your neighborhood or canton helps narrow local commutes.',
    defaultTier: 2,
    groupOrder: 5,
  },
  {
    key: 'nationalities',
    journey: 'profile',
    label: 'Nationality(ies)',
    purposePrompt: 'Helps clarify visa or permit eligibility.',
    defaultTier: 2,
    groupOrder: 6,
  },
  {
    key: 'highestEducation',
    journey: 'profile',
    label: 'Highest education level',
    purposePrompt: 'Derived from your education details and confirmed here.',
    defaultTier: 2,
    groupOrder: 7,
  },
  {
    key: 'links',
    journey: 'profile',
    label: 'Portfolio or LinkedIn links',
    purposePrompt: 'Paste any professional profile or portfolio URL.',
    defaultTier: 2,
    typedOnly: true,
    groupOrder: 8,
  },
  {
    key: 'profilePicture',
    journey: 'profile',
    label: 'Profile picture',
    purposePrompt: 'Optional photo for your candidate card.',
    defaultTier: 2,
    hasFileAttach: true,
    groupOrder: 9,
  },

  // PROFILE TIER 3
  {
    key: 'achievements',
    journey: 'profile',
    label: 'Achievements & documents',
    purposePrompt: 'Awards, licenses, or supporting certificates.',
    defaultTier: 3,
    hasFileAttach: true,
    groupOrder: 10,
  },
  {
    key: 'memberships',
    journey: 'profile',
    label: 'Memberships',
    purposePrompt: 'Professional associations or guilds.',
    defaultTier: 3,
    groupOrder: 11,
  },
  {
    key: 'hobbies',
    journey: 'profile',
    label: 'Hobbies & interests',
    purposePrompt: 'Optional personal interests.',
    defaultTier: 3,
    groupOrder: 12,
  },
  {
    key: 'placeOfBirth',
    journey: 'profile',
    label: 'Place of birth',
    purposePrompt: 'Optional civil detail.',
    defaultTier: 3,
    groupOrder: 13,
  },
  {
    key: 'birthdate',
    journey: 'profile',
    label: 'Birthdate',
    purposePrompt: 'Used only when age eligibility verification is required.',
    defaultTier: 3,
    groupOrder: 14,
  },
  {
    key: 'maritalStatus',
    journey: 'profile',
    label: 'Marital status',
    purposePrompt: 'Optional · private field.',
    defaultTier: 3,
    sensitivePrivate: true,
    groupOrder: 15,
  },
  {
    key: 'religion',
    journey: 'profile',
    label: 'Religion',
    purposePrompt: 'Optional · private field.',
    defaultTier: 3,
    sensitivePrivate: true,
    groupOrder: 16,
  },

  // JANZZ TIER 1
  {
    key: 'title',
    journey: 'janzz',
    label: 'JANZZ title',
    purposePrompt: 'Auto-generated name for this job search.',
    defaultTier: 1,
    groupOrder: 1,
  },
  {
    key: 'occupation',
    journey: 'janzz',
    label: 'Occupation',
    purposePrompt: 'What kind of role are you looking for?',
    defaultTier: 1,
    requiredInT1: true,
    hasOntologyChips: true,
    groupOrder: 2,
  },
  {
    key: 'paidExperience',
    journey: 'janzz',
    label: 'Paid work experience',
    purposePrompt: 'How many years of paid experience do you bring to this role?',
    defaultTier: 1,
    requiredInT1: true,
    groupOrder: 3,
  },
  {
    key: 'contractType',
    journey: 'janzz',
    label: 'Contract type',
    purposePrompt: 'Are you looking for permanent, temporary, part-time, or an internship?',
    defaultTier: 1,
    requiredInT1: true,
    groupOrder: 4,
  },
  {
    key: 'mainSkills',
    journey: 'janzz',
    label: 'Main skills',
    purposePrompt: 'What are your strongest day-to-day skills for this job?',
    defaultTier: 1,
    requiredInT1: true,
    groupOrder: 5,
  },
  {
    key: 'workPermit',
    journey: 'janzz',
    label: 'Work permit & authorizations',
    purposePrompt: 'Which countries or professional licenses are you authorized to work with?',
    defaultTier: 1,
    hasFileAttach: true,
    groupOrder: 6,
  },
  {
    key: 'desiredWorkPlace',
    journey: 'janzz',
    label: 'Desired place of work',
    purposePrompt: 'Where would you like to work? (You can pick your home city or another place.)',
    defaultTier: 1,
    requiredInT1: true,
    groupOrder: 7,
  },
  {
    key: 'availability',
    journey: 'janzz',
    label: 'Availability',
    purposePrompt: 'When can you start working?',
    defaultTier: 1,
    groupOrder: 8,
  },
  {
    key: 'oralLanguage',
    journey: 'janzz',
    label: 'Oral language level',
    purposePrompt: 'Which languages can you speak comfortably on the job?',
    defaultTier: 1, // dynamically Tier 2 in ID / VN
    groupOrder: 9,
  },

  // JANZZ TIER 2
  {
    key: 'vehicleMachine',
    journey: 'janzz',
    label: 'Vehicle / machine licenses',
    purposePrompt: 'Any driver licenses, forklift permits, or machinery certifications?',
    defaultTier: 2, // dynamically Tier 1 when occupation implies vehicle/machine
    groupOrder: 10,
  },
  {
    key: 'specializations',
    journey: 'janzz',
    label: 'Specializations',
    purposePrompt: 'Any focused clinical, technical, or domain sub-specialties?',
    defaultTier: 2,
    groupOrder: 11,
  },
  {
    key: 'functionsRoles',
    journey: 'janzz',
    label: 'Functions & roles',
    purposePrompt: 'What responsibilities or team functions do you handle?',
    defaultTier: 2,
    groupOrder: 12,
  },
  {
    key: 'targetIndustries',
    journey: 'janzz',
    label: 'Target industries',
    purposePrompt: 'Which sectors or types of employers fit best?',
    defaultTier: 2,
    groupOrder: 13,
  },
  {
    key: 'educationQualification',
    journey: 'janzz',
    label: 'Education & qualification',
    purposePrompt: 'Your degree, vocational diploma, or certification.',
    defaultTier: 2, // swaps into Tier 1 when firstJobMode is true
    groupOrder: 14,
  },
  {
    key: 'fullSkillsLevels',
    journey: 'janzz',
    label: 'Full skills with proficiency',
    purposePrompt: 'Rate proficiency across your technical and soft skills.',
    defaultTier: 2,
    groupOrder: 15,
  },
  {
    key: 'writtenLanguage',
    journey: 'janzz',
    label: 'Written language level',
    purposePrompt: 'Which languages can you write reports or messages in?',
    defaultTier: 2,
    groupOrder: 16,
  },
  {
    key: 'desiredSalary',
    journey: 'janzz',
    label: 'Desired salary',
    purposePrompt: 'Your expected monthly or annual compensation range.',
    defaultTier: 2,
    groupOrder: 17,
  },

  // JANZZ TIER 3
  {
    key: 'educationDetails',
    journey: 'janzz',
    label: 'Education details (dates & GPA)',
    purposePrompt: 'Study duration, graduation year, or grade average.',
    defaultTier: 3,
    groupOrder: 18,
  },
  {
    key: 'earlierJobs',
    journey: 'janzz',
    label: 'Earlier jobs',
    purposePrompt: 'Previous employment history beyond your main experience.',
    defaultTier: 3,
    groupOrder: 19,
  },
  {
    key: 'socialTag',
    journey: 'janzz',
    label: 'Social tag',
    purposePrompt: 'Optional · private eligibility tag.',
    defaultTier: 3,
    sensitivePrivate: true,
    groupOrder: 20,
  },
];

export function getEffectiveTier(
  item: FieldRegistryItem,
  market: MarketCode,
  janzz?: JanzzRecord
): TierNumber {
  if (item.journey === 'profile') {
    return item.defaultTier;
  }

  // PRD §4.1: oralLanguage is Tier 1 in CH, Tier 2 in ID/VN
  if (item.key === 'oralLanguage') {
    return market === 'CH' ? 1 : 2;
  }

  // PRD §4.1 / FR-27: vehicle/machine moves to Tier 1 if occupation implies it
  if (item.key === 'vehicleMachine' && janzz?.vehicleMode) {
    return 1;
  }

  // FR-27: first-job users swap paid experience for education & skills in Tier 1
  if (janzz?.firstJobMode) {
    if (item.key === 'paidExperience') return 2;
    if (item.key === 'educationQualification') return 1;
  }

  return item.defaultTier;
}

export const ONTOLOGY_TREES: Record<string, OntologyChipOption[]> = {
  nurse: [
    {
      id: 'rn-icu',
      label: 'Registered Nurse (ICU / Acute)',
      category: 'Healthcare · Nursing',
      children: [
        { id: 'rn-icu-adult', label: 'Intensive Care Registered Nurse' },
        { id: 'rn-er', label: 'Emergency Room Registered Nurse' },
      ],
    },
    {
      id: 'rn-general',
      label: 'Registered Nurse (General Ward)',
      category: 'Healthcare · Nursing',
      children: [
        { id: 'rn-medsurg', label: 'Medical-Surgical Nurse' },
        { id: 'rn-geriatric', label: 'Geriatric / Long-Term Care Nurse' },
      ],
    },
    {
      id: 'care-assistant',
      label: 'Nursing / Care Assistant',
      category: 'Healthcare · Support',
      children: [
        { id: 'fage', label: 'Healthcare Specialist (FaGe)' },
        { id: 'home-care', label: 'Home Health Aide' },
      ],
    },
  ],
  driver: [
    {
      id: 'forklift',
      label: 'Forklift & Warehouse Operator',
      category: 'Logistics · Warehouse',
      children: [
        { id: 'suva-forklift', label: 'Certified Forklift Driver (SUVA)' },
        { id: 'reach-truck', label: 'High-Bay Reach Truck Operator' },
      ],
    },
    {
      id: 'delivery',
      label: 'Delivery & Courier Driver',
      category: 'Transport · Last-Mile',
      children: [
        { id: 'cat-b', label: 'Light Van Delivery Driver (Cat. B)' },
        { id: 'cat-c', label: 'Heavy Truck Driver (Cat. C / CE)' },
      ],
    },
  ],
  developer: [
    {
      id: 'frontend',
      label: 'Frontend Software Engineer',
      category: 'Technology · Engineering',
      children: [
        { id: 'react-ts', label: 'React / TypeScript Engineer' },
        { id: 'ui-eng', label: 'Design Systems & UI Engineer' },
      ],
    },
    {
      id: 'fullstack',
      label: 'Full-Stack Software Engineer',
      category: 'Technology · Engineering',
      children: [
        { id: 'node-react', label: 'Full-Stack Web Developer (TS/Node)' },
        { id: 'cloud-app', label: 'Cloud Application Engineer' },
      ],
    },
  ],
};

export const AUTHORIZATION_PRESETS: Record<MarketCode, string[]> = {
  CH: [
    'Authorized to work in Switzerland',
    'Swiss Citizen / Permit C',
    'EU/EFTA Permit B',
    'Cross-border Permit G',
    'SRK / Red Cross Diploma Recognition',
  ],
  ID: [
    'Authorized to work in Indonesia (KTP)',
    'Authorized to work in Switzerland',
    'STR Registered Nurse License',
    'BP2MI Overseas Placement Ready',
  ],
  VN: [
    'Authorized to work in Vietnam',
    'Authorized to work in Switzerland',
    'Work Permit / Visa Sponsorship Needed',
  ],
};

export const CONTRACT_TYPE_OPTIONS = [
  'Permanent (Full-time)',
  'Part-time',
  'Temporary / Fixed-term',
  'Internship / First job',
];

export const JOB_MATCH_CATALOG: JobMatchItem[] = [
  {
    id: 'job-ch-1',
    title: 'Registered Nurse — Acute & ICU Station',
    employer: 'Universitätsspital Zürich (USZ)',
    location: 'Zurich, Switzerland',
    market: 'CH',
    contractType: 'Permanent (Full-time)',
    salaryRange: 'CHF 78,000 – 92,000 / yr',
    matchScore: 94,
    reasons: ['Occupation match', 'Swiss work authorization', 'Acute care skills'],
    workPermitRequired: 'Authorized to work in Switzerland',
    postedAgo: '2 days ago',
  },
  {
    id: 'job-ch-2',
    title: 'Forklift & Cold-Chain Warehouse Specialist',
    employer: 'Coop Verteilzentrale Schafisheim',
    location: 'Winterthur / Zurich, Switzerland',
    market: 'CH',
    contractType: 'Permanent (Full-time)',
    salaryRange: 'CHF 64,000 – 72,000 / yr',
    matchScore: 96,
    reasons: ['Occupation match', 'SUVA Forklift license', 'Immediate availability'],
    workPermitRequired: 'Swiss Citizen / Permit B or C',
    postedAgo: '1 day ago',
  },
  {
    id: 'job-ch-3',
    title: 'Geriatric Care Nurse (80–100%)',
    employer: 'Tertianum Residenz Enge',
    location: 'Zurich, Switzerland',
    market: 'CH',
    contractType: 'Part-time',
    salaryRange: 'CHF 72,000 – 84,000 / yr',
    matchScore: 87,
    reasons: ['Nursing domain match', 'Flexible availability'],
    workPermitRequired: 'Authorized to work in Switzerland',
    postedAgo: '4 days ago',
  },
  {
    id: 'job-id-1',
    title: 'Senior ICU Registered Nurse (International Track)',
    employer: 'RS Pondok Indah Group',
    location: 'Jakarta Selatan, Indonesia',
    market: 'ID',
    contractType: 'Permanent (Full-time)',
    salaryRange: 'IDR 14M – 19M / mo',
    matchScore: 93,
    reasons: ['Occupation match', 'STR & ACLS skills', 'Location match'],
    workPermitRequired: 'Authorized to work in Indonesia',
    postedAgo: 'Today',
  },
  {
    id: 'job-id-2',
    title: 'Clinical Nurse Coordinator — Swiss Placement',
    employer: 'Helvetia Care Partners',
    location: 'Jakarta / Zurich Hybrid',
    market: 'ID',
    contractType: 'Permanent (Full-time)',
    salaryRange: 'CHF 74,000 / yr (Relocation)',
    matchScore: 91,
    reasons: ['Bilingual nurse profile', 'Immediate availability'],
    workPermitRequired: 'Sponsored Swiss B Permit',
    postedAgo: '3 days ago',
  },
  {
    id: 'job-vn-1',
    title: 'Junior Full-Stack Engineer (TypeScript / React)',
    employer: 'KMS Technology Vietnam',
    location: 'Ho Chi Minh City, Vietnam',
    market: 'VN',
    contractType: 'Permanent (Full-time)',
    salaryRange: 'VND 22M – 32M / mo',
    matchScore: 95,
    reasons: ['First-job friendly', 'TypeScript & React match', 'District 3 location'],
    workPermitRequired: 'Authorized to work in Vietnam',
    postedAgo: '1 day ago',
  },
  {
    id: 'job-vn-2',
    title: 'Graduate Frontend Developer (Internship-to-Perm)',
    employer: 'VNG Cloud Studio',
    location: 'Ho Chi Minh City, Vietnam',
    market: 'VN',
    contractType: 'Internship / First job',
    salaryRange: 'VND 15M – 20M / mo',
    matchScore: 90,
    reasons: ['Education qualification Tier 1 match', 'Immediate start'],
    workPermitRequired: 'Authorized to work in Vietnam',
    postedAgo: '5 days ago',
  },
];

export const UI_COPY: Record<
  AppLanguage,
  {
    lobbyTitle: string;
    lobbySubtitle: string;
    startJourney: string;
    resumeSession: string;
    profileChapterTitle: string;
    profileChapterSub: string;
    keyDetailsTitle: string;
    keyDetailsSub: string;
    contractChapterTitle: string;
    contractChapterSub: string;
    letsGo: string;
    continueBtn: string;
    addMoreDetail: string;
    laterBtn: string;
    editManually: string;
    holdOrTapToTalk: string;
    typePlaceholder: string;
    privacyNotice: string;
  }
> = {
  en: {
    lobbyTitle: 'Meet AJ, your guided career companion',
    lobbySubtitle: 'Skip long forms. Speak or type naturally — AJ builds your Profile and JANZZ job searches in minutes.',
    startJourney: 'Start with AJ',
    resumeSession: 'Resume where you left off',
    profileChapterTitle: 'Profile essentials',
    profileChapterSub: 'Just four quick essentials so employers know who you are and how to reach you.',
    keyDetailsTitle: 'Key details',
    keyDetailsSub: 'Find out just how far you can go, then start entering the necessary details!',
    contractChapterTitle: 'Contractual formalities',
    contractChapterSub: "It's now time to finish up and take care of a few formalities regarding your desired employment contract.",
    letsGo: "Let's go!",
    continueBtn: 'Continue',
    addMoreDetail: 'Add more detail',
    laterBtn: 'Later',
    editManually: 'Edit manually',
    holdOrTapToTalk: 'Tap to lock mic · Hold to speak',
    typePlaceholder: 'Reply to AJ or type a detail...',
    privacyNotice: 'Voice audio is used only for live transcription and is never stored.',
  },
  id: {
    lobbyTitle: 'Kenali AJ, asisten karier terpandu Anda',
    lobbySubtitle: 'Lewati formulir panjang. Cukup bicara atau ketik — AJ menyusun Profil dan pencarian JANZZ Anda.',
    startJourney: 'Mulai dengan AJ',
    resumeSession: 'Lanjutkan sesi terakhir',
    profileChapterTitle: 'Info dasar profil',
    profileChapterSub: 'Empat info singkat agar perekrut mengenal Anda dan dapat menghubungi Anda.',
    keyDetailsTitle: 'Detail utama',
    keyDetailsSub: 'Temukan sejauh mana peluang Anda, lalu lengkapi detail pencarian kerja yang diperlukan!',
    contractChapterTitle: 'Formalitas kontrak',
    contractChapterSub: 'Saatnya melengkapi beberapa detail kontrak kerja dan izin yang Anda inginkan.',
    letsGo: 'Ayo mulai!',
    continueBtn: 'Lanjutkan',
    addMoreDetail: 'Tambah detail',
    laterBtn: 'Nanti',
    editManually: 'Edit manual',
    holdOrTapToTalk: 'Ketuk untuk kunci mikrofon · Tahan untuk bicara',
    typePlaceholder: 'Balas AJ atau ketik detail...',
    privacyNotice: 'Audio suara hanya digunakan untuk transkripsi langsung dan tidak disimpan.',
  },
  vi: {
    lobbyTitle: 'Gặp gỡ AJ, trợ lý hướng dẫn nghề nghiệp',
    lobbySubtitle: 'Không cần điền biểu mẫu dài. Hãy nói hoặc nhập tự nhiên — AJ sẽ tạo Hồ sơ và JANZZ cho bạn.',
    startJourney: 'Bắt đầu với AJ',
    resumeSession: 'Tiếp tục phiên trước',
    profileChapterTitle: 'Thông tin hồ sơ cốt lõi',
    profileChapterSub: 'Chỉ bốn thông tin thiết yếu để nhà tuyển dụng biết và liên hệ với bạn.',
    keyDetailsTitle: 'Chi tiết chính',
    keyDetailsSub: 'Khám phá cơ hội của bạn và bắt đầu nhập các thông tin cần thiết!',
    contractChapterTitle: 'Thủ tục hợp đồng',
    contractChapterSub: 'Đã đến lúc hoàn tất một vài thông tin về hợp đồng và giấy phép làm việc mong muốn.',
    letsGo: 'Bắt đầu ngay!',
    continueBtn: 'Tiếp tục',
    addMoreDetail: 'Thêm chi tiết',
    laterBtn: 'Để sau',
    editManually: 'Sửa thủ công',
    holdOrTapToTalk: 'Chạm để khóa mic · Nhấn giữ để nói',
    typePlaceholder: 'Trả lời AJ hoặc nhập thông tin...',
    privacyNotice: 'Âm thanh chỉ dùng để chuyển giọng nói thành văn bản trực tiếp và không được lưu trữ.',
  },
  de: {
    lobbyTitle: 'Lernen Sie AJ kennen, Ihren Karriere-Begleiter',
    lobbySubtitle: 'Keine langen Formulare. Sprechen oder schreiben Sie einfach — AJ erstellt Profil und JANZZ in Minuten.',
    startJourney: 'Mit AJ starten',
    resumeSession: 'Dort fortfahren, wo Sie aufgehört haben',
    profileChapterTitle: 'Profil-Grundlagen',
    profileChapterSub: 'Nur vier kurze Angaben, damit Unternehmen Sie kennenlernen und erreichen können.',
    keyDetailsTitle: 'Wichtige Details',
    keyDetailsSub: 'Entdecken Sie Ihre Möglichkeiten und erfassen Sie die wichtigsten Job-Details!',
    contractChapterTitle: 'Vertragliche Formalitäten',
    contractChapterSub: 'Jetzt klären wir noch einige Formalitäten zu Ihrem gewünschten Arbeitsvertrag.',
    letsGo: "Los geht's!",
    continueBtn: 'Weiter',
    addMoreDetail: 'Mehr Details hinzufügen',
    laterBtn: 'Später',
    editManually: 'Manuell bearbeiten',
    holdOrTapToTalk: 'Tippen für Dauer-Mikro · Gedrückt halten zum Sprechen',
    typePlaceholder: 'AJ antworten oder Detail eingeben...',
    privacyNotice: 'Sprachaudio dient nur der Live-Transkription und wird nicht gespeichert.',
  },
  fr: {
    lobbyTitle: 'Rencontrez AJ, votre guide carrière vocal',
    lobbySubtitle: 'Fini les longs formulaires. Parlez ou écrivez — AJ crée votre Profil et vos recherches JANZZ.',
    startJourney: 'Commencer avec AJ',
    resumeSession: 'Reprendre la session',
    profileChapterTitle: 'Essentiels du profil',
    profileChapterSub: 'Quatre informations clés pour vous présenter et rester joignable.',
    keyDetailsTitle: 'Détails clés',
    keyDetailsSub: 'Découvrez votre potentiel et complétez les informations essentielles !',
    contractChapterTitle: 'Formalités contractuelles',
    contractChapterSub: 'Complétons maintenant quelques formalités liées au contrat souhaité.',
    letsGo: "C'est parti !",
    continueBtn: 'Continuer',
    addMoreDetail: 'Ajouter des détails',
    laterBtn: 'Plus tard',
    editManually: 'Modifier manuellement',
    holdOrTapToTalk: 'Appuyer pour verrouiller · Maintenir pour parler',
    typePlaceholder: 'Répondre à AJ ou saisir une info...',
    privacyNotice: 'L’audio sert uniquement à la transcription en direct et n’est jamais conservé.',
  },
  it: {
    lobbyTitle: 'Scopri AJ, il tuo assistente di carriera',
    lobbySubtitle: 'Basta moduli infiniti. Parla o scrivi — AJ crea il tuo Profilo e le ricerche JANZZ in pochi minuti.',
    startJourney: 'Inizia con AJ',
    resumeSession: 'Riprendi da dove hai lasciato',
    profileChapterTitle: 'Dati essenziali',
    profileChapterSub: 'Quattro informazioni rapide per presentarti e farti contattare.',
    keyDetailsTitle: 'Dettagli chiave',
    keyDetailsSub: 'Scopri fin dove puoi arrivare e inserisci i dettagli principali!',
    contractChapterTitle: 'Formalità contrattuali',
    contractChapterSub: 'Completiamo ora alcune formalità relative al contratto desiderato.',
    letsGo: 'Iniziamo!',
    continueBtn: 'Continua',
    addMoreDetail: 'Aggiungi dettagli',
    laterBtn: 'Più tardi',
    editManually: 'Modifica manualmente',
    holdOrTapToTalk: 'Tocca per bloccare · Tieni premuto per parlare',
    typePlaceholder: 'Rispondi ad AJ o scrivi un dettaglio...',
    privacyNotice: 'L’audio viene usato solo per la trascrizione dal vivo e non viene salvato.',
  },
};
