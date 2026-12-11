export type MarketCode = 'CH' | 'ID' | 'VN';
export type AppLanguage = 'en' | 'id' | 'vi' | 'de' | 'fr' | 'it';
export type InteractionMode = 'talk' | 'fill_myself';
export type JourneyType = 'profile' | 'janzz';
export type TierNumber = 1 | 2 | 3;

export type FieldSource = 'cv' | 'voice' | 'typed' | 'reused' | 'inferred' | 'chip';
export type FieldStatus = 'empty' | 'listening' | 'draft' | 'confirmed' | 'needs_look' | 'parked';

export type FieldKey =
  // Profile Tier 1
  | 'profileName'
  | 'fullName'
  | 'residence'
  | 'contact'
  // Profile Tier 2
  | 'streetState'
  | 'nationalities'
  | 'highestEducation'
  | 'links'
  | 'profilePicture'
  // Profile Tier 3
  | 'achievements'
  | 'memberships'
  | 'hobbies'
  | 'placeOfBirth'
  | 'birthdate'
  | 'maritalStatus'
  | 'religion'
  // JANZZ Tier 1
  | 'title'
  | 'occupation'
  | 'paidExperience'
  | 'contractType'
  | 'mainSkills'
  | 'workPermit'
  | 'desiredWorkPlace'
  | 'availability'
  | 'oralLanguage'
  | 'vehicleMachine'
  // JANZZ Tier 2
  | 'specializations'
  | 'functionsRoles'
  | 'targetIndustries'
  | 'educationQualification'
  | 'fullSkillsLevels'
  | 'writtenLanguage'
  | 'desiredSalary'
  // JANZZ Tier 3
  | 'educationDetails'
  | 'earlierJobs'
  | 'socialTag';

export interface OntologyChipOption {
  id: string;
  label: string;
  category: string;
  children?: { id: string; label: string }[];
}

export interface FieldEntry {
  key: FieldKey;
  value: string;
  items?: string[];
  status: FieldStatus;
  source?: FieldSource;
  confidence?: number;
  confirmed: boolean;
  parkedAt?: number;
  deferredCount?: number;
  failureCount?: number;
  forceTypingReason?: string;
  checkReason?: string;
  flaggedMinorReview?: boolean;
  meta?: {
    availabilityType?: 'asap' | 'specific_date' | '';
    specificDate?: string;
    note?: string;
    attachments?: string[];
    socialTagOptions?: string[];
    derivedEducationLevel?: string;
  };
}

export type TierProgress = Record<TierNumber, 'pending' | 'active' | 'done'>;

export interface ProfileState {
  fields: Partial<Record<FieldKey, FieldEntry>>;
  tierStatus: TierProgress;
  decisionPoint1: 'unreached' | 'pending' | 'detail' | 'continue' | 'later';
  extrasGate: 'unreached' | 'pending' | 'accepted' | 'later';
  journeyConfirmed?: boolean;
  confirmedAt?: number;
}

export interface AboutMeDraft {
  text: string;
  sourceKeys: FieldKey[];
  accepted: boolean;
  acceptedAt?: number;
  lastInstruction?: string;
}

export interface CoverPhotoConfig {
  dataUrl?: string;
  presetId?: string;
  label?: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  skipped: boolean;
}

export interface JanzzRecord {
  id: string;
  index: number;
  assignedProfileName: string;
  fields: Partial<Record<FieldKey, FieldEntry>>;
  tierStatus: TierProgress;
  decisionPoint2: 'unreached' | 'pending' | 'detail' | 'matches' | 'later';
  decisionPoint3: 'unreached' | 'pending' | 'yes' | 'later';
  extrasGate: 'unreached' | 'pending' | 'accepted' | 'later';
  firstJobMode: boolean;
  vehicleMode: boolean;
  reusedFromJanzzId?: string;
  aboutMe?: AboutMeDraft | null;
  coverPhoto?: CoverPhotoConfig | null;
  journeyConfirmed?: boolean;
  confirmedAt?: number;
  publishStatus: 'draft' | 'published';
  publishedAt?: number;
  finishSkipped?: boolean;
  createdAt: number;
}

export interface ChatCaptionTurn {
  id: string;
  speaker: 'aj' | 'user';
  text: string;
  helperText?: string;
  timestamp: number;
  capturedFields?: { key: FieldKey; label: string; value: string; status: FieldStatus }[];
}

export type ActiveScreen =
  | 'workspace'
  | 'chapter_profile'
  | 'chapter_janzz_key'
  | 'chapter_janzz_contract'
  | 'add_janzz'
  | 'cv_import'
  | 'janzz_finish'
  | 'janzz_review'
  | 'matches'
  | 'dashboard'
  | 'paused';

export interface FieldRegistryItem {
  key: FieldKey;
  journey: JourneyType;
  label: string;
  purposePrompt: string;
  defaultTier: TierNumber;
  typedOnly?: boolean;
  sensitivePrivate?: boolean;
  requiredInT1?: boolean;
  hasOntologyChips?: boolean;
  hasFileAttach?: boolean;
  groupOrder: number;
}

export interface AjTurnResponse {
  ajMessage: string;
  helperText?: string;
  extractedFields: Array<{
    key: FieldKey;
    value: string;
    items?: string[];
    confidence: number;
    needsConfirmation: boolean;
    needsOntologyDisambiguation?: boolean;
    ontologyCandidates?: OntologyChipOption[];
    isIdentifierAttemptedByVoice?: boolean;
    indicatesFirstJob?: boolean;
    impliesVehicle?: boolean;
    impliesMinor?: boolean;
    twoDirectionsDetected?: { roleA: string; roleB: string };
  }>;
  confirmationsDetected?: FieldKey[];
  nextTargetKeys: FieldKey[];
  suggestedReplies: string[];
}

export interface VoiceTurnResponse {
  transcript: string;
  detectedLanguage?: AppLanguage;
  turn: AjTurnResponse | null;
}

export interface CvExtractionResponse {
  summary: string;
  candidateName?: string;
  extracted: Array<{
    key: FieldKey;
    value: string;
    items?: string[];
    confidence: number;
    needsCheck?: boolean;
    checkReason?: string;
  }>;
  detectedDirections?: string[];
  firstJobInferred?: boolean;
  vehicleInferred?: boolean;
}

export interface AboutMeGenerationResponse {
  aboutMe: string;
  usedFieldKeys: FieldKey[];
}

export interface JobMatchItem {
  id: string;
  title: string;
  employer: string;
  location: string;
  market: MarketCode;
  contractType: string;
  salaryRange: string;
  matchScore: number;
  reasons: string[];
  workPermitRequired: string;
  postedAgo: string;
}

export type PrototypeScenarioId =
  | 'fresh_entry'
  | 'mic_explainer'
  | 'mic_denied'
  | 'mid_conversation'
  | 'pending_dp'
  | 'tier_complete'
  | 'add_janzz_reuse'
  | 'about_me_edit'
  | 'pending_finishing'
  | 'draft_janzz'
  | 'published_janzz'
  | 'cv_import_tool'
  | 'simulate_8h_return';

export interface OnboardingSessionState {
  sessionId: string;
  market: MarketCode;
  language: AppLanguage;
  mode: InteractionMode;
  inputPanelMode: 'voice' | 'type';
  micPermission: 'unknown' | 'granted' | 'denied' | 'unavailable';
  showMicExplainer: boolean;
  consentAccepted: boolean;
  cvStatus: 'idle' | 'parsing' | 'imported';
  cvUploadedName?: string;
  cvSummary?: string;
  languageAutoNotice?: {
    from: AppLanguage;
    to: AppLanguage;
  } | null;
  activeScreen: ActiveScreen;
  activeJourney: JourneyType;
  activeTier: TierNumber;
  activeJanzzId: string;
  listeningTargetKey: FieldKey | null;
  profile: ProfileState;
  janzzs: JanzzRecord[];
  transcript: ChatCaptionTurn[];
  lastSavedAt: number;
  simulatedHoursElapsed: number;
  ontologyPrompt: {
    fieldKey: FieldKey;
    rawValue: string;
    level: 1 | 2;
    candidates: OntologyChipOption[];
    selectedParent?: OntologyChipOption;
  } | null;
  splitProposal: {
    roleA: string;
    roleB: string;
  } | null;
  socialTagProposal: {
    tag: string;
    reason: string;
  } | null;
  analyticsLog: Array<{ event: string; detail: string; ts: number }>;
}
