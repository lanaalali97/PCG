/* Backend API client */
const API_BASE = "/api";

async function api(path, options = {}) {
  const opts = {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  };
  if (opts.body && typeof opts.body !== "string") {
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(API_BASE + path, opts);
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const err = await res.json();
      msg = err.error || msg;
    } catch (_) {}
    throw new Error(msg || "Request failed");
  }
  if (res.status === 204) return null;
  return res.json();
}

const Api = {
  getState: () => api("/state"),
  reset: () => api("/reset", { method: "POST" }),
  sync: (state) => api("/sync", { method: "POST", body: state }),

  listProjects: () => api("/projects"),
  createProject: (project) => api("/projects", { method: "POST", body: project }),
  updateProject: (bi, project) => api(`/projects/${encodeURIComponent(bi)}`, { method: "PUT", body: project }),
  deleteProject: (bi) => api(`/projects/${encodeURIComponent(bi)}`, { method: "DELETE" }),
  bulkProjects: (projects) => api("/projects/bulk", { method: "POST", body: { projects } }),

  listCables: () => api("/foc-cables"),
  createCable: (cable) => api("/foc-cables", { method: "POST", body: cable }),
  deleteCable: (id) => api(`/foc-cables/${encodeURIComponent(id)}`, { method: "DELETE" }),

  listCustomLocations: () => api("/locations/custom"),
  createLocation: (loc) => api("/locations/custom", { method: "POST", body: loc }),
  deleteLocation: (id) => api(`/locations/custom/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
