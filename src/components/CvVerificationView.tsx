import React from 'react';
import { Check, CheckCircle2, FileText, ArrowRight, Pencil } from 'lucide-react';
import { FIELD_REGISTRY } from '../data/fieldRegistry';
import { FieldKey, OnboardingSessionState } from '../types/onboarding';
import { getActiveJanzz } from '../utils/onboardingEngine';
import { AjMascot } from './AjMascot';

interface CvVerificationViewProps {
  state: OnboardingSessionState;
  summary: string;
  onConfirmField: (journey: 'profile' | 'janzz', key: FieldKey) => void;
  onConfirmAll: () => void;
  onEditField: (journey: 'profile' | 'janzz', key: FieldKey) => void;
  onProceedWithAj: () => void;
}

export const CvVerificationView: React.FC<CvVerificationViewProps> = ({
  state,
  summary,
  onConfirmField,
  onConfirmAll,
  onEditField,
  onProceedWithAj,
}) => {
  const activeJanzz = getActiveJanzz(state);

  const profileDrafts = Object.values(state.profile.fields).filter((f) => f && f.value.trim());
  const janzzDrafts = Object.values(activeJanzz.fields).filter((f) => f && f.value.trim());

  const getLabel = (k: FieldKey) => FIELD_REGISTRY.find((r) => r.key === k)?.label || k;

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <span className="font-display text-lg font-bold text-[#0C587C]">JANZZ</span>
          <span className="text-xs font-medium text-slate-500">
            CV Pre-fill Review · {state.cvUploadedName}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        {/* AJ Speech Banner */}
        <div className="janzz-stage-gradient rounded-2xl p-6 text-white shadow-sm">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <AjMascot variant="avatar" mood="happy" />
            <div className="flex-1">
              <h1 className="font-display text-xl font-bold text-white">
                I read your CV — let’s verify before we continue
              </h1>
              <p className="mt-1 text-sm text-white/90">{summary}</p>
              <p className="mt-1 text-xs text-white/75">
                Values marked Draft need your confirmation before they are used for job matching.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={onConfirmAll}
                className="min-h-[42px] cursor-pointer rounded-lg border border-white/30 bg-white/15 px-4 text-xs font-semibold text-white hover:bg-white/25"
              >
                Confirm all extracted
              </button>
              <button
                type="button"
                onClick={onProceedWithAj}
                className="flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 text-xs font-bold text-[#0C587C] hover:bg-slate-100"
              >
                <span>Continue with AJ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Profile extracted */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">
              Profile fields ({profileDrafts.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your personal profile stays separate from your job searches.
            </p>
            <div className="mt-4 space-y-3">
              {profileDrafts.length === 0 && (
                <p className="text-sm text-slate-500">No profile fields extracted yet.</p>
              )}
              {profileDrafts.map((f) => (
                <div
                  key={f!.key}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FBFC] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{getLabel(f!.key)}</span>
                      <span aria-hidden="true">·</span>
                      {f!.confirmed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[#177F9B]">
                          <FileText className="h-3.5 w-3.5" /> Draft from CV
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{f!.value}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditField('profile', f!.key)}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      aria-label={`Edit ${getLabel(f!.key)}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {!f!.confirmed && (
                      <button
                        type="button"
                        onClick={() => onConfirmField('profile', f!.key)}
                        className="flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-[#177F9B] px-3 text-xs font-semibold text-white hover:bg-[#116880]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Verify</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* JANZZ extracted */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">
              JANZZ #1 search fields ({janzzDrafts.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Confirm occupation, experience, permit, and location to unlock matches.
            </p>
            <div className="mt-4 space-y-3">
              {janzzDrafts.length === 0 && (
                <p className="text-sm text-slate-500">No JANZZ fields extracted yet.</p>
              )}
              {janzzDrafts.map((f) => (
                <div
                  key={f!.key}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FBFC] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{getLabel(f!.key)}</span>
                      <span aria-hidden="true">·</span>
                      {f!.confirmed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[#177F9B]">
                          <FileText className="h-3.5 w-3.5" /> Draft from CV
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{f!.value}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditField('janzz', f!.key)}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      aria-label={`Edit ${getLabel(f!.key)}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {!f!.confirmed && (
                      <button
                        type="button"
                        onClick={() => onConfirmField('janzz', f!.key)}
                        className="flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-[#177F9B] px-3 text-xs font-semibold text-white hover:bg-[#116880]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Verify</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
