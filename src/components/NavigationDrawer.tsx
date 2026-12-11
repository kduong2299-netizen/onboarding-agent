import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Mic,
  Plus,
  RotateCcw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { ActiveScreen, JanzzRecord, JourneyType, OnboardingSessionState } from '../types/onboarding';
import { generateJanzzTitle, getActiveJanzz, isTierComplete } from '../utils/onboardingEngine';

interface NavigationDrawerProps {
  isOpen: boolean;
  state: OnboardingSessionState;
  onClose: () => void;
  onNavigateWorkspace: (journey: JourneyType, tab?: 'voice' | 'form', janzzId?: string) => void;
  onNavigateScreen: (screen: ActiveScreen, janzzId?: string) => void;
  onAddJanzz: () => void;
  onResetToNew: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  state,
  onClose,
  onNavigateWorkspace,
  onNavigateScreen,
  onAddJanzz,
  onResetToNew,
}) => {
  if (!isOpen) return null;

  const activeJanzz: JanzzRecord = getActiveJanzz(state);
  const profileReady = isTierComplete('profile', 1, state);
  const janzzReady = isTierComplete('janzz', 1, state, activeJanzz);

  const isTalkActive = state.activeScreen === 'workspace' && state.mode === 'talk';
  const isProfileActive =
    state.activeScreen === 'workspace' && state.activeJourney === 'profile';
  const isJanzzActive =
    state.activeScreen === 'workspace' && state.activeJourney === 'janzz';

  return (
    <div
      className="fixed inset-0 z-50 flex bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pages navigation menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <nav className="flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-bold text-[#0C587C]">JANZZ</span>
            <span className="text-xs font-medium text-slate-400">· Menu</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* All Pages List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Main Pages
            </p>
            <div className="mt-2 space-y-1">
              {/* Talk with AJ */}
              <button
                type="button"
                onClick={() => {
                  onNavigateWorkspace(state.activeJourney, 'voice');
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  isTalkActive
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Mic className="h-4 w-4 text-[#177F9B]" />
                  <span>Talk with AJ</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400">Voice</span>
              </button>

              {/* Profile */}
              <button
                type="button"
                onClick={() => {
                  onNavigateWorkspace('profile', 'form');
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  isProfileActive
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <User className="h-4 w-4 text-[#177F9B]" />
                  <span>Profile</span>
                </span>
                {state.profile.journeyConfirmed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : profileReady ? (
                  <span className="text-[11px] font-medium text-[#177F9B]">Ready</span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400">Form</span>
                )}
              </button>

              {/* JANZZ */}
              <button
                type="button"
                onClick={() => {
                  onNavigateWorkspace('janzz', 'form');
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  isJanzzActive
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Briefcase className="h-4 w-4 text-[#177F9B]" />
                  <span>JANZZ</span>
                </span>
                {activeJanzz.journeyConfirmed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : janzzReady ? (
                  <span className="text-[11px] font-medium text-[#177F9B]">Ready</span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400">Form</span>
                )}
              </button>

              {/* About + Cover */}
              <button
                type="button"
                onClick={() => {
                  onNavigateScreen('janzz_finish', activeJanzz.id);
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  state.activeScreen === 'janzz_finish'
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon className="h-4 w-4 text-[#177F9B]" />
                  <span>About + Cover</span>
                </span>
                {activeJanzz.aboutMe?.accepted ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <span className="text-[11px] font-medium text-slate-400">Finish</span>
                )}
              </button>
            </div>
          </div>

          {/* Publish & Matches Pages */}
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Review & Matches
            </p>
            <div className="mt-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onNavigateScreen('janzz_review', activeJanzz.id);
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  state.activeScreen === 'janzz_review'
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardCheck className="h-4 w-4 text-[#177F9B]" />
                  <span>Review & Publish</span>
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    activeJanzz.publishStatus === 'published'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {activeJanzz.publishStatus === 'published' ? 'Published' : 'Draft'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigateScreen('matches', activeJanzz.id);
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  state.activeScreen === 'matches'
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[#177F9B]" />
                  <span>Job Matches</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigateScreen('dashboard');
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  state.activeScreen === 'dashboard'
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="h-4 w-4 text-[#177F9B]" />
                  <span>Overview Dashboard</span>
                </span>
              </button>
            </div>
          </div>

          {/* Standalone Tools */}
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tools
            </p>
            <div className="mt-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onNavigateScreen('cv_import');
                  onClose();
                }}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                  state.activeScreen === 'cv_import'
                    ? 'bg-[#EFFAFD] text-[#0C587C]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[#177F9B]" />
                  <span>CV Import</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400">Separate</span>
              </button>
            </div>
          </div>

          {/* Your JANZZ Searches */}
          <div>
            <div className="flex items-center justify-between px-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Your JANZZs ({state.janzzs.length})
              </p>
              <button
                type="button"
                onClick={() => {
                  onAddJanzz();
                  onClose();
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#177F9B] hover:underline"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
              </button>
            </div>
            <div className="mt-2 space-y-1">
              {state.janzzs.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => {
                    onNavigateWorkspace('janzz', 'form', j.id);
                    onClose();
                  }}
                  className={`flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-xs font-medium transition-colors ${
                    j.id === activeJanzz.id && state.activeJourney === 'janzz'
                      ? 'bg-slate-100 font-semibold text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{generateJanzzTitle(j)}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {j.publishStatus === 'published' ? 'Live' : 'Draft'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Drawer Footer: Reset to New */}
        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => {
              onResetToNew();
              onClose();
            }}
            className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
            <span>Reset to new session</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
