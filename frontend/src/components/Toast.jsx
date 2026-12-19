import { AlertIcon, CloseIcon, SaveCheckIcon } from "./Icons";

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col gap-2 px-4 sm:left-auto sm:right-5 sm:translate-x-0 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const isError = t.kind === "error";
        return (
          <div
            key={t.id}
            className={`animate-pop-in pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm shadow-xl backdrop-blur-md ${
              isError
                ? "border-red-500/30 bg-red-50/95 text-red-900 dark:bg-red-950/90 dark:text-red-100"
                : "border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)]"
            }`}
          >
            {isError ? (
              <AlertIcon className="h-4.5 w-4.5 shrink-0 text-red-500" />
            ) : (
              <SaveCheckIcon className="h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            )}

            <div className="min-w-0 flex-1">
              <div className="font-semibold leading-snug">{t.title}</div>
              {t.body && (
                <div className="text-xs text-[var(--text-muted)]">{t.body}</div>
              )}
            </div>

            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action.onClick();
                  onDismiss(t.id);
                }}
                className="shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400"
              >
                {t.action.label}
              </button>
            )}

            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
