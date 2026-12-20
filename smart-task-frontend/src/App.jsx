import { useEffect, useMemo, useRef, useState } from 'react';
import { adminApi, authApi, taskApi } from './api';

const EMPTY_TASK = {
  title: '',
  description: '',
  priority: 'MEDIUM',
  status: 'TODO',
  dueDate: new Date().toISOString().slice(0, 10),
};

const COLUMNS = ['TODO', 'IN_PROGRESS', 'COMPLETED'];

export default function App() {
  const titleInputRef = useRef(null);

  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState('tasks');
  const [viewMode, setViewMode] = useState('list');
  const [theme, setTheme] = useState('dark');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('dueDate');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [editingId, setEditingId] = useState(null);
  const [savingTask, setSavingTask] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);

  const [reminders, setReminders] = useState([]);
  const [report, setReport] = useState(null);
  const [calRange, setCalRange] = useState({
    start: new Date().toISOString().slice(0, 8) + '01',
    end: new Date().toISOString().slice(0, 10),
  });
  const [calendarTasks, setCalendarTasks] = useState([]);

  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [adminLogs, setAdminLogs] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = (t) =>
    Boolean(t?.dueDate) && t.dueDate < today && t.status !== 'COMPLETED';

  function showError(err) {
    setNotice('');
    setError(err?.message || 'Something went wrong');
  }

  function showNotice(msg) {
    setError('');
    setNotice(msg);
  }

  async function loadTasks(st = statusFilter, pr = priorityFilter) {
    const qs = new URLSearchParams();
    if (st) qs.set('status', st);
    if (pr) qs.set('priority', pr);
    const data = await taskApi.list(qs.toString() ? `?${qs}` : '');
    setTasks(Array.isArray(data) ? data : []);
  }

  async function loadSubtasks(taskId) {
    setSelectedTaskId(taskId);
    const data = await taskApi.subtasks(taskId);
    setSubtasks(Array.isArray(data) ? data : []);
  }

  async function loadInsights() {
    const [rem, rep, cal] = await Promise.all([
      taskApi.reminders(7),
      taskApi.reports(),
      taskApi.calendar(calRange.start, calRange.end),
    ]);
    setReminders(Array.isArray(rem) ? rem : []);
    setReport(rep);
    setCalendarTasks(Array.isArray(cal) ? cal : []);
  }

  async function loadAdmin() {
    try {
      const [users, stats, logs] = await Promise.all([
        adminApi.users(),
        adminApi.stats(),
        adminApi.logs(),
      ]);
      setAdminUsers(Array.isArray(users) ? users : []);
      setAdminStats(stats);
      setAdminLogs(Array.isArray(logs) ? logs : []);
    } catch (err) {
      showError(err);
    }
  }

  useEffect(() => {
    authApi
      .me()
      .then(async (me) => {
        setUser(me);
        await loadTasks();
      })
      .catch(() => setUser(null));
  }, []);

  const visibleTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? tasks.filter(
          (t) =>
            String(t.title || '').toLowerCase().includes(q) ||
            String(t.description || '').toLowerCase().includes(q)
        )
      : [...tasks];

    const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    if (sortBy === 'priority') {
      filtered.sort((a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9));
    } else if (sortBy === 'title') {
      filtered.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    } else {
      filtered.sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
    }
    return filtered;
  }, [tasks, search, sortBy]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        await authApi.register(authForm);
        showNotice('Account created. Signing in...');
      }
      const me = await authApi.login({
        email: authForm.email,
        password: authForm.password,
      });
      setUser(me);
      setTab('tasks');
      await loadTasks('', '');
      showNotice(`Welcome back, ${me.name}`);
    } catch (err) {
      showError(err);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setTasks([]);
    setSelectedTaskId(null);
    setSubtasks([]);
  }

  async function handleTaskSubmit(e) {
    e.preventDefault();
    setSavingTask(true);
    try {
      if (editingId) {
        await taskApi.update(editingId, taskForm);
        showNotice('Task updated');
      } else {
        await taskApi.create(taskForm);
        showNotice('Task created');
      }
      setTaskForm(EMPTY_TASK);
      setEditingId(null);
      await loadTasks();
    } catch (err) {
      showError(err);
    } finally {
      setSavingTask(false);
    }
  }

  async function handleStatusChange(taskId, status) {
    try {
      await taskApi.updateStatus(taskId, status);
      await loadTasks();
    } catch (err) {
      showError(err);
    }
  }

  async function handleDeleteTask(taskId) {
    try {
      await taskApi.remove(taskId);
      if (selectedTaskId === taskId) {
        setSelectedTaskId(null);
        setSubtasks([]);
      }
      showNotice('Task deleted');
      await loadTasks();
    } catch (err) {
      showError(err);
    }
  }

  async function handleAddSubtask(e) {
    e.preventDefault();
    if (!selectedTaskId || !subtaskTitle.trim()) return;
    setAddingSubtask(true);
    try {
      await taskApi.addSubtask(selectedTaskId, subtaskTitle.trim());
      setSubtaskTitle('');
      await loadSubtasks(selectedTaskId);
      await loadTasks();
    } catch (err) {
      showError(err);
    } finally {
      setAddingSubtask(false);
    }
  }

  async function handleToggleSubtask(subtaskId) {
    if (!selectedTaskId) return;
    try {
      await taskApi.toggleSubtask(selectedTaskId, subtaskId);
      await loadSubtasks(selectedTaskId);
      await loadTasks();
    } catch (err) {
      showError(err);
    }
  }

  async function handleDeleteSubtask(subtaskId) {
    if (!selectedTaskId) return;
    try {
      await taskApi.removeSubtask(selectedTaskId, subtaskId);
      await loadSubtasks(selectedTaskId);
      await loadTasks();
      showNotice('Subtask removed');
    } catch (err) {
      showError(err);
    }
  }

  async function switchTab(nextTab) {
    setTab(nextTab);
    try {
      if (nextTab === 'tasks') await loadTasks();
      if (nextTab === 'insights') await loadInsights();
      if (nextTab === 'admin') await loadAdmin();
    } catch (err) {
      showError(err);
    }
  }

  const isAdmin = String(user?.role || '').toUpperCase().includes('ADMIN');
  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;

  if (!user) {
    return (
      <div className="auth-wrap">
        <div className="card auth-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div className="brand">
              <div className="brand-mark">ST</div>
              <div>
                <h2 style={{ margin: 0, fontSize: 18 }}>Smart Task</h2>
                <small style={{ color: 'var(--muted)' }}>Workspace Sign In</small>
              </div>
            </div>
            <button className="btn sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <button className={`btn ${authMode === 'login' ? 'primary' : ''}`} onClick={() => setAuthMode('login')}>
              Login
            </button>
            <button className={`btn ${authMode === 'register' ? 'primary' : ''}`} onClick={() => setAuthMode('register')}>
              Register
            </button>
          </div>

          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert ok">{notice}</div>}

          <form onSubmit={handleAuthSubmit} className="form-grid">
            {authMode === 'register' && (
              <input
                placeholder="Full name"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email address"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
            <button className="btn primary" type="submit" disabled={authLoading}>
              {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">ST</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Smart Task</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Workspace</div>
          </div>
        </div>

        <nav className="nav-col">
          <button className={`nav-item ${tab === 'tasks' ? 'active' : ''}`} onClick={() => switchTab('tasks')}>
            Tasks ({tasks.length})
          </button>
          <button className={`nav-item ${tab === 'insights' ? 'active' : ''}`} onClick={() => switchTab('insights')}>
            Calendar & Reports
          </button>
          {isAdmin && (
            <button className={`nav-item ${tab === 'admin' ? 'active' : ''}`} onClick={() => switchTab('admin')}>
              Admin Console
            </button>
          )}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: 12 }}>
            <div style={{ fontWeight: 600 }}>{user.name}</div>
            <div style={{ color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div>
          </div>
          <button className="btn sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button className="btn sm danger" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="content-area">
        <header className="topbar">
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>
              {tab === 'tasks' ? 'Task Board' : tab === 'insights' ? 'Insights & Calendar' : 'Admin Console'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              {completedCount} of {tasks.length} completed · <span className="badge">{user.role}</span>
            </div>
          </div>
          {tab === 'tasks' && (
            <button className="btn" onClick={() => setViewMode(viewMode === 'list' ? 'kanban' : 'list')}>
              {viewMode === 'list' ? 'Kanban Board' : 'List View'}
            </button>
          )}
        </header>

        <main className="main-pad">
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert ok">{notice}</div>}

          {tab === 'tasks' && (
            <div className="grid-main">
              <div>
                <form onSubmit={handleTaskSubmit} className="card form-grid" style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: 15 }}>{editingId ? 'Edit Task' : 'Create Task'}</h3>
                    {editingId && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => {
                          setEditingId(null);
                          setTaskForm(EMPTY_TASK);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  <input
                    ref={titleInputRef}
                    placeholder="Task title"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    required
                  />
                  <input
                    placeholder="Short description (optional)"
                    value={taskForm.description}
                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  />
                  <div className="form-row">
                    <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                    </select>
                    <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
                      <option value="TODO">TODO</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                    <input
                      type="date"
                      value={taskForm.dueDate}
                      onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                      required
                    />
                  </div>
                  <button className="btn primary" type="submit" disabled={savingTask}>
                    {savingTask ? 'Saving...' : editingId ? 'Save Changes' : 'Add Task'}
                  </button>
                </form>

                <div className="toolbar">
                  <input
                    placeholder="Search tasks..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <select
                    value={statusFilter}
                    onChange={async (e) => {
                      setStatusFilter(e.target.value);
                      await loadTasks(e.target.value, priorityFilter);
                    }}
                  >
                    <option value="">All Statuses</option>
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                  <select
                    value={priorityFilter}
                    onChange={async (e) => {
                      setPriorityFilter(e.target.value);
                      await loadTasks(statusFilter, e.target.value);
                    }}
                  >
                    <option value="">All Priorities</option>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                  </select>
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="dueDate">Sort: Due Date</option>
                    <option value="priority">Sort: Priority</option>
                    <option value="title">Sort: Title</option>
                  </select>
                </div>

                {visibleTasks.length === 0 ? (
                  <div className="card" style={{ color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <span>No tasks yet. Create your first task above.</span>
                    <button className="btn sm primary" onClick={() => titleInputRef.current?.focus()}>
                      Focus Title
                    </button>
                  </div>
                ) : viewMode === 'list' ? (
                  visibleTasks.map((t) => (
                    <div
                      key={t.taskId}
                      className={`task-card ${selectedTaskId === t.taskId ? 'selected' : ''} ${isOverdue(t) ? 'overdue' : ''}`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 15 }}>{t.title}</strong>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className={`badge ${String(t.priority).toLowerCase()}`}>{t.priority}</span>
                          <span className={`badge ${isOverdue(t) ? 'overdue' : ''}`}>
                            {isOverdue(t) ? `Overdue · ${t.dueDate}` : `Due ${t.dueDate}`}
                          </span>
                          <span className="badge">
                            Subs {t.subtasksCompleted}/{t.subtasksTotal}
                          </span>
                        </div>
                      </div>
                      {t.description && <p style={{ margin: '8px 0 10px', color: 'var(--muted)', fontSize: 14 }}>{t.description}</p>}
                      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                        <select
                          style={{ width: 'auto' }}
                          value={t.status}
                          onChange={(e) => handleStatusChange(t.taskId, e.target.value)}
                        >
                          <option value="TODO">TODO</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="COMPLETED">COMPLETED</option>
                        </select>
                        <button
                          className="btn sm"
                          onClick={() => {
                            setEditingId(t.taskId);
                            setTaskForm({
                              title: t.title,
                              description: t.description || '',
                              priority: t.priority,
                              status: t.status,
                              dueDate: t.dueDate,
                            });
                            titleInputRef.current?.focus();
                          }}
                        >
                          Edit
                        </button>
                        <button className="btn sm" onClick={() => loadSubtasks(t.taskId)}>
                          Subtasks
                        </button>
                        <button className="btn sm danger" onClick={() => handleDeleteTask(t.taskId)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="kanban-grid">
                    {COLUMNS.map((col) => (
                      <div key={col} className="card" style={{ padding: 12 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10 }}>{col.replace('_', ' ')}</div>
                        {visibleTasks
                          .filter((t) => t.status === col)
                          .map((t) => (
                            <div key={t.taskId} className={`task-card ${isOverdue(t) ? 'overdue' : ''}`} style={{ padding: 10 }}>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</div>
                              <div style={{ fontSize: 12, color: isOverdue(t) ? 'var(--danger)' : 'var(--muted)', margin: '4px 0 8px' }}>
                                {t.priority} · {isOverdue(t) ? `Overdue ${t.dueDate}` : t.dueDate}
                              </div>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {COLUMNS.filter((c) => c !== col).map((nextCol) => (
                                  <button key={nextCol} className="btn sm" onClick={() => handleStatusChange(t.taskId, nextCol)}>
                                    → {nextCol.replace('_', ' ')}
                                  </button>
                                ))}
                                <button className="btn sm" onClick={() => loadSubtasks(t.taskId)}>
                                  Subs
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <aside className="card sticky-panel">
                <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>
                  Subtasks {selectedTaskId ? `#${selectedTaskId}` : ''}
                </h3>
                {!selectedTaskId ? (
                  <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>
                    Select a task and click Subtasks to manage its checklist.
                  </p>
                ) : (
                  <>
                    <form onSubmit={handleAddSubtask} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                      <input
                        placeholder="Add subtask..."
                        value={subtaskTitle}
                        onChange={(e) => setSubtaskTitle(e.target.value)}
                        required
                      />
                      <button className="btn primary" type="submit" disabled={addingSubtask}>
                        {addingSubtask ? '...' : 'Add'}
                      </button>
                    </form>
                    {subtasks.length === 0 ? (
                      <p style={{ color: 'var(--muted)', fontSize: 13 }}>No subtasks yet.</p>
                    ) : (
                      subtasks.map((s) => (
                        <div key={s.subtaskId} className="subtask-row">
                          <label style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
                            <input
                              type="checkbox"
                              style={{ width: 'auto' }}
                              checked={Boolean(s.isCompleted)}
                              onChange={() => handleToggleSubtask(s.subtaskId)}
                            />
                            <span style={{ textDecoration: s.isCompleted ? 'line-through' : 'none', fontSize: 14 }}>
                              {s.title}
                            </span>
                          </label>
                          <button
                            className="btn sm danger"
                            onClick={() => handleDeleteSubtask(s.subtaskId)}
                            title="Delete subtask"
                          >
                            ×
                          </button>
                        </div>
                      ))
                    )}
                  </>
                )}
              </aside>
            </div>
          )}

          {tab === 'insights' && (
            <div style={{ display: 'grid', gap: 16 }}>
              {report && (
                <section className="card">
                  <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Productivity Overview</h3>
                  <div className="kpi-grid">
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Total</div>
                      <div className="kpi-value">{report.totalTasks}</div>
                    </div>
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>To Do</div>
                      <div className="kpi-value">{report.todoCount}</div>
                    </div>
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>In Progress</div>
                      <div className="kpi-value">{report.inProgressCount}</div>
                    </div>
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Completed</div>
                      <div className="kpi-value">{report.completedCount}</div>
                    </div>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.min(report.completionRatePercent || 0, 100)}%` }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                    Completion rate: {report.completionRatePercent}%
                  </div>
                </section>
              )}

              <section className="card">
                <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Reminders (Next 7 Days)</h3>
                {reminders.length === 0 ? (
                  <p style={{ color: 'var(--muted)', margin: 0 }}>No upcoming pending tasks.</p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {reminders.map((r) => (
                      <li key={r.taskId} style={{ marginBottom: 6 }}>
                        <strong>{r.title}</strong> — Due {r.dueDate} ({r.priority})
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card">
                <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Calendar Tasks</h3>
                <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                  <input
                    type="date"
                    style={{ width: 'auto' }}
                    value={calRange.start}
                    onChange={(e) => setCalRange({ ...calRange, start: e.target.value })}
                  />
                  <input
                    type="date"
                    style={{ width: 'auto' }}
                    value={calRange.end}
                    onChange={(e) => setCalRange({ ...calRange, end: e.target.value })}
                  />
                  <button className="btn" onClick={loadInsights}>
                    Refresh
                  </button>
                </div>
                {calendarTasks.length === 0 ? (
                  <p style={{ color: 'var(--muted)', margin: 0 }}>No tasks in selected range.</p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {calendarTasks.map((c) => (
                      <li key={c.taskId} style={{ marginBottom: 6 }}>
                        {c.dueDate}: <strong>{c.title}</strong> <span className="badge">{c.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {tab === 'admin' && isAdmin && (
            <div style={{ display: 'grid', gap: 16 }}>
              {adminStats && (
                <section className="card">
                  <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>System Stats</h3>
                  <div className="kpi-grid">
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Users</div>
                      <div className="kpi-value">{adminStats.totalUsers}</div>
                    </div>
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Active Users</div>
                      <div className="kpi-value">{adminStats.activeUsers}</div>
                    </div>
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Tasks</div>
                      <div className="kpi-value">{adminStats.totalTasks}</div>
                    </div>
                    <div className="kpi">
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>Completed</div>
                      <div className="kpi-value">{adminStats.completedTasks}</div>
                    </div>
                  </div>
                </section>
              )}

              <section className="card">
                <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Users</h3>
                {adminUsers.map((u) => (
                  <div
                    key={u.userId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 0',
                      borderBottom: '1px solid var(--border)',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>{u.name}</strong> · <span style={{ color: 'var(--muted)' }}>{u.email}</span> ·{' '}
                      <span className="badge">{u.role}</span> ·{' '}
                      <span className={`badge ${u.active ? 'low' : 'high'}`}>{u.active ? 'ACTIVE' : 'DISABLED'}</span>
                    </div>
                    <button
                      className="btn sm"
                      onClick={async () => {
                        await adminApi.setActive(u.userId, !u.active);
                        await loadAdmin();
                      }}
                    >
                      {u.active ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                ))}
              </section>

              <section className="card">
                <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>Recent Activity Logs</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {adminLogs.map((l) => (
                    <li key={l.logId} style={{ marginBottom: 6 }}>
                      <strong>{l.action}</strong> on {l.entityType} #{l.entityId} by {l.userEmail || 'system'}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}