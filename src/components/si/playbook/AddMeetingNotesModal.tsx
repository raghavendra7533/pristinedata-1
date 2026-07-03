import { useState } from "react";
import { Icon } from "@iconify/react";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (notes: string) => void;
  connectedNotetaker?: string | null;
  onConnectNotetaker?: () => void;
}

export function AddMeetingNotesModal({ open, onClose, onSave, connectedNotetaker, onConnectNotetaker }: Props) {
  const [notes, setNotes] = useState("");
  const [syncing, setSyncing] = useState(false);

  if (!open) return null;

  function handleSave() {
    if (!notes.trim()) return;
    onSave(notes.trim());
    setNotes("");
  }

  function handleSync() {
    if (!connectedNotetaker) return;
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      onSave(`Synced from ${connectedNotetaker}.`);
      setNotes("");
    }, 1500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative z-10 w-full max-w-lg rounded-2xl border border-[--si-card-border] shadow-xl overflow-hidden"
        style={{ backgroundColor: "var(--si-card-bg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-[--si-card-border]">
          <div className="flex items-center gap-2">
            <Icon icon="solar:notes-linear" className="w-5 h-5 text-[--si-primary]" />
            <span className="text-sm font-semibold text-[--si-text-primary]">Add Meeting Notes</span>
          </div>
          <button onClick={onClose} className="text-[--si-text-muted] hover:text-[--si-text-primary] transition-colors">
            <Icon icon="solar:close-circle-linear" className="w-5 h-5" />
          </button>
        </div>

        {syncing ? (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <svg className="w-6 h-6 animate-spin text-[--si-primary]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm text-[--si-text-secondary]">Syncing notes from {connectedNotetaker}…</p>
          </div>
        ) : (
          <div className="p-6 flex flex-col gap-4">
            {connectedNotetaker ? (
              <button
                onClick={handleSync}
                className="flex items-center justify-between gap-3 rounded-xl border border-[--si-primary]/25 bg-[--si-primary]/5 px-4 py-3 text-left hover:bg-[--si-primary]/10 transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-[--si-primary]">
                  <Icon icon="solar:refresh-circle-linear" className="w-4 h-4" />
                  Sync {connectedNotetaker}
                </span>
                <Icon icon="solar:arrow-right-linear" className="w-4 h-4 text-[--si-primary]" />
              </button>
            ) : (
              <button
                onClick={onConnectNotetaker}
                className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[--si-card-border] px-4 py-3 text-left hover:bg-[--si-bg] transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-[--si-text-secondary]">
                  <Icon icon="solar:link-circle-linear" className="w-4 h-4" />
                  Connect a notetaker to auto-sync notes
                </span>
                <span className="text-xs font-semibold text-[--si-primary]">Connect Notetaker</span>
              </button>
            )}

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[--si-card-border]" />
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[--si-text-muted]">Or add manually</span>
              <div className="flex-1 h-px bg-[--si-card-border]" />
            </div>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Discussed budget timeline, champion is Sarah Chen, blocker is procurement sign-off..."
              rows={6}
              className="w-full rounded-xl border border-[--si-card-border] bg-white px-3 py-2 text-sm text-[--si-text-primary] placeholder:text-gray-400 focus:outline-none focus:border-[--si-primary] focus:ring-1 focus:ring-[--si-primary]/30 transition-colors resize-none"
            />
            <div className="flex items-center justify-between pt-1">
              <button onClick={onClose} className="text-sm text-[--si-text-muted] hover:text-[--si-text-primary] transition-colors">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!notes.trim()}
                className="flex items-center gap-1.5 rounded-full bg-[--si-primary] text-white px-5 py-2 text-sm font-medium hover:bg-[--si-primary-hover] transition-colors disabled:opacity-50"
              >
                <Icon icon="solar:magic-stick-3-linear" className="w-4 h-4" />
                Save & Generate Next Actions
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
