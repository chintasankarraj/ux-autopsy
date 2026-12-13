const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || "";

export const screenshotUrl = (fileName: string): string =>
  `${API_BASE}/api/screenshots/${encodeURIComponent(fileName)}`;

export const getDemoUrl = (): string => {
  const envDemo = (import.meta as any).env?.VITE_DEMO_URL;
  if (envDemo) return envDemo;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/api/demo-site/`;
  }
  return "http://localhost:8000/api/demo-site/";
};

const j = async (r: Response) => {
  if (!r.ok) {
    let detail = r.statusText;
    try {
      detail = (await r.json()).detail || detail;
    } catch {}
    throw new Error(detail);
  }
  return r.json();
};

export const api = {
  health: () => fetch(`${API_BASE}/api/health`).then(j),
  stats: () => fetch(`${API_BASE}/api/stats`).then(j),
  sessions: () => fetch(`${API_BASE}/api/sessions`).then(j),
  session: (id: string) => fetch(`${API_BASE}/api/sessions/${id}`).then(j),
  events: (id: string) => fetch(`${API_BASE}/api/sessions/${id}/events`).then(j),
  analysis: (id: string) => fetch(`${API_BASE}/api/sessions/${id}/analysis`).then(j),
  create: (b: object) =>
    fetch(`${API_BASE}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b),
    }).then(j),
  retest: (id: string) =>
    fetch(`${API_BASE}/api/sessions/${id}/retest`, { method: "POST" }).then(j),
};
