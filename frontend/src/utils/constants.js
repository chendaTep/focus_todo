export const DEFAULT_SETTINGS = {
  focus: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  dailyGoal: 8,
  autoStartBreaks: false,
  autoStartFocus: false,
  soundEnabled: true,
  chime: "bell",
  notifications: false,
  ambient: "off",
};

export const PRESETS = [
  { id: "classic", label: "Classic", desc: "25 / 5 / 15", focus: 25, short: 5, long: 15 },
  { id: "deep", label: "Deep Work", desc: "50 / 10 / 20", focus: 50, short: 10, long: 20 },
  { id: "sprint", label: "Sprint", desc: "15 / 3 / 10", focus: 15, short: 3, long: 10 },
];

export const MODES = {
  focus: {
    id: "focus",
    label: "Focus",
    shortLabel: "Focus",
    accent: "#059669",
    accentLight: "#10b981",
    ringStart: "#10b981",
    ringEnd: "#047857",
    blobColor: "#10b981",
    buttonClass:
      "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-lg shadow-emerald-600/25 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-stone-950 dark:shadow-emerald-500/20",
    pillText: "text-emerald-700 dark:text-emerald-300",
    pillBg: "bg-emerald-500/12 dark:bg-emerald-400/15",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
    brandClass: "text-emerald-600 dark:text-emerald-500",
    ringGlow: "drop-shadow-[0_0_12px_rgba(16,185,129,0.42)]",
    prompt: "Stay locked in",
  },
  short: {
    id: "short",
    label: "Short Break",
    shortLabel: "Short",
    accent: "#d97706",
    accentLight: "#f59e0b",
    ringStart: "#fbbf24",
    ringEnd: "#d97706",
    blobColor: "#f59e0b",
    buttonClass:
      "bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white shadow-lg shadow-amber-500/25 dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-stone-950 dark:shadow-amber-400/20",
    pillText: "text-amber-700 dark:text-amber-300",
    pillBg: "bg-amber-500/12 dark:bg-amber-400/15",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    brandClass: "text-amber-500 dark:text-amber-400",
    ringGlow: "drop-shadow-[0_0_12px_rgba(245,158,11,0.42)]",
    prompt: "Step away & stretch",
  },
  long: {
    id: "long",
    label: "Long Break",
    shortLabel: "Long",
    accent: "#4f46e5",
    accentLight: "#6366f1",
    ringStart: "#818cf8",
    ringEnd: "#4f46e5",
    blobColor: "#6366f1",
    buttonClass:
      "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-lg shadow-indigo-600/25 dark:bg-indigo-400 dark:hover:bg-indigo-300 dark:text-stone-950 dark:shadow-indigo-400/20",
    pillText: "text-indigo-700 dark:text-indigo-300",
    pillBg: "bg-indigo-500/12 dark:bg-indigo-400/15",
    dotClass: "bg-indigo-500 dark:bg-indigo-400",
    brandClass: "text-indigo-600 dark:text-indigo-400",
    ringGlow: "drop-shadow-[0_0_12px_rgba(99,102,241,0.42)]",
    prompt: "Recharge properly",
  },
};

export const MODE_ORDER = ["focus", "short", "long"];

export const fmtClock = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
};

export const fmtDuration = (minutes) => {
  const m = Math.max(0, Math.round(minutes || 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
};

export const fmtTimeOfDay = (timestamp) =>
  new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export const fmtRelative = (isoString) => {
  if (!isoString) return "";
  const then = new Date(isoString).getTime();
  if (Number.isNaN(then)) return "";
  const diffMin = Math.round((Date.now() - then) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(then).toLocaleDateString([], { month: "short", day: "numeric" });
};

export function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
