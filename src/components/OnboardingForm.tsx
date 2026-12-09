import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  FolderPlus,
  Lock,
  Plus,
  X,
} from 'lucide-react';
import {
  AUTHORIZATION_PRESETS,
  CONTRACT_TYPE_OPTIONS,
  MARKET_CONFIG,
} from '../data/fieldRegistry';
import {
  FieldEntry,
  FieldKey,
  FieldRegistryItem,
  JourneyType,
  MarketCode,
  OnboardingSessionState,
} from '../types/onboarding';
import {
  generateJanzzTitle,
  getActiveJanzz,
  getFieldsForJourneyTier,
  getImportedReviewCounts,
  isTierComplete,
} from '../utils/onboardingEngine';
import { DecisionPointCard } from './MatchesAndDashboard';

interface OnboardingFormProps {
  state: OnboardingSessionState;
  actionToast: string | null;
  justUpdatedKeys: FieldKey[];
  focusedFieldKey: FieldKey | null;
  isMobileSheetMode?: boolean;
  onClearFocusedField: () => void;
  onOpenMobileSheet?: (journey: JourneyType, key: FieldKey) => void;
  onSwitchJourney: (journey: JourneyType) => void;
  onSaveField: (
    journey: JourneyType,
    key: FieldKey,
    value: string,
    items?: string[],
    meta?: FieldEntry['meta']
  ) => void;
  onConfirmDraft: (journey: JourneyType, key: FieldKey) => void;
  onRequestRemoveValue: (journey: JourneyType, key: FieldKey, itemText?: string) => void;
  onAttachMockFile: (journey: JourneyType, key: FieldKey, label: string) => void;
  onChooseSensitivePreferNot: (journey: JourneyType, key: FieldKey) => void;
  onAnswerDp1: (choice: 'detail' | 'continue' | 'later') => void;
  onAnswerDp2: (choice: 'detail' | 'matches' | 'later') => void;
  onOpenFinishStep: () => void;
  onReuseFromFirstJanzz: () => void;
  onDismissReusePrompt: () => void;
}

const SENSITIVE_CHOICES: Record<string, string[]> = {
  maritalStatus: ['Single', 'Married / Partnered', 'Divorced / Separated', 'Widowed', 'Prefer not to say'],
  religion: ['Christian', 'Muslim', 'Buddhist', 'Hindu', 'No affiliation', 'Prefer not to say'],
  socialTag: ['First job', 'Aged 50+', 'Special', 'Underage youth', 'Prefer not to say'],
};

const MULTI_CHIP_KEYS = new Set<FieldKey>([
  'mainSkills',
  'oralLanguage',
  'writtenLanguage',
  'targetIndustries',
  'specializations',
]);

interface FormFieldRowProps {
  registry: FieldRegistryItem;
  entry?: FieldEntry;
  market: MarketCode;
  residenceSuggestion?: string;
  isHighlighted: boolean;
  isFocusedTarget: boolean;
  isMobileSheetMode?: boolean;
  onOpenMobileSheet?: () => void;
  onSave: (value: string, items?: string[], meta?: FieldEntry['meta']) => void;
  onConfirmDraft: () => void;
  onRequestRemove: (itemText?: string) => void;
  onAttachFile: (label: string) => void;
  onChoosePreferNot: () => void;
}

const FormFieldRow: React.FC<FormFieldRowProps> = ({
  registry,
  entry,
  market,
  residenceSuggestion,
  isHighlighted,
  isFocusedTarget,
  isMobileSheetMode,
  onOpenMobileSheet,
  onSave,
  onConfirmDraft,
  onRequestRemove,
  onAttachFile,
  onChoosePreferNot,
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [draftText, setDraftText] = useState(entry?.value || '');
  const [chipDraft, setChipDraft] = useState('');
  const [availNote, setAvailNote] = useState(entry?.meta?.note || '');
  const [availDate, setAvailDate] = useState(entry?.meta?.specificDate || '');

  useEffect(() => {
    setDraftText(entry?.value || '');
    setAvailNote(entry?.meta?.note || '');
    setAvailDate(entry?.meta?.specificDate || '');
  }, [entry?.value, entry?.meta?.note, entry?.meta?.specificDate]);

  useEffect(() => {
    if (isFocusedTarget) {
      rowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 180);
      return () => window.clearTimeout(t);
    }
  }, [isFocusedTarget]);

  const hasValue = Boolean(entry?.value?.trim()) || Boolean(entry?.items && entry.items.length > 0);
  const isUnconfirmedDraft = hasValue && !entry?.confirmed;
  const isCheckThis = entry?.status === 'needs_look' && !entry?.confirmed;

  const isMultiChip = MULTI_CHIP_KEYS.has(registry.key);
  const isWorkPermit = registry.key === 'workPermit';
  const isContract = registry.key === 'contractType';
  const isAvailability = registry.key === 'availability';
  const isSensitive = Boolean(registry.sensitivePrivate);

  const currentItems =
    entry?.items && entry.items.length > 0
      ? entry.items
      : entry?.value
        ? entry.value.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

  const availType: 'asap' | 'specific_date' | '' =
    entry?.meta?.availabilityType ||
    (entry?.value === 'As soon as possible'
      ? 'asap'
      : entry?.value?.startsWith('From ')
        ? 'specific_date'
        : '');

  const handleAddChip = (val: string) => {
    const clean = val.trim();
    if (!clean) return;
    if (!currentItems.includes(clean)) {
      const updated = [...currentItems, clean];
      onSave(updated.join(', '), updated, entry?.meta);
    }
    setChipDraft('');
  };

  const commitTextIfChanged = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    if (trimmed !== (entry?.value || '').trim()) {
      onSave(trimmed, undefined, entry?.meta);
    }
  };

  if (isMobileSheetMode && onOpenMobileSheet) {
    return (
      <div
        ref={rowRef}
        className={`py-3.5 first:pt-1 last:pb-1 transition-colors ${
          isFocusedTarget
            ? 'rounded-xl bg-[#EFFAFD] px-3 ring-2 ring-[#36A8B8]'
            : isCheckThis
              ? 'rounded-xl bg-amber-50/50 px-3'
              : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onOpenMobileSheet}
            className="min-w-0 flex-1 cursor-pointer text-left"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-slate-900">
                {registry.label}
                {registry.requiredInT1 && (
                  <span className="ml-0.5 text-rose-600" aria-label="required">
                    *
                  </span>
                )}
              </span>
              {entry?.confirmed ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Confirmed</span>
                </span>
              ) : isCheckThis ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  <span>Check this</span>
                </span>
              ) : hasValue ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#177F9B]">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Draft</span>
                </span>
              ) : null}
              {entry?.source === 'cv' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0C587C]">
                  · From CV
                </span>
              )}
            </div>
            <p className={`mt-1 truncate text-sm ${hasValue ? 'font-medium text-slate-800' : 'text-slate-400'}`}>
              {entry?.value || 'Tap to fill in bottom sheet'}
            </p>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {isUnconfirmedDraft && (
              <button
                type="button"
                onClick={onConfirmDraft}
                className="flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-[#177F9B] px-2.5 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Confirm</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMobileSheet}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              aria-label={`Edit ${registry.label}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rowRef}
      className={`py-4 first:pt-1 last:pb-1 transition-colors ${
        isFocusedTarget
          ? 'rounded-xl bg-[#EFFAFD] px-3 ring-2 ring-[#36A8B8]'
          : isHighlighted
            ? 'rounded-xl bg-[#EFFAFD]/70 px-3'
            : isCheckThis
              ? 'rounded-xl bg-amber-50/50 px-3'
              : ''
      }`}
    >
      {/* Label + Status line */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={`field-${registry.key}`}
            className="font-display text-sm font-bold text-slate-900"
          >
            {registry.label}
            {registry.requiredInT1 && (
              <span className="ml-0.5 text-rose-600" aria-label="required">
                *
              </span>
            )}
          </label>

          {/* Status & Source Metadata (Icon + text, no pills) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {entry?.confirmed ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Confirmed</span>
              </span>
            ) : isCheckThis ? (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                <span>Check this</span>
              </span>
            ) : hasValue ? (
              <span className="inline-flex items-center gap-1 font-medium text-[#177F9B]">
                <FileText className="h-3.5 w-3.5" />
                <span>Draft</span>
              </span>
            ) : null}

            {entry?.source === 'cv' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0C587C]">
                  <FileText className="h-3 w-3" />
                  <span>From CV</span>
                </span>
              </>
            )}

            {isHighlighted && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#177F9B]">Synced</span>
              </>
            )}
          </div>
        </div>

        {/* Confirm or Clear actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isUnconfirmedDraft && (
            <button
              type="button"
              onClick={() => {
                const trimmed = draftText.trim();
                if (!isMultiChip && !isWorkPermit && !isContract && !isAvailability && trimmed && trimmed !== (entry?.value || '').trim()) {
                  onSave(trimmed, undefined, entry?.meta);
                } else {
                  onConfirmDraft();
                }
              }}
              className="flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg bg-[#177F9B] px-3 text-xs font-semibold text-white hover:bg-[#116880]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Confirm</span>
            </button>
          )}
          {hasValue && (
            <button
              type="button"
              onClick={() => onRequestRemove()}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label={`Clear ${registry.label}`}
              title={`Remove ${registry.label}`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <p className="mt-0.5 text-xs text-slate-500">{registry.purposePrompt}</p>

      {(entry?.checkReason || entry?.forceTypingReason) && (
        <p className="mt-1 text-xs font-medium text-amber-800">
          {entry.checkReason || entry.forceTypingReason}
        </p>
      )}

      {entry?.flaggedMinorReview && (
        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Flagged for review: stated age appears under 18. Underage onboarding policy applies before publishing.
        </div>
      )}

      {/* INLINE FORM CONTROLS */}
      <div className="mt-2.5">
        {isContract ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CONTRACT_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onSave(opt, undefined, entry?.meta)}
                className={`min-h-[42px] cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  entry?.value === opt
                    ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : isAvailability ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  onSave('As soon as possible', undefined, {
                    ...entry?.meta,
                    availabilityType: 'asap',
                    note: availNote.slice(0, 70),
                  })
                }
                className={`flex min-h-[42px] cursor-pointer items-center justify-between rounded-lg border px-3 text-xs font-semibold ${
                  availType === 'asap'
                    ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>As soon as possible</span>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextDate = availDate || new Date().toISOString().slice(0, 10);
                  setAvailDate(nextDate);
                  onSave(`From ${nextDate}`, undefined, {
                    ...entry?.meta,
                    availabilityType: 'specific_date',
                    specificDate: nextDate,
                    note: availNote.slice(0, 70),
                  });
                }}
                className={`flex min-h-[42px] cursor-pointer items-center justify-between rounded-lg border px-3 text-xs font-semibold ${
                  availType === 'specific_date'
                    ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Specific date</span>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </button>
            </div>

            {availType === 'specific_date' && (
              <input
                type="date"
                value={availDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setAvailDate(val);
                  if (val) {
                    onSave(`From ${val}`, undefined, {
                      ...entry?.meta,
                      availabilityType: 'specific_date',
                      specificDate: val,
                      note: availNote.slice(0, 70),
                    });
                  }
                }}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#177F9B] focus:outline-none"
              />
            )}

            <div>
              <textarea
                rows={2}
                maxLength={70}
                value={availNote}
                onChange={(e) => setAvailNote(e.target.value)}
                onBlur={() => {
                  if (availNote.trim() !== (entry?.meta?.note || '').trim()) {
                    onSave(
                      entry?.value || (availType === 'specific_date' && availDate ? `From ${availDate}` : 'As soon as possible'),
                      undefined,
                      {
                        ...entry?.meta,
                        availabilityType: availType || 'asap',
                        specificDate: availDate,
                        note: availNote.slice(0, 70),
                      }
                    );
                  }
                }}
                placeholder="Additional note (e.g. open to relocating)..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
              />
              <div className="mt-0.5 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                {availNote.length}/70 characters
              </div>
            </div>
          </div>
        ) : isWorkPermit ? (
          <div className="space-y-2.5">
            {currentItems.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {currentItems.map((it) => (
                  <div
                    key={it}
                    className="janzz-chip-gradient flex items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <span className="truncate">{it}</span>
                    <button
                      type="button"
                      onClick={() => onRequestRemove(it)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-white/20"
                      aria-label={`Remove ${it}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <select
              id={`field-${registry.key}`}
              value=""
              onChange={(e) => {
                if (e.target.value) handleAddChip(e.target.value);
              }}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#177F9B] focus:outline-none"
            >
              <option value="">Select authorization...</option>
              {AUTHORIZATION_PRESETS[market].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        ) : isMultiChip ? (
          <div className="space-y-2.5">
            {currentItems.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {currentItems.map((it) => (
                  <span
                    key={it}
                    className="janzz-chip-gradient inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <span>{it}</span>
                    <button
                      type="button"
                      onClick={() => onRequestRemove(it)}
                      className="cursor-pointer rounded hover:bg-white/20"
                      aria-label={`Remove ${it}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id={`field-${registry.key}`}
                type="text"
                value={chipDraft}
                onChange={(e) => setChipDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && chipDraft.trim()) {
                    e.preventDefault();
                    handleAddChip(chipDraft);
                  }
                }}
                placeholder={`Add ${registry.label.toLowerCase()}...`}
                className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddChip(chipDraft)}
                disabled={!chipDraft.trim()}
                className="flex min-h-[42px] cursor-pointer items-center gap-1 rounded-lg border border-[#177F9B] bg-white px-3 text-xs font-semibold text-[#177F9B] hover:bg-[#EFFAFD] disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
            </div>
          </div>
        ) : isSensitive && SENSITIVE_CHOICES[registry.key] ? (
          <div className="flex flex-wrap gap-2">
            {SENSITIVE_CHOICES[registry.key].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() =>
                  opt === 'Prefer not to say'
                    ? onChoosePreferNot()
                    : onSave(opt, undefined, entry?.meta)
                }
                className={`min-h-[38px] cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  entry?.value === opt
                    ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id={`field-${registry.key}`}
                type={registry.key === 'birthdate' ? 'date' : registry.key === 'links' ? 'url' : 'text'}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onBlur={commitTextIfChanged}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitTextIfChanged();
                  }
                }}
                placeholder={
                  registry.key === 'contact'
                    ? 'e.g. +62 812 8890 4412 or name@email.com'
                    : registry.key === 'fullName'
                      ? 'e.g. Budi Santoso'
                      : registry.key === 'links'
                        ? 'https://linkedin.com/in/...'
                        : `Enter ${registry.label.toLowerCase()}...`
                }
                className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
              />
              {draftText.trim() && draftText.trim() !== (entry?.value || '').trim() && (
                <button
                  type="button"
                  onClick={commitTextIfChanged}
                  className="min-h-[42px] shrink-0 cursor-pointer rounded-lg bg-[#177F9B] px-3.5 text-xs font-semibold text-white hover:bg-[#116880]"
                >
                  Save
                </button>
              )}
            </div>

            {registry.key === 'desiredWorkPlace' && !hasValue && residenceSuggestion && (
              <button
                type="button"
                onClick={() => onSave(residenceSuggestion, undefined, entry?.meta)}
                className="min-h-[36px] cursor-pointer rounded-lg border border-[#36A8B8] bg-[#EFFAFD] px-3 text-xs font-semibold text-[#0C587C] hover:bg-[#36A8B8]/15"
              >
                Use my residence: {residenceSuggestion}
              </button>
            )}
          </div>
        )}

        {/* File attach buttons & attachment list */}
        {registry.hasFileAttach && (
          <div className="mt-2.5 space-y-2">
            {entry?.meta?.attachments && entry.meta.attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                {entry.meta.attachments.map((att) => (
                  <span
                    key={att}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#177F9B]" />
                    <span>{att}</span>
                  </span>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onAttachFile(`${registry.key}-certificate.pdf`)}
                className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#36A8B8] bg-white px-3 text-xs font-semibold text-[#177F9B] hover:bg-[#F2FAFC]"
              >
                <Plus className="h-4 w-4" />
                <span>Attach file</span>
              </button>
              <button
                type="button"
                onClick={() => onAttachFile(`${registry.key}-media-doc.jpg`)}
                className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#36A8B8] bg-white px-3 text-xs font-semibold text-[#177F9B] hover:bg-[#F2FAFC]"
              >
                <FolderPlus className="h-4 w-4" />
                <span>Add from media section</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const OnboardingForm: React.FC<OnboardingFormProps> = ({
  state,
  actionToast,
  justUpdatedKeys,
  focusedFieldKey,
  isMobileSheetMode,
  onClearFocusedField,
  onOpenMobileSheet,
  onSwitchJourney,
  onSaveField,
  onConfirmDraft,
  onRequestRemoveValue,
  onAttachMockFile,
  onChooseSensitivePreferNot,
  onAnswerDp1,
  onAnswerDp2,
  onOpenFinishStep,
  onReuseFromFirstJanzz,
  onDismissReusePrompt,
}) => {
  const activeJanzz = getActiveJanzz(state);
  const reviewCounts = getImportedReviewCounts(state, activeJanzz);

  const [moreExpanded, setMoreExpanded] = useState(state.activeTier >= 2);
  const [backgroundExpanded, setBackgroundExpanded] = useState(state.activeTier === 3);
  const [reuseBannerDismissed, setReuseBannerDismissed] = useState(false);

  const essentialFields = getFieldsForJourneyTier(
    state.activeJourney,
    1,
    state.market,
    activeJanzz
  );
  const moreFields = getFieldsForJourneyTier(
    state.activeJourney,
    2,
    state.market,
    activeJanzz
  );
  const backgroundFields = getFieldsForJourneyTier(
    state.activeJourney,
    3,
    state.market,
    activeJanzz
  );
  const regularBackgroundFields = backgroundFields.filter((f) => !f.sensitivePrivate);
  const privateFields = backgroundFields.filter((f) => f.sensitivePrivate);

  const fieldsStore: Partial<Record<FieldKey, FieldEntry>> =
    state.activeJourney === 'profile' ? state.profile.fields : activeJanzz.fields;

  // Expand section automatically when activeTier changes or focusedFieldKey belongs to a deeper section
  useEffect(() => {
    if (state.activeTier === 2) setMoreExpanded(true);
    if (state.activeTier === 3) {
      setMoreExpanded(true);
      setBackgroundExpanded(true);
    }
  }, [state.activeTier]);

  useEffect(() => {
    if (!focusedFieldKey) return;
    if (moreFields.some((f) => f.key === focusedFieldKey)) {
      setMoreExpanded(true);
    }
    if (backgroundFields.some((f) => f.key === focusedFieldKey)) {
      setBackgroundExpanded(true);
    }
    const timer = window.setTimeout(() => {
      onClearFocusedField();
    }, 2400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedFieldKey]);

  const profileEssentialsReady = isTierComplete('profile', 1, state);
  const janzzEssentialsReady = isTierComplete('janzz', 1, state, activeJanzz);
  const moreDetailsReady = isTierComplete(state.activeJourney, 2, state, activeJanzz);

  const showReuseQuestion =
    state.activeJourney === 'janzz' &&
    activeJanzz.index >= 2 &&
    !activeJanzz.reusedFromJanzzId &&
    !reuseBannerDismissed;

  const residenceVal = state.profile.fields.residence?.value;

  const renderFieldList = (items: FieldRegistryItem[]) => (
    <div className="divide-y divide-slate-200/80">
      {items.map((reg) => (
        <FormFieldRow
          key={reg.key}
          registry={reg}
          entry={fieldsStore[reg.key]}
          market={state.market}
          residenceSuggestion={residenceVal}
          isHighlighted={justUpdatedKeys.includes(reg.key)}
          isFocusedTarget={focusedFieldKey === reg.key}
          isMobileSheetMode={isMobileSheetMode}
          onOpenMobileSheet={
            onOpenMobileSheet ? () => onOpenMobileSheet(state.activeJourney, reg.key) : undefined
          }
          onSave={(val, list, meta) =>
            onSaveField(state.activeJourney, reg.key, val, list, meta)
          }
          onConfirmDraft={() => onConfirmDraft(state.activeJourney, reg.key)}
          onRequestRemove={(itemText) =>
            onRequestRemoveValue(state.activeJourney, reg.key, itemText)
          }
          onAttachFile={(label) =>
            onAttachMockFile(state.activeJourney, reg.key, label)
          }
          onChoosePreferNot={() =>
            onChooseSensitivePreferNot(state.activeJourney, reg.key)
          }
        />
      ))}
    </div>
  );

  return (
    <div className="flex-1 space-y-5 p-4 sm:p-6 lg:p-8">
      {actionToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#36A8B8]/40 bg-[#EFFAFD] px-4 py-2.5 text-xs font-semibold text-[#0C587C]"
        >
          <Check className="h-4 w-4 shrink-0 text-[#177F9B]" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Unconfirmed CV Review Notice */}
      {reviewCounts.unconfirmedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                {reviewCounts.unconfirmedCount} imported item(s) awaiting confirmation
                {reviewCounts.checkThisCount > 0 ? ` (${reviewCounts.checkThisCount} marked Check this)` : ''}
              </p>
              <p className="mt-0.5 text-amber-900/90">
                Edit any field directly below or click Confirm to include it in your Profile and matches.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Journey Switcher ONLY (Profile vs JANZZ — zero Tier 1/2/3 tabs) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onSwitchJourney('profile')}
            className={`min-h-[38px] cursor-pointer rounded-md px-3.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              state.activeJourney === 'profile'
                ? 'bg-white text-[#0C587C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Profile Form {profileEssentialsReady ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => onSwitchJourney('janzz')}
            className={`min-h-[38px] cursor-pointer rounded-md px-3.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              state.activeJourney === 'janzz'
                ? 'bg-white text-[#0C587C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. JANZZ #{activeJanzz.index} Form {janzzEssentialsReady ? '✓' : ''}
          </button>
        </div>

        <span className="text-xs text-slate-500">
          {state.activeJourney === 'profile'
            ? 'Reusable across all your JANZZs'
            : generateJanzzTitle(activeJanzz)}
        </span>
      </div>

      {/* JANZZ #2 Reuse Question */}
      {showReuseQuestion && (
        <div className="rounded-2xl border border-[#177F9B]/35 bg-white p-5">
          <p className="text-xs font-semibold text-[#177F9B]">
            Fast start for JANZZ #{activeJanzz.index}
          </p>
          <h3 className="mt-1 font-display text-base font-bold text-slate-900">
            Reuse your work permit, oral languages, and education from JANZZ #1?
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            So AJ only asks what’s different for this job search.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onReuseFromFirstJanzz}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Yes, reuse shared fields</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReuseBannerDismissed(true);
                onDismissReusePrompt();
              }}
              className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Ask fresh
            </button>
          </div>
        </div>
      )}

      {/* CORE ESSENTIALS FORM SECTION */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              {state.activeJourney === 'profile'
                ? 'Profile Essentials'
                : 'Search Essentials'}
            </h2>
            <p className="text-xs text-slate-500">
              {state.activeJourney === 'profile'
                ? 'Core details so employers recognize and reach you.'
                : `Core search criteria for ${MARKET_CONFIG[state.market].name}.`}
              {activeJanzz.firstJobMode && state.activeJourney === 'janzz'
                ? ' · First-job mode active'
                : ''}
              {activeJanzz.vehicleMode && state.activeJourney === 'janzz'
                ? ' · Vehicle licenses included'
                : ''}
            </p>
          </div>
          {((state.activeJourney === 'profile' && profileEssentialsReady) ||
            (state.activeJourney === 'janzz' && janzzEssentialsReady)) && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>Essentials ready</span>
            </span>
          )}
        </div>

        {renderFieldList(essentialFields)}
      </section>

      {/* Decision Point 1 */}
      {state.activeJourney === 'profile' &&
        profileEssentialsReady &&
        state.profile.decisionPoint1 !== 'continue' && (
          <DecisionPointCard
            title="Profile essentials are ready — add more detail, or continue to your JANZZ?"
            description="Your core Profile is saved. You can add optional Profile details below or move straight to your JANZZ job search."
            effortText="~2 min optional"
            primaryLabel="Continue to your JANZZ"
            secondaryLabel="Add more Profile details"
            onPrimary={() => onAnswerDp1('continue')}
            onSecondary={() => {
              setMoreExpanded(true);
              onAnswerDp1('detail');
            }}
            onLater={() => onAnswerDp1('later')}
          />
        )}

      {/* Decision Point 2 */}
      {state.activeJourney === 'janzz' && janzzEssentialsReady && (
        <DecisionPointCard
          title="Core search is complete — add more detail, or see your job matches?"
          description="You have enough confirmed details for matching. Adding extra job details below sharpens ranking, or you can head to Finish & About me."
          effortText="~3 min optional"
          primaryLabel="See your job matches"
          secondaryLabel="Add more job details"
          onPrimary={() => onAnswerDp2('matches')}
          onSecondary={() => {
            setMoreExpanded(true);
            onAnswerDp2('detail');
          }}
          onLater={() => onAnswerDp2('later')}
        />
      )}

      {/* ADDITIONAL DETAILS SECTION (Collapsible inside the form, zero Tier labels) */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setMoreExpanded((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50/70 sm:px-6"
        >
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                {state.activeJourney === 'profile'
                  ? 'Additional Profile details'
                  : 'Additional job details'}
              </h2>
              {moreDetailsReady && (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <p className="text-xs text-slate-500">
              {state.activeJourney === 'profile'
                ? 'Optional address, nationality, education level, links, and photo'
                : 'Optional specializations, industries, languages, and expected salary'}
            </p>
          </div>
          {moreExpanded ? (
            <ChevronUp className="h-5 w-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-400 shrink-0" />
          )}
        </button>

        {moreExpanded && (
          <div className="border-t border-slate-100 px-5 pb-5 sm:px-6 sm:pb-6">
            {renderFieldList(moreFields)}
          </div>
        )}
      </section>

      {/* BACKGROUND & PRIVATE SECTION (Collapsible inside the form, zero Tier labels) */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setBackgroundExpanded((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50/70 sm:px-6"
        >
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Background & optional personal details
            </h2>
            <p className="text-xs text-slate-500">
              Optional history, achievements, and private preferences
            </p>
          </div>
          {backgroundExpanded ? (
            <ChevronUp className="h-5 w-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-400 shrink-0" />
          )}
        </button>

        {backgroundExpanded && (
          <div className="border-t border-slate-100 px-5 pb-5 sm:px-6 sm:pb-6">
            {renderFieldList(regularBackgroundFields)}

            {privateFields.length > 0 && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 text-slate-600" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Optional · private
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      AJ never asks these by voice. “Prefer not to say” is always an equal choice.
                    </p>
                  </div>
                </div>
                <div className="mt-2">{renderFieldList(privateFields)}</div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Primary Form Footer Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          <span>Synced live with AJ conversation</span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {state.activeJourney === 'janzz' && janzzEssentialsReady && (
            <button
              type="button"
              onClick={onOpenFinishStep}
              className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#177F9B] bg-white px-4 text-xs font-semibold text-[#0C587C] hover:bg-[#EFFAFD]"
            >
              <span>Finish & About me</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (state.activeJourney === 'profile') {
                onAnswerDp1('continue');
              } else {
                onOpenFinishStep();
              }
            }}
            className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#36A8B8] px-6 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2B93A3]"
          >
            <span>
              {state.activeJourney === 'profile'
                ? 'Continue to JANZZ'
                : 'Continue to Finish & About me'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
