import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  ChevronLeft,
  Copy,
  Menu,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { FIELD_REGISTRY } from '../data/fieldRegistry';
import { FieldKey, JanzzRecord, OnboardingSessionState } from '../types/onboarding';
import { generateJanzzTitle } from '../utils/onboardingEngine';
import { AjMascot } from './AjMascot';

const SHARED_REUSE_KEYS: FieldKey[] = [
  'workPermit',
  'oralLanguage',
  'writtenLanguage',
  'educationQualification',
  'educationDetails',
];

interface AddJanzzReuseViewProps {
  state: OnboardingSessionState;
  preseedOccupation?: string;
  onOpenNavMenu: () => void;
  onResetToNew: () => void;
  onBack: () => void;
  onCreateJanzz: (opts: {
    targetOccupation?: string;
    sourceJanzzId?: string;
    reusedKeys: FieldKey[];
  }) => void;
}

export const AddJanzzReuseView: React.FC<AddJanzzReuseViewProps> = ({
  state,
  preseedOccupation = '',
  onOpenNavMenu,
  onResetToNew,
  onBack,
  onCreateJanzz,
}) => {
  const nextIndex = state.janzzs.length + 1;
  const [sourceJanzzId, setSourceJanzzId] = useState<string>(state.janzzs[0]?.id || '');
  const [targetOccupation, setTargetOccupation] = useState<string>(preseedOccupation);

  const sourceJanzz: JanzzRecord | undefined = useMemo(
    () => state.janzzs.find((j) => j.id === sourceJanzzId) || state.janzzs[0],
    [sourceJanzzId, state.janzzs]
  );

  const availableReusableFields = useMemo(() => {
    if (!sourceJanzz) return [];
    return SHARED_REUSE_KEYS.map((key) => {
      const entry = sourceJanzz.fields[key];
      const reg = FIELD_REGISTRY.find((r) => r.key === key);
      if (!entry || !entry.value.trim() || !reg) return null;
      return {
        key,
        label: reg.label,
        value: entry.value,
      };
    }).filter((item): item is { key: FieldKey; label: string; value: string } => Boolean(item));
  }, [sourceJanzz]);

  const [selectedKeys, setSelectedKeys] = useState<FieldKey[]>(() =>
    availableReusableFields.map((f) => f.key)
  );

  const toggleKey = (key: FieldKey) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSourceChange = (newId: string) => {
    setSourceJanzzId(newId);
    const nextSrc = state.janzzs.find((j) => j.id === newId);
    if (nextSrc) {
      setSelectedKeys(SHARED_REUSE_KEYS.filter((k) => Boolean(nextSrc.fields[k]?.value.trim())));
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenNavMenu}
              className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 truncate">
              <span className="font-display text-base font-bold text-[#0C587C]">JANZZ</span>
              <span className="ml-2 text-xs text-slate-500">New Job Search (#{nextIndex})</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetToNew}
            className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-8">
        {/* Intro Stage */}
        <section className="janzz-stage-gradient rounded-2xl p-6 text-white shadow-sm">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <AjMascot variant="avatar" mood="happy" />
            <div className="flex-1">
              <p className="text-xs font-medium text-cyan-100">
                Multi-JANZZ Setup · Search #{nextIndex}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-white text-balance">
                Start JANZZ #{nextIndex} and choose what to reuse
              </h1>
              <p className="mt-1 text-sm text-white/90">
                Your reusable Profile stays connected automatically. Pick any shared qualifications below to carry over so AJ only asks what’s different for this job.
              </p>
            </div>
          </div>
        </section>

        {/* Step 1: New Target Role */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFFAFD] text-[#177F9B]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-display text-base font-bold text-slate-900">
                1. What role is this new JANZZ for?
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Optional — leave blank if you’d rather tell AJ by voice after creating it.
              </p>
            </div>
          </div>

          <input
            type="text"
            value={targetOccupation}
            onChange={(e) => setTargetOccupation(e.target.value)}
            placeholder="e.g. Clinical Instructor, Night-Shift Caregiver, Warehouse Lead..."
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
          />

          <div className="flex flex-wrap gap-2">
            {['Part-time Clinic Coordinator', 'Warehouse Shift Supervisor', 'Customer Operations Lead'].map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setTargetOccupation(suggestion)}
                  className={`min-h-[34px] cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors ${
                    targetOccupation === suggestion
                      ? 'border-[#177F9B] bg-[#EFFAFD] font-semibold text-[#0C587C]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {suggestion}
                </button>
              )
            )}
          </div>
        </section>

        {/* Step 2: Select Shared Fields to Reuse */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFFAFD] text-[#177F9B]">
                <Copy className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  2. Reuse shared details from an existing JANZZ
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your work permits, spoken/written languages, and education can carry over cleanly.
                </p>
              </div>
            </div>

            {availableReusableFields.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedKeys(availableReusableFields.map((f) => f.key))}
                  className="cursor-pointer font-semibold text-[#177F9B] hover:underline"
                >
                  Select all
                </button>
                <span className="text-slate-300" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedKeys([])}
                  className="cursor-pointer font-medium text-slate-500 hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {state.janzzs.length > 1 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Copy from existing search
              </label>
              <select
                value={sourceJanzz?.id || ''}
                onChange={(e) => handleSourceChange(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#177F9B] focus:outline-none"
              >
                {state.janzzs.map((j) => (
                  <option key={j.id} value={j.id}>
                    JANZZ #{j.index} · {generateJanzzTitle(j)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {availableReusableFields.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              No shared permit, language, or education details are filled in{' '}
              <strong>JANZZ #{sourceJanzz?.index || 1}</strong> yet. You can start fresh and fill this new search directly.
            </div>
          ) : (
            <div className="space-y-2">
              {availableReusableFields.map((item) => {
                const checked = selectedKeys.includes(item.key);
                return (
                  <label
                    key={item.key}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      checked
                        ? 'border-[#177F9B]/45 bg-[#EFFAFD]/60'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleKey(item.key)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#177F9B]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900">{item.label}</p>
                      <p className="mt-0.5 text-sm text-slate-700 break-words">{item.value}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() =>
              onCreateJanzz({
                targetOccupation: targetOccupation.trim() || undefined,
                sourceJanzzId: undefined,
                reusedKeys: [],
              })
            }
            className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-slate-500" />
            <span>Start completely fresh</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onCreateJanzz({
                targetOccupation: targetOccupation.trim() || undefined,
                sourceJanzzId: sourceJanzz?.id,
                reusedKeys: selectedKeys,
              })
            }
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#177F9B] px-6 text-sm font-semibold text-white shadow-xs hover:bg-[#116880]"
          >
            <Check className="h-4 w-4" />
            <span>
              Create JANZZ #{nextIndex}
              {selectedKeys.length > 0 ? ` (${selectedKeys.length} reused)` : ''}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
};
