import { useEffect, useMemo, useState } from "react";
import api from "./api";

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({ name: "", email: "", password: "" });
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const visibleTasks = useMemo(
    () => tasks.filter(task => filter === "all" || task.status === filter),
    [tasks, filter]
  );

  function showError(err) {
    setError(err.response?.data?.message || "Something went wrong. Please try again.");
    setNotice("");
  }

  async function loadTasks() {
    const { data } = await api.get("/tasks");
    setTasks(data.tasks);
  }

  useEffect(() => {
    const token = localStorage.getItem("taskflow_token");
    if (!token) { setLoading(false); return; }
    api.get("/auth/me")
      .then(async ({ data }) => { setUser(data.user); await loadTasks(); })
      .catch(() => { localStorage.removeItem("taskflow_token"); })
      .finally(() => setLoading(false));
  }, []);

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post(endpoint, auth);
      localStorage.setItem("taskflow_token", data.token);
      setUser(data.user);
      await loadTasks();
      setAuth({ name: "", email: "", password: "" });
    } catch (err) { showError(err); }
    finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem("taskflow_token");
    setUser(null); setTasks([]); setForm({ title: "", description: "" });
    setNotice(""); setError("");
  }

  async function submitTask(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (editingId) await api.put(`/tasks/${editingId}`, form);
      else await api.post("/tasks", form);
      setForm({ title: "", description: "" });
      setEditingId(null);
      await loadTasks();
      setNotice(editingId ? "Task updated successfully." : "Task created successfully.");
    } catch (err) { showError(err); }
    finally { setBusy(false); }
  }

  function editTask(task) {
    setEditingId(task.id);
    setForm({ title: task.title, description: task.description || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleTask(task) {
    setError(""); setNotice("");
    try {
      await api.put(`/tasks/${task.id}`, {
        status: task.status === "completed" ? "pending" : "completed"
      });
      await loadTasks();
    } catch (err) { showError(err); }
  }

  async function deleteTask(id) {
    if (!window.confirm("Delete this task permanently?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      await loadTasks();
      setNotice("Task deleted.");
    } catch (err) { showError(err); }
  }

  if (loading) return <main className="center-screen"><div className="loader" />Loading TaskFlow…</main>;

  if (!user) return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark">✓</div>
        <p className="eyebrow">DEPLOYMENT PRACTICE PROJECT</p>
        <h1>Welcome to TaskFlow</h1>
        <p className="muted">Organize your work. One task at a time.</p>
        <div className="tabs">
          <button className={authMode === "login" ? "tab active" : "tab"} onClick={() => { setAuthMode("login"); setError(""); }}>Login</button>
          <button className={authMode === "register" ? "tab active" : "tab"} onClick={() => { setAuthMode("register"); setError(""); }}>Create account</button>
        </div>
        <form onSubmit={submitAuth} className="form-stack">
          {authMode === "register" && <label>Full name<input required minLength="2" maxLength="100" value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} placeholder="Your name" /></label>}
          <label>Email address<input required type="email" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} placeholder="you@example.com" /></label>
          <label>Password<input required type="password" minLength="8" maxLength="72" value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} placeholder="At least 8 characters" /></label>
          {error && <p className="alert error">{error}</p>}
          <button className="primary full" disabled={busy}>{busy ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <p className="tiny muted">Your tasks are private to your account.</p>
      </section>
    </main>
  );

  const completed = tasks.filter(t => t.status === "completed").length;
  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="#"><span className="brand-mark small">✓</span> TaskFlow</a>
        <div className="user-menu"><span className="avatar">{user.name?.charAt(0)?.toUpperCase()}</span><span>{user.name}</span><button className="text-button" onClick={logout}>Log out</button></div>
      </header>

      <section className="welcome">
        <div><p className="eyebrow">YOUR WORKSPACE</p><h1>Good to see you, {user.name.split(" ")[0]}.</h1><p className="muted">Make today count. What needs to get done?</p></div>
        <div className="date-chip">{new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div>
      </section>

      <section className="stats">
        <article className="stat-card"><span>Total tasks</span><strong>{tasks.length}</strong><small>All your tasks</small></article>
        <article className="stat-card"><span>Pending</span><strong>{tasks.length - completed}</strong><small>Still in progress</small></article>
        <article className="stat-card"><span>Completed</span><strong>{completed}</strong><small>Great work!</small></article>
      </section>

      <section className="content-grid">
        <div className="panel task-form-panel">
          <div className="panel-heading"><div><p className="eyebrow">{editingId ? "UPDATE TASK" : "NEW TASK"}</p><h2>{editingId ? "Edit your task" : "Add a task"}</h2></div><span className="plus-icon">{editingId ? "✎" : "+"}</span></div>
          <form onSubmit={submitTask} className="form-stack">
            <label>Task title<input required maxLength="180" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Prepare deployment" /></label>
            <label>Description <span className="optional">Optional</span><textarea rows="4" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Add a few details…" /></label>
            {error && <p className="alert error">{error}</p>}
            {notice && <p className="alert success">{notice}</p>}
            <button className="primary full" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add task"}</button>
            {editingId && <button type="button" className="secondary full" onClick={() => { setEditingId(null); setForm({ title: "", description: "" }); }}>Cancel edit</button>}
          </form>
        </div>

        <div className="panel list-panel">
          <div className="list-heading"><div><p className="eyebrow">YOUR LIST</p><h2>Tasks <span className="count">{tasks.length}</span></h2></div>
            <select aria-label="Filter tasks" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All tasks</option><option value="pending">Pending</option><option value="completed">Completed</option></select>
          </div>
          {visibleTasks.length === 0 ? <div className="empty-state"><div className="empty-icon">☷</div><h3>{filter === "all" ? "Nothing here yet" : `No ${filter} tasks`}</h3><p className="muted">Add a task to get your momentum going.</p></div> :
            <div className="task-list">{visibleTasks.map(task => <article className={`task-item ${task.status}`} key={task.id}>
              <button className={`check ${task.status === "completed" ? "checked" : ""}`} aria-label="Toggle completion" onClick={() => toggleTask(task)}>{task.status === "completed" ? "✓" : ""}</button>
              <div className="task-copy"><h3>{task.title}</h3>{task.description && <p>{task.description}</p>}<span className={`status ${task.status}`}>{task.status}</span></div>
              <div className="task-actions"><button title="Edit task" onClick={() => editTask(task)}>Edit</button><button title="Delete task" onClick={() => deleteTask(task.id)}>Delete</button></div>
            </article>)}</div>}
        </div>
      </section>
      <footer>Built for hands-on deployment practice · React · Express · MySQL</footer>
    </main>
  );
}

export default App;
