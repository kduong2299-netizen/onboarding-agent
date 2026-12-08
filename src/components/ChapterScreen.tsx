import React from 'react';
import { ChevronLeft, HelpCircle, List, SkipBack, Smile } from 'lucide-react';
import { AjMascot } from './AjMascot';

interface ChapterScreenProps {
  headerTitle: string;
  headline: string;
  subtitle: string;
  ctaLabel: string;
  theme: 'profile' | 'key_details' | 'contract';
  onStart: () => void;
  onBack: () => void;
  onFillMyself: () => void;
  onOpenOverview: () => void;
  onOpenHelp: () => void;
}

export const ChapterScreen: React.FC<ChapterScreenProps> = ({
  headerTitle,
  headline,
  subtitle,
  ctaLabel,
  theme,
  onStart,
  onBack,
  onFillMyself,
  onOpenOverview,
  onOpenHelp,
}) => {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F8FA]">
      {/* Figma-matched clean white top app bar */}
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100"
          aria-label="Back"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-base font-semibold text-slate-900">{headerTitle}</h1>
        <button
          type="button"
          onClick={onOpenHelp}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100"
          aria-label="Help and guide"
        >
          <HelpCircle className="h-5 w-5" />
        </button>
      </header>

      {/* Main full-bleed JANZZ Ocean Teal Stage */}
      <main className="janzz-stage-gradient flex flex-1 flex-col items-center justify-center px-6 py-10 text-center text-white">
        <div className="mx-auto flex w-full max-w-lg flex-col items-center">
          <AjMascot variant="hero" mood="happy" heroTheme={theme} />

          <h2 className="mt-6 font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-4xl">
            {headline}
          </h2>
          <p className="mt-3 max-w-md text-base leading-relaxed text-white/90">{subtitle}</p>

          <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
            <button
              type="button"
              onClick={onStart}
              className="min-h-[48px] w-full cursor-pointer rounded-md border border-white/25 bg-[#3CB2C2] px-6 py-3 font-display text-base font-semibold text-white shadow-lg shadow-[#073D5A]/20 transition-all hover:bg-[#45C0D0] active:scale-[0.99]"
            >
              {ctaLabel}
            </button>
            <button
              type="button"
              onClick={onFillMyself}
              className="min-h-[44px] w-full cursor-pointer rounded-md px-4 py-2 text-sm font-medium text-white/85 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              Prefer to fill fields directly myself
            </button>
          </div>
        </div>
      </main>

      {/* Figma-matched 3-button dark teal bottom dock */}
      <footer className="janzz-dock-bg border-t border-white/10 px-6 py-3">
        <div className="mx-auto flex max-w-md items-center justify-around">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="Previous step"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <span className="h-6 w-px bg-white/25" aria-hidden="true" />
          <button
            type="button"
            onClick={onOpenOverview}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="Tier progress overview"
          >
            <List className="h-4 w-4" />
          </button>
          <span className="h-6 w-px bg-white/25" aria-hidden="true" />
          <button
            type="button"
            onClick={onOpenHelp}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="AJ assistance info"
          >
            <Smile className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
