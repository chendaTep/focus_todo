const BASE = import.meta.env.VITE_API || "http://localhost:8000";

async function req(path, opts = {}) {
  const r = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    throw new Error(text || `Request failed (${r.status})`);
  }
  return r.status === 204 ? null : r.json();
}

export const api = {
  health: () => req("/health"),
  tasks: () => req("/tasks"),
  addTask: (title) => req("/tasks", { method: "POST", body: JSON.stringify({ title }) }),
  patchTask: (id, data) => req(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteTask: (id) => req(`/tasks/${id}`, { method: "DELETE" }),
  clearCompleted: () => req("/tasks/completed", { method: "DELETE" }),
  addSession: (data) => req("/sessions", { method: "POST", body: JSON.stringify(data) }),
  recentSessions: (limit = 8) => req(`/sessions/recent?limit=${limit}`),
  stats: () => req("/stats"),
};
