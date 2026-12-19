import { useEffect, useMemo, useState } from "react";
import {
  Activity, CalendarDays, Users, UserRound, LayoutDashboard, Stethoscope, Search,
  Bell, Plus, Menu, LogOut, HeartPulse, Clock3, CheckCircle2, CircleDollarSign,
  ArrowUpRight, Building2, BedDouble, Pill, FlaskConical, ClipboardList, ShieldCheck,
  RefreshCw, X, FileText, UserPlus
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4100/api";
const NAV = {
  admin: [
    ["Overview", LayoutDashboard], ["Patients", Users], ["Appointments", CalendarDays],
    ["Doctors", Stethoscope], ["Staff", UserRound], ["Departments", Building2],
    ["Admissions", BedDouble], ["Prescriptions", ClipboardList], ["Laboratory", FlaskConical],
    ["Pharmacy", Pill], ["Billing", CircleDollarSign], ["User management", UserPlus], ["Audit logs", ShieldCheck]
  ],
  doctor: [
    ["Overview", LayoutDashboard], ["My appointments", CalendarDays], ["Patients", Users],
    ["Prescriptions", ClipboardList], ["Laboratory", FlaskConical]
  ],
  staff: [
    ["Overview", LayoutDashboard], ["Patients", Users], ["Appointments", CalendarDays],
    ["Doctors", Stethoscope], ["Admissions", BedDouble], ["Laboratory", FlaskConical],
    ["Pharmacy", Pill], ["Billing", CircleDollarSign]
  ],
  patient: [
    ["Overview", LayoutDashboard], ["My appointments", CalendarDays],
    ["My prescriptions", ClipboardList], ["Doctors", Stethoscope], ["My profile", UserRound]
  ]
};

const MODULES = {
  Appointments: { path: "/appointments", fields: ["scheduledAt", "patient.fullName", "doctor.name", "status"], create: [{ name: "patient", label: "Patient record ID", required: true }, { name: "doctor", label: "Choose doctor", type: "doctor", required: true }, { name: "scheduledAt", label: "Appointment date and time", type: "datetime-local", required: true }, { name: "reason", label: "Reason for visit" }] },
  "My appointments": { path: "/appointments", fields: ["scheduledAt", "doctor.name", "status"], create: [{ name: "doctor", label: "Choose doctor", type: "doctor", required: true }, { name: "scheduledAt", label: "Appointment date and time", type: "datetime-local", required: true }, { name: "reason", label: "Reason for visit" }] },
  Patients: { path: "/patients", key: "items", fields: ["fullName", "patientNumber", "_id", "phone", "email", "createdAt"], create: [{ name: "fullName", label: "Full name", required: true }, { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email" }, { name: "dateOfBirth", label: "Date of birth", type: "date" }, { name: "gender", label: "Gender", type: "select", options: ["female", "male", "other", "prefer_not_to_say"] }, { name: "bloodGroup", label: "Blood group" }, { name: "address", label: "Address" }] },
  Doctors: { path: "/clinical/doctors", fields: ["name", "email", "phone", "specialty"] },
  Staff: { path: "/staff", fields: ["name", "email", "phone", "isActive", "createdAt"] },
  Departments: { path: "/clinical/departments", fields: ["name", "code", "description", "isActive"], create: [{ name: "name", label: "Department name", required: true }, { name: "code", label: "Department code", required: true }, { name: "description", label: "Description" }] },
  Admissions: { path: "/clinical/admissions", fields: ["admissionNumber", "patient.fullName", "ward", "bedNumber", "status", "admittedAt"], create: [{ name: "patient", label: "Patient ID", required: true }, { name: "ward", label: "Ward", required: true }, { name: "bedNumber", label: "Bed number", required: true }, { name: "notes", label: "Notes" }] },
  Prescriptions: { path: "/clinical/prescriptions", fields: ["patient.fullName", "doctor.name", "diagnosis", "issuedAt"], create: [{ name: "patient", label: "Patient record ID", required: true }, { name: "diagnosis", label: "Diagnosis", required: true }, { name: "medicineName", label: "Medicine name", required: true }, { name: "dosage", label: "Dosage" }, { name: "frequency", label: "Frequency" }, { name: "duration", label: "Duration" }, { name: "notes", label: "Notes" }] },
  Laboratory: { path: "/clinical/lab-orders", fields: ["patient.fullName", "testName", "priority", "status", "createdAt"], create: [{ name: "patient", label: "Patient ID", required: true }, { name: "testName", label: "Test name", required: true }, { name: "priority", label: "Priority", type: "select", options: ["routine", "urgent", "stat"] }] },
  Pharmacy: { path: "/clinical/medicines", fields: ["name", "sku", "category", "strength", "stock", "reorderLevel", "unitPrice", "expiryDate"], create: [{ name: "name", label: "Medicine name", required: true }, { name: "sku", label: "SKU", required: true }, { name: "category", label: "Category" }, { name: "strength", label: "Strength" }, { name: "stock", label: "Opening stock", type: "number", required: true }, { name: "reorderLevel", label: "Reorder level", type: "number" }, { name: "unitPrice", label: "Unit price (₹)", type: "number", required: true }] },
  Billing: { path: "/clinical/invoices", fields: ["invoiceNumber", "patient.fullName", "subtotal", "total", "amountPaid", "status", "createdAt"], create: [{ name: "patient", label: "Patient record ID", required: true }, { name: "description", label: "Charge description", required: true }, { name: "quantity", label: "Quantity", type: "number", required: true }, { name: "unitPrice", label: "Unit price (₹)", type: "number", required: true }, { name: "discount", label: "Discount (₹)", type: "number" }, { name: "tax", label: "Tax (₹)", type: "number" }] },
  "User management": { path: "/admin/users", fields: ["name", "email", "role", "phone", "isActive", "createdAt"], create: [{ name: "name", label: "Full name", required: true }, { name: "email", label: "Email", type: "email", required: true }, { name: "password", label: "Temporary password (12+ characters)", type: "password", required: true }, { name: "role", label: "Role", type: "select", options: ["admin", "doctor", "staff", "patient"], required: true }, { name: "phone", label: "Phone" }, { name: "specialty", label: "Doctor specialty" }, { name: "licenseNumber", label: "Medical license number" }] },
  "Audit logs": { path: "/clinical/audit-logs", fields: ["actor.name", "action", "resource", "resourceId", "createdAt"] }
};

const ENDPOINT = { "My appointments": "/appointments", "My prescriptions": "/clinical/prescriptions" };

function getValue(object, path) {
  return path.split(".").reduce((value, key) => value?.[key], object);
}
function display(value, field) {
  if (value === undefined || value === null || value === "") return "—";
  if (field.toLowerCase().includes("date") || field.endsWith("At")) return new Date(value).toLocaleString();
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  return String(value).replaceAll("_", " ");
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("hms_token") || "");
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("Overview");
  const [data, setData] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [dashboard, setDashboard] = useState(null);

  async function request(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || "Request failed");
    return result;
  }

  async function loadPage(page = active) {
    if (!token || !user) return;
    setBusy(true); setError("");
    try {
      if (page === "Overview") {
        const requests = user.role === "admin"
          ? [request("/admin/dashboard"), request("/patients?limit=100"), request("/appointments")]
          : user.role === "patient"
            ? [request("/patients/me").catch(() => ({ patient: null })), request("/appointments"), request("/clinical/prescriptions")]
            : [request("/patients?limit=100"), request("/appointments")];
        const results = await Promise.all(requests);
        if (user.role === "admin") { setDashboard(results[0].totals); setPatients(results[1].items || []); setAppointments(results[2].items || []); }
        else if (user.role === "patient") { setPatients(results[0].patient ? [results[0].patient] : []); setAppointments(results[1].items || []); setData(results[2].items || []); const doctorResult = await request("/clinical/doctors"); setDoctors(doctorResult.items || []); }
        else { setPatients(results[0].items || []); setAppointments(results[1].items || []); }
        setData([]);
      } else if (page === "My profile") {
        const result = await request("/patients/me"); setData(result.patient ? [result.patient] : []);
      } else {
        const config = MODULES[page];
        if (!config && !ENDPOINT[page]) return;
        const result = await request(config?.path || ENDPOINT[page]);
        setData(result.items || (result.patient ? [result.patient] : []));
        if (page === "Doctors" || page === "Appointments") setDoctors(result.items || []);
        if (page === "Appointments") { const doctorResult = await request("/clinical/doctors"); setDoctors(doctorResult.items || []); }
      }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (!token) return;
    request("/auth/me").then(result => setUser(result.user)).catch(() => {
      localStorage.removeItem("hms_token"); setToken(""); setUser(null);
    });
  }, [token]);

  useEffect(() => { if (user) loadPage(active); }, [user, active]);

  async function login(e) {
    e.preventDefault(); setError("");
    const form = new FormData(e.currentTarget);
    try {
      const result = await request("/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      localStorage.setItem("hms_token", result.accessToken); setToken(result.accessToken); setUser(result.user);
    } catch (e) { setError(e.message); }
  }

  function logout() {
    localStorage.removeItem("hms_token"); setToken(""); setUser(null); setData([]); setPatients([]); setAppointments([]); setDashboard(null);
  }

  async function submitModule(e) {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    const raw = Object.fromEntries(form.entries());
    const config = MODULES[active];
    const payload = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value === "") continue;
      const field = config.create.find(item => item.name === key);
      payload[key] = field?.type === "number" ? Number(value) : field?.type === "datetime-local" ? new Date(value).toISOString() : value;
    }
    if (active === "Prescriptions") {
      payload.medicines = [{ name: payload.medicineName, dosage: payload.dosage, frequency: payload.frequency, duration: payload.duration }];
      delete payload.medicineName; delete payload.dosage; delete payload.frequency; delete payload.duration;
    }
    if (active === "Billing") {
      payload.items = [{ description: payload.description, quantity: payload.quantity, unitPrice: payload.unitPrice }];
      delete payload.description; delete payload.quantity; delete payload.unitPrice;
    }
    try {
      await request(config.path, { method: "POST", body: JSON.stringify(payload) });
      setModal(false); setNotice(`${active} record created successfully.`);
      await loadPage(active);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function updateAppointmentStatus(id, status) {
    try {
      await request(`/appointments/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setNotice("Appointment status updated.");
      await loadPage(active);
    } catch (e) { setError(e.message); }
  }

  const nav = NAV[user?.role] || [];
  const filtered = useMemo(() => data.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase())), [data, query]);
  const canCreate = MODULES[active]?.create && (
    (active === "Patients" && ["admin", "staff"].includes(user?.role)) ||
    (active === "Departments" && user?.role === "admin") ||
    (active === "Admissions" && ["admin", "staff"].includes(user?.role)) ||
    (active === "Laboratory" && ["admin", "doctor"].includes(user?.role)) ||
    (active === "Prescriptions" && ["admin", "doctor"].includes(user?.role)) ||
    (active === "Pharmacy" && ["admin", "staff"].includes(user?.role)) ||
    (active === "Billing" && ["admin", "staff"].includes(user?.role)) ||
    (active === "User management" && user?.role === "admin") ||
    (active === "My appointments" && user?.role === "patient") ||
    (active === "Appointments" && ["admin", "staff"].includes(user?.role))
  );

  if (!token || !user) return <div className="login-shell"><div className="login-card"><div className="brand-mark"><HeartPulse size={25}/></div><p className="eyebrow">CAREPOINT HEALTHCARE</p><h1>Welcome back</h1><p className="muted">Sign in to your hospital workspace.</p><form onSubmit={login} className="login-form"><label>Email address<input name="email" type="email" placeholder="you@hospital.com" required /></label><label>Password<input name="password" type="password" placeholder="Your password" minLength="8" required /></label><button className="primary full">Sign in <ArrowUpRight size={17}/></button></form>{error && <p className="error">{error}</p>}<p className="hint">Your account is created by the hospital administrator.</p></div></div>;

  const stats = user.role === "admin"
    ? [{ label: "Total users", value: dashboard?.users ?? "—", icon: Users, tone: "blue" }, { label: "Patients", value: dashboard?.patients ?? patients.length, icon: HeartPulse, tone: "green" }, { label: "Appointments", value: dashboard?.appointments ?? appointments.length, icon: CalendarDays, tone: "purple" }, { label: "Active accounts", value: dashboard?.activeUsers ?? "—", icon: ShieldCheck, tone: "orange" }]
    : [{ label: "My patients", value: patients.length, icon: Users, tone: "blue" }, { label: "Appointments", value: appointments.length, icon: CalendarDays, tone: "purple" }, { label: "Workspace", value: user.role.toUpperCase(), icon: Activity, tone: "green" }];

  return <div className="app-shell">
    <aside className={mobileNav ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brand-mark"><HeartPulse size={23}/></div><div><strong>CarePoint</strong><small>HOSPITAL SYSTEM</small></div></div>
      <div className="workspace-label">{user.role.toUpperCase()} WORKSPACE</div>
      <nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? "nav-item selected" : "nav-item"} onClick={() => { setActive(label); setMobileNav(false); setQuery(""); }}><Icon size={18}/><span>{label}</span>{label === "Appointments" && <span className="nav-count">{appointments.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><HeartPulse size={18}/><b>Care that connects</b><p>One secure workspace for hospital operations.</p></div><button className="nav-item" onClick={logout}><LogOut size={18}/> Sign out</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-btn" onClick={() => loadPage()} title="Refresh"><RefreshCw size={17}/></button><div className="profile"><div className="avatar">{user.name?.slice(0,1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.role}</small></div></div></div></header>
      <section className="page-content">
        <div className="page-heading"><div><p className="eyebrow">CAREPOINT HEALTHCARE</p><h1>{active === "Overview" ? `Welcome, ${user.name?.split(" ")[0]}` : active}</h1><p className="muted">{active === "Overview" ? "Your hospital operations at a glance." : "View and manage your hospital records."}</p></div><div className="heading-actions">{canCreate && <button className="primary" onClick={() => setModal(true)}><Plus size={17}/> Add new</button>}</div></div>
        {error && <div className="alert">{error}</div>}{notice && <div className="notice" onClick={() => setNotice("")}>{notice} <X size={14}/></div>}
        {active === "Overview" ? <>
          <div className="stats-grid">{stats.map(({label,value,icon:Icon,tone}) => <div className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={19}/></div><p>{label}</p><h2>{value}</h2><small>Live database summary</small></div>)}</div>
          <div className="content-grid"><section className="panel"><div className="panel-head"><div><h3>{user.role === "patient" ? "My appointments" : "Recent patients"}</h3><p>Latest activity in your workspace</p></div><button className="text-btn" onClick={() => setActive(user.role === "patient" ? "My appointments" : "Patients")}>View all <ArrowUpRight size={15}/></button></div>{user.role === "patient" ? <DataTable rows={appointments.slice(0,6)} fields={["scheduledAt","doctor.name","status"]}/> : <DataTable rows={patients.slice(0,6)} fields={["fullName","patientNumber","phone"]}/>}</section><section className="panel"><div className="panel-head"><div><h3>Appointments</h3><p>Scheduled visits</p></div><CalendarDays size={19} className="subtle-icon"/></div>{appointments.length ? appointments.slice(0,6).map(item => <div className="appointment-row" key={item._id}><div className="appointment-icon"><Clock3 size={17}/></div><div className="appointment-info"><b>{item.patient?.fullName || "Your visit"}</b><small>{item.doctor?.name ? `Dr. ${item.doctor.name}` : new Date(item.scheduledAt).toLocaleString()}</small></div><span className={`status ${item.status}`}>{item.status?.replace("_"," ")}</span></div>) : <Empty text="No appointments yet"/>}</section></div>
        </> : <section className="panel"><div className="panel-head"><div><h3>{active}</h3><p>{filtered.length} records</p></div><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search records"/></div></div>{busy ? <Empty text="Loading records…"/> : active === "My profile" ? <ProfileCard patient={data[0]}/> : active === "My prescriptions" ? <DataTable rows={filtered} fields={["issuedAt","diagnosis","doctor.name"]}/> : active === "Appointments" || active === "My appointments" ? <AppointmentTable rows={filtered} canUpdate={user.role !== "patient"} onStatusChange={updateAppointmentStatus}/> : <DataTable rows={filtered} fields={MODULES[active]?.fields || ["scheduledAt","patient.fullName","doctor.name","status"]}/>}</section>}
        <footer>CarePoint Hospital Management System <span>•</span> Development environment</footer>
      </section>
    </main>
    {modal && <div className="modal-backdrop" onClick={() => setModal(false)}><form className="modal" onSubmit={submitModule} onClick={e=>e.stopPropagation()}><div className="panel-head"><div><h3>Add {active.toLowerCase()}</h3><p>Enter the record details below.</p></div><button type="button" className="icon-btn" onClick={() => setModal(false)}><X size={18}/></button></div><div className="modal-fields">{MODULES[active].create.map(field => <label key={field.name}>{field.label}<Field field={field} doctors={doctors}/></label>)}</div><div className="modal-actions"><button type="button" className="secondary" onClick={() => setModal(false)}>Cancel</button><button className="primary" disabled={busy}>{busy ? "Saving…" : "Save record"}</button></div></form></div>}
  </div>;
}

function Field({field, doctors = []}) {
  if (field.type === "doctor") return <select name={field.name} required={field.required}><option value="">Choose a doctor</option>{doctors.map(doctor => <option key={doctor._id} value={doctor._id}>{doctor.name}{doctor.specialty ? ` · ${doctor.specialty}` : ""}</option>)}</select>;
  if (field.type === "select") return <select name={field.name} required={field.required}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map(option => <option key={option} value={option}>{option.replaceAll("_"," ")}</option>)}</select>;
  return <input name={field.name} type={field.type || "text"} required={field.required} minLength={field.name === "password" ? 12 : undefined} placeholder={field.label}/>;
}

function DataTable({rows, fields}) {
  if (!rows?.length) return <Empty text="No records found"/>;
  return <div className="table-wrap"><table><thead><tr>{fields.map(field=><th key={field}>{field.split(".").at(-1).replace(/([A-Z])/g," $1")}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={row._id || index}>{fields.map(field=><td key={field}>{display(getValue(row,field),field)}</td>)}</tr>)}</tbody></table></div>;
}

function AppointmentTable({rows, canUpdate, onStatusChange}) {
  if (!rows?.length) return <Empty text="No appointments found"/>;
  return <div className="table-wrap"><table><thead><tr><th>Date and time</th><th>Patient</th><th>Doctor</th><th>Status</th>{canUpdate && <th>Update status</th>}</tr></thead><tbody>{rows.map(row=><tr key={row._id}><td>{new Date(row.scheduledAt).toLocaleString()}</td><td>{row.patient?.fullName || "—"}</td><td>{row.doctor?.name || "—"}</td><td><span className={`status ${row.status}`}>{row.status?.replace("_"," ")}</span></td>{canUpdate && <td><select value={row.status} onChange={e=>onStatusChange(row._id,e.target.value)}><option value="scheduled">Scheduled</option><option value="checked_in">Checked in</option><option value="in_consultation">In consultation</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no_show">No show</option></select></td>}</tr>)}</tbody></table></div>;
}

function ProfileCard({patient}) {
  if (!patient) return <Empty text="Your patient profile has not been linked. Please contact reception."/>;
  return <div className="profile-details">{[["Patient name",patient.fullName],["Patient ID",patient.patientNumber],["Phone",patient.phone],["Email",patient.email],["Date of birth",patient.dateOfBirth],["Blood group",patient.bloodGroup],["Address",patient.address]].map(([label,value])=><div key={label}><small>{label}</small><b>{display(value,label)}</b></div>)}</div>;
}
function Empty({text}) { return <div className="empty-state"><CheckCircle2 size={22}/><p>{text}</p></div>; }
