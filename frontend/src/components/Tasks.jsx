import { useEffect, useRef, useState } from "react";
import { fmtDuration } from "../utils/constants";
import {
  CheckIcon,
  EditIcon,
  PlayIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
} from "./Icons";

export default function Tasks({
  tasks,
  loading,
  activeTaskId,
  timerRunning,
  inputRef,
  onAdd,
  onToggle,
  onRename,
  onDelete,
  onClearCompleted,
  onFocusTask,
}) {
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("active");
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const editInputRef = useRef(null);

  useEffect(() => {
    if (editingId !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const activeCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.length - activeCount;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const filtered = tasks.filter((t) => {
    if (filter === "active") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || adding) return;
    setAdding(true);
    try {
      await onAdd(trimmed);
      setTitle("");
      if (filter === "done") setFilter("active");
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setEditValue(task.title);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const commitEdit = async (task) => {
    const trimmed = editValue.trim();
    setEditingId(null);
    if (!trimmed || trimmed === task.title) return;
    await onRename(task.id, trimmed);
  };

  const tabs = [
    { id: "active", label: "Active", count: activeCount },
    { id: "done", label: "Completed", count: doneCount },
    { id: "all", label: "All", count: tasks.length },
  ];

  return (
    <section className="surface-card flex flex-col rounded-3xl p-5 sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Tasks
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {tasks.length === 0
              ? "Add what you want to finish today"
              : `${doneCount} of ${tasks.length} completed · ${pct}%`}
          </p>
        </div>

        {doneCount > 0 && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
          >
            Clear done
          </button>
        )}
      </div>

      {/* Subtle completion bar */}
      {tasks.length > 0 && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {/* Quick add form */}
      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <PlusIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task… (press N)"
            maxLength={200}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-emerald-500/50 focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-3 focus:ring-emerald-500/12"
          />
        </div>
        <button
          type="submit"
          disabled={!title.trim() || adding}
          className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-40 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400"
        >
          Add
        </button>
      </form>

      {/* Filter tabs */}
      <div className="mt-4 flex items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-3">
        <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-0.5">
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0 text-[10px] tabular-nums ${
                    active
                      ? "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      : "opacity-70"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">
          Double-click to edit
        </span>
      </div>

      {/* Task List */}
      <div className="custom-scroll mt-2 flex-1 overflow-y-auto pr-0.5 sm:max-h-[470px]">
        {loading ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-2xl bg-[var(--bg-subtle)]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-emerald-600 dark:text-emerald-400">
              <SparkleIcon className="h-5 w-5" />
            </div>
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {tasks.length === 0
                ? "Your list is clear"
                : filter === "active"
                  ? "All caught up!"
                  : "Nothing completed yet"}
            </p>
            <p className="mt-1 max-w-[220px] text-xs text-[var(--text-muted)]">
              {tasks.length === 0
                ? "Add a task above and hit Focus to start tracking your deep work."
                : filter === "active"
                  ? "Nice work — every task is checked off."
                  : "Finish a task and it will appear here."}
            </p>
          </div>
        ) : (
          <ul className="space-y-1.5 py-1.5">
            {filtered.map((task) => {
              const isSelected = activeTaskId === task.id;
              const isEditing = editingId === task.id;

              return (
                <li
                  key={task.id}
                  className={`animate-fade-up group flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition-all duration-150 ${
                    isSelected
                      ? "border-emerald-500/40 bg-emerald-500/[0.06] shadow-sm dark:bg-emerald-500/[0.09]"
                      : "border-transparent bg-transparent hover:border-[var(--border-soft)] hover:bg-[var(--bg-subtle)]/70"
                  }`}
                >
                  {/* Custom animated checkbox */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.done}
                    aria-label={task.done ? `Mark "${task.title}" active` : `Complete "${task.title}"`}
                    onClick={() => onToggle(task)}
                    className={`flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                      task.done
                        ? "animate-check-pop border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-stone-950"
                        : "border-stone-300 bg-transparent hover:border-emerald-500 dark:border-stone-600"
                    }`}
                  >
                    {task.done && <CheckIcon className="h-3 w-3" />}
                  </button>

                  {/* Title or inline edit input */}
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <input
                        ref={editInputRef}
                        value={editValue}
                        maxLength={200}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => commitEdit(task)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitEdit(task);
                          if (e.key === "Escape") cancelEdit();
                        }}
                        className="w-full rounded-lg border border-emerald-500/50 bg-[var(--bg-surface)] px-2 py-0.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                    ) : (
                      <div
                        onDoubleClick={() => startEdit(task)}
                        className="flex flex-wrap items-center gap-x-2 gap-y-0.5"
                      >
                        <span
                          className={`break-words text-sm transition ${
                            task.done
                              ? "text-[var(--text-muted)] line-through decoration-stone-400/70"
                              : isSelected
                                ? "font-semibold text-[var(--text-primary)]"
                                : "font-medium text-[var(--text-primary)]"
                          }`}
                        >
                          {task.title}
                        </span>
                        {isSelected && !task.done && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <span
                              className={`h-1.5 w-1.5 rounded-full bg-emerald-500 ${
                                timerRunning ? "animate-soft-pulse" : ""
                              }`}
                            />
                            {timerRunning ? "Focusing" : "Selected"}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Round/time pill */}
                  {task.rounds > 0 && !isEditing && (
                    <span
                      title={`${task.rounds} focus ${task.rounds === 1 ? "round" : "rounds"}${
                        task.minutes ? ` · ${fmtDuration(task.minutes)}` : ""
                      }`}
                      className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300"
                    >
                      {task.rounds}
                      {task.minutes ? ` · ${fmtDuration(task.minutes)}` : " rnd"}
                    </span>
                  )}

                  {/* Row actions */}
                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-0.5">
                      {!task.done && (
                        <button
                          type="button"
                          onClick={() => onFocusTask(task)}
                          title={isSelected ? "Already selected in timer" : "Focus on this task"}
                          aria-label={`Focus on "${task.title}"`}
                          className={`flex h-7.5 w-7.5 items-center justify-center rounded-xl transition ${
                            isSelected
                              ? "bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-stone-950"
                              : "text-[var(--text-muted)] opacity-70 hover:bg-emerald-500/12 hover:text-emerald-700 hover:opacity-100 group-hover:opacity-100 dark:hover:text-emerald-300"
                          }`}
                        >
                          <PlayIcon filled className="h-3.5 w-3.5 translate-x-[0.5px]" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        title="Rename task"
                        aria-label={`Rename "${task.title}"`}
                        className="flex h-7.5 w-7.5 items-center justify-center rounded-xl text-[var(--text-muted)] opacity-0 transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] group-hover:opacity-100 focus:opacity-100"
                      >
                        <EditIcon className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(task)}
                        title="Delete task"
                        aria-label={`Delete "${task.title}"`}
                        className="flex h-7.5 w-7.5 items-center justify-center rounded-xl text-[var(--text-muted)] opacity-0 transition hover:bg-red-500/12 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 dark:hover:text-red-400"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
