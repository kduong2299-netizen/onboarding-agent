import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Plus, X } from 'lucide-react';
import {
  AUTHORIZATION_PRESETS,
  CONTRACT_TYPE_OPTIONS,
  FIELD_REGISTRY,
} from '../data/fieldRegistry';
import { FieldEntry, FieldKey, MarketCode } from '../types/onboarding';

interface ManualEditModalProps {
  fieldKey: FieldKey;
  entry?: FieldEntry;
  market: MarketCode;
  residenceValue?: string;
  onSave: (key: FieldKey, value: string, items?: string[], meta?: FieldEntry['meta']) => void;
  onClose: () => void;
}

export const ManualEditModal: React.FC<ManualEditModalProps> = ({
  fieldKey,
  entry,
  market,
  residenceValue,
  onSave,
  onClose,
}) => {
  const registry = FIELD_REGISTRY.find((r) => r.key === fieldKey)!;

  const [textVal, setTextVal] = useState(entry?.value || '');
  const [items, setItems] = useState<string[]>(
    entry?.items || (entry?.value ? entry.value.split(',').map((s) => s.trim()).filter(Boolean) : [])
  );
  const [customChip, setCustomChip] = useState('');

  // Figma Availability screen exact state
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

  const primaryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      primaryInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(t);
  }, [fieldKey]);

  const isAvailability = fieldKey === 'availability';
  const isWorkPermit = fieldKey === 'workPermit';
  const isContract = fieldKey === 'contractType';
  const isMultiChip =
    fieldKey === 'mainSkills' ||
    fieldKey === 'workPermit' ||
    fieldKey === 'oralLanguage' ||
    fieldKey === 'writtenLanguage' ||
    fieldKey === 'targetIndustries' ||
    fieldKey === 'specializations';
  const isSensitive = registry.sensitivePrivate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAvailability) {
      const displayVal =
        availType === 'asap'
          ? 'As soon as possible'
          : availType === 'specific_date' && availDate
            ? `From ${availDate}`
            : textVal || 'As soon as possible';
      onSave(fieldKey, displayVal, undefined, {
        ...entry?.meta,
        availabilityType: availType || 'asap',
        specificDate: availDate,
        note: availNote.slice(0, 70),
      });
      return;
    }

    if (isMultiChip && items.length > 0) {
      onSave(fieldKey, items.join(', '), items, entry?.meta);
      return;
    }

    if (textVal.trim()) {
      onSave(fieldKey, textVal.trim(), undefined, entry?.meta);
    }
  };

  const addItem = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!items.includes(trimmed)) {
      setItems([...items, trimmed]);
    }
    setCustomChip('');
  };

  const sensitiveChoices: Record<string, string[]> = {
    maritalStatus: ['Single', 'Married / Partnered', 'Divorced / Separated', 'Widowed', 'Prefer not to say'],
    religion: ['Christian', 'Muslim', 'Buddhist', 'Hindu', 'No affiliation', 'Prefer not to say'],
    socialTag: ['First job', 'Aged 50+', 'Special', 'Underage youth', 'Prefer not to say'],
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-edit-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white px-6 pb-8 pt-3 shadow-2xl transition-transform"
      >
        {/* Bottom Sheet Grab Handle */}
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-300" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold text-[#177F9B]">
              Manual form fill
              {registry.typedOnly ? ' · Required for accuracy' : ''}
            </p>
            <h2 id="manual-edit-title" className="mt-0.5 font-display text-lg font-bold text-slate-900">
              {registry.label}
              {registry.requiredInT1 && <span className="ml-0.5 text-rose-600">*</span>}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{registry.purposePrompt}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close bottom sheet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Figma Availability exact editor */}
          {isAvailability && (
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Select availability
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAvailType('asap')}
                    className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border px-3 text-sm font-medium transition-all active:scale-[0.98] ${
                      availType === 'asap'
                        ? 'border-[#177F9B] bg-[#177F9B]/10 text-[#0C587C]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <span>As soon as possible</span>
                    <ChevronRight className="h-4 w-4 opacity-50" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvailType('specific_date')}
                    className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border px-3 text-sm font-medium transition-all active:scale-[0.98] ${
                      availType === 'specific_date'
                        ? 'border-[#177F9B] bg-[#177F9B]/10 text-[#0C587C]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <span>Specific date</span>
                    <ChevronRight className="h-4 w-4 opacity-50" />
                  </button>
                </div>
              </div>

              {availType === 'specific_date' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Choose date
                  </label>
                  <input
                    type="date"
                    value={availDate}
                    onChange={(e) => setAvailDate(e.target.value)}
                    required
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#177F9B] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Additional information (optional)
                </label>
                <textarea
                  value={availNote}
                  maxLength={70}
                  onChange={(e) => setAvailNote(e.target.value)}
                  rows={3}
                  placeholder="I'm available to start immediately and am open to relocating."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
                />
                <div className="mt-1 text-right font-mono text-xs text-slate-400 tabular-nums">
                  {availNote.length}/70 characters
                </div>
              </div>
            </div>
          )}

          {/* Figma Work Permit / Authorizations editor */}
          {isWorkPermit && (
            <div className="space-y-3">
              {items.length > 0 && (
                <div className="space-y-2">
                  {items.map((it) => (
                    <div
                      key={it}
                      className="janzz-chip-gradient flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-white"
                    >
                      <span>{it}</span>
                      <button
                        type="button"
                        onClick={() => setItems(items.filter((x) => x !== it))}
                        className="cursor-pointer rounded p-1 hover:bg-white/20"
                        aria-label={`Remove ${it}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Select authorization
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) addItem(e.target.value);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#177F9B] focus:outline-none"
                >
                  <option value="">Select authorization...</option>
                  {AUTHORIZATION_PRESETS[market].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Contract Type radio buttons */}
          {isContract && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CONTRACT_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setTextVal(opt)}
                  className={`min-h-[44px] cursor-pointer rounded-lg border px-3 py-2 text-left text-sm font-medium transition-all active:scale-[0.98] ${
                    textVal === opt
                      ? 'border-[#177F9B] bg-[#177F9B]/10 text-[#0C587C]'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Sensitive Optional Private choices (equal Prefer not to say) */}
          {isSensitive && sensitiveChoices[fieldKey] && (
            <div className="space-y-2">
              {sensitiveChoices[fieldKey].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setTextVal(opt)}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
                    textVal === opt
                      ? 'border-[#177F9B] bg-[#177F9B]/10 text-[#0C587C]'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                </button>
              ))}
            </div>
          )}

          {/* Multi-chip generic editor (Skills, Languages, Industries) */}
          {isMultiChip && !isWorkPermit && (
            <div className="space-y-3">
              {items.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {items.map((it) => (
                    <span
                      key={it}
                      className="janzz-chip-gradient inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <span>{it}</span>
                      <button
                        type="button"
                        onClick={() => setItems(items.filter((x) => x !== it))}
                        className="cursor-pointer rounded hover:bg-white/20"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  ref={primaryInputRef}
                  type="text"
                  value={customChip}
                  onChange={(e) => setCustomChip(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customChip.trim()) {
                      e.preventDefault();
                      addItem(customChip);
                    }
                  }}
                  placeholder={`Add ${registry.label.toLowerCase()}...`}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-[#177F9B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addItem(customChip)}
                  className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-[#177F9B] px-3 text-xs font-semibold text-[#177F9B] hover:bg-[#177F9B]/10 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}

          {/* Standard text / date input fallback */}
          {!isAvailability && !isMultiChip && !isContract && !isSensitive && (
            <div className="space-y-3">
              {fieldKey === 'desiredWorkPlace' && residenceValue && (
                <button
                  type="button"
                  onClick={() => setTextVal(residenceValue)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#36A8B8] bg-[#36A8B8]/10 px-3 py-1.5 text-xs font-semibold text-[#0C587C]"
                >
                  Use residence: {residenceValue}
                </button>
              )}
              <input
                ref={primaryInputRef}
                type={fieldKey === 'birthdate' ? 'date' : fieldKey === 'links' ? 'url' : 'text'}
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                placeholder={
                  fieldKey === 'contact'
                    ? 'e.g. +62 812 8890 4412 or name@email.com'
                    : fieldKey === 'fullName'
                      ? 'e.g. Budi Santoso'
                      : fieldKey === 'links'
                        ? 'https://linkedin.com/in/...'
                        : `Enter ${registry.label.toLowerCase()}...`
                }
                className="min-h-[46px] w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-[#177F9B] focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-lg bg-[#177F9B] px-5 text-sm font-semibold text-white hover:bg-[#116880] active:scale-[0.98]"
            >
              Save & confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
