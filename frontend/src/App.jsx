import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import Timer from "./components/Timer";
import Tasks from "./components/Tasks";
import Stats from "./components/Stats";
import ShortcutsModal from "./components/ShortcutsModal";
import ToastStack from "./components/Toast";
import {
  AlertIcon,
  BrandMark,
  FlameIcon,
  KeyboardIcon,
  MoonIcon,
  SunIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from "./components/Icons";
import {
  DEFAULT_SETTINGS,
  MODES,
  fmtClock,
  loadStored,
  saveStored,
} from "./utils/constants";
import {
  playChime,
  sendBrowserNotification,
  setAmbientSound,
  stopAmbient,
} from "./utils/audio";

const SETTINGS_KEY = "focus-todo-settings";
const THEME_KEY = "focus-todo-theme";
const ACTIVE_TASK_KEY = "focus-todo-active-task";

function modeMinutes(mode, settings) {
  if (mode === "focus") return settings.focus;
  if (mode === "short") return settings.short;
  return settings.long;
}

export default function App() {
  const [settings, setSettings] = useState(() => loadStored(SETTINGS_KEY, DEFAULT_SETTINGS));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [zen, setZen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(true);

  const [activeTaskId, setActiveTaskId] = useState(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_TASK_KEY);
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });

  const [mode, setMode] = useState("focus");
  const [left, setLeft] = useState(() => settings.focus * 60);
  const [running, setRunning] = useState(false);
  const [completedCycle, setCompletedCycle] = useState(0);

  const [toasts, setToasts] = useState([]);
  const endAtRef = useRef(0);
  const taskInputRef = useRef(null);
  const pendingDeletesRef = useRef(new Map());
  const toastSeqRef = useRef(1);

  const total = modeMinutes(mode, settings) * 60;
  const theme = MODES[mode];

  // Push toast notification
  const pushToast = useCallback((toast, durationMs = 4500) => {
    const id = toastSeqRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, ...toast }]);
    if (durationMs > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    }
    return id;
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load data from backend
  const load = useCallback(async () => {
    try {
      const [t, s, r] = await Promise.all([
        api.tasks(),
        api.stats(),
        api.recentSessions(8).catch(() => []),
      ]);
      // Hide tasks currently awaiting undo deletion
      const pendingIds = new Set(pendingDeletesRef.current.keys());
      setTasks(t.filter((item) => !pendingIds.has(item.id)));
      setStats(s);
      setRecent(Array.isArray(r) ? r : []);
      setError("");
      setConnected(true);
    } catch {
      setConnected(false);
      setError("Can't reach the backend on port 8000. Make sure FastAPI and MySQL are running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      stopAmbient();
      pendingDeletesRef.current.forEach(({ timer }) => clearTimeout(timer));
    };
  }, [load]);

  // Persist theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {}
  }, [dark]);

  // Persist settings
  useEffect(() => {
    saveStored(SETTINGS_KEY, settings);
  }, [settings]);

  // Persist active task id
  useEffect(() => {
    try {
      if (activeTaskId) localStorage.setItem(ACTIVE_TASK_KEY, String(activeTaskId));
      else localStorage.removeItem(ACTIVE_TASK_KEY);
    } catch {}
  }, [activeTaskId]);

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId && !t.done) || null,
    [tasks, activeTaskId]
  );

  // Sync ambient sound with running focus session
  useEffect(() => {
    if (running && mode === "focus" && settings.ambient !== "off") {
      setAmbientSound(settings.ambient);
    } else {
      stopAmbient();
    }
  }, [running, mode, settings.ambient]);

  // Update browser tab title
  useEffect(() => {
    if (running) {
      document.title = `${fmtClock(left)} · ${theme.shortLabel} — Focus To-Do`;
    } else {
      document.title = "Focus To-Do";
    }
  }, [left, running, theme.shortLabel]);

  // Save a completed focus session to backend
  const logFocusSession = useCallback(
    async (minutes, taskId) => {
      const mins = Math.max(1, Math.round(minutes));
      try {
        await api.addSession({ task_id: taskId || null, minutes: mins });
        await load();
        return true;
      } catch {
        pushToast({
          kind: "error",
          title: "Couldn't save focus session",
          body: "Check that the backend is reachable.",
        });
        return false;
      }
    },
    [load, pushToast]
  );

  // Transition to a mode cleanly
  const switchMode = useCallback(
    (nextMode, autoStart = false) => {
      const nextSeconds = modeMinutes(nextMode, settings) * 60;
      setMode(nextMode);
      setLeft(nextSeconds);
      if (autoStart) {
        endAtRef.current = Date.now() + nextSeconds * 1000;
        setRunning(true);
      } else {
        setRunning(false);
      }
    },
    [settings]
  );

  // Complete current phase
  const handlePhaseComplete = useCallback(
    async ({ logEarlyMinutes = null } = {}) => {
      setRunning(false);

      if (mode === "focus") {
        const loggedMins = logEarlyMinutes ?? settings.focus;
        const nextCycle = completedCycle + 1;
        setCompletedCycle(nextCycle);
        const nextMode = nextCycle % settings.longEvery === 0 ? "long" : "short";

        if (settings.soundEnabled) playChime(settings.chime);
        if (settings.notifications) {
          sendBrowserNotification(
            "Focus round complete!",
            `Logged ${loggedMins} min. Time for a ${nextMode === "long" ? "long" : "short"} break.`
          );
        }

        await logFocusSession(loggedMins, activeTask?.id ?? null);

        const auto = settings.autoStartBreaks;
        switchMode(nextMode, auto);

        pushToast(
          {
            title: `Focus round complete · +${loggedMins} min`,
            body: activeTask ? `Logged to "${activeTask.title}"` : "Saved to your stats",
            action: auto
              ? undefined
              : {
                  label: nextMode === "long" ? "Start long break" : "Start break",
                  onClick: () => {
                    const sec = modeMinutes(nextMode, settings) * 60;
                    endAtRef.current = Date.now() + sec * 1000;
                    setLeft(sec);
                    setRunning(true);
                  },
                },
          },
          7000
        );
      } else {
        if (settings.soundEnabled) playChime(settings.chime);
        if (settings.notifications) {
          sendBrowserNotification("Break finished", "Ready to jump back into focus?");
        }

        const auto = settings.autoStartFocus;
        switchMode("focus", auto);

        pushToast(
          {
            title: "Break's over",
            body: "Ready for your next focus round?",
            action: auto
              ? undefined
              : {
                  label: "Start focus",
                  onClick: () => {
                    const sec = settings.focus * 60;
                    endAtRef.current = Date.now() + sec * 1000;
                    setLeft(sec);
                    setRunning(true);
                  },
                },
          },
          6000
        );
      }
    },
    [
      mode,
      settings,
      completedCycle,
      activeTask,
      logFocusSession,
      switchMode,
      pushToast,
    ]
  );

  // Accurate drift-free timer interval
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const remaining = Math.round((endAtRef.current - Date.now()) / 1000);
      if (remaining > 0) {
        setLeft(remaining);
      } else {
        setLeft(0);
        handlePhaseComplete();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, handlePhaseComplete]);

  const toggleRun = useCallback(() => {
    if (running) {
      setRunning(false);
    } else {
      endAtRef.current = Date.now() + left * 1000;
      setRunning(true);
    }
  }, [running, left]);

  const resetTimer = useCallback(() => {
    setRunning(false);
    setLeft(modeMinutes(mode, settings) * 60);
  }, [mode, settings]);

  const skipPhase = useCallback(() => {
    setRunning(false);
    if (mode === "focus") {
      const nextMode = (completedCycle + 1) % settings.longEvery === 0 ? "long" : "short";
      switchMode(nextMode, false);
    } else {
      switchMode("focus", false);
    }
  }, [mode, completedCycle, settings.longEvery, switchMode]);

  const finishEarly = useCallback(() => {
    const elapsedMin = Math.max(1, Math.floor((total - left) / 60));
    handlePhaseComplete({ logEarlyMinutes: elapsedMin });
  }, [total, left, handlePhaseComplete]);

  const updateSettings = useCallback(
    (patch) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (!running) {
          if (mode === "focus" && patch.focus !== undefined) setLeft(next.focus * 60);
          if (mode === "short" && patch.short !== undefined) setLeft(next.short * 60);
          if (mode === "long" && patch.long !== undefined) setLeft(next.long * 60);
        }
        return next;
      });
    },
    [mode, running]
  );

  // Task handlers
  const handleAddTask = async (title) => {
    try {
      const created = await api.addTask(title);
      setTasks((prev) => [created, ...prev]);
      if (!activeTaskId) setActiveTaskId(created.id);
    } catch {
      pushToast({ kind: "error", title: "Failed to add task" });
    }
  };

  const handleToggleTask = async (task) => {
    const nextDone = !task.done;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: nextDone } : t)));
    if (nextDone && activeTaskId === task.id) setActiveTaskId(null);
    try {
      await api.patchTask(task.id, { done: nextDone });
      await load();
    } catch {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: task.done } : t)));
      pushToast({ kind: "error", title: "Couldn't update task" });
    }
  };

  const handleRenameTask = async (id, title) => {
    const prevTasks = tasks;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)));
    try {
      const updated = await api.patchTask(id, { title });
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updated } : t)));
    } catch {
      setTasks(prevTasks);
      pushToast({ kind: "error", title: "Couldn't rename task" });
    }
  };

  const handleDeleteTask = (task) => {
    // Optimistically remove and allow 5s Undo before calling DELETE
    const prevIndex = tasks.findIndex((t) => t.id === task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    if (activeTaskId === task.id) setActiveTaskId(null);

    const timer = setTimeout(async () => {
      pendingDeletesRef.current.delete(task.id);
      try {
        await api.deleteTask(task.id);
        load();
      } catch {
        pushToast({ kind: "error", title: "Couldn't delete task" });
        load();
      }
    }, 5000);

    pendingDeletesRef.current.set(task.id, { task, timer });

    pushToast(
      {
        title: "Task deleted",
        body: task.title,
        action: {
          label: "Undo",
          onClick: () => {
            const pending = pendingDeletesRef.current.get(task.id);
            if (!pending) return;
            clearTimeout(pending.timer);
            pendingDeletesRef.current.delete(task.id);
            setTasks((prev) => {
              const next = [...prev];
              next.splice(Math.min(Math.max(0, prevIndex), next.length), 0, pending.task);
              return next;
            });
          },
        },
      },
      5000
    );
  };

  const handleClearCompleted = async () => {
    const doneTasks = tasks.filter((t) => t.done);
    if (!doneTasks.length) return;
    setTasks((prev) => prev.filter((t) => !t.done));
    try {
      await api.clearCompleted();
    } catch {
      // Fallback for older backend without DELETE /tasks/completed
      await Promise.allSettled(doneTasks.map((t) => api.deleteTask(t.id)));
    }
    await load();
    pushToast({
      title: `Cleared ${doneTasks.length} completed ${doneTasks.length === 1 ? "task" : "tasks"}`,
    });
  };

  const handleFocusTask = (task) => {
    setActiveTaskId(task.id);
    if (mode !== "focus") {
      switchMode("focus", true);
    } else if (!running) {
      endAtRef.current = Date.now() + left * 1000;
      setRunning(true);
    }
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        if (shortcutsOpen) setShortcutsOpen(false);
        else if (zen) setZen(false);
        return;
      }

      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Space") {
        e.preventDefault();
        toggleRun();
      } else if (e.key.toLowerCase() === "r") {
        resetTimer();
      } else if (e.key.toLowerCase() === "s") {
        skipPhase();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        if (zen) setZen(false);
        setTimeout(() => taskInputRef.current?.focus(), 40);
      } else if (e.key.toLowerCase() === "z") {
        setZen((v) => !v);
      } else if (e.key.toLowerCase() === "m") {
        updateSettings({ soundEnabled: !settings.soundEnabled });
      } else if (e.key === "1") {
        switchMode("focus", false);
      } else if (e.key === "2") {
        switchMode("short", false);
      } else if (e.key === "3") {
        switchMode("long", false);
      } else if (e.key === "?") {
        setShortcutsOpen((v) => !v);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    shortcutsOpen,
    zen,
    toggleRun,
    resetTimer,
    skipPhase,
    updateSettings,
    settings.soundEnabled,
    switchMode,
  ]);

  const todayRounds = stats?.today?.rounds ?? 0;
  const streak = stats?.streak ?? 0;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Subtle mode-reactive ambient backdrop */}
      <div className="ambient-bg" aria-hidden="true">
        <div
          className="ambient-blob -left-24 -top-28 h-[420px] w-[420px]"
          style={{ backgroundColor: theme.blobColor }}
        />
        <div
          className="ambient-blob -bottom-32 -right-24 h-[380px] w-[380px]"
          style={{ backgroundColor: mode === "focus" ? "#0d9488" : theme.blobColor }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6 sm:pt-6">
        {/* Header */}
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`transition-colors duration-300 ${theme.brandClass}`}>
              <BrandMark className="h-9 w-9 drop-shadow-sm" />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-xl">
                Focus To-Do
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? "bg-emerald-500" : "bg-red-500"
                  }`}
                />
                {connected ? "Synced" : "Offline"}
              </div>
            </div>
          </div>

          {/* Right header controls */}
          <div className="flex items-center gap-2">
            {/* Compact progress badge */}
            {stats && (
              <div className="surface-card hidden items-center gap-3 rounded-2xl px-3.5 py-2 text-xs font-semibold sm:flex">
                <span className="tabular-nums text-[var(--text-primary)]">
                  {todayRounds}
                  <span className="text-[var(--text-muted)]">/{settings.dailyGoal} today</span>
                </span>
                <span className="h-3.5 w-px bg-[var(--border-strong)]" />
                <span className="inline-flex items-center gap-1 tabular-nums text-[var(--text-primary)]">
                  <FlameIcon className="h-3.5 w-3.5 text-amber-500" />
                  {streak}d
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              title={settings.soundEnabled ? "Mute chime (M)" : "Unmute chime (M)"}
              aria-label={settings.soundEnabled ? "Mute sound" : "Unmute sound"}
              className="surface-card flex h-9.5 w-9.5 items-center justify-center rounded-2xl text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-95"
            >
              {settings.soundEnabled ? <VolumeIcon /> : <VolumeMuteIcon />}
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard shortcuts (?)"
              aria-label="Keyboard shortcuts"
              className="surface-card hidden h-9.5 w-9.5 items-center justify-center rounded-2xl text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-95 sm:flex"
            >
              <KeyboardIcon />
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="surface-card flex h-9.5 w-9.5 items-center justify-center rounded-2xl text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-95"
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </header>

        {/* Backend error banner */}
        {error && (
          <div className="animate-fade-up mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/25 bg-red-50/90 px-4 py-3 text-sm text-red-800 dark:bg-red-950/60 dark:text-red-200">
            <div className="flex items-center gap-2.5">
              <AlertIcon className="h-4.5 w-4.5 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={load}
              className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Main Workspace */}
        {zen ? (
          <main className="animate-fade-up flex min-h-[70vh] flex-col items-center justify-center py-4">
            <Timer
              mode={mode}
              left={left}
              total={total}
              running={running}
              completedCycle={completedCycle}
              settings={settings}
              activeTask={activeTask}
              zen
              onToggleRun={toggleRun}
              onReset={resetTimer}
              onSkip={skipPhase}
              onFinishEarly={finishEarly}
              onSwitchMode={(m) => switchMode(m, false)}
              onClearTask={() => setActiveTaskId(null)}
              onUpdateSettings={updateSettings}
              onToggleZen={() => setZen(false)}
              onTestSound={() => playChime(settings.chime)}
            />
            <button
              type="button"
              onClick={() => setZen(false)}
              className="mt-5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
            >
              Press Esc or Z to return to workspace
            </button>
          </main>
        ) : (
          <main className="grid items-start gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:sticky lg:top-6 lg:col-span-5">
              <Timer
                mode={mode}
                left={left}
                total={total}
                running={running}
                completedCycle={completedCycle}
                settings={settings}
                activeTask={activeTask}
                zen={false}
                onToggleRun={toggleRun}
                onReset={resetTimer}
                onSkip={skipPhase}
                onFinishEarly={finishEarly}
                onSwitchMode={(m) => switchMode(m, false)}
                onClearTask={() => setActiveTaskId(null)}
                onUpdateSettings={updateSettings}
                onToggleZen={() => setZen(true)}
                onTestSound={() => playChime(settings.chime)}
              />
            </div>

            <div className="space-y-5 lg:col-span-7">
              <Tasks
                tasks={tasks}
                loading={loading}
                activeTaskId={activeTaskId}
                timerRunning={running && mode === "focus"}
                inputRef={taskInputRef}
                onAdd={handleAddTask}
                onToggle={handleToggleTask}
                onRename={handleRenameTask}
                onDelete={handleDeleteTask}
                onClearCompleted={handleClearCompleted}
                onFocusTask={handleFocusTask}
              />

              <Stats
                stats={stats}
                recent={recent}
                dailyGoal={settings.dailyGoal}
                loading={loading}
              />
            </div>
          </main>
        )}

        {/* Subtle footer hint */}
        {!zen && (
          <footer className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
            <span>
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans text-[10px] font-semibold">
                Space
              </kbd>{" "}
              Start / Pause
            </span>
            <span>
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans text-[10px] font-semibold">
                N
              </kbd>{" "}
              New task
            </span>
            <span>
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans text-[10px] font-semibold">
                Z
              </kbd>{" "}
              Zen mode
            </span>
            <span>
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans text-[10px] font-semibold">
                ?
              </kbd>{" "}
              All shortcuts
            </span>
          </footer>
        )}
      </div>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
