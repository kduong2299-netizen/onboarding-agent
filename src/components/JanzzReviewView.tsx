import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileText,
  Globe,
  Menu,
  Pencil,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { FIELD_REGISTRY } from '../data/fieldRegistry';
import {
  FieldKey,
  JanzzRecord,
  JourneyType,
  OnboardingSessionState,
} from '../types/onboarding';
import {
  generateJanzzTitle,
  getActiveJanzz,
  getImportedReviewCounts,
} from '../utils/onboardingEngine';
import { JourneyProgress } from './MatchesAndDashboard';

interface JanzzReviewViewProps {
  state: OnboardingSessionState;
  onEditField: (journey: JourneyType, key: FieldKey) => void;
  onEditFinishStep: () => void;
  onOpenNavMenu: () => void;
  onResetToNew: () => void;
  onPublishJanzz: () => void;
  onSaveAsDraft: () => void;
  onBackToWorkspace: () => void;
  onViewMatches: () => void;
}

export const JanzzReviewView: React.FC<JanzzReviewViewProps> = ({
  state,
  onEditField,
  onEditFinishStep,
  onOpenNavMenu,
  onResetToNew,
  onPublishJanzz,
  onSaveAsDraft,
  onBackToWorkspace,
  onViewMatches,
}) => {
  const janzz: JanzzRecord = getActiveJanzz(state);
  const [confirmPublishChecked, setConfirmPublishChecked] = useState(false);
  const reviewCounts = getImportedReviewCounts(state, janzz);

  const essentialJanzzKeys: FieldKey[] = [
    'occupation',
    'paidExperience',
    'contractType',
    'mainSkills',
    'desiredWorkPlace',
    'workPermit',
    'availability',
    'oralLanguage',
    'vehicleMachine',
  ];

  const profileKeys: FieldKey[] = [
    'profileName',
    'fullName',
    'residence',
    'contact',
    'nationalities',
    'highestEducation',
  ];

  const additionalJanzzKeys: FieldKey[] = [
    'specializations',
    'functionsRoles',
    'targetIndustries',
    'educationQualification',
    'writtenLanguage',
    'desiredSalary',
    'educationDetails',
    'earlierJobs',
  ];

  const isPublished = janzz.publishStatus === 'published';
  const canPublish =
    Boolean(janzz.fields.occupation?.confirmed) &&
    Boolean(janzz.fields.desiredWorkPlace?.confirmed) &&
    Boolean(janzz.fields.contractType?.confirmed) &&
    Boolean(janzz.aboutMe?.accepted) &&
    confirmPublishChecked;

  const renderFieldRow = (journey: JourneyType, key: FieldKey) => {
    const reg = FIELD_REGISTRY.find((r) => r.key === key);
    if (!reg) return null;
    const entry = journey === 'profile' ? state.profile.fields[key] : janzz.fields[key];
    if (!entry && !reg.requiredInT1) return null;

    return (
      <div
        key={`${journey}-${key}`}
        className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FBFC] p-3.5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">{reg.label}</span>
            <span aria-hidden="true">·</span>
            {entry?.confirmed ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
              </span>
            ) : entry?.value ? (
              <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Check this
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" /> Missing
              </span>
            )}
            {entry?.source === 'cv' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0C587C]">
                  <FileText className="h-3 w-3" /> From CV
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {entry?.value || 'Not added yet'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onEditField(journey, key)}
          className="flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Pencil className="h-3 w-3" />
          <span>Edit</span>
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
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
              onClick={onBackToWorkspace}
              className="flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Back to workspace"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="font-display text-base font-bold text-[#0C587C]">JANZZ</span>
            <span className="hidden sm:inline text-xs text-slate-500 truncate">
              Review & Publish · {generateJanzzTitle(janzz)}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onResetToNew}
              className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              aria-label="Reset to new session"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                isPublished
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {isPublished ? (
                <>
                  <Globe className="h-3.5 w-3.5" />
                  <span>Published</span>
                </>
              ) : (
                <>
                  <FileText className="h-3.5 w-3.5" />
                  <span>Draft</span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={onViewMatches}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>View matches</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-8">
        {/* Status Banner */}
        <section
          className={`rounded-2xl p-6 text-white shadow-sm ${
            isPublished ? 'bg-emerald-700' : 'janzz-stage-gradient'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-white/85">
                {isPublished ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Published JANZZ · Active for employer matching</span>
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    <span>Draft JANZZ · Review essentials before publishing</span>
                  </>
                )}
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-white">
                {generateJanzzTitle(janzz)}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-white/90">
                <JourneyProgress label="Profile" tiers={state.profile.tierStatus} />
                <JourneyProgress label={`JANZZ #${janzz.index}`} tiers={janzz.tierStatus} />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {isPublished ? (
                <>
                  <button
                    type="button"
                    onClick={onSaveAsDraft}
                    className="min-h-[42px] cursor-pointer rounded-lg border border-white/30 bg-white/15 px-4 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    Move back to Draft
                  </button>
                  <button
                    type="button"
                    onClick={onViewMatches}
                    className="flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 text-xs font-bold text-emerald-800 hover:bg-slate-100"
                  >
                    <span>See matched jobs</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onEditFinishStep}
                  className="min-h-[42px] cursor-pointer rounded-lg border border-white/30 bg-white/15 px-4 text-xs font-semibold text-white hover:bg-white/25"
                >
                  Edit About me & Cover
                </button>
              )}
            </div>
          </div>
        </section>

        {reviewCounts.unconfirmedCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {reviewCounts.unconfirmedCount} item(s) still need review before they count toward matching.
              </span>
            </div>
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="cursor-pointer font-semibold underline"
            >
              Review in workspace
            </button>
          </div>
        )}

        {/* About me & Cover Photo Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              About me & Cover photo
            </h2>
            <button
              type="button"
              onClick={onEditFinishStep}
              className="flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Finish step</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="md:col-span-7">
              {janzz.aboutMe?.text ? (
                <div className="rounded-xl border border-slate-200 bg-[#F8FBFC] p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs">
                    {janzz.aboutMe.accepted ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accepted About me
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Pending acceptance
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800">{janzz.aboutMe.text}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  No About me saved yet. Complete the Finish step to generate and accept your summary.
                </div>
              )}
            </div>

            <div className="md:col-span-5">
              {janzz.coverPhoto?.dataUrl ? (
                <div className="aspect-video overflow-hidden rounded-xl border border-slate-200">
                  <img
                    src={janzz.coverPhoto.dataUrl}
                    alt="JANZZ cover"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    style={{
                      objectPosition: `${janzz.coverPhoto.offsetX}% ${janzz.coverPhoto.offsetY}%`,
                      transform: `scale(${janzz.coverPhoto.zoom})`,
                    }}
                  />
                </div>
              ) : janzz.coverPhoto?.presetId ? (
                <div className="janzz-stage-gradient flex aspect-video flex-col justify-end rounded-xl p-4 text-white">
                  <p className="text-xs text-white/80">{janzz.coverPhoto.label}</p>
                  <p className="font-display text-sm font-bold">{generateJanzzTitle(janzz)}</p>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                  {janzz.coverPhoto?.skipped
                    ? 'Cover photo skipped (optional)'
                    : 'No cover photo added'}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Essential JANZZ Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-bold text-slate-900">
            Essential search details
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Employers and job matching rely on these confirmed essentials first.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {essentialJanzzKeys.map((k) => renderFieldRow('janzz', k))}
          </div>
        </section>

        {/* Profile & Deeper Details */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">
              Profile details
            </h2>
            <div className="mt-4 space-y-3">
              {profileKeys.map((k) => renderFieldRow('profile', k))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">
              Additional JANZZ details
            </h2>
            <div className="mt-4 space-y-3">
              {additionalJanzzKeys.filter((k) => Boolean(janzz.fields[k]?.value)).length === 0 ? (
                <p className="text-xs text-slate-500">
                  No optional additional fields added yet. You can add them anytime in the JANZZ form.
                </p>
              ) : (
                additionalJanzzKeys.map((k) => renderFieldRow('janzz', k))
              )}
            </div>
          </section>
        </div>

        {/* Explicit Publish Confirmation Box */}
        {!isPublished && (
          <section className="rounded-2xl border border-[#177F9B]/35 bg-white p-6 shadow-xs">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#177F9B]" />
              <div className="flex-1">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Ready to publish your JANZZ?
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Publishing activates employer matching with your confirmed details and accepted About me. You can also save as a draft and finish later.
                </p>

                <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FBFC] p-3.5 text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={confirmPublishChecked}
                    onChange={(e) => setConfirmPublishChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#177F9B]"
                  />
                  <span>
                    I confirm that my essential details and About me summary are accurate and ready to publish.
                  </span>
                </label>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onSaveAsDraft}
                    className="min-h-[44px] cursor-pointer rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Keep as Draft
                  </button>
                  <button
                    type="button"
                    disabled={!canPublish}
                    onClick={onPublishJanzz}
                    className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#177F9B] px-6 text-xs font-semibold text-white hover:bg-[#116880] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Globe className="h-4 w-4" />
                    <span>Confirm & publish JANZZ</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
