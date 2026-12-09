import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  FileText,
  FolderPlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AUTHORIZATION_PRESETS,
  CONTRACT_TYPE_OPTIONS,
  FIELD_REGISTRY,
} from '../data/fieldRegistry';
import {
  FieldEntry,
  FieldKey,
  JourneyType,
  MarketCode,
} from '../types/onboarding';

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

interface MobileFieldSheetProps {
  journey: JourneyType;
  fieldKey: FieldKey;
  entry?: FieldEntry;
  market: MarketCode;
  residenceValue?: string;
  onSave: (
    journey: JourneyType,
    key: FieldKey,
    value: string,
    items?: string[],
    meta?: FieldEntry['meta']
  ) => void;
  onConfirmDraft: (journey: JourneyType, key: FieldKey) => void;
  onRequestRemove: (journey: JourneyType, key: FieldKey, itemText?: string) => void;
  onAttachFile: (journey: JourneyType, key: FieldKey, label: string) => void;
  onChoosePreferNot: (journey: JourneyType, key: FieldKey) => void;
  onClose: () => void;
}

export const MobileFieldSheet: React.FC<MobileFieldSheetProps> = ({
  journey,
  fieldKey,
  entry,
  market,
  residenceValue,
  onSave,
  onConfirmDraft,
  onRequestRemove,
  onAttachFile,
  onChoosePreferNot,
  onClose,
}) => {
  const reg = FIELD_REGISTRY.find((r) => r.key === fieldKey);
  const inputRef = useRef<HTMLInputElement>(null);

  const [textVal, setTextVal] = useState(entry?.value || '');
  const [chipDraft, setChipDraft] = useState('');
  const [items, setItems] = useState<string[]>(
    entry?.items && entry.items.length > 0
      ? entry.items
      : entry?.value
        ? entry.value.split(',').map((s) => s.trim()).filter(Boolean)
        : []
  );
  const [availType, setAvailType] = useState<'asap' | 'specific_date' | ''>(
    entry?.meta?.availabilityType ||
      (entry?.value === 'As soon as possible'
        ? 'asap'
        : entry?.value?.startsWith('From ')
          ? 'specific_date'
          : '')
  );
  const [availDate, setAvailDate] = useState(entry?.meta?.specificDate || '');
  const [availNote, setAvailNote] = useState(entry?.meta?.note || '');
  const [selectedContract, setSelectedContract] = useState(entry?.value || '');

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => window.clearTimeout(t);
  }, [fieldKey]);

  if (!reg) return null;

  const isMultiChip = MULTI_CHIP_KEYS.has(reg.key);
  const isWorkPermit = reg.key === 'workPermit';
  const isContract = reg.key === 'contractType';
  const isAvailability = reg.key === 'availability';
  const isSensitive = Boolean(reg.sensitivePrivate);
  const hasValue = Boolean(entry?.value?.trim()) || Boolean(entry?.items && entry.items.length > 0);
  const isCheckThis = entry?.status === 'needs_look' && !entry?.confirmed;

  const handleAddChip = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (!items.includes(clean)) {
      setItems((prev) => [...prev, clean]);
    }
    setChipDraft('');
  };

  const handleRemoveChip = (chip: string) => {
    setItems((prev) => prev.filter((x) => x !== chip));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isContract) {
      if (selectedContract) {
        onSave(journey, fieldKey, selectedContract, undefined, entry?.meta);
      }
      onClose();
      return;
    }

    if (isAvailability) {
      const resolvedVal =
        availType === 'specific_date' && availDate
          ? `From ${availDate}`
          : availType === 'asap'
            ? 'As soon as possible'
            : textVal.trim() || 'As soon as possible';
      onSave(journey, fieldKey, resolvedVal, undefined, {
        ...entry?.meta,
        availabilityType: availType || 'asap',
        specificDate: availDate,
        note: availNote.slice(0, 70),
      });
      onClose();
      return;
    }

    if (isMultiChip || isWorkPermit) {
      const finalItems = chipDraft.trim() && !items.includes(chipDraft.trim())
        ? [...items, chipDraft.trim()]
        : items;
      if (finalItems.length > 0) {
        onSave(journey, fieldKey, finalItems.join(', '), finalItems, entry?.meta);
      }
      onClose();
      return;
    }

    const trimmed = textVal.trim();
    if (trimmed) {
      onSave(journey, fieldKey, trimmed, undefined, entry?.meta);
    } else if (hasValue && !entry?.confirmed) {
      onConfirmDraft(journey, fieldKey);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl">
        {/* Bottom-sheet grab handle */}
        <div className="flex justify-center pt-3 pb-1">
          <span className="h-1.5 w-10 rounded-full bg-slate-300" aria-hidden="true" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="mobile-sheet-title" className="font-display text-base font-bold text-slate-900">
                {reg.label}
                {reg.requiredInT1 && <span className="ml-0.5 text-rose-600">*</span>}
              </h2>
              {entry?.confirmed ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Confirmed</span>
                </span>
              ) : isCheckThis ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  <span>Check this</span>
                </span>
              ) : entry?.source === 'cv' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0C587C]">
                  <FileText className="h-3.5 w-3.5" />
                  <span>From CV</span>
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{reg.purposePrompt}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            aria-label="Close bottom sheet"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {(entry?.checkReason || entry?.forceTypingReason) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              {entry.checkReason || entry.forceTypingReason}
            </div>
          )}

          {entry?.flaggedMinorReview && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Flagged for review: stated age appears under 18. Underage onboarding policy applies before publishing.
            </div>
          )}

          {isContract ? (
            <div className="space-y-2">
              {CONTRACT_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedContract(opt)}
                  className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 text-left text-sm font-semibold ${
                    selectedContract === opt
                      ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                  {selectedContract === opt && <Check className="h-4 w-4 text-[#177F9B]" />}
                </button>
              ))}
            </div>
          ) : isAvailability ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setAvailType('asap')}
                  className={`flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-4 text-sm font-semibold ${
                    availType === 'asap'
                      ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span>As soon as possible</span>
                  <ChevronRight className="h-4 w-4 opacity-50" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvailType('specific_date');
                    if (!availDate) setAvailDate(new Date().toISOString().slice(0, 10));
                  }}
                  className={`flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-4 text-sm font-semibold ${
                    availType === 'specific_date'
                      ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                      : 'border-slate-200 bg-white text-slate-700'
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
                  onChange={(e) => setAvailDate(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#177F9B] focus:outline-none"
                />
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Additional note (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={70}
                  value={availNote}
                  onChange={(e) => setAvailNote(e.target.value)}
                  placeholder="e.g. Available immediately and open to relocating"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
                />
                <div className="mt-1 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                  {availNote.length}/70 characters
                </div>
              </div>
            </div>
          ) : isWorkPermit ? (
            <div className="space-y-3">
              {items.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {items.map((it) => (
                    <div
                      key={it}
                      className="janzz-chip-gradient flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white"
                    >
                      <span>{it}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveChip(it)}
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
                value=""
                onChange={(e) => {
                  if (e.target.value) handleAddChip(e.target.value);
                }}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-800 focus:border-[#177F9B] focus:outline-none"
              >
                <option value="">Select authorization...</option>
                {AUTHORIZATION_PRESETS[market].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={chipDraft}
                  onChange={(e) => setChipDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && chipDraft.trim()) {
                      e.preventDefault();
                      handleAddChip(chipDraft);
                    }
                  }}
                  placeholder="Or type custom permit / license..."
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#177F9B] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!chipDraft.trim()}
                  onClick={() => handleAddChip(chipDraft)}
                  className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-[#177F9B] px-3.5 text-xs font-semibold text-[#177F9B] disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          ) : isMultiChip ? (
            <div className="space-y-3">
              {items.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {items.map((it) => (
                    <span
                      key={it}
                      className="janzz-chip-gradient inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <span>{it}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveChip(it)}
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
                  type="text"
                  value={chipDraft}
                  onChange={(e) => setChipDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && chipDraft.trim()) {
                      e.preventDefault();
                      handleAddChip(chipDraft);
                    }
                  }}
                  placeholder={`Add ${reg.label.toLowerCase()}...`}
                  className="min-h-[46px] flex-1 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#177F9B] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!chipDraft.trim()}
                  onClick={() => handleAddChip(chipDraft)}
                  className="flex min-h-[46px] cursor-pointer items-center gap-1 rounded-xl border border-[#177F9B] px-3.5 text-xs font-semibold text-[#177F9B] disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          ) : isSensitive && SENSITIVE_CHOICES[reg.key] ? (
            <div className="space-y-2">
              {SENSITIVE_CHOICES[reg.key].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    if (opt === 'Prefer not to say') {
                      onChoosePreferNot(journey, fieldKey);
                    } else {
                      onSave(journey, fieldKey, opt, undefined, entry?.meta);
                    }
                    onClose();
                  }}
                  className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-xl border px-4 text-left text-sm font-semibold ${
                    entry?.value === opt
                      ? 'border-[#177F9B] bg-[#EFFAFD] text-[#0C587C]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                  {entry?.value === opt && <Check className="h-4 w-4 text-[#177F9B]" />}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <input
                ref={inputRef}
                type={reg.key === 'birthdate' ? 'date' : reg.key === 'links' ? 'url' : 'text'}
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                placeholder={
                  reg.key === 'contact'
                    ? 'e.g. +62 812 8890 4412 or name@email.com'
                    : reg.key === 'fullName'
                      ? 'e.g. Budi Santoso'
                      : reg.key === 'links'
                        ? 'https://linkedin.com/in/...'
                        : `Enter ${reg.label.toLowerCase()}...`
                }
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
              />

              {reg.key === 'desiredWorkPlace' && residenceValue && (
                <button
                  type="button"
                  onClick={() => setTextVal(residenceValue)}
                  className="min-h-[40px] w-full cursor-pointer rounded-xl border border-[#36A8B8] bg-[#EFFAFD] px-3 text-xs font-semibold text-[#0C587C]"
                >
                  Use my residence: {residenceValue}
                </button>
              )}
            </div>
          )}

          {reg.hasFileAttach && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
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
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAttachFile(journey, fieldKey, `${fieldKey}-certificate.pdf`)}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#36A8B8] bg-white px-3 text-xs font-semibold text-[#177F9B]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Attach file</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAttachFile(journey, fieldKey, `${fieldKey}-media-doc.jpg`)}
                  className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#36A8B8] bg-white px-3 text-xs font-semibold text-[#177F9B]"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>From media</span>
                </button>
              </div>
            </div>
          )}

          {/* Sheet Footer Actions */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
            {hasValue ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestRemove(journey, fieldKey);
                }}
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              {!isSensitive && (
                <button
                  type="submit"
                  className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#177F9B] px-5 text-xs font-semibold text-white hover:bg-[#116880]"
                >
                  <Check className="h-4 w-4" />
                  <span>Confirm & Save</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
