import { useEffect } from "react";
import { CloseIcon, KeyboardIcon } from "./Icons";

const SHORTCUTS = [
  { keys: ["Space"], desc: "Start or pause timer" },
  { keys: ["R"], desc: "Reset current round" },
  { keys: ["S"], desc: "Skip to next phase" },
  { keys: ["1", "2", "3"], desc: "Switch Focus / Short / Long" },
  { keys: ["N"], desc: "Focus new task input" },
  { keys: ["Z"], desc: "Toggle Zen focus mode" },
  { keys: ["M"], desc: "Mute / unmute chime" },
  { keys: ["?"], desc: "Show this shortcuts guide" },
  { keys: ["Esc"], desc: "Exit Zen mode or close dialog" },
];

export default function ShortcutsModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)]">
              <KeyboardIcon />
            </div>
            <h2 id="shortcuts-title" className="font-display text-base font-bold text-[var(--text-primary)]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="rounded-xl p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon />
          </button>
        </div>

        <ul className="divide-y divide-[var(--border-soft)]">
          {SHORTCUTS.map((item) => (
            <li
              key={item.desc}
              className="flex items-center justify-between gap-3 py-2 text-sm"
            >
              <span className="text-[var(--text-secondary)]">{item.desc}</span>
              <span className="flex items-center gap-1">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 font-sans text-[11px] font-semibold text-[var(--text-primary)] shadow-[0_1px_0_rgba(0,0,0,0.08)]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
