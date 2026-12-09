import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Globe,
  MapPin,
  Menu,
  Plus,
  RotateCcw,
  User,
} from 'lucide-react';
import {
  JanzzRecord,
  OnboardingSessionState,
  TierNumber,
  TierProgress,
} from '../types/onboarding';
import {
  computeDynamicMatches,
  generateJanzzTitle,
  getActiveJanzz,
  getFinishingTouchesStatus,
  getImportedReviewCounts,
} from '../utils/onboardingEngine';
import { AjMascot } from './AjMascot';

export const JourneyProgress: React.FC<{
  label: string;
  tiers: TierProgress;
}> = ({ label, tiers }) => {
  const milestones: Array<{ key: TierNumber; text: string }> = [
    { key: 1, text: 'Essentials' },
    { key: 2, text: 'Details' },
  ];
  return (
    <div className="flex items-center gap-2.5 text-xs">
      <span className="font-semibold text-current">{label}</span>
      <div className="flex items-center gap-2">
        {milestones.map(({ key, text }) => {
          const status = tiers[key];
          return (
            <span
              key={key}
              className="inline-flex items-center gap-1 opacity-90"
            >
              {status === 'done' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              ) : status === 'active' ? (
                <Clock className="h-3.5 w-3.5 text-[#36A8B8]" />
              ) : (
                <Circle className="h-3.5 w-3.5 opacity-45" />
              )}
              <span>{text}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

interface DecisionPointCardProps {
  title: string;
  description: string;
  effortText: string;
  primaryLabel: string;
  secondaryLabel: string;
  laterLabel?: string;
  onPrimary: () => void;
  onSecondary: () => void;
  onLater: () => void;
}

export const DecisionPointCard: React.FC<DecisionPointCardProps> = ({
  title,
  description,
  effortText,
  primaryLabel,
  secondaryLabel,
  laterLabel = 'Later',
  onPrimary,
  onSecondary,
  onLater,
}) => {
  return (
    <div className="rounded-2xl border border-[#177F9B]/35 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#177F9B]">
            Decision point · {effortText}
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onPrimary}
          className="min-h-[44px] cursor-pointer rounded-lg bg-[#177F9B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#116880]"
        >
          {primaryLabel}
        </button>
        <button
          type="button"
          onClick={onSecondary}
          className="min-h-[44px] cursor-pointer rounded-lg border border-[#177F9B] bg-white px-4 py-2 text-xs font-semibold text-[#0C587C] transition-colors hover:bg-[#177F9B]/8"
        >
          {secondaryLabel}
        </button>
        <button
          type="button"
          onClick={onLater}
          className="min-h-[44px] cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
        >
          {laterLabel}
        </button>
      </div>
    </div>
  );
};

interface FinishingTouchesCardProps {
  janzz: JanzzRecord;
  onOpenFinish: (janzzId: string) => void;
  onOpenReview: (janzzId: string) => void;
}

const FinishingTouchesCard: React.FC<FinishingTouchesCardProps> = ({
  janzz,
  onOpenFinish,
  onOpenReview,
}) => {
  const status = getFinishingTouchesStatus(janzz);
  if (!status.hasPending) return null;

  return (
    <div className="rounded-2xl border border-[#36A8B8]/40 bg-[#EFFAFD] p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0C587C]">
            <FileText className="h-4 w-4 text-[#177F9B]" />
            <span>Finishing touches · {generateJanzzTitle(janzz)}</span>
          </div>
          <h2 className="mt-1 font-display text-base font-bold text-slate-900">
            Your JANZZ is still a Draft — wrap up About me & publish when ready
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Remaining: {status.pendingLabels.join(' · ')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {status.needsAboutMe ? (
            <button
              type="button"
              onClick={() => onOpenFinish(janzz.id)}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880]"
            >
              <span>Complete Finish step</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenReview(janzz.id)}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880]"
            >
              <span>Review & publish</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface MatchesViewProps {
  state: OnboardingSessionState;
  onOpenNavMenu: () => void;
  onResetToNew: () => void;
  onBackToJanzz: () => void;
  onCreateSecondJanzz: () => void;
  onOpenDashboard: () => void;
  onOpenFinishStep: (janzzId: string) => void;
  onOpenReviewStep: (janzzId: string) => void;
  onAnswerDp3Later: () => void;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  state,
  onOpenNavMenu,
  onResetToNew,
  onBackToJanzz,
  onCreateSecondJanzz,
  onOpenDashboard,
  onOpenFinishStep,
  onOpenReviewStep,
  onAnswerDp3Later,
}) => {
  const janzz = getActiveJanzz(state);
  const { matches, unconfirmedCount, minimumViableMet } = computeDynamicMatches(state, janzz);

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-2.5">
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
              onClick={onOpenDashboard}
              className="font-display text-lg font-bold text-[#0C587C] cursor-pointer"
            >
              JANZZ
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onResetToNew}
              className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              aria-label="Reset to new session"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onBackToJanzz}
              className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Refine JANZZ
            </button>
            <button
              type="button"
              onClick={onCreateSecondJanzz}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-3.5 text-xs font-semibold text-white hover:bg-[#116880]"
            >
              <Plus className="h-4 w-4" />
              <span>Add JANZZ</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-8">
        <div className="janzz-stage-gradient flex flex-col items-start justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <AjMascot variant="avatar" mood="happy" />
            <div>
              <p className="text-xs font-medium text-white/80">
                {generateJanzzTitle(janzz)} ·{' '}
                {janzz.publishStatus === 'published' ? 'Published' : 'Draft'}
              </p>
              <h1 className="font-display text-2xl font-bold text-white">
                {minimumViableMet
                  ? `${matches.length} matched opportunities ready`
                  : 'Confirm core search fields to unlock matches'}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="min-h-[42px] cursor-pointer rounded-lg border border-white/30 bg-white/15 px-4 text-xs font-semibold text-white hover:bg-white/25"
          >
            View dashboard
          </button>
        </div>

        {/* Persistent Finishing Touches Card when Finish step / Publish is pending */}
        <FinishingTouchesCard
          janzz={janzz}
          onOpenFinish={onOpenFinishStep}
          onOpenReview={onOpenReviewStep}
        />

        {unconfirmedCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {unconfirmedCount} draft / Check this field(s) excluded from matching until verified.
              </span>
            </div>
            <button
              type="button"
              onClick={onBackToJanzz}
              className="cursor-pointer text-xs font-semibold underline"
            >
              Review drafts
            </button>
          </div>
        )}

        {!minimumViableMet ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-base font-semibold text-slate-900">
              Minimum viable JANZZ needed: Occupation, Desired place of work, Contract type, and Experience or Skills.
            </p>
            <button
              type="button"
              onClick={onBackToJanzz}
              className="mt-4 min-h-[44px] cursor-pointer rounded-lg bg-[#177F9B] px-5 text-sm font-semibold text-white"
            >
              Complete & confirm essentials
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {matches.map((job) => (
              <article
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#177F9B]/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      {job.title}
                    </h2>
                    <span className="font-mono text-sm font-bold text-[#0C587C] tabular-nums shrink-0">
                      {job.matchScore}% fit
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-700">{job.employer}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{job.contractType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{job.salaryRange}</span>
                  </div>
                  <p className="mt-3 text-xs text-slate-600">
                    Why it matches: {job.reasons.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500">{job.postedAgo}</span>
                  <button
                    type="button"
                    onClick={onBackToJanzz}
                    className="cursor-pointer font-semibold text-[#177F9B] hover:underline"
                  >
                    Sharpen with more details
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* DP3: Want another JANZZ? (FR-16) */}
        {janzz.decisionPoint3 !== 'later' && (
          <DecisionPointCard
            title="Want another JANZZ?"
            description="Create a second job search (for a different role, contract, or city). AJ reuses your languages, work permit, and education so it takes half the questions."
            effortText="~1–2 min with reuse"
            primaryLabel="Start JANZZ #2 (with reuse)"
            secondaryLabel="Add more JANZZ details"
            laterLabel="Later"
            onPrimary={onCreateSecondJanzz}
            onSecondary={onBackToJanzz}
            onLater={onAnswerDp3Later}
          />
        )}
      </main>
    </div>
  );
};

interface DashboardViewProps {
  state: OnboardingSessionState;
  onOpenNavMenu: () => void;
  onResetToNew: () => void;
  onEditProfile: (tier: TierNumber) => void;
  onEditJanzz: (janzzId: string, tier: TierNumber) => void;
  onViewMatches: (janzzId: string) => void;
  onOpenFinishStep: (janzzId: string) => void;
  onOpenReviewStep: (janzzId: string) => void;
  onAddJanzz: () => void;
  onRequestDeleteJanzz: (janzz: JanzzRecord) => void;
  onPauseSession: () => void;
  onReturnToConversation: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onOpenNavMenu,
  onResetToNew,
  onEditProfile,
  onEditJanzz,
  onViewMatches,
  onOpenFinishStep,
  onOpenReviewStep,
  onAddJanzz,
  onRequestDeleteJanzz,
  onPauseSession,
  onReturnToConversation,
}) => {
  const activeJanzz = getActiveJanzz(state);
  const reviewCounts = getImportedReviewCounts(state, activeJanzz);

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNavMenu}
              className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-lg font-bold text-[#0C587C]">JANZZ</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onResetToNew}
              className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              aria-label="Reset to new session"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onPauseSession}
              className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Pause & save
            </button>
            <button
              type="button"
              onClick={onAddJanzz}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-3.5 text-xs font-semibold text-white hover:bg-[#116880]"
            >
              <Plus className="h-4 w-4" />
              <span>Add JANZZ</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-8">
        {/* Persistent Finishing Touches Card if any active JANZZ has pending finish/publish */}
        <FinishingTouchesCard
          janzz={activeJanzz}
          onOpenFinish={onOpenFinishStep}
          onOpenReview={onOpenReviewStep}
        />

        {/* Imported review count notice */}
        {reviewCounts.unconfirmedCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                {reviewCounts.unconfirmedCount} imported / unconfirmed detail(s) waiting for review
                {reviewCounts.checkThisCount > 0 ? ` (${reviewCounts.checkThisCount} marked Check this)` : ''}.
              </span>
            </div>
            <button
              type="button"
              onClick={onReturnToConversation}
              className="cursor-pointer font-semibold underline"
            >
              Review with AJ
            </button>
          </div>
        )}

        {/* Single Profile Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#177F9B]/10 text-[#0C587C]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900">
                  {state.profile.fields.fullName?.value || 'Your Candidate Profile'}
                </h1>
                <p className="text-xs text-slate-500">
                  {state.profile.fields.profileName?.value || 'Handle pending'} ·{' '}
                  {state.profile.fields.residence?.value || 'Location pending'}
                </p>
                <div className="mt-2 text-slate-700">
                  <JourneyProgress label="Profile:" tiers={state.profile.tierStatus} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onEditProfile(1)}
                className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Core Essentials
              </button>
              <button
                type="button"
                onClick={() => onEditProfile(2)}
                className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                More Details
              </button>
              <button
                type="button"
                onClick={() => onEditProfile(3)}
                className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Background & Private
              </button>
            </div>
          </div>
        </section>

        {/* JANZZ Job Search Cards */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Your JANZZ job searches ({state.janzzs.length})
            </h2>
            <button
              type="button"
              onClick={onReturnToConversation}
              className="cursor-pointer text-xs font-medium text-[#177F9B] hover:underline"
            >
              Back to AJ conversation
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.janzzs.map((j) => {
              const { matches, minimumViableMet } = computeDynamicMatches(state, j);
              const isPublished = j.publishStatus === 'published';
              return (
                <div
                  key={j.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Briefcase className="h-5 w-5 text-[#177F9B]" />
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {generateJanzzTitle(j)}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              isPublished ? 'text-emerald-700' : 'text-amber-800'
                            }`}
                          >
                            {isPublished ? (
                              <>
                                <Globe className="h-3 w-3" />
                                <span>Published</span>
                              </>
                            ) : (
                              <>
                                <FileText className="h-3 w-3" />
                                <span>Draft</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                      {state.janzzs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRequestDeleteJanzz(j)}
                          className="cursor-pointer text-xs text-slate-400 hover:text-rose-600"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      {j.fields.contractType?.value || 'Contract pending'} ·{' '}
                      {j.fields.desiredWorkPlace?.value || 'Place pending'}
                    </p>

                    <div className="mt-3 text-slate-700">
                      <JourneyProgress label="JANZZ:" tiers={j.tierStatus} />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onEditJanzz(j.id, 1)}
                        className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span>Edit form / Talk</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenReviewStep(j.id)}
                        className="min-h-[38px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {isPublished ? 'Review' : 'Finish & Publish'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewMatches(j.id)}
                      disabled={!minimumViableMet}
                      className="min-h-[38px] cursor-pointer rounded-lg bg-[#177F9B] px-3.5 text-xs font-semibold text-white hover:bg-[#116880] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {minimumViableMet ? `View ${matches.length} matches` : 'Essentials needed'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
