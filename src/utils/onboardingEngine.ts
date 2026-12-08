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
  TierNumber,
} from '../types/onboarding';

const STORAGE_KEY = 'janzz_aj_onboarding_v3';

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
    createdAt: Date.now(),
  };
}

export function createInitialSession(market: MarketCode = 'ID'): OnboardingSessionState {
  const defaultLang = market === 'CH' ? 'en' : market === 'ID' ? 'en' : 'en';
  return {
    sessionId: `sess-${Date.now()}`,
    market,
    language: defaultLang,
    mode: 'talk',
    micPermission: 'unknown',
    consentAccepted: true,
    activeScreen: 'lobby',
    activeJourney: 'profile',
    activeTier: 1,
    activeJanzzId: 'janzz-1',
    listeningTargetKey: 'fullName',
    profile: createEmptyProfile(),
    janzzs: [{ ...createEmptyJanzz(1), id: 'janzz-1' }],
    transcript: [],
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
    const parsed = JSON.parse(raw) as OnboardingSessionState & { mode?: string };
    if (!parsed || !parsed.sessionId) return null;
    if (parsed.mode !== 'talk' && parsed.mode !== 'fill_myself') {
      parsed.mode = 'talk';
    }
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

export function isTierComplete(
  journey: JourneyType,
  tier: TierNumber,
  state: OnboardingSessionState,
  janzz?: JanzzRecord
): boolean {
  const fieldsMap = journey === 'profile' ? state.profile.fields : (janzz || getActiveJanzz(state)).fields;
  if (journey === 'profile' && tier === 1) {
    const req: FieldKey[] = ['profileName', 'fullName', 'residence', 'contact'];
    return req.every((k) => {
      const f = fieldsMap[k];
      return f && f.confirmed && f.value.trim().length > 0;
    });
  }
  if (journey === 'janzz' && tier === 1) {
    const targetJanzz = janzz || getActiveJanzz(state);
    const hasOccupation = Boolean(fieldsMap.occupation?.confirmed && fieldsMap.occupation.value.trim());
    const hasLocation = Boolean(fieldsMap.desiredWorkPlace?.confirmed && fieldsMap.desiredWorkPlace.value.trim());
    const hasContract = Boolean(fieldsMap.contractType?.confirmed && fieldsMap.contractType.value.trim());
    const hasExpOrSkills = targetJanzz.firstJobMode
      ? Boolean(fieldsMap.educationQualification?.confirmed || fieldsMap.mainSkills?.confirmed)
      : Boolean(fieldsMap.paidExperience?.confirmed || fieldsMap.mainSkills?.confirmed);
    return hasOccupation && hasLocation && hasContract && hasExpOrSkills;
  }

  // Tier 2 or Tier 3 considered done if at least 2 non-sensitive fields confirmed or tier explicitly finished
  const tierItems = getFieldsForJourneyTier(journey, tier, state.market, janzz).filter(
    (i) => !i.sensitivePrivate
  );
  const confirmedCount = tierItems.filter((i) => fieldsMap[i.key]?.confirmed).length;
  return confirmedCount >= Math.min(3, tierItems.length);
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
  return cleanName ? `${cleanName}-${suffix}` : `janzz-member-${Math.floor(100 + Math.random() * 899)}`;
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

  if (state.profile.decisionPoint1 === 'pending') {
    return {
      headline: `Welcome back, ${name}`,
      subline: 'Your Profile essentials are saved. Ready to add more profile detail or continue to your JANZZ?',
      ctaLabel: 'Answer decision point',
    };
  }
  if (janzz.decisionPoint2 === 'pending') {
    return {
      headline: `Welcome back, ${name}`,
      subline: 'Your JANZZ core search is ready. Add deeper details or jump straight into your job matches?',
      ctaLabel: 'Review decision point',
    };
  }
  if (state.activeJourney === 'profile' && !isTierComplete('profile', 1, state)) {
    return {
      headline: `Good to see you again, ${name}`,
      subline: 'We left off midway through your Profile essentials. Everything you shared is safely saved.',
      ctaLabel: 'Continue Profile Tier 1',
    };
  }
  if (state.activeJourney === 'janzz' && !isTierComplete('janzz', 1, state, janzz)) {
    return {
      headline: `Welcome back, ${name}`,
      subline: `Pick up right where you paused on JANZZ #${janzz.index} core search.`,
      ctaLabel: 'Continue JANZZ Tier 1',
    };
  }
  return {
    headline: `Welcome back, ${name}`,
    subline: 'Your essentials are done — Tier 2 details are open whenever you want to sharpen your matches.',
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

  const confirmedOccupation = fields.occupation?.confirmed ? fields.occupation.value.toLowerCase() : '';
  const confirmedLocation = fields.desiredWorkPlace?.confirmed
    ? fields.desiredWorkPlace.value.toLowerCase()
    : '';
  const confirmedContract = fields.contractType?.confirmed ? fields.contractType.value.toLowerCase() : '';
  const confirmedSkills = fields.mainSkills?.confirmed ? fields.mainSkills.value.toLowerCase() : '';
  const confirmedPermit = fields.workPermit?.confirmed ? fields.workPermit.value.toLowerCase() : '';
  const confirmedExp = fields.paidExperience?.confirmed ? fields.paidExperience.value.toLowerCase() : '';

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
        (confirmedLocation.includes('ho chi minh') && job.location.toLowerCase().includes('ho chi minh')))
    ) {
      score += 10;
      reasons.push(`Location matches ${fields.desiredWorkPlace?.value}`);
    } else if (job.market === state.market) {
      score += 4;
      reasons.push(`In ${MARKET_CONFIG[state.market].name} market`);
    }

    if (confirmedContract && job.contractType.toLowerCase().includes(confirmedContract.split(' ')[0])) {
      score += 4;
      reasons.push(`Contract: ${job.contractType}`);
    }

    if (confirmedPermit && job.workPermitRequired.toLowerCase().includes('switzerland') && confirmedPermit.includes('switzerland')) {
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
  const fieldsMap = journey === 'profile' ? state.profile.fields : (janzz || getActiveJanzz(state)).fields;
  const items = getFieldsForJourneyTier(journey, tier, state.market, janzz).filter(
    (i) => !i.sensitivePrivate
  );
  return items
    .filter((item) => {
      const existing = fieldsMap[item.key];
      if (!existing || !existing.value.trim()) return true;
      if (existing.status === 'parked') {
        // FR-53: returns once after 8+ hours
        return state.simulatedHoursElapsed >= 8 && (existing.deferredCount ?? 0) < 1;
      }
      return !existing.confirmed;
    })
    .map((i) => i.key) as string[];
}
