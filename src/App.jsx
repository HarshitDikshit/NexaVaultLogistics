import React, { useEffect, useMemo, useState } from "react";
import heroBg from "./assets/hero.png";

const STORAGE_KEY = "nvl_tms_v1";
const AUTH_KEY = "nvl_staff_session_v1";
const USERS_KEY = "nvl_org_users_v1";
const ORG_DOMAIN = "@nexavaultlogistics.com";
const WHATSAPP_NUMBER = "919289302010";

const EMPTY_STATE = {
  fleets: [],
  clients: [],
  locations: [],
  trips: [],
};

const CLIENTS_LIST = [
  { name: "DHL", logo: "dhl.png", accent: "#D40511", bg: "#FFCC00" },
  { name: "Shadowfax", logo: "shadowfax.png", accent: "#0F172A", bg: "#E2E8F0" },
  { name: "Flipkart", logo: "flipkart.png", accent: "#2874F0", bg: "#DBEAFE" },
  { name: "City Mall", logo: "citymall.png", accent: "#B91C1C", bg: "#FEE2E2" },
  { name: "Motherson Sumi", logo: "motherson.png", accent: "#991B1B", bg: "#FEE2E2" },
  { name: "Delhivery", logo: "delhivery.png", accent: "#111827", bg: "#F3F4F6" },
  { name: "TVS Supply Chain", logo: "tvs.png", accent: "#1D4ED8", bg: "#DBEAFE" },
];

const BOARD_DIRECTORS = [
  {
    name: "Vijay Mishra",
    role: "Director · Business Strategy & Enterprise Accounts",
    focus: "Enterprise Client Acquisitions, Strategic Partnerships & Business Expansion",
  },
    {
    name: "Rakesh Thakran",
    role: "Director – Corporate Governance & Capital Strategy",
    focus: "Institutional Governance, Capital Planning & Long-Term Growth Advisory",
  },
  {
    name: "Baldev",
    role: "Director – Fleet Compliance & Asset Governance",
    focus: "Statutory Fleet Compliance, Asset Readiness & Pan-India Roadworthiness Standards",
  },

];

const CORE_LEADERSHIP = [
   {
    name: "Sagar Thakran",
    role: "Finance, Payroll & Disbursement Lead",
    focus: "Driver & Staff Payroll Governance, Vendor Disbursements & Cashflow Settlement",
  },
  {
    name: "Harshit Dixit",
    role: "Head of Business Analytics, Billing & Digital Systems",
    focus: "Final Billing & Reconciliation, MIS Automation & Enterprise TMS Architecture",
  },
 
];

const OPS_TEAM = [
  {
    name: "Shrawan Mishra",
    role: "Fleet Placement & Driver Operations Executive",
    focus: "Driver Allocation, Duty Rostering & On-Time Vehicle Placement",
  },
  {
    name: "Akash Mishra",
    role: "Fleet Placement & Driver Operations Executive",
    focus: "Driver Allocation, Duty Rostering & POD Closure",
  },
    {
    name: "Raj",
    role: "Dispatch & MIS Operations Executive",
    focus: "Daily Vehicle Placement, Trip Logs & Operational MIS Reporting",
  },
  {
    name: "Gaurav Singh",
    role: "Dispatch & MIS Operations Executive",
    focus: "Daily Vehicle Placement, Trip Logs & Operational MIS Reporting",
  },
  
];

function ClientLogoCard({ client }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="group relative flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
      <div className="flex h-20 w-full items-center justify-center px-2">
        {client.logo && !imgFailed ? (
          <img
            src={client.logo}
            alt={`${client.name} logo`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="max-h-16 w-auto max-w-[190px] object-contain transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <div className="text-base font-extrabold text-slate-800">
            {client.name}
          </div>
        )}
      </div>

      <div className="mt-2 text-sm font-bold text-slate-800">{client.name}</div>

      {client.logo && !imgFailed && (
        <div className="pointer-events-none absolute -top-24 left-1/2 z-20 hidden -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl group-hover:flex group-hover:flex-col group-hover:items-center">
          <img
            src={client.logo}
            alt={`${client.name} full logo`}
            className="h-14 w-auto max-w-[220px] object-contain"
          />
          <span className="mt-1 text-[11px] font-semibold text-slate-600">
            {client.name}
          </span>
        </div>
      )}
    </div>
  );
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      fleets: Array.isArray(parsed.fleets) ? parsed.fleets : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      locations: Array.isArray(parsed.locations) ? parsed.locations : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

async function hashPassword(password) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password)
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function App() {
  const [data, setData] = useState(loadState);
  const [orgUsers, setOrgUsers] = useState(loadUsers);
  const [staffUser, setStaffUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
    } catch {
      return null;
    }
  });

  const [portalTab, setPortalTab] = useState("fleet");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("login");

  const [authForm, setAuthForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "MIS Executive",
  });
  const [authError, setAuthError] = useState("");

  const [waQuery, setWaQuery] = useState({
    company: "",
    phone: "",
    lane: "",
    vehicleSize: "22ft",
    message: "",
  });

  const [trackQuery, setTrackQuery] = useState("");

  // Zero-demo master forms
  const [fleetForm, setFleetForm] = useState({
    vehicleNo: "",
    vehicleSize: "22ft",
    vendorName: "",
    driverName: "",
    driverPhone: "",
    gpsDeviceId: "",
  });

  const [clientForm, setClientForm] = useState({
    name: "",
    legalName: "",
    gstin: "",
    billingAddress: "",
    stateCode: "",
    costCode: "",
    costCenter: "",
    sacCode: "9965",
    rcmApplicable: "Yes",
  });

  const [locationForm, setLocationForm] = useState({
    hubName: "",
    city: "",
    state: "",
    pincode: "",
    standardKm: "",
  });

  const [tripForm, setTripForm] = useState({
    lrNo: "",
    tripDate: new Date().toISOString().slice(0, 10),
    fleetId: "",
    clientId: "",
    originId: "",
    destinationId: "",
    boxes: "",
    freightAmount: "",
    status: "Created",
    gpsStatus: "Pending API",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const selectedFleet = useMemo(
    () => data.fleets.find((f) => f.id === tripForm.fleetId) || null,
    [data.fleets, tripForm.fleetId]
  );

  const selectedClient = useMemo(
    () => data.clients.find((c) => c.id === tripForm.clientId) || null,
    [data.clients, tripForm.clientId]
  );

  const selectedOrigin = useMemo(
    () => data.locations.find((l) => l.id === tripForm.originId) || null,
    [data.locations, tripForm.originId]
  );

  const selectedDest = useMemo(
    () => data.locations.find((l) => l.id === tripForm.destinationId) || null,
    [data.locations, tripForm.destinationId]
  );

  const trackedTrip = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return null;
    return (
      data.trips.find(
        (t) =>
          t.lrNo.toLowerCase() === q ||
          (t.vehicleNo || "").toLowerCase() === q
      ) || null
    );
  }, [data.trips, trackQuery]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError("");

    const email = authForm.email.trim().toLowerCase();
    const password = authForm.password;

    if (!email.endsWith(ORG_DOMAIN)) {
      setAuthError(`Sirf organisation email (${ORG_DOMAIN}) allowed hai.`);
      return;
    }
    if (password.length < 8) {
      setAuthError("Password kam se kam 8 characters ka hona chahiye.");
      return;
    }

    const passwordHash = await hashPassword(password);

    if (authMode === "signup") {
      if (!authForm.fullName.trim()) {
        setAuthError("Full name enter karein.");
        return;
      }
      if (password !== authForm.confirmPassword) {
        setAuthError("Password aur Confirm Password match nahi kar rahe.");
        return;
      }
      if (orgUsers.some((u) => u.email === email)) {
        setAuthError("Yeh organisation email already registered hai. Login tab use karein.");
        return;
      }

      const newUser = {
        id: crypto.randomUUID(),
        fullName: authForm.fullName.trim(),
        email,
        role: authForm.role,
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      const updated = [newUser, ...orgUsers];
      setOrgUsers(updated);
      saveUsers(updated);

      const session = {
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        loggedInAt: new Date().toISOString(),
      };
      setStaffUser(session);
      localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      setShowAuthModal(false);
      setPortalTab("fleet");
      return;
    }

    const matched = orgUsers.find(
      (u) => u.email === email && u.passwordHash === passwordHash
    );
    if (!matched) {
      setAuthError("Invalid organisation email ya password. Pehle Sign Up tab se register karein.");
      return;
    }

    const session = {
      fullName: matched.fullName,
      email: matched.email,
      role: matched.role,
      loggedInAt: new Date().toISOString(),
    };
    setStaffUser(session);
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    setShowAuthModal(false);
    setPortalTab("fleet");
  }

  function handleLogout() {
    setStaffUser(null);
    localStorage.removeItem(AUTH_KEY);
  }

  function sendWhatsAppQuery(e) {
    e.preventDefault();
    const text = [
      "Hello NexaVault Logistics Team, I have a transport enquiry:",
      waQuery.company && `Company: ${waQuery.company}`,
      waQuery.phone && `Contact: ${waQuery.phone}`,
      waQuery.lane && `Route/Lane: ${waQuery.lane}`,
      `Vehicle Requirement: ${waQuery.vehicleSize}`,
      waQuery.message && `Details: ${waQuery.message}`,
    ]
      .filter(Boolean)
      .join("\n");
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function addFleet(e) {
    e.preventDefault();
    if (!fleetForm.vehicleNo.trim()) return;
    const item = {
      id: crypto.randomUUID(),
      ...fleetForm,
      vehicleNo: fleetForm.vehicleNo.trim().toUpperCase(),
    };
    setData((prev) => ({ ...prev, fleets: [item, ...prev.fleets] }));
    setFleetForm({
      vehicleNo: "",
      vehicleSize: "22ft",
      vendorName: "",
      driverName: "",
      driverPhone: "",
      gpsDeviceId: "",
    });
  }

  function addClient(e) {
    e.preventDefault();
    if (!clientForm.name.trim()) return;
    const item = {
      id: crypto.randomUUID(),
      ...clientForm,
      gstin: clientForm.gstin.trim().toUpperCase(),
    };
    setData((prev) => ({ ...prev, clients: [item, ...prev.clients] }));
    setClientForm({
      name: "",
      legalName: "",
      gstin: "",
      billingAddress: "",
      stateCode: "",
      costCode: "",
      costCenter: "",
      sacCode: "9965",
      rcmApplicable: "Yes",
    });
  }

  function addLocation(e) {
    e.preventDefault();
    if (!locationForm.hubName.trim()) return;
    const item = { id: crypto.randomUUID(), ...locationForm };
    setData((prev) => ({ ...prev, locations: [item, ...prev.locations] }));
    setLocationForm({ hubName: "", city: "", state: "", pincode: "", standardKm: "" });
  }

  function addTrip(e) {
    e.preventDefault();
    if (!tripForm.lrNo.trim() || !selectedFleet || !selectedClient) return;
    const record = {
      id: crypto.randomUUID(),
      lrNo: tripForm.lrNo.trim().toUpperCase(),
      tripDate: tripForm.tripDate,
      fleetId: selectedFleet.id,
      vehicleNo: selectedFleet.vehicleNo,
      vehicleSize: selectedFleet.vehicleSize,
      driverName: selectedFleet.driverName,
      gpsDeviceId: selectedFleet.gpsDeviceId,
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      gstin: selectedClient.gstin,
      billingAddress: selectedClient.billingAddress,
      costCode: selectedClient.costCode,
      costCenter: selectedClient.costCenter,
      sacCode: selectedClient.sacCode,
      rcmApplicable: selectedClient.rcmApplicable,
      origin: selectedOrigin ? selectedOrigin.hubName : "",
      destination: selectedDest ? selectedDest.hubName : "",
      standardKm: selectedDest?.standardKm || "",
      boxes: Number(tripForm.boxes || 0),
      freightAmount: Number(tripForm.freightAmount || 0),
      status: tripForm.status,
      gpsStatus: selectedFleet.gpsDeviceId ? "API Ready" : "No GPS ID",
    };
    setData((prev) => ({ ...prev, trips: [record, ...prev.trips] }));
    setTripForm((prev) => ({ ...prev, lrNo: "", boxes: "", freightAmount: "" }));
    setPortalTab("mis");
  }

  function exportMisCsv() {
    const headers = [
      "LR No",
      "Date",
      "Vehicle No",
      "Size",
      "Client",
      "GSTIN",
      "Cost Code",
      "Cost Center",
      "Origin",
      "Destination",
      "Boxes",
      "Freight",
      "Status",
    ];
    const rows = data.trips.map((t) => [
      t.lrNo,
      t.tripDate,
      t.vehicleNo,
      t.vehicleSize,
      t.clientName,
      t.gstin,
      t.costCode,
      t.costCenter,
      t.origin,
      t.destination,
      t.boxes,
      t.freightAmount,
      t.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexavault-mis-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexavault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJsonBackup(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        setData({
          fleets: Array.isArray(parsed.fleets) ? parsed.fleets : [],
          clients: Array.isArray(parsed.clients) ? parsed.clients : [],
          locations: Array.isArray(parsed.locations) ? parsed.locations : [],
          trips: Array.isArray(parsed.trips) ? parsed.trips : [],
        });
      } catch {
        alert("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Clean Light Enterprise Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <a href="#top" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="NexaVault Logistics"
              className="h-16 sm:h-16 w-auto max-w-[180px] shrink-0 object-contain"
            />
            <div>
              <div className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                NEXAVAULT <span className="text-blue-700">LOGISTICS</span>
              </div>
              <div className="text-xs font-medium text-slate-500">
                Enterprise Surface Transport & Supply Chain Solutions
              </div>
            </div>
          </a>

          {!staffUser ? (
            <nav className="flex flex-wrap items-center gap-6 text-sm font-semibold text-slate-700">
              <a href="#top" className="hover:text-blue-700">Home</a>
              <a href="#vision" className="hover:text-blue-700">About</a>
              <a href="#clients" className="hover:text-blue-700">Clients</a>
              <a href="#team" className="hover:text-blue-700">Leadership</a>
              <a href="#contact" className="hover:text-blue-700">Contact</a>
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setShowAuthModal(true);
                }}
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
              >
                Portal Login
              </button>
            </nav>
          ) : (
            <div className="flex items-center gap-3 text-xs">
              <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-800">
                {staffUser.fullName || staffUser.email} · {staffUser.role}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Private Staff Portal (Light Clean Theme) */}
      {staffUser ? (
        <main className="mx-auto max-w-7xl px-6 py-8">
          <div className="mb-8 flex flex-wrap gap-2.5">
            {[
              ["fleet", `Fleet Master (${data.fleets.length})`],
              ["client", `Client Master (${data.clients.length})`],
              ["location", `Location Master (${data.locations.length})`],
              ["trip", "New Trip"],
              ["mis", `MIS Ledger (${data.trips.length})`],
              ["backup", "DB / Backup & Integrations"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setPortalTab(key)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  portalTab === key
                    ? "bg-blue-700 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {portalTab === "fleet" && (
            <section className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={addFleet} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">Add Vehicle to Fleet Master</h2>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <input required placeholder="Vehicle No (e.g. HR55AB1234)" value={fleetForm.vehicleNo} onChange={(e) => setFleetForm({ ...fleetForm, vehicleNo: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <select value={fleetForm.vehicleSize} onChange={(e) => setFleetForm({ ...fleetForm, vehicleSize: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <option value="20ft">20ft</option>
                    <option value="22ft">22ft</option>
                    <option value="32ft">32ft</option>
                    <option value="EV / Van">EV / Van</option>
                  </select>
                  <input placeholder="Vendor / Owner Name" value={fleetForm.vendorName} onChange={(e) => setFleetForm({ ...fleetForm, vendorName: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Driver Name" value={fleetForm.driverName} onChange={(e) => setFleetForm({ ...fleetForm, driverName: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Driver Mobile" value={fleetForm.driverPhone} onChange={(e) => setFleetForm({ ...fleetForm, driverPhone: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="GPS API Device ID" value={fleetForm.gpsDeviceId} onChange={(e) => setFleetForm({ ...fleetForm, gpsDeviceId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                </div>
                <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Save Fleet</button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-slate-900">Saved Fleets</h3>
                {data.fleets.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi vehicle save nahi hai. Left form se add karein.</p>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {data.fleets.map((f) => (
                      <div key={f.id} className="flex justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <span><strong>{f.vehicleNo}</strong> · {f.vehicleSize} · {f.driverName || "—"}</span>
                        <span className="text-slate-500">GPS: {f.gpsDeviceId || "Not Set"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {portalTab === "client" && (
            <section className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={addClient} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">Add Client Master (GST & Cost Center)</h2>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <input required placeholder="Client Display Name" value={clientForm.name} onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Legal Billing Name" value={clientForm.legalName} onChange={(e) => setClientForm({ ...clientForm, legalName: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="GSTIN" value={clientForm.gstin} onChange={(e) => setClientForm({ ...clientForm, gstin: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="State Code (e.g. 06, 07, 09)" value={clientForm.stateCode} onChange={(e) => setClientForm({ ...clientForm, stateCode: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Cost Code" value={clientForm.costCode} onChange={(e) => setClientForm({ ...clientForm, costCode: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Cost Center" value={clientForm.costCenter} onChange={(e) => setClientForm({ ...clientForm, costCenter: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="SAC Code (9965 / 9964)" value={clientForm.sacCode} onChange={(e) => setClientForm({ ...clientForm, sacCode: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <select value={clientForm.rcmApplicable} onChange={(e) => setClientForm({ ...clientForm, rcmApplicable: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <option value="Yes">RCM: Yes</option>
                    <option value="No">RCM: No (Forward Charge)</option>
                  </select>
                </div>
                <textarea placeholder="Billing Address" value={clientForm.billingAddress} onChange={(e) => setClientForm({ ...clientForm, billingAddress: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" rows={2} />
                <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Save Client</button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-slate-900">Saved Clients</h3>
                {data.clients.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi client save nahi hai.</p>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {data.clients.map((c) => (
                      <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="font-bold text-slate-900">{c.name} <span className="text-xs text-blue-700">({c.gstin || "No GSTIN"})</span></div>
                        <div className="text-xs text-slate-600">Cost Code: {c.costCode || "—"} · Cost Center: {c.costCenter || "—"} · SAC {c.sacCode}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {portalTab === "location" && (
            <section className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={addLocation} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">Add Location Master</h2>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <input required placeholder="Hub / Location Name" value={locationForm.hubName} onChange={(e) => setLocationForm({ ...locationForm, hubName: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="City" value={locationForm.city} onChange={(e) => setLocationForm({ ...locationForm, city: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="State" value={locationForm.state} onChange={(e) => setLocationForm({ ...locationForm, state: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Pincode" value={locationForm.pincode} onChange={(e) => setLocationForm({ ...locationForm, pincode: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Standard KM" value={locationForm.standardKm} onChange={(e) => setLocationForm({ ...locationForm, standardKm: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                </div>
                <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Save Location</button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-slate-900">Saved Locations</h3>
                {data.locations.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi location save nahi hai.</p>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {data.locations.map((l) => (
                      <div key={l.id} className="flex justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <span><strong>{l.hubName}</strong> · {l.city || "—"}</span>
                        <span className="text-slate-500">{l.standardKm ? `${l.standardKm} km` : ""}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {portalTab === "trip" && (
            <form onSubmit={addTrip} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Create New Trip (Auto-Filled from Masters)</h2>
              <div className="grid gap-3.5 sm:grid-cols-3">
                <input required placeholder="LR / Docket No" value={tripForm.lrNo} onChange={(e) => setTripForm({ ...tripForm, lrNo: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <input type="date" value={tripForm.tripDate} onChange={(e) => setTripForm({ ...tripForm, tripDate: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <select required value={tripForm.fleetId} onChange={(e) => setTripForm({ ...tripForm, fleetId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Fleet</option>
                  {data.fleets.map((f) => <option key={f.id} value={f.id}>{f.vehicleNo} ({f.vehicleSize})</option>)}
                </select>
                <select required value={tripForm.clientId} onChange={(e) => setTripForm({ ...tripForm, clientId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Client</option>
                  {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.costCenter || "No CC"}</option>)}
                </select>
                <select value={tripForm.originId} onChange={(e) => setTripForm({ ...tripForm, originId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Origin</option>
                  {data.locations.map((l) => <option key={l.id} value={l.id}>{l.hubName}</option>)}
                </select>
                <select value={tripForm.destinationId} onChange={(e) => setTripForm({ ...tripForm, destinationId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Destination</option>
                  {data.locations.map((l) => <option key={l.id} value={l.id}>{l.hubName}</option>)}
                </select>
                <input type="number" placeholder="Boxes" value={tripForm.boxes} onChange={(e) => setTripForm({ ...tripForm, boxes: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <input type="number" placeholder="Freight Amount (INR)" value={tripForm.freightAmount} onChange={(e) => setTripForm({ ...tripForm, freightAmount: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <select value={tripForm.status} onChange={(e) => setTripForm({ ...tripForm, status: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="Created">Created</option>
                  <option value="In Transit">In Transit</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
                Auto-Linked: Size <strong>{selectedFleet?.vehicleSize || "—"}</strong> · GSTIN <strong>{selectedClient?.gstin || "—"}</strong> · Cost Code <strong>{selectedClient?.costCode || "—"}</strong> · Cost Center <strong>{selectedClient?.costCenter || "—"}</strong>
              </div>
              <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Add Trip to MIS</button>
            </form>
          )}

          {portalTab === "mis" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">MIS Ledger (Billing Ready)</h2>
                <button onClick={exportMisCsv} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                  Export MIS CSV
                </button>
              </div>
              {data.trips.length === 0 ? (
                <p className="text-sm text-slate-500">Abhi koi trip entry nahi hai. Pehle Masters aur New Trip add karein.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3">LR No</th>
                        <th className="py-2.5 px-3">Vehicle</th>
                        <th className="py-2.5 px-3">Client</th>
                        <th className="py-2.5 px-3">Cost Code / Center</th>
                        <th className="py-2.5 px-3">Route</th>
                        <th className="py-2.5 px-3">Boxes</th>
                        <th className="py-2.5 px-3">Freight</th>
                        <th className="py-2.5 px-3">GPS</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.trips.map((t) => (
                        <tr key={t.id} className="border-b border-slate-100">
                          <td className="py-2.5 px-3 font-bold">{t.lrNo}</td>
                          <td className="py-2.5 px-3">{t.vehicleNo} ({t.vehicleSize})</td>
                          <td className="py-2.5 px-3">{t.clientName}</td>
                          <td className="py-2.5 px-3">{t.costCode || "—"} / {t.costCenter || "—"}</td>
                          <td className="py-2.5 px-3">{t.origin} → {t.destination}</td>
                          <td className="py-2.5 px-3">{t.boxes}</td>
                          <td className="py-2.5 px-3">₹{t.freightAmount}</td>
                          <td className="py-2.5 px-3">{t.gpsStatus}</td>
                          <td className="py-2.5 px-3">{t.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {portalTab === "backup" && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Local Backup & Next Integrations</h2>
              <p className="text-slate-600">
                Registered Org Users: <strong>{orgUsers.length}</strong>. Next phase mein Supabase/PostgreSQL, GPS API, Zoho Mail/WhatsApp MIS, aur WhatsApp AI Agent webhook connect karenge.
              </p>
              <div className="flex flex-wrap gap-3">
                <button onClick={exportJsonBackup} className="rounded-xl bg-blue-700 px-4 py-2.5 font-semibold text-white">
                  Download JSON Backup
                </button>
                <label className="cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-100">
                  Restore JSON Backup
                  <input type="file" accept="application/json" onChange={importJsonBackup} className="hidden" />
                </label>
              </div>
            </section>
          )}
        </main>
      ) : (
        /* Spacious Bright Enterprise Public Website */
        <main id="top">
          {/* Hero Section with Logistics Background Image */}
          <section
            className="relative overflow-hidden border-b border-slate-200 bg-cover bg-center"
            style={{ backgroundImage: `url(${heroBg})` }}
          >
            <div className="bg-slate-900/70 backdrop-blur-[1px]">
              <div className="mx-auto max-w-7xl px-6 py-24 sm:py-28">
                <div className="max-w-3xl space-y-6">
                  <span className="inline-block rounded-full bg-amber-400/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-300 ring-1 ring-amber-400/40">
                    Pan-India Commercial Surface Transport · 500+ Fleet Network
                  </span>
                  <h1 className="text-4xl font-extrabold leading-tight text-white sm:text-6xl">
                    Enterprise Freight & Linehaul Logistics Built for Reliability
                  </h1>
                  <p className="text-lg leading-relaxed text-slate-200">
                    NexaVault Logistics powers dedicated and on-demand FTL transportation (20ft, 22ft & multi-axle fleets) for India’s leading e-commerce, retail, and automotive enterprises.
                  </p>
                  <div className="flex flex-wrap gap-4 pt-2">
                    <a
                      href="#contact"
                      className="rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400"
                    >
                      Quick WhatsApp Enquiry
                    </a>
                    <a
                      href="#track"
                      className="rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-slate-900 shadow-lg hover:bg-slate-100"
                    >
                      Track Consignment (LR)
                    </a>
                  </div>
                </div>

                {/* Key Metrics Bar */}
                <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    ["500+", "Active Fleet Capacity"],
                    ["20ft & 22ft", "Core Container Specs"],
                    ["Pan-India", "Hub-to-Hub Corridors"],
                  ].map(([stat, label]) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md"
                    >
                      <div className="text-2xl font-extrabold text-amber-300 sm:text-3xl">{stat}</div>
                      <div className="mt-1 text-xs font-medium text-slate-200">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* About & Vision */}
          <section id="vision" className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-blue-700">
                Who We Are & Our Vision
              </div>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Disciplined Fleet Execution & Transparent Supply Chain Governance
              </h2>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Our Vision</div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  India’s Most Accountable Logistics Partner
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  To empower enterprises with predictable transit times, zero-excuse vehicle placement, and audit-ready billing across every national logistics corridor.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Core Services</div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  FTL, Dedicated Lanes & Hub Transfers
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Scheduled milk-runs, dark-store replenishment, primary linehaul, and contract fleet deployment with vetted drivers and GPS visibility.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Financial Precision</div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  GST, Cost Code & Cost Center MIS
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Every trip is mapped to client GSTIN, billing address, SAC code, and cost center so monthly reconciliations close smoothly without disputes.
                </p>
              </div>
            </div>
          </section>

          {/* Clients with Logos */}
          <section id="clients" className="border-y border-slate-200 bg-white py-20">
            <div className="mx-auto max-w-7xl px-6">
              <div className="text-center">
                <div className="text-xs font-bold uppercase tracking-widest text-blue-700">
                  Enterprise Trust
                </div>
                <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                  Trusted by Industry Leaders
                </h2>
                <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600">
                  Delivering high-uptime surface transport for leading e-commerce, express logistics, retail, and automotive enterprises.
                </p>
              </div>

              <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">
                {CLIENTS_LIST.map((client) => (
                  <ClientLogoCard key={client.name} client={client} />
                ))}
              </div>
            </div>
          </section>

          {/* Leadership & Operations Team */}
          <section id="team" className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-blue-700">
                Governance & Execution
              </div>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Board of Directors & Leadership Team
              </h2>
            </div>

            {/* Board of Directors */}
            <div className="mt-10">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                Board of Directors
              </h3>
              <div className="grid gap-6 md:grid-cols-3">
                {BOARD_DIRECTORS.map((m) => (
                  <div key={m.name} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                    <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                      Board of Directors
                    </span>
                    <h4 className="mt-3 text-xl font-bold text-slate-900">{m.name}</h4>
                    <div className="mt-1 text-sm font-semibold text-slate-700">{m.role}</div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{m.focus}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Core Leadership */}
            <div className="mt-10">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                Core Leadership
              </h3>
              <div className="grid gap-6 md:grid-cols-2">
                {CORE_LEADERSHIP.map((m) => (
                  <div key={m.name} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                    <span className="inline-block rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                      Core Leadership
                    </span>
                    <h4 className="mt-3 text-xl font-bold text-slate-900">{m.name}</h4>
                    <div className="mt-1 text-sm font-semibold text-slate-700">{m.role}</div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{m.focus}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Operations Desk */}
            <div className="mt-10">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                Operations & Fleet Execution Desk
              </h3>
              <div className="grid gap-6 md:grid-cols-3">
                {OPS_TEAM.map((op) => (
                  <div key={op.name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h4 className="text-lg font-bold text-slate-900">{op.name}</h4>
                    <div className="mt-1 text-xs font-semibold text-blue-700">{op.role}</div>
                    <p className="mt-2.5 text-sm text-slate-600">{op.focus}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
           {/* Public LR Tracker & Direct WhatsApp Query */}
          <section id="track" className="border-t border-slate-200 bg-white py-20">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6">
              {/* Public LR Tracker */}
              {/* Direct WhatsApp Enquiry */}
              <div id="contact" className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-8">
                <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  24×7 Dispatch & Commercial Desk
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Direct WhatsApp Business Query
                </h2>
                <form onSubmit={sendWhatsAppQuery} className="space-y-3.5">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <input required placeholder="Your Company Name" value={waQuery.company} onChange={(e) => setWaQuery({ ...waQuery, company: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm" />
                    <input required placeholder="Phone / WhatsApp No" value={waQuery.phone} onChange={(e) => setWaQuery({ ...waQuery, phone: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm" />
                    <input placeholder="Origin → Destination" value={waQuery.lane} onChange={(e) => setWaQuery({ ...waQuery, lane: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm" />
                    <select value={waQuery.vehicleSize} onChange={(e) => setWaQuery({ ...waQuery, vehicleSize: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm">
                      <option value="20ft">20ft Fleet</option>
                      <option value="22ft">22ft Fleet</option>
                      <option value="32ft">32ft Fleet</option>
                      <option value="Dedicated Contract">Dedicated Contract</option>
                    </select>
                  </div>
                  <textarea placeholder="Load details, boxes, frequency..." value={waQuery.message} onChange={(e) => setWaQuery({ ...waQuery, message: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm" rows={2} />
                  <button className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700">
                    Send Query on WhatsApp
                  </button>
                </form>
              </div>
            </div>
          </section>

          {/* Clean Corporate Footer */}
         <footer className="border-t border-slate-200 bg-white text-sm text-slate-600">
  <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <img src="/logo.png" alt="NexaVault Logistics" className="h-20 w-auto max-w-[240px] object-contain sm:h-20" />
        <span className="text-base font-extrabold text-slate-900">NexaVault Logistics</span>
      </div>
      <p className="text-xs leading-relaxed text-slate-600">
        Enterprise surface transport and supply chain execution across India
      </p>
    </div>

    <div className="space-y-2.5">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-900">Company</div>
      <ul className="space-y-2 text-xs">
        <li><a href="#top" className="hover:text-blue-700">Home</a></li>
        <li><a href="#vision" className="hover:text-blue-700">About &amp; Vision</a></li>
        <li><a href="#clients" className="hover:text-blue-700">Enterprise Clients</a></li>
        <li><a href="#team" className="hover:text-blue-700">Board &amp; Leadership</a></li>
        <li><a href="#contact" className="hover:text-blue-700">Business Enquiry</a></li>
      </ul>
    </div>

    <div className="space-y-2.5">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-900">Capabilities</div>
      <ul className="space-y-2 text-xs">
        <li>Dedicated FTL &amp; Linehaul</li>
        <li>Hub Transfers &amp; Milk-Runs</li>
        <li>Cost-Center MIS &amp; Reconciliation</li>
        <li>GST &amp; SAC Compliant Invoicing</li>
      </ul>
    </div>

    <div className="space-y-2.5">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-900">Contact &amp; Desk</div>
      <div className="space-y-1.5 text-xs">
        <div>business@nexavaultlogistics.com</div>
        <div>+91 92893 02010 ·</div>
        <div> Gurgaon · Haryana Corridors</div>
      </div>
    </div>
  </div>

  <div className="border-t border-slate-200 bg-slate-50">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs text-slate-500">
      <div>© 2026 NexaVault Logistics. All rights reserved.</div>
      <div className="flex flex-wrap items-center justify-center gap-10">
        <a href="#vision" className="hover:text-slate-800">Privacy Notice</a>
        <a href="#vision" className="hover:text-slate-800">Terms of Carriage</a>
        <span>www.nexavaultlogistics.com</span>
      </div>
    </div>
  </div>
</footer>
        </main>
      )}

      {/* Single Combined Staff Portal Modal (Login + Sign Up) */}
      {showAuthModal && !staffUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleAuthSubmit} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                NexaVault Staff Portal
              </h2>
              <button type="button" onClick={() => setShowAuthModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => { setAuthMode("login"); setAuthError(""); }}
                className={`rounded-lg py-2 font-bold ${authMode === "login" ? "bg-blue-700 text-white shadow-xs" : "text-slate-600"}`}
              >
                Staff Login
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode("signup"); setAuthError(""); }}
                className={`rounded-lg py-2 font-bold ${authMode === "signup" ? "bg-blue-700 text-white shadow-xs" : "text-slate-600"}`}
              >
                New Staff Sign Up
              </button>
            </div>

            {authMode === "signup" && (
              <>
                <input required placeholder="Full Name" value={authForm.fullName} onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="Director / Admin">Director / Admin</option>
                  <option value="Business Analyst & Billing">Business Analyst & Billing</option>
                  <option value="Finance & Payroll">Finance & Payroll</option>
                  <option value="MIS Executive">MIS Executive</option>
                  <option value="Operations">Operations</option>
                </select>
              </>
            )}

            <input
              type="email"
              required
              placeholder="name@nexavaultlogistics.com"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Password (min 8 chars)"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
            {authMode === "signup" && (
              <input
                type="password"
                required
                placeholder="Confirm Password"
                value={authForm.confirmPassword}
                onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            )}

            {authError && <p className="text-xs font-medium text-rose-600">{authError}</p>}

            <button className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800">
              {authMode === "signup" ? "Create Org Account & Enter" : "Login to Portal"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}