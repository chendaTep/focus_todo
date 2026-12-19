import { useEffect, useMemo, useRef, useState } from "react";
import {
  MODES,
  MODE_ORDER,
  PRESETS,
  fmtClock,
  fmtTimeOfDay,
} from "../utils/constants";
import { playChime } from "../utils/audio";
import {
  CheckIcon,
  CloseIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ResetIcon,
  SkipIcon,
  SlidersIcon,
  WavesIcon,
} from "./Icons";

function Stepper({ label, value, min = 1, max = 90, unit = "m", onChange }) {
  const clamp = (n) => Math.max(min, Math.min(max, n));
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm text-[var(--text-secondary)]">{label}</span>
      <div className="flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-0.5">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-35"
        >
          <MinusIcon />
        </button>
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const parsed = parseInt(e.target.value, 10);
            if (!Number.isNaN(parsed)) onChange(clamp(parsed));
          }}
          className="w-11 bg-transparent text-center text-sm font-semibold tabular-nums text-[var(--text-primary)] focus:outline-none"
        />
        <span className="pr-1 text-xs text-[var(--text-muted)]">{unit}</span>
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-35"
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className="flex w-full items-center justify-between gap-3 py-1.5 text-left"
    >
      <div>
        <div className="text-sm text-[var(--text-primary)]">{label}</div>
        {hint && <div className="text-xs text-[var(--text-muted)]">{hint}</div>}
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-emerald-600 dark:bg-emerald-500" : "bg-stone-300 dark:bg-stone-700"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-4.5" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export default function Timer({
  mode,
  left,
  total,
  running,
  completedCycle,
  settings,
  activeTask,
  zen,
  onToggleRun,
  onReset,
  onSkip,
  onFinishEarly,
  onSwitchMode,
  onClearTask,
  onUpdateSettings,
  onToggleZen,
  onTestSound,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const settingsRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const onClick = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [settingsOpen]);

  const theme = MODES[mode];
  const progress = total > 0 ? Math.min(1, Math.max(0, 1 - left / total)) : 0;
  const elapsedSeconds = Math.max(0, total - left);
  const canLogEarly = mode === "focus" && elapsedSeconds >= 60;

  // Radial ring geometry
  const size = 280;
  const center = size / 2;
  const R = 112;
  const C = 2 * Math.PI * R;
  const remainingFraction = total > 0 ? Math.max(0, Math.min(1, left / total)) : 1;
  const angleRad = (remainingFraction * 360 - 90) * (Math.PI / 180);
  const tipX = center + R * Math.cos(angleRad);
  const tipY = center + R * Math.sin(angleRad);

  const ticks = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => {
      const a = (i * 6 - 90) * (Math.PI / 180);
      const isMajor = i % 5 === 0;
      const inner = isMajor ? 124 : 127;
      const outer = isMajor ? 132 : 131;
      return {
        i,
        isMajor,
        x1: center + inner * Math.cos(a),
        y1: center + inner * Math.sin(a),
        x2: center + outer * Math.cos(a),
        y2: center + outer * Math.sin(a),
      };
    });
  }, []);

  const etaLabel = useMemo(() => {
    if (left <= 0) return "";
    return fmtTimeOfDay(nowTick + left * 1000);
  }, [nowTick, left]);

  const activePreset = PRESETS.find(
    (p) =>
      p.focus === settings.focus &&
      p.short === settings.short &&
      p.long === settings.long
  )?.id;

  const ambientModes = [
    { id: "off", label: "Off" },
    { id: "rain", label: "Rain" },
    { id: "brown", label: "Warm Noise" },
  ];

  const handleNotificationToggle = async (nextVal) => {
    if (!nextVal) {
      onUpdateSettings({ notifications: false });
      return;
    }
    if (typeof Notification === "undefined") {
      onUpdateSettings({ notifications: false });
      return;
    }
    if (Notification.permission === "granted") {
      onUpdateSettings({ notifications: true });
      return;
    }
    const perm = await Notification.requestPermission();
    onUpdateSettings({ notifications: perm === "granted" });
  };

  return (
    <section
      className={`surface-card relative rounded-3xl transition-all duration-300 ${
        zen ? "mx-auto w-full max-w-xl p-7 sm:p-10" : "p-5 sm:p-7"
      }`}
    >
      {/* Top toolbar: Mode switcher + Settings / Zen */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="surface-subtle inline-grid grid-cols-3 rounded-2xl p-1"
          role="tablist"
          aria-label="Timer mode"
        >
          {MODE_ORDER.map((m) => {
            const active = m === mode;
            const mt = MODES[m];
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSwitchMode(m)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 sm:px-3.5 sm:text-[13px] ${
                  active
                    ? `bg-[var(--bg-surface)] shadow-sm ${mt.pillText}`
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="hidden sm:inline">{mt.label}</span>
                <span className="sm:hidden">{mt.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5" ref={settingsRef}>
          <button
            type="button"
            onClick={onToggleZen}
            title={zen ? "Exit Zen mode (Z)" : "Zen focus mode (Z)"}
            aria-label={zen ? "Exit Zen mode" : "Enter Zen mode"}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] transition ${
              zen
                ? `${theme.pillBg} ${theme.pillText}`
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            {zen ? <MinimizeIcon /> : <MaximizeIcon />}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            title="Timer settings"
            aria-label="Timer settings"
            aria-expanded={settingsOpen}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-soft)] transition ${
              settingsOpen
                ? `${theme.pillBg} ${theme.pillText}`
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            <SlidersIcon />
          </button>

          {settingsOpen && (
            <div className="animate-pop-in absolute right-4 top-16 z-30 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-2xl sm:right-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Timer Settings
                </h3>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close settings"
                  className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Presets */}
              <div className="mb-3">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Presets
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PRESETS.map((p) => {
                    const isActive = activePreset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            focus: p.focus,
                            short: p.short,
                            long: p.long,
                          })
                        }
                        className={`rounded-xl border px-2 py-2 text-center transition ${
                          isActive
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-[var(--border-soft)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <div className="text-xs font-semibold">{p.label}</div>
                        <div className="text-[10px] opacity-75">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-[var(--border-soft)]">
                <div className="pb-2">
                  <Stepper
                    label="Focus"
                    value={settings.focus}
                    onChange={(v) => onUpdateSettings({ focus: v })}
                  />
                  <Stepper
                    label="Short break"
                    value={settings.short}
                    onChange={(v) => onUpdateSettings({ short: v })}
                  />
                  <Stepper
                    label="Long break"
                    value={settings.long}
                    onChange={(v) => onUpdateSettings({ long: v })}
                  />
                  <Stepper
                    label="Long break every"
                    value={settings.longEvery}
                    min={2}
                    max={8}
                    unit="x"
                    onChange={(v) => onUpdateSettings({ longEvery: v })}
                  />
                  <Stepper
                    label="Daily goal"
                    value={settings.dailyGoal}
                    min={1}
                    max={20}
                    unit="rnd"
                    onChange={(v) => onUpdateSettings({ dailyGoal: v })}
                  />
                </div>

                <div className="py-2">
                  <Toggle
                    label="Auto-start breaks"
                    checked={settings.autoStartBreaks}
                    onChange={(v) => onUpdateSettings({ autoStartBreaks: v })}
                  />
                  <Toggle
                    label="Auto-start focus"
                    checked={settings.autoStartFocus}
                    onChange={(v) => onUpdateSettings({ autoStartFocus: v })}
                  />
                  <Toggle
                    label="Completion chime"
                    checked={settings.soundEnabled}
                    onChange={(v) => onUpdateSettings({ soundEnabled: v })}
                  />
                  {settings.soundEnabled && (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {["bell", "chime", "soft"].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            onUpdateSettings({ chime: c });
                            playChime(c);
                          }}
                          className={`flex-1 rounded-lg border px-2 py-1 text-xs font-medium capitalize transition ${
                            settings.chime === c
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-[var(--border-soft)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={onTestSound}
                        title="Preview sound"
                        className="rounded-lg border border-[var(--border-soft)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      >
                        Test
                      </button>
                    </div>
                  )}
                  <div className="mt-1">
                    <Toggle
                      label="Desktop notifications"
                      hint="Alert when a round ends"
                      checked={settings.notifications}
                      onChange={handleNotificationToggle}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Radial Timer Display */}
      <div className={`relative mx-auto mt-5 flex items-center justify-center ${zen ? "h-80 w-80" : "h-68 w-68 sm:h-72 sm:w-72"}`}>
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id={`timer-grad-${mode}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={theme.ringStart} />
              <stop offset="100%" stopColor={theme.ringEnd} />
            </linearGradient>
          </defs>

          {/* Subtle outer dial ticks */}
          <g>
            {ticks.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="currentColor"
                strokeWidth={t.isMajor ? 1.8 : 1}
                strokeLinecap="round"
                className={
                  t.isMajor
                    ? "text-stone-300 dark:text-stone-700"
                    : "text-stone-200 dark:text-stone-800"
                }
              />
            ))}
          </g>

          {/* Track ring */}
          <circle
            cx={center}
            cy={center}
            r={R}
            fill="none"
            strokeWidth="10"
            className="stroke-stone-200/80 dark:stroke-stone-800/90"
          />

          {/* Progress ring */}
          <circle
            cx={center}
            cy={center}
            r={R}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            stroke={`url(#timer-grad-${mode})`}
            strokeDasharray={C}
            strokeDashoffset={C - C * remainingFraction}
            transform={`rotate(-90 ${center} ${center})`}
            className={`transition-[stroke-dashoffset] duration-300 ease-linear ${
              running ? theme.ringGlow : ""
            }`}
          />

          {/* Glowing tip indicator dot */}
          {remainingFraction > 0.01 && (
            <circle
              cx={tipX}
              cy={tipY}
              r={running ? 6.5 : 5}
              fill={theme.accentLight}
              className="stroke-[var(--bg-surface)] transition-all duration-300"
              strokeWidth="2.5"
            />
          )}
        </svg>

        {/* Center text readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <span
            className={`mb-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${theme.pillBg} ${theme.pillText}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${theme.dotClass} ${
                running ? "animate-soft-pulse" : ""
              }`}
            />
            {running ? (mode === "focus" ? "Focusing" : "Resting") : theme.label}
          </span>

          <div
            className={`font-display font-bold leading-none tracking-tight tabular-nums text-[var(--text-primary)] ${
              zen ? "text-[4.25rem]" : "text-[3.6rem] sm:text-[4rem]"
            }`}
          >
            {fmtClock(left)}
          </div>

          <div className="mt-2.5 text-xs font-medium text-[var(--text-muted)]">
            {running ? `Ends at ${etaLabel}` : left < total ? "Paused" : theme.prompt}
          </div>

          {/* Pomodoro cycle dots */}
          <div
            className="mt-3 flex items-center gap-1.5"
            title={`Round ${(completedCycle % settings.longEvery) + 1} of ${settings.longEvery}`}
          >
            {Array.from({ length: settings.longEvery }, (_, i) => {
              const done = i < completedCycle % settings.longEvery;
              const isCurrent =
                mode === "focus" && i === completedCycle % settings.longEvery;
              return (
                <span
                  key={i}
                  className={`h-2 w-2 rounded-full transition-all duration-300 ${
                    done
                      ? `${theme.dotClass} scale-100`
                      : isCurrent && running
                        ? `${theme.dotClass} animate-soft-pulse scale-110 ring-2 ring-current/20`
                        : "bg-stone-300/80 dark:bg-stone-700"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Task Chip */}
      <div className="mt-4 flex justify-center">
        {activeTask ? (
          <div className="group flex max-w-full items-center gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm transition hover:border-[var(--border-strong)]">
            <span className={`h-2 w-2 shrink-0 rounded-full ${theme.dotClass}`} />
            <span className="truncate font-medium text-[var(--text-primary)]">
              {activeTask.title}
            </span>
            {activeTask.rounds > 0 && (
              <span className="shrink-0 rounded-md bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
                {activeTask.rounds} rnd
              </span>
            )}
            <button
              type="button"
              onClick={onClearTask}
              aria-label="Clear active task"
              className="ml-0.5 shrink-0 rounded-md p-0.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] px-3.5 py-2 text-xs text-[var(--text-muted)]">
            Pick a task from your list to track this round
          </div>
        )}
      </div>

      {/* Primary Controls */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onReset}
          disabled={left === total && !running}
          title="Reset timer (R)"
          aria-label="Reset timer"
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-95 disabled:opacity-35"
        >
          <ResetIcon className="h-4.5 w-4.5" />
        </button>

        <button
          type="button"
          onClick={onToggleRun}
          className={`flex h-14 min-w-[164px] items-center justify-center gap-2.5 rounded-2xl px-7 font-display text-base font-bold transition-all duration-150 hover:scale-[1.02] active:scale-[0.98] ${theme.buttonClass}`}
        >
          {running ? (
            <>
              <PauseIcon filled className="h-5 w-5" />
              Pause
            </>
          ) : (
            <>
              <PlayIcon filled className="h-5 w-5" />
              {left < total ? "Resume" : "Start"}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSkip}
          title="Skip to next phase (S)"
          aria-label="Skip to next phase"
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-95"
        >
          <SkipIcon className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Finish Early & Log button when paused/running >= 1 min into focus */}
      {canLogEarly && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={onFinishEarly}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-300"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            Finish & log {Math.max(1, Math.floor(elapsedSeconds / 60))} min
          </button>
        </div>
      )}

      {/* Ambient Sound Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 border-t border-[var(--border-soft)] pt-4">
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
          <WavesIcon className="h-3.5 w-3.5" />
          Ambient
        </span>
        {ambientModes.map((a) => {
          const active = settings.ambient === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onUpdateSettings({ ambient: a.id })}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? "bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {a.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
