import {
  FIELD_REGISTRY,
  JOB_MATCH_CATALOG,
  MARKET_CONFIG,
  getEffectiveTier,
} from '../data/fieldRegistry';
import {
  FieldEntry,
  FieldKey,
  JanzzRecord,
  JobMatchItem,
  JourneyType,
  MarketCode,
  OnboardingSessionState,
  ProfileState,
  PrototypeScenarioId,
  TierNumber,
} from '../types/onboarding';

const STORAGE_KEY = 'janzz_aj_onboarding_v4';

export function createEmptyProfile(): ProfileState {
  return {
    fields: {},
    tierStatus: { 1: 'active', 2: 'pending', 3: 'pending' },
    decisionPoint1: 'unreached',
    extrasGate: 'unreached',
  };
}

export function createEmptyJanzz(index: number, assignedProfileName = ''): JanzzRecord {
  return {
    id: `janzz-${index}-${Date.now()}`,
    index,
    assignedProfileName,
    fields: {},
    tierStatus: { 1: 'active', 2: 'pending', 3: 'pending' },
    decisionPoint2: 'unreached',
    decisionPoint3: 'unreached',
    extrasGate: 'unreached',
    firstJobMode: false,
    vehicleMode: false,
    aboutMe: null,
    coverPhoto: null,
    publishStatus: 'draft',
    createdAt: Date.now(),
  };
}

export function createInitialSession(market: MarketCode = 'ID'): OnboardingSessionState {
  const defaultCity = MARKET_CONFIG[market].defaultCity;
  return {
    sessionId: `sess-${Date.now()}`,
    market,
    language: 'en',
    mode: 'talk',
    inputPanelMode: 'voice',
    micPermission: 'unknown',
    showMicExplainer: false,
    consentAccepted: true,
    cvStatus: 'idle',
    languageAutoNotice: null,
    activeScreen: 'workspace',
    activeJourney: 'profile',
    activeTier: 1,
    activeJanzzId: 'janzz-1',
    listeningTargetKey: 'residence',
    profile: createEmptyProfile(),
    janzzs: [{ ...createEmptyJanzz(1), id: 'janzz-1' }],
    transcript: [
      {
        id: 'aj-welcome-1',
        speaker: 'aj',
        text: "Hi, I'm AJ! Tell me where you're based and what role you're looking for — or drop your CV below and we'll review everything together.",
        helperText:
          'Speak naturally, switch to Type instead anytime, or open the form directly.',
        timestamp: Date.now(),
      },
    ],
    lastSavedAt: Date.now(),
    simulatedHoursElapsed: 0,
    ontologyPrompt: null,
    splitProposal: null,
    socialTagProposal: null,
    analyticsLog: [],
  };
}

export function saveSession(state: OnboardingSessionState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
  } catch {
    // ignore storage quota failures
  }
}

export function loadSavedSession(): OnboardingSessionState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingSessionState & {
      mode?: string;
      activeScreen?: string;
    };
    if (!parsed || !parsed.sessionId) return null;
    if (parsed.mode !== 'talk' && parsed.mode !== 'fill_myself') {
      parsed.mode = 'talk';
    }
    if (!parsed.inputPanelMode) {
      parsed.inputPanelMode = 'voice';
    }
    if (!parsed.cvStatus) {
      parsed.cvStatus = parsed.cvUploadedName ? 'imported' : 'idle';
    }
    if (parsed.activeScreen === ('lobby' as string)) {
      parsed.activeScreen = 'workspace';
    }
    parsed.janzzs = (parsed.janzzs || []).map((j) => ({
      ...j,
      publishStatus: j.publishStatus || 'draft',
    }));
    return parsed as OnboardingSessionState;
  } catch {
    return null;
  }
}

export function clearSavedSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getActiveJanzz(state: OnboardingSessionState): JanzzRecord {
  return state.janzzs.find((j) => j.id === state.activeJanzzId) || state.janzzs[0];
}

export function getFieldsForJourneyTier(
  journey: JourneyType,
  tier: TierNumber,
  market: MarketCode,
  janzz?: JanzzRecord
) {
  return FIELD_REGISTRY.filter(
    (item) => item.journey === journey && getEffectiveTier(item, market, janzz) === tier
  ).sort((a, b) => a.groupOrder - b.groupOrder);
}

export type FormSectionKey = 'essentials' | 'more' | 'background';

export function getFormSectionForTier(tier: TierNumber): FormSectionKey {
  if (tier === 1) return 'essentials';
  if (tier === 2) return 'more';
  return 'background';
}

export function isTierComplete(
  journey: JourneyType,
  tier: TierNumber,
  state: OnboardingSessionState,
  janzz?: JanzzRecord
): boolean {
  const fieldsMap =
    journey === 'profile' ? state.profile.fields : (janzz || getActiveJanzz(state)).fields;
  if (journey === 'profile' && tier === 1) {
    const req: FieldKey[] = ['profileName', 'fullName', 'residence', 'contact'];
    return req.every((k) => {
      const f = fieldsMap[k];
      return f && f.confirmed && f.value.trim().length > 0;
    });
  }
  if (journey === 'janzz' && tier === 1) {
    const targetJanzz = janzz || getActiveJanzz(state);
    const hasOccupation = Boolean(
      fieldsMap.occupation?.confirmed && fieldsMap.occupation.value.trim()
    );
    const hasLocation = Boolean(
      fieldsMap.desiredWorkPlace?.confirmed && fieldsMap.desiredWorkPlace.value.trim()
    );
    const hasContract = Boolean(
      fieldsMap.contractType?.confirmed && fieldsMap.contractType.value.trim()
    );
    const hasExpOrSkills = targetJanzz.firstJobMode
      ? Boolean(fieldsMap.educationQualification?.confirmed || fieldsMap.mainSkills?.confirmed)
      : Boolean(fieldsMap.paidExperience?.confirmed || fieldsMap.mainSkills?.confirmed);
    return hasOccupation && hasLocation && hasContract && hasExpOrSkills;
  }

  const tierItems = getFieldsForJourneyTier(journey, tier, state.market, janzz).filter(
    (i) => !i.sensitivePrivate
  );
  const confirmedCount = tierItems.filter((i) => fieldsMap[i.key]?.confirmed).length;
  return confirmedCount >= Math.min(3, tierItems.length);
}

export function getImportedReviewCounts(
  state: OnboardingSessionState,
  janzz?: JanzzRecord
): {
  totalImported: number;
  unconfirmedCount: number;
  checkThisCount: number;
  profileUnconfirmedCount: number;
  janzzUnconfirmedCount: number;
  tier1UnconfirmedCvCount: number;
} {
  const targetJanzz = janzz || getActiveJanzz(state);
  const profileEntries = Object.values(state.profile.fields).filter(
    (f): f is FieldEntry => Boolean(f && f.value.trim())
  );
  const janzzEntries = Object.values(targetJanzz.fields).filter(
    (f): f is FieldEntry => Boolean(f && f.value.trim())
  );

  const allEntries = [...profileEntries, ...janzzEntries];
  const cvEntries = allEntries.filter((f) => f.source === 'cv');
  const unconfirmedEntries = allEntries.filter((f) => !f.confirmed);
  const checkThisEntries = allEntries.filter((f) => !f.confirmed && f.status === 'needs_look');

  const profileUnconfirmedCount = profileEntries.filter((f) => !f.confirmed).length;
  const janzzUnconfirmedCount = janzzEntries.filter((f) => !f.confirmed).length;

  const activeTierItems = getFieldsForJourneyTier(
    state.activeJourney,
    1,
    state.market,
    targetJanzz
  );
  const activeMap =
    state.activeJourney === 'profile' ? state.profile.fields : targetJanzz.fields;
  const tier1UnconfirmedCvCount = activeTierItems.filter((item) => {
    const entry = activeMap[item.key];
    return entry && entry.value.trim() && !entry.confirmed;
  }).length;

  return {
    totalImported: cvEntries.length,
    unconfirmedCount: unconfirmedEntries.length,
    checkThisCount: checkThisEntries.length,
    profileUnconfirmedCount,
    janzzUnconfirmedCount,
    tier1UnconfirmedCvCount,
  };
}

export function getConfirmedAboutMeSources(
  state: OnboardingSessionState,
  janzz: JanzzRecord
): {
  confirmedFields: Array<{ key: FieldKey; label: string; value: string; journey: JourneyType }>;
  excludedDraftCount: number;
} {
  const confirmedFields: Array<{
    key: FieldKey;
    label: string;
    value: string;
    journey: JourneyType;
  }> = [];
  let excludedDraftCount = 0;

  const pushFromMap = (
    journey: JourneyType,
    map: Partial<Record<FieldKey, FieldEntry>>
  ) => {
    for (const reg of FIELD_REGISTRY.filter((r) => r.journey === journey && !r.sensitivePrivate)) {
      if (reg.key === 'title' || reg.key === 'profileName' || reg.key === 'profilePicture') {
        continue;
      }
      const entry = map[reg.key];
      if (!entry || !entry.value.trim()) continue;
      if (entry.confirmed) {
        confirmedFields.push({
          key: reg.key,
          label: reg.label,
          value: entry.value,
          journey,
        });
      } else {
        excludedDraftCount += 1;
      }
    }
  };

  pushFromMap('janzz', janzz.fields);
  pushFromMap('profile', state.profile.fields);

  return { confirmedFields, excludedDraftCount };
}

export function getFinishingTouchesStatus(janzz: JanzzRecord): {
  needsAboutMe: boolean;
  needsCoverChoice: boolean;
  isDraft: boolean;
  hasPending: boolean;
  pendingLabels: string[];
} {
  const needsAboutMe = !janzz.aboutMe?.accepted;
  const needsCoverChoice = !janzz.coverPhoto || (!janzz.coverPhoto.dataUrl && !janzz.coverPhoto.presetId && !janzz.coverPhoto.skipped);
  const isDraft = janzz.publishStatus !== 'published';
  const pendingLabels: string[] = [];
  if (needsAboutMe) pendingLabels.push('Accept About me summary');
  if (needsCoverChoice) pendingLabels.push('Choose or skip cover photo');
  if (isDraft) pendingLabels.push('Review & publish JANZZ');

  return {
    needsAboutMe,
    needsCoverChoice,
    isDraft,
    hasPending: needsAboutMe || isDraft,
    pendingLabels,
  };
}

export function buildFallbackAboutMe(
  confirmedFields: Array<{ key: FieldKey; label: string; value: string }>
): string {
  const byKey = new Map(confirmedFields.map((f) => [f.key, f.value]));
  const name = byKey.get('fullName');
  const occ = byKey.get('occupation');
  const exp = byKey.get('paidExperience');
  const skills = byKey.get('mainSkills');
  const loc = byKey.get('desiredWorkPlace') || byKey.get('residence');
  const avail = byKey.get('availability');
  const langs = byKey.get('oralLanguage');
  const permit = byKey.get('workPermit');

  const parts: string[] = [];
  if (occ && exp) {
    parts.push(
      `${name ? `I am ${name}, a ` : 'I am a '}${occ} bringing ${exp} of hands-on experience.`
    );
  } else if (occ) {
    parts.push(`${name ? `I am ${name}, seeking a ` : 'I am seeking a '}${occ} role.`);
  }
  if (skills) {
    parts.push(`My core strengths include ${skills}.`);
  }
  const logistics: string[] = [];
  if (loc) logistics.push(`open to working in ${loc}`);
  if (permit) logistics.push(`holding ${permit}`);
  if (avail) logistics.push(`available ${avail.toLowerCase()}`);
  if (langs) logistics.push(`fluent in ${langs}`);
  if (logistics.length > 0) {
    parts.push(`I am ${logistics.join(', ')}.`);
  }

  return (
    parts.join(' ') ||
    'Confirm your occupation, skills, and availability so AJ can write your tailored About me.'
  );
}

export function proposeProfileName(fullName: string, occupation?: string): string {
  const cleanName = fullName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.');
  const suffix = occupation
    ? occupation
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .trim()
        .split(/\s+/)[0]
    : String(Math.floor(10 + Math.random() * 89));
  return cleanName
    ? `${cleanName}-${suffix}`
    : `janzz-member-${Math.floor(100 + Math.random() * 899)}`;
}

export function generateJanzzTitle(janzz: JanzzRecord): string {
  const occ = janzz.fields.occupation?.value?.trim();
  const loc = janzz.fields.desiredWorkPlace?.value?.trim();
  if (occ && loc) return `${occ} · ${loc.split(',')[0]}`;
  if (occ) return occ;
  return `JANZZ Search #${janzz.index}`;
}

export function deriveHighestEducation(raw: string): string {
  const lower = raw.toLowerCase();
  if (/phd|doctorate/.test(lower)) return 'Doctoral / PhD (ISCED 8)';
  if (/master|msc|mba|m\.sc/.test(lower)) return 'Master’s Degree (ISCED 7)';
  if (/bachelor|bsc|b\.sc|s\.kep|ners|university/.test(lower)) return 'Bachelor’s Degree (ISCED 6)';
  if (/efz|diploma|vocational|associate/.test(lower)) return 'Vocational / Diploma (ISCED 4–5)';
  if (/high school|secondary|sma|smk/.test(lower)) return 'Upper Secondary (ISCED 3)';
  return raw;
}

export function detectVehicleOccupation(occupation: string): boolean {
  return /(driver|chauffeur|forklift|truck|courier|logistics|crane|excavator|machine operator|transport)/i.test(
    occupation
  );
}

export function buildResumeGreeting(state: OnboardingSessionState): {
  headline: string;
  subline: string;
  ctaLabel: string;
} {
  const name = state.profile.fields.fullName?.value?.split(' ')[0] || 'there';
  const janzz = getActiveJanzz(state);
  const reviewCounts = getImportedReviewCounts(state, janzz);

  if (reviewCounts.unconfirmedCount > 0 && state.cvStatus === 'imported') {
    return {
      headline: `Welcome back, ${name}`,
      subline: `You have ${reviewCounts.unconfirmedCount} imported CV items waiting for review before matching.`,
      ctaLabel: 'Review imported details',
    };
  }
  if (state.profile.decisionPoint1 === 'pending') {
    return {
      headline: `Welcome back, ${name}`,
      subline:
        'Your Profile essentials are saved. Ready to add more profile detail or continue to your JANZZ?',
      ctaLabel: 'Answer decision point',
    };
  }
  if (janzz.decisionPoint2 === 'pending') {
    return {
      headline: `Welcome back, ${name}`,
      subline:
        'Your JANZZ core search is ready. Add deeper details or jump straight into your job matches?',
      ctaLabel: 'Review decision point',
    };
  }
  if (state.activeJourney === 'profile' && !isTierComplete('profile', 1, state)) {
    return {
      headline: `Good to see you again, ${name}`,
      subline:
        'We left off midway through your Profile essentials. Everything you shared is safely saved.',
      ctaLabel: 'Continue Profile form',
    };
  }
  if (state.activeJourney === 'janzz' && !isTierComplete('janzz', 1, state, janzz)) {
    return {
      headline: `Welcome back, ${name}`,
      subline: `Pick up right where you paused on JANZZ #${janzz.index} core search.`,
      ctaLabel: 'Continue JANZZ form',
    };
  }
  return {
    headline: `Welcome back, ${name}`,
    subline:
      'Your essentials are done — refine details or wrap up your JANZZ Finish step whenever ready.',
    ctaLabel: 'Open workspace',
  };
}

export function computeDynamicMatches(
  state: OnboardingSessionState,
  janzz: JanzzRecord
): { matches: JobMatchItem[]; unconfirmedCount: number; minimumViableMet: boolean } {
  const fields = janzz.fields;

  // FR-50: Unconfirmed drafts are NEVER used for matching!
  const unconfirmedCount = Object.values(fields).filter(
    (f) => f && f.value.trim() && !f.confirmed
  ).length;

  const confirmedOccupation = fields.occupation?.confirmed
    ? fields.occupation.value.toLowerCase()
    : '';
  const confirmedLocation = fields.desiredWorkPlace?.confirmed
    ? fields.desiredWorkPlace.value.toLowerCase()
    : '';
  const confirmedContract = fields.contractType?.confirmed
    ? fields.contractType.value.toLowerCase()
    : '';
  const confirmedSkills = fields.mainSkills?.confirmed ? fields.mainSkills.value.toLowerCase() : '';
  const confirmedPermit = fields.workPermit?.confirmed ? fields.workPermit.value.toLowerCase() : '';
  const confirmedExp = fields.paidExperience?.confirmed
    ? fields.paidExperience.value.toLowerCase()
    : '';

  const minimumViableMet =
    Boolean(confirmedOccupation) &&
    Boolean(confirmedLocation) &&
    Boolean(confirmedContract) &&
    (Boolean(confirmedExp) || Boolean(confirmedSkills) || janzz.firstJobMode);

  if (!minimumViableMet) {
    return { matches: [], unconfirmedCount, minimumViableMet: false };
  }

  const scored = JOB_MATCH_CATALOG.map((job) => {
    let score = 62;
    const reasons: string[] = [];

    if (
      confirmedOccupation &&
      (job.title.toLowerCase().includes(confirmedOccupation.split(' ')[0]) ||
        (confirmedOccupation.includes('nurse') && job.title.toLowerCase().includes('nurse')) ||
        (confirmedOccupation.includes('forklift') && job.title.toLowerCase().includes('forklift')) ||
        (confirmedOccupation.includes('driver') && job.title.toLowerCase().includes('forklift')) ||
        (confirmedOccupation.includes('developer') && job.title.toLowerCase().includes('engineer')) ||
        (confirmedOccupation.includes('software') && job.title.toLowerCase().includes('developer')))
    ) {
      score += 20;
      reasons.push(`Role matches "${fields.occupation?.value}"`);
    }

    if (
      confirmedLocation &&
      (job.location.toLowerCase().includes(confirmedLocation.split(',')[0].trim()) ||
        (confirmedLocation.includes('switzerland') && job.market === 'CH') ||
        (confirmedLocation.includes('zurich') && job.location.toLowerCase().includes('zurich')) ||
        (confirmedLocation.includes('jakarta') && job.location.toLowerCase().includes('jakarta')) ||
        (confirmedLocation.includes('ho chi minh') &&
          job.location.toLowerCase().includes('ho chi minh')))
    ) {
      score += 10;
      reasons.push(`Location matches ${fields.desiredWorkPlace?.value}`);
    } else if (job.market === state.market) {
      score += 4;
      reasons.push(`In ${MARKET_CONFIG[state.market].name} market`);
    }

    if (
      confirmedContract &&
      job.contractType.toLowerCase().includes(confirmedContract.split(' ')[0])
    ) {
      score += 4;
      reasons.push(`Contract: ${job.contractType}`);
    }

    if (
      confirmedPermit &&
      job.workPermitRequired.toLowerCase().includes('switzerland') &&
      confirmedPermit.includes('switzerland')
    ) {
      score += 3;
      reasons.push('Work authorization verified');
    }

    if (confirmedSkills) {
      const skillTokens = confirmedSkills.split(/[,\s]+/).filter((t) => t.length > 2);
      const matchedSkill = skillTokens.find((t) =>
        `${job.title} ${job.reasons.join(' ')}`.toLowerCase().includes(t)
      );
      if (matchedSkill) {
        score += 3;
        reasons.push(`Skill fit: ${matchedSkill}`);
      }
    }

    return {
      ...job,
      matchScore: Math.min(99, score),
      reasons: reasons.length > 0 ? reasons : job.reasons,
    };
  })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);

  return { matches: scored, unconfirmedCount, minimumViableMet: true };
}

export function checkAgeFromBirthdate(dateStr: string): { isMinor: boolean; is50Plus: boolean } {
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return { isMinor: false, is50Plus: false };
  const ageYears = (Date.now() - parsed) / (1000 * 60 * 60 * 24 * 365.25);
  return {
    isMinor: ageYears > 0 && ageYears < 18,
    is50Plus: ageYears >= 50,
  };
}

export function getNextUnfilledFields(
  journey: JourneyType,
  tier: TierNumber,
  state: OnboardingSessionState,
  janzz?: JanzzRecord
): FieldEntry[] | string[] {
  const fieldsMap =
    journey === 'profile' ? state.profile.fields : (janzz || getActiveJanzz(state)).fields;
  const items = getFieldsForJourneyTier(journey, tier, state.market, janzz).filter(
    (i) => !i.sensitivePrivate
  );
  return items
    .filter((item) => {
      const existing = fieldsMap[item.key];
      if (!existing || !existing.value.trim()) return true;
      if (existing.status === 'parked') {
        return state.simulatedHoursElapsed >= 8 && (existing.deferredCount ?? 0) < 1;
      }
      return !existing.confirmed;
    })
    .map((i) => i.key) as string[];
}

export const PROTOTYPE_SCENARIOS: Array<{
  id: PrototypeScenarioId;
  label: string;
  group: string;
}> = [
  { id: 'fresh_entry', label: '1. Conversation-first entry', group: 'Entry & CV' },
  { id: 'cv_parsing', label: '2. CV parsing in progress', group: 'Entry & CV' },
  { id: 'cv_imported', label: '3. CV successfully imported', group: 'Entry & CV' },
  { id: 'imported_review', label: '4. Imported awaiting review', group: 'Entry & CV' },
  { id: 'mic_explainer', label: '5. Mic permission explainer', group: 'Voice' },
  { id: 'mic_denied', label: '6. Mic denied / text fallback', group: 'Voice' },
  { id: 'mid_conversation', label: '7. Mid-conversation', group: 'Journeys' },
  { id: 'pending_dp', label: '8. Pending decision point', group: 'Journeys' },
  { id: 'tier_complete', label: '9. Essentials complete', group: 'Journeys' },
  { id: 'about_me_edit', label: '10. About me Finish step', group: 'Finish & Publish' },
  { id: 'pending_finishing', label: '11. Pending finishing touches', group: 'Finish & Publish' },
  { id: 'draft_janzz', label: '12. Draft JANZZ review', group: 'Finish & Publish' },
  { id: 'published_janzz', label: '13. Published JANZZ', group: 'Finish & Publish' },
  { id: 'simulate_8h_return', label: '14. Simulate +8h return', group: 'Journeys' },
];

export function createScenarioSession(scenarioId: PrototypeScenarioId): OnboardingSessionState {
  const base = createInitialSession('ID');
  if (scenarioId === 'fresh_entry') {
    return base;
  }

  // Helper realistic Budi Santoso Nurse CV dataset
  const applyNurseSample = (s: OnboardingSessionState, confirmTier1Profile: boolean, confirmJanzz: boolean) => {
    s.cvUploadedName = 'Budi_Santoso_Nurse_CV.pdf';
    s.cvStatus = 'imported';
    s.cvSummary =
      "Here's what I found: Budi Santoso, Registered Nurse (6 years ICU & Emergency) based in Jakarta, with active STR and Swiss B Permit track.";
    s.profile.fields = {
      profileName: {
        key: 'profileName',
        value: 'budi.santoso-nurse',
        status: confirmTier1Profile ? 'confirmed' : 'draft',
        source: 'inferred',
        confirmed: confirmTier1Profile,
      },
      fullName: {
        key: 'fullName',
        value: 'Budi Santoso',
        status: confirmTier1Profile ? 'confirmed' : 'needs_look',
        source: 'cv',
        confidence: 0.96,
        confirmed: confirmTier1Profile,
        checkReason: confirmTier1Profile ? undefined : 'Verify legal name spelling before saving',
      },
      residence: {
        key: 'residence',
        value: 'Jakarta Selatan, Indonesia',
        status: confirmTier1Profile ? 'confirmed' : 'draft',
        source: 'cv',
        confidence: 0.92,
        confirmed: confirmTier1Profile,
      },
      contact: {
        key: 'contact',
        value: '+62 812 8890 4412 · budi.santoso.rn@gmail.com',
        status: confirmTier1Profile ? 'confirmed' : 'needs_look',
        source: 'cv',
        confidence: 0.88,
        confirmed: confirmTier1Profile,
        checkReason: confirmTier1Profile ? undefined : 'Confirm preferred contact method',
      },
      nationalities: {
        key: 'nationalities',
        value: 'Indonesian',
        status: confirmTier1Profile ? 'confirmed' : 'draft',
        source: 'cv',
        confirmed: confirmTier1Profile,
      },
      highestEducation: {
        key: 'highestEducation',
        value: 'Bachelor’s Degree (ISCED 6)',
        status: confirmTier1Profile ? 'confirmed' : 'draft',
        source: 'cv',
        confirmed: confirmTier1Profile,
      },
    };
    s.profile.tierStatus = {
      1: confirmTier1Profile ? 'done' : 'active',
      2: 'pending',
      3: 'pending',
    };

    const j = s.janzzs[0];
    j.fields = {
      title: {
        key: 'title',
        value: 'Registered Nurse (ICU / Acute) · Switzerland',
        status: 'confirmed',
        source: 'inferred',
        confirmed: true,
      },
      occupation: {
        key: 'occupation',
        value: 'Registered Nurse (ICU / Acute)',
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confidence: 0.95,
        confirmed: confirmJanzz,
      },
      paidExperience: {
        key: 'paidExperience',
        value: '6 years (ICU & Emergency at RSUPN Dr. Cipto Mangunkusumo)',
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confidence: 0.93,
        confirmed: confirmJanzz,
      },
      contractType: {
        key: 'contractType',
        value: 'Permanent (Full-time)',
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confidence: 0.89,
        confirmed: confirmJanzz,
      },
      mainSkills: {
        key: 'mainSkills',
        value: 'Acute Care, Patient Triage, IV Therapy, Electronic Health Records, BLS/ACLS',
        items: ['Acute Care', 'Patient Triage', 'IV Therapy', 'Electronic Health Records', 'BLS/ACLS'],
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confidence: 0.92,
        confirmed: confirmJanzz,
      },
      workPermit: {
        key: 'workPermit',
        value: 'Authorized to work in Switzerland, STR Registered Nurse License',
        items: ['Authorized to work in Switzerland', 'STR Registered Nurse License'],
        status: confirmJanzz ? 'confirmed' : 'needs_look',
        source: 'cv',
        confidence: 0.68,
        confirmed: confirmJanzz,
        checkReason: confirmJanzz ? undefined : 'CV mentions B permit track — confirm current authorization',
      },
      desiredWorkPlace: {
        key: 'desiredWorkPlace',
        value: 'Zurich, Switzerland',
        status: confirmJanzz ? 'confirmed' : 'needs_look',
        source: 'cv',
        confidence: 0.71,
        confirmed: confirmJanzz,
        checkReason: confirmJanzz ? undefined : 'CV lists both Switzerland and Jakarta — confirm preferred city',
      },
      availability: {
        key: 'availability',
        value: 'As soon as possible',
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confirmed: confirmJanzz,
        meta: { availabilityType: 'asap' },
      },
      oralLanguage: {
        key: 'oralLanguage',
        value: 'Bahasa Indonesia (Native), English (C1), German (B1)',
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confirmed: confirmJanzz,
      },
      educationQualification: {
        key: 'educationQualification',
        value: 'Bachelor of Nursing (S.Kep, Ners) - Universitas Indonesia',
        status: confirmJanzz ? 'confirmed' : 'draft',
        source: 'cv',
        confirmed: confirmJanzz,
      },
    };
    j.tierStatus = {
      1: confirmJanzz ? 'done' : 'active',
      2: confirmJanzz ? 'active' : 'pending',
      3: 'pending',
    };
  };

  if (scenarioId === 'cv_parsing') {
    return {
      ...base,
      cvStatus: 'parsing',
      cvUploadedName: 'Budi_Santoso_Nurse_CV.pdf',
      transcript: [
        ...base.transcript,
        {
          id: 'usr-cv-1',
          speaker: 'user',
          text: 'Uploaded CV: Budi_Santoso_Nurse_CV.pdf',
          timestamp: Date.now() - 2000,
        },
      ],
    };
  }

  if (scenarioId === 'cv_imported' || scenarioId === 'imported_review') {
    const s = { ...base };
    applyNurseSample(s, false, false);
    s.activeJourney = scenarioId === 'imported_review' ? 'janzz' : 'profile';
    s.activeTier = 1;
    s.listeningTargetKey = scenarioId === 'imported_review' ? 'desiredWorkPlace' : 'fullName';
    s.transcript = [
      ...base.transcript,
      {
        id: 'aj-cv-found',
        speaker: 'aj',
        text: "Here's what I found in Budi_Santoso_Nurse_CV.pdf — I pulled your Profile essentials and Registered Nurse details into your form marked From CV. Nothing is confirmed yet; let's review the items flagged Check this first.",
        helperText: 'Imported values never count toward matching until you confirm them.',
        timestamp: Date.now(),
      },
    ];
    return s;
  }

  if (scenarioId === 'mic_explainer') {
    return {
      ...base,
      micPermission: 'unknown',
      showMicExplainer: true,
    };
  }

  if (scenarioId === 'mic_denied') {
    return {
      ...base,
      micPermission: 'denied',
      inputPanelMode: 'type',
      transcript: [
        ...base.transcript,
        {
          id: 'aj-mic-fallback',
          speaker: 'aj',
          text: "No problem — microphone access isn't enabled, so we've switched smoothly to typing. Where are you based right now, and what role are you targeting?",
          helperText: 'You can re-enable microphone access anytime or edit fields directly in the form.',
          timestamp: Date.now(),
        },
      ],
    };
  }

  if (scenarioId === 'mid_conversation') {
    const s = { ...base, market: 'CH' as MarketCode };
    s.profile.fields = {
      profileName: {
        key: 'profileName',
        value: 'lukas.meier-logistics',
        status: 'confirmed',
        source: 'inferred',
        confirmed: true,
      },
      fullName: {
        key: 'fullName',
        value: 'Lukas Meier',
        status: 'confirmed',
        source: 'typed',
        confirmed: true,
      },
      residence: {
        key: 'residence',
        value: 'Winterthur, Switzerland',
        status: 'confirmed',
        source: 'voice',
        confirmed: true,
      },
      contact: {
        key: 'contact',
        value: '+41 79 555 01 44',
        status: 'confirmed',
        source: 'typed',
        confirmed: true,
      },
    };
    s.profile.tierStatus = { 1: 'done', 2: 'pending', 3: 'pending' };
    s.profile.decisionPoint1 = 'continue';
    s.activeJourney = 'janzz';
    s.activeTier = 1;
    s.listeningTargetKey = 'workPermit';
    s.janzzs[0].vehicleMode = true;
    s.janzzs[0].fields = {
      title: {
        key: 'title',
        value: 'Forklift Driver · Zurich',
        status: 'confirmed',
        source: 'inferred',
        confirmed: true,
      },
      occupation: {
        key: 'occupation',
        value: 'Forklift Driver',
        status: 'confirmed',
        source: 'voice',
        confirmed: true,
      },
      paidExperience: {
        key: 'paidExperience',
        value: '5 years warehouse & forklift operations',
        status: 'confirmed',
        source: 'voice',
        confirmed: true,
      },
      desiredWorkPlace: {
        key: 'desiredWorkPlace',
        value: 'Zurich & Winterthur',
        status: 'confirmed',
        source: 'voice',
        confirmed: true,
      },
      contractType: {
        key: 'contractType',
        value: 'Permanent (Full-time)',
        status: 'draft',
        source: 'voice',
        confirmed: false,
      },
    };
    s.transcript = [
      ...base.transcript,
      {
        id: 'u-1',
        speaker: 'user',
        text: "I'm a forklift driver with 5 years experience around Zurich and Winterthur, looking for permanent full-time.",
        timestamp: Date.now() - 4000,
      },
      {
        id: 'aj-2',
        speaker: 'aj',
        text: 'Got it — I added Forklift Driver, 5 years experience, and Zurich & Winterthur, plus opened Vehicle licenses in your form. Do you have a Swiss work permit and SUVA forklift certificate?',
        helperText: 'Notice how AJ updates your JANZZ form automatically as you talk.',
        timestamp: Date.now(),
      },
    ];
    return s;
  }

  if (scenarioId === 'pending_dp' || scenarioId === 'tier_complete') {
    const s = { ...base };
    applyNurseSample(s, true, scenarioId === 'tier_complete');
    if (scenarioId === 'pending_dp') {
      s.activeJourney = 'profile';
      s.activeTier = 1;
      s.profile.decisionPoint1 = 'pending';
      s.transcript = [
        ...base.transcript,
        {
          id: 'aj-dp1',
          speaker: 'aj',
          text: 'Your Profile essentials are all confirmed! Would you like to add more Profile details or jump straight into your JANZZ search?',
          timestamp: Date.now(),
        },
      ];
    } else {
      s.activeJourney = 'janzz';
      s.activeTier = 1;
      s.janzzs[0].decisionPoint2 = 'pending';
      s.transcript = [
        ...base.transcript,
        {
          id: 'aj-tier1-done',
          speaker: 'aj',
          text: 'Essentials are complete for both your Profile and JANZZ #1! You can view matches right now, add more details, or head to Finish & About me.',
          timestamp: Date.now(),
        },
      ];
    }
    return s;
  }

  // About me edit, pending finishing touches, draft janzz, published janzz
  const s = { ...base };
  applyNurseSample(s, true, true);
  s.profile.decisionPoint1 = 'continue';
  s.activeJourney = 'janzz';
  s.activeTier = 3;

  const { confirmedFields } = getConfirmedAboutMeSources(s, s.janzzs[0]);
  const generatedText = buildFallbackAboutMe(confirmedFields);

  if (scenarioId === 'about_me_edit') {
    s.activeScreen = 'janzz_finish';
    s.janzzs[0].aboutMe = {
      text: generatedText,
      sourceKeys: ['fullName', 'occupation', 'paidExperience', 'mainSkills', 'desiredWorkPlace', 'workPermit', 'availability', 'oralLanguage'],
      accepted: false,
    };
    return s;
  }

  if (scenarioId === 'pending_finishing') {
    s.activeScreen = 'matches';
    s.janzzs[0].finishSkipped = true;
    s.janzzs[0].publishStatus = 'draft';
    s.janzzs[0].aboutMe = null;
    return s;
  }

  if (scenarioId === 'draft_janzz') {
    s.activeScreen = 'janzz_review';
    s.janzzs[0].aboutMe = {
      text: generatedText,
      sourceKeys: ['fullName', 'occupation', 'paidExperience', 'mainSkills', 'desiredWorkPlace', 'workPermit', 'availability'],
      accepted: true,
      acceptedAt: Date.now() - 60000,
    };
    s.janzzs[0].coverPhoto = {
      presetId: 'healthcare_teal',
      label: 'Clinical & Healthcare Banner',
      zoom: 1.05,
      offsetX: 50,
      offsetY: 50,
      skipped: false,
    };
    s.janzzs[0].publishStatus = 'draft';
    return s;
  }

  if (scenarioId === 'simulate_8h_return') {
    const s = { ...base, market: 'CH' as MarketCode, simulatedHoursElapsed: 9 };
    applyNurseSample(s, true, true);
    s.profile.decisionPoint1 = 'continue';
    s.activeJourney = 'janzz';
    s.activeTier = 1;
    s.janzzs[0].fields.desiredSalary = {
      key: 'desiredSalary',
      value: '',
      status: 'parked',
      confirmed: false,
      parkedAt: Date.now() - 9 * 60 * 60 * 1000,
      deferredCount: 0,
    };
    s.listeningTargetKey = 'desiredSalary';
    s.transcript = [
      ...base.transcript,
      {
        id: 'aj-8h-return',
        speaker: 'aj',
        text: 'Welcome back! Since it’s been over 8 hours, I surfaced your skipped Expected salary detail once in case you want to complete it now.',
        helperText: 'You can answer by voice, fill it in the form, or skip again anytime.',
        timestamp: Date.now(),
      },
    ];
    return s;
  }

  // published_janzz
  s.activeScreen = 'janzz_review';
  s.janzzs[0].aboutMe = {
    text: generatedText,
    sourceKeys: ['fullName', 'occupation', 'paidExperience', 'mainSkills', 'desiredWorkPlace', 'workPermit', 'availability'],
    accepted: true,
    acceptedAt: Date.now() - 120000,
  };
  s.janzzs[0].coverPhoto = {
    presetId: 'healthcare_teal',
    label: 'Clinical & Healthcare Banner',
    zoom: 1.05,
    offsetX: 50,
    offsetY: 50,
    skipped: false,
  };
  s.janzzs[0].publishStatus = 'published';
  s.janzzs[0].publishedAt = Date.now() - 30000;
  return s;
}
