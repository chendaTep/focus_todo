import { useState } from "react";
import { fmtDuration, fmtRelative } from "../utils/constants";
import { ClockIcon, FlameIcon, TargetIcon } from "./Icons";

export default function Stats({ stats, recent, dailyGoal, loading }) {
  const [metric, setMetric] = useState("rounds");
  const [hovered, setHovered] = useState(null);

  if (loading && !stats) {
    return (
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="h-44 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
      </section>
    );
  }

  if (!stats) return null;

  const today = stats.today || { rounds: 0, minutes: 0 };
  const week = stats.week || [];
  const weekTotal = stats.week_total || {
    rounds: week.reduce((sum, d) => sum + (d.rounds || 0), 0),
    minutes: week.reduce((sum, d) => sum + (d.minutes || 0), 0),
  };
  const streak = stats.streak ?? 0;

  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((today.rounds / dailyGoal) * 100)) : 0;
  const maxVal = Math.max(1, ...week.map((d) => d[metric] || 0));
  const todayIso = week[week.length - 1]?.day;

  const activeDay = hovered !== null ? week[hovered] : null;

  return (
    <section className="surface-card rounded-3xl p-5 sm:p-6">
      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[var(--bg-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <TargetIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Today
          </div>
          <div className="mt-1 font-display text-lg font-bold leading-tight tabular-nums text-[var(--text-primary)]">
            {today.rounds}
            <span className="ml-1 text-xs font-medium text-[var(--text-muted)]">
              {today.rounds === 1 ? "rnd" : "rnds"}
            </span>
          </div>
          <div className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {fmtDuration(today.minutes)} focused
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <FlameIcon className="h-3.5 w-3.5 text-amber-500" />
            Streak
          </div>
          <div className="mt-1 font-display text-lg font-bold leading-tight tabular-nums text-[var(--text-primary)]">
            {streak}
            <span className="ml-1 text-xs font-medium text-[var(--text-muted)]">
              {streak === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {streak > 0 ? "Keep it going" : "Start today"}
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <ClockIcon className="h-3.5 w-3.5 text-indigo-500" />
            7 Days
          </div>
          <div className="mt-1 font-display text-lg font-bold leading-tight tabular-nums text-[var(--text-primary)]">
            {fmtDuration(weekTotal.minutes)}
          </div>
          <div className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {weekTotal.rounds} {weekTotal.rounds === 1 ? "round" : "rounds"}
          </div>
        </div>
      </div>

      {/* Daily Goal progress */}
      <div className="mt-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)]/55 px-3.5 py-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--text-primary)]">
            Daily Goal
          </span>
          <span className="tabular-nums text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">{today.rounds}</strong> / {dailyGoal} rounds
            {goalPct >= 100 ? " · Hit!" : ` (${goalPct}%)`}
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200/80 dark:bg-stone-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500 ease-out"
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>

      {/* 7-Day chart header */}
      <div className="mt-5 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Last 7 Days
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {activeDay
              ? `${new Date(activeDay.day + "T00:00").toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}: ${activeDay.rounds} ${activeDay.rounds === 1 ? "round" : "rounds"} · ${fmtDuration(activeDay.minutes)}`
              : "Hover a bar for exact numbers"}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-0.5 text-[11px] font-semibold">
          {["rounds", "minutes"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`rounded-lg px-2.5 py-1 capitalize transition ${
                metric === m
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Bar chart */}
      <div className="mt-3 grid h-32 grid-cols-7 items-end gap-2 rounded-2xl bg-[var(--bg-subtle)]/40 px-2.5 pb-2.5 pt-5">
        {week.map((d, idx) => {
          const val = d[metric] || 0;
          const heightPct = val > 0 ? Math.max(12, Math.round((val / maxVal) * 100)) : 5;
          const isToday = d.day === todayIso;
          const isHovered = hovered === idx;
          const label = new Date(d.day + "T00:00").toLocaleDateString(undefined, {
            weekday: "short",
          });

          return (
            <div
              key={d.day}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="flex h-full flex-col items-center justify-end gap-1.5"
            >
              <div className="relative flex w-full flex-1 items-end justify-center">
                {val > 0 && isHovered && (
                  <span className="animate-pop-in pointer-events-none absolute -top-5 whitespace-nowrap rounded-md bg-stone-900 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white shadow-md dark:bg-stone-100 dark:text-stone-900">
                    {metric === "minutes" ? `${val}m` : val}
                  </span>
                )}
                <div
                  className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                    val === 0
                      ? "bg-stone-300/60 dark:bg-stone-700/60"
                      : isToday
                        ? "bg-gradient-to-t from-emerald-600 to-emerald-400 shadow-sm shadow-emerald-500/30"
                        : isHovered
                          ? "bg-emerald-500"
                          : "bg-emerald-600/70 dark:bg-emerald-500/65"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span
                className={`text-[11px] font-medium ${
                  isToday
                    ? "font-bold text-emerald-700 dark:text-emerald-400"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Recent sessions */}
      {recent && recent.length > 0 && (
        <div className="mt-4 border-t border-[var(--border-soft)] pt-3.5">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recent Sessions
            </h4>
            <span className="text-[11px] text-[var(--text-muted)]">
              Latest {Math.min(4, recent.length)}
            </span>
          </div>
          <ul className="space-y-1.5">
            {recent.slice(0, 4).map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-xl px-2 py-1 text-xs transition hover:bg-[var(--bg-subtle)]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {s.task_title || "Unassigned focus"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 tabular-nums text-[var(--text-muted)]">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {s.minutes}m
                  </span>
                  <span>{fmtRelative(s.finished_at)}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
