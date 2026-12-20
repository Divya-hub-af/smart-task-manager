const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 204) return null;
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const taskApi = {
  list: (params = '') => request(`/tasks${params}`),
  create: (payload) =>
    request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  update: (taskId, payload) =>
    request(`/tasks/${taskId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateStatus: (taskId, status) =>
    request(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  remove: (taskId) => request(`/tasks/${taskId}`, { method: 'DELETE' }),
  subtasks: (taskId) => request(`/tasks/${taskId}/subtasks`),
  addSubtask: (taskId, title) =>
    request(`/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  toggleSubtask: (taskId, subtaskId) =>
    request(`/tasks/${taskId}/subtasks/${subtaskId}/toggle`, { method: 'PATCH' }),
  removeSubtask: (taskId, subtaskId) =>
    request(`/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'DELETE' }),
  calendar: (start, end) =>
    request(`/tasks/calendar?start=${start}&end=${end}`),
  reminders: (daysAhead = 7) =>
    request(`/tasks/reminders?daysAhead=${daysAhead}`),
  reports: () => request('/tasks/reports'),
};

export const adminApi = {
  users: () => request('/admin/users'),
  setActive: (userId, active) =>
    request(`/admin/users/${userId}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),
  stats: () => request('/admin/stats'),
  logs: () => request('/admin/activity-logs'),
};