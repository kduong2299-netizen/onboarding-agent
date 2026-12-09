import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Clock,
  FileText,
  FolderPlus,
  Lock,
  Mic,
  Pencil,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { FieldEntry, FieldKey, FieldRegistryItem } from '../types/onboarding';

interface FieldCardProps {
  registry: FieldRegistryItem;
  entry?: FieldEntry;
  isListeningTarget: boolean;
  isJustUpdated?: boolean;
  residenceSuggestion?: string;
  onFocusTarget: (key: FieldKey) => void;
  onConfirmDraft: (key: FieldKey) => void;
  onQuickSaveTyped: (key: FieldKey, val: string) => void;
  onParkField: (key: FieldKey) => void;
  onOpenManualEdit: (key: FieldKey) => void;
  onRequestRemoveValue: (key: FieldKey, itemText?: string) => void;
  onAttachMockFile: (key: FieldKey, label: string) => void;
  onChooseSensitivePreferNot: (key: FieldKey) => void;
}

export const FieldCard: React.FC<FieldCardProps> = ({
  registry,
  entry,
  isListeningTarget,
  isJustUpdated = false,
  residenceSuggestion,
  onFocusTarget,
  onConfirmDraft,
  onQuickSaveTyped,
  onParkField,
  onOpenManualEdit,
  onRequestRemoveValue,
  onAttachMockFile,
  onChooseSensitivePreferNot,
}) => {
  const status = isListeningTarget
    ? 'listening'
    : entry?.status || 'empty';

  const hasValue = Boolean(entry?.value?.trim()) || Boolean(entry?.items && entry.items.length > 0);
  const requiresManualFill = Boolean(registry.typedOnly || entry?.forceTypingReason || registry.sensitivePrivate);

  const renderStatusLabel = () => {
    if (registry.sensitivePrivate) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
          <Lock className="h-3.5 w-3.5 text-slate-500" />
          <span>Optional · private</span>
        </span>
      );
    }
    switch (status) {
      case 'listening':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0C587C]">
            <Mic className="h-3.5 w-3.5 text-[#177F9B]" />
            <span>Listening target</span>
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Confirmed</span>
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#177F9B]">
            <FileText className="h-3.5 w-3.5" />
            <span>Draft · verify</span>
          </span>
        );
      case 'needs_look':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            <span>Check this</span>
          </span>
        );
      case 'parked':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            <span>Parked</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <CircleDashed className="h-3.5 w-3.5" />
            <span>Empty</span>
          </span>
        );
    }
  };

  const sourceLabel = entry?.source
    ? {
        cv: 'From CV',
        voice: 'Voice',
        typed: 'Typed',
        reused: 'Reused',
        inferred: 'Derived',
        chip: 'Selected',
      }[entry.source]
    : null;

  const chipItems = entry?.items && entry.items.length > 0 ? entry.items : null;

  return (
    <div
      className={`rounded-xl border bg-white p-4 transition-all duration-200 sm:p-5 ${
        isJustUpdated
          ? 'border-[#36A8B8] bg-[#EFFAFD] ring-2 ring-[#36A8B8]/40'
          : isListeningTarget
            ? 'border-[#177F9B] bg-[#F2FAFC]'
            : status === 'needs_look'
              ? 'border-amber-300 bg-amber-50/35'
              : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {registry.label}
              {registry.requiredInT1 && (
                <span className="ml-0.5 text-rose-600" aria-label="required">
                  *
                </span>
              )}
            </h3>
            {isJustUpdated && (
              <span className="text-[11px] font-semibold text-[#177F9B]">
                Synced
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {renderStatusLabel()}
            {sourceLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    entry?.source === 'cv'
                      ? 'inline-flex items-center gap-1 font-medium text-[#0C587C]'
                      : ''
                  }
                >
                  {entry?.source === 'cv' && <FileText className="h-3 w-3" />}
                  <span>{sourceLabel}</span>
                </span>
              </>
            )}
            {registry.typedOnly && (
              <>
                <span aria-hidden="true">·</span>
                <span>Manual fill required</span>
              </>
            )}
            {(entry?.checkReason || entry?.forceTypingReason) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-800">
                  {entry.checkReason || entry.forceTypingReason}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isListeningTarget && !registry.sensitivePrivate && !registry.typedOnly && (
            <button
              type="button"
              onClick={() => onFocusTarget(registry.key)}
              className="min-h-[36px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium text-[#177F9B] transition-all hover:bg-[#177F9B]/10 active:scale-[0.97]"
              title="Ask AJ about this field"
            >
              Ask AJ
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenManualEdit(registry.key)}
            className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.97] whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>Fill manually</span>
          </button>
        </div>
      </div>

      {/* Minor review warning (FR-63) */}
      {entry?.flaggedMinorReview && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Flagged for review: stated age appears under 18. Underage onboarding policy applies before publishing.
        </div>
      )}

      {/* Clickable Manual Form Trigger Row when empty (opens Bottom Sheet) */}
      {!hasValue && !registry.sensitivePrivate && (
        <button
          type="button"
          onClick={() => onOpenManualEdit(registry.key)}
          className="mt-3 flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FBFC] px-3.5 py-2 text-left text-sm text-slate-500 transition-all hover:border-[#36A8B8] hover:bg-white hover:text-slate-800 active:scale-[0.99]"
        >
          <span className="truncate">
            {requiresManualFill
              ? `Tap to enter ${registry.label.toLowerCase()} manually`
              : `Tap to fill ${registry.label.toLowerCase()}`}
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </button>
      )}

      {/* Value Display (Figma Teal Gradient Chips or Clickable Card Field) */}
      {hasValue && (
        <div className="mt-3 space-y-2">
          {chipItems ? (
            <div className="flex flex-col gap-2">
              {chipItems.map((itemText) => (
                <div
                  key={itemText}
                  onClick={() => onOpenManualEdit(registry.key)}
                  className="janzz-chip-gradient flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-white shadow-xs transition-transform active:scale-[0.99]"
                >
                  <span className="truncate">{itemText}</span>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onOpenManualEdit(registry.key)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-white/90 hover:bg-white/15"
                      aria-label={`Edit ${itemText}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestRemoveValue(registry.key, itemText)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-white/90 hover:bg-white/15"
                      aria-label={`Remove ${itemText}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              onClick={() => onOpenManualEdit(registry.key)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#F8FBFC] px-3.5 py-2.5 transition-colors hover:border-[#36A8B8] hover:bg-white"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{entry?.value}</p>
                {entry?.meta?.note && (
                  <p className="mt-1 text-xs text-slate-600">{entry.meta.note}</p>
                )}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestRemoveValue(registry.key);
                }}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                aria-label={`Remove ${registry.label}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Attachments if any */}
          {entry?.meta?.attachments && entry.meta.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs text-slate-600">
              {entry.meta.attachments.map((att) => (
                <span key={att} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                  <FileText className="h-3.5 w-3.5 text-[#177F9B]" />
                  <span>{att}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Verify / Confirm action for drafts & needs_look (FR-22, FR-50) */}
      {hasValue && !entry?.confirmed && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onConfirmDraft(registry.key)}
            className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#116880] active:scale-[0.98]"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Confirm value</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenManualEdit(registry.key)}
            className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98]"
          >
            Edit in sheet
          </button>
        </div>
      )}

      {/* Residence quick-chip for Desired Work Place (FR-42) */}
      {registry.key === 'desiredWorkPlace' &&
        !hasValue &&
        residenceSuggestion && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickSaveTyped('desiredWorkPlace', residenceSuggestion)}
              className="min-h-[40px] cursor-pointer rounded-lg border border-[#36A8B8] bg-[#36A8B8]/8 px-3 py-1.5 text-xs font-semibold text-[#0C587C] transition-all hover:bg-[#36A8B8]/15 active:scale-[0.98]"
            >
              Use my residence: {residenceSuggestion}
            </button>
          </div>
        )}

      {/* Figma dashed file attach buttons */}
      {registry.hasFileAttach && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onAttachMockFile(registry.key, `${registry.key}-certificate.pdf`)}
            className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#36A8B8] bg-white px-3 py-2 text-xs font-semibold text-[#177F9B] transition-all hover:bg-[#F2FAFC] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Attach file</span>
          </button>
          <button
            type="button"
            onClick={() => onAttachMockFile(registry.key, `${registry.key}-media-doc.jpg`)}
            className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#36A8B8] bg-white px-3 py-2 text-xs font-semibold text-[#177F9B] transition-all hover:bg-[#F2FAFC] active:scale-[0.98]"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Add from media section</span>
          </button>
        </div>
      )}

      {/* Skip action */}
      {!hasValue && !registry.typedOnly && !registry.sensitivePrivate && status !== 'parked' && (
        <div className="mt-2.5 flex items-center justify-end text-xs">
          <button
            type="button"
            onClick={() => onParkField(registry.key)}
            className="cursor-pointer font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
          >
            Skip for now
          </button>
        </div>
      )}

      {/* Sensitive Optional · Private equal-choice controls (FR-60) */}
      {registry.sensitivePrivate && !hasValue && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenManualEdit(registry.key)}
            className="min-h-[40px] cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition-all hover:bg-slate-50 active:scale-[0.98]"
          >
            Choose privately
          </button>
          <button
            type="button"
            onClick={() => onChooseSensitivePreferNot(registry.key)}
            className="min-h-[40px] cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98]"
          >
            Prefer not to say
          </button>
        </div>
      )}
    </div>
  );
};
