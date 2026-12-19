import { useEffect, useMemo, useState } from "react";
import { Activity, CalendarDays, Users, UserRound, LayoutDashboard, Stethoscope, Search, Bell, Plus, Menu, LogOut, HeartPulse, Clock3, CheckCircle2, CircleDollarSign, ArrowUpRight } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4100/api";
const nav = [
  ["Overview", LayoutDashboard], ["Patients", Users], ["Appointments", CalendarDays],
  ["Doctors", Stethoscope], ["Staff", UserRound], ["Billing", CircleDollarSign]
];

function App() {
  const [token, setToken] = useState(localStorage.getItem("hms_token") || "");
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("Overview");
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [query, setQuery] = useState("");
  const [showPatient, setShowPatient] = useState(false);
  const [error, setError] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  async function request(path, options = {}) {
    const response = await fetch(API + path, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
  }

  async function loadData() {
    if (!token) return;
    try {
      const [p, a] = await Promise.all([request("/patients?limit=100"), request("/appointments")]);
      setPatients(p.items || []);
      setAppointments(a.items || []);
      setError("");
    } catch (e) { setError(e.message); }
  }

  useEffect(() => {
    if (!token) return;
    request("/auth/me").then(data => setUser(data.user)).catch(() => { localStorage.removeItem("hms_token"); setToken(""); });
  }, [token]);

  useEffect(() => { if (user) loadData(); }, [user]);

  const filtered = useMemo(() => patients.filter(p => p.fullName?.toLowerCase().includes(query.toLowerCase()) || p.patientNumber?.toLowerCase().includes(query.toLowerCase())), [patients, query]);

  async function login(e) {
    e.preventDefault(); setError("");
    const form = new FormData(e.currentTarget);
    try {
      const data = await request("/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      localStorage.setItem("hms_token", data.accessToken); setToken(data.accessToken); setUser(data.user);
    } catch (e) { setError(e.message); }
  }

  function logout() { localStorage.removeItem("hms_token"); setToken(""); setUser(null); setPatients([]); setAppointments([]); }

  async function createPatient(e) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    try {
      await request("/patients", { method: "POST", body: JSON.stringify(Object.fromEntries(form.entries())) });
      setShowPatient(false); loadData();
    } catch (e) { setError(e.message); }
  }

  if (!token || !user) return <div className="login-shell"><div className="login-card"><div className="brand-mark"><HeartPulse size={25}/></div><p className="eyebrow">CAREPOINT HEALTHCARE</p><h1>Welcome back</h1><p className="muted">Sign in to your hospital workspace.</p><form onSubmit={login} className="login-form"><label>Email address<input name="email" type="email" placeholder="admin@hospital.com" required /></label><label>Password<input name="password" type="password" placeholder="Your password" minLength="8" required /></label><button className="primary full">Sign in <ArrowUpRight size={17}/></button></form>{error && <p className="error">{error}</p>}<p className="hint">Accounts are provisioned by your system administrator.</p></div></div>;

  const stats = [
    { label: "Total patients", value: patients.length.toLocaleString(), note: "Registered records", icon: Users, tone: "blue" },
    { label: "Appointments", value: appointments.length.toLocaleString(), note: "Scheduled and active", icon: CalendarDays, tone: "purple" },
    { label: "Doctors", value: "—", note: "Directory module", icon: Stethoscope, tone: "green" },
    { label: "Patient activity", value: "Live", note: "Connected to API", icon: Activity, tone: "orange" }
  ];

  return <div className="app-shell">
    <aside className={mobileNav ? "sidebar open" : "sidebar"}><div className="brand"><div className="brand-mark"><HeartPulse size={23}/></div><div><strong>CarePoint</strong><small>HOSPITAL SYSTEM</small></div></div><div className="workspace-label">WORKSPACE</div><nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? "nav-item selected" : "nav-item"} onClick={() => { setActive(label); setMobileNav(false); }}><Icon size={18}/><span>{label}</span>{label === "Appointments" && <span className="nav-count">{appointments.length}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><HeartPulse size={18}/><b>Care that connects</b><p>One workspace for your hospital operations.</p></div><button className="nav-item" onClick={logout}><LogOut size={18}/> Sign out</button></div></aside>
    <main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-btn"><Bell size={18}/><i/></button><div className="profile"><div className="avatar">{user.name?.slice(0,1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.role}</small></div></div></div></header>
    <section className="page-content"><div className="page-heading"><div><p className="eyebrow">SATURDAY, DECEMBER 19, 2026</p><h1>{active === "Overview" ? "Good morning, " + user.name?.split(" ")[0] : active}</h1><p className="muted">{active === "Overview" ? "Here’s what’s happening across your hospital today." : "Manage your hospital operations from one place."}</p></div><div className="heading-actions"><button className="secondary" onClick={loadData}>Refresh</button>{(user.role === "admin" || user.role === "staff") && <button className="primary" onClick={() => setShowPatient(true)}><Plus size={17}/> Add patient</button>}</div></div>
    {error && <div className="alert">{error}</div>}
    {active === "Overview" ? <>
      <div className="stats-grid">{stats.map(({label,value,note,icon:Icon,tone}) => <div className="stat-card" key={label}><div className={"stat-icon "+tone}><Icon size={19}/></div><p>{label}</p><h2>{value}</h2><small>{note}</small></div>)}</div>
      <div className="content-grid"><section className="panel"><div className="panel-head"><div><h3>Recent patients</h3><p>Latest registered patient records</p></div><button className="text-btn" onClick={() => setActive("Patients")}>View all <ArrowUpRight size={15}/></button></div><PatientTable patients={patients.slice(0,6)}/></section><section className="panel"><div className="panel-head"><div><h3>Appointments</h3><p>Upcoming visits</p></div><CalendarDays size={19} className="subtle-icon"/></div>{appointments.length ? appointments.slice(0,5).map(a => <div className="appointment-row" key={a._id}><div className="appointment-icon"><Clock3 size={17}/></div><div className="appointment-info"><b>{a.patient?.fullName || "Patient"}</b><small>Dr. {a.doctor?.name || "Assigned doctor"}</small></div><span className={"status "+a.status}>{a.status?.replace("_"," ")}</span></div>) : <Empty text="No appointments yet"/>}</section></div>
    </> : active === "Patients" ? <section className="panel"><div className="panel-head"><div><h3>Patient directory</h3><p>{patients.length} patient records</p></div><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search patients"/></div></div><PatientTable patients={filtered}/></section> : <section className="panel empty-module"><div className="empty-symbol"><Activity size={24}/></div><h3>{active} module</h3><p>This module is part of the planned roadmap. The initial API foundation is in place.</p></section>}
    <footer>CarePoint Hospital Management System <span>•</span> Development environment</footer></section></main>
    {showPatient && <div className="modal-backdrop" onClick={() => setShowPatient(false)}><form className="modal" onSubmit={createPatient} onClick={e=>e.stopPropagation()}><div className="panel-head"><div><h3>Register patient</h3><p>Add a new patient record</p></div><button type="button" className="icon-btn" onClick={() => setShowPatient(false)}>×</button></div><label>Full name<input name="fullName" required minLength="2" placeholder="Patient full name"/></label><div className="form-row"><label>Phone<input name="phone" placeholder="+91"/></label><label>Email<input name="email" type="email" placeholder="patient@email.com"/></label></div><div className="form-row"><label>Date of birth<input name="dateOfBirth" type="date"/></label><label>Gender<select name="gender"><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></label></div><label>Address<input name="address" placeholder="Address"/></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setShowPatient(false)}>Cancel</button><button className="primary">Save patient</button></div></form></div>}
  </div>;
}

function PatientTable({patients}) {
  if (!patients.length) return <Empty text="No patient records found"/>;
  return <div className="table-wrap"><table><thead><tr><th>Patient</th><th>Patient ID</th><th>Phone</th><th>Registered</th></tr></thead><tbody>{patients.map(p=><tr key={p._id}><td><div className="patient-cell"><div className="patient-avatar">{p.fullName?.slice(0,1).toUpperCase()}</div><b>{p.fullName}</b></div></td><td className="id-cell">{p.patientNumber}</td><td>{p.phone || "—"}</td><td>{new Date(p.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>;
}
function Empty({text}) { return <div className="empty-state"><CheckCircle2 size={22}/><p>{text}</p></div>; }
export default App;
