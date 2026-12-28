import React, { useEffect, useMemo, useState } from "react";
import heroBg from "./assets/hero.png";

const STORAGE_KEY = "nvl_tms_v2";
const AUTH_KEY = "nvl_staff_session_v1";
const USERS_KEY = "nvl_org_users_v1";
const ORG_DOMAIN = "@nexavaultlogistics.com";
const WHATSAPP_NUMBER = "919289302010";

// ============================================================================
// API INTEGRATION SLOTS (Yahan backend/vendor endpoints connect karne hain)
// ============================================================================
const API_SLOTS = {
  // 1. Auth / Staff DB (abhi localStorage hai; production mein Supabase/Node API lagayein)
  authSignupUrl: "/api/auth/signup", // TODO: connect backend API
  authLoginUrl: "/api/auth/login",   // TODO: connect backend API

  // 2. TMS State / MIS Persistence
  tmsSyncUrl: "/api/tms/sync",       // TODO: connect PostgreSQL/Supabase API

  // 3. Multi-Vendor GPS Adapters (har client se alag API nahi; vendor-wise adapter)
  gpsVendors: {
    WHEELSEYE: {
      label: "WheelsEye",
      endpoint: "/api/gps/wheelseye/live", // TODO: add WheelsEye API proxy
    },
    MANI: {
      label: "Mani",
      endpoint: "/api/gps/mani/live",      // TODO: add Mani API proxy
    },
    GEO: {
      label: "Geo",
      endpoint: "/api/gps/geo/live",       // TODO: add Geo API proxy
    },
    OTHER: {
      label: "Other / Aggregator",
      endpoint: "/api/gps/custom/live",    // TODO: add custom GPS API proxy
    },
  },

  // 4. Optional Exact Road Distance API (agar 1.25x Haversine ke bajaye highway KM chahiye)
  routingDistanceUrl: "/api/maps/distance", // TODO: connect OSRM / Google Distance Matrix
};

const EMPTY_STATE = {
  fleets: [],
  clients: [],
  locations: [],
  trips: [],
  lrConfig: {
    prefix: "NVL-LR-",
    lastNumber: 1000,
  },
};

const CLIENTS_LIST = [
  { name: "DHL", logo: "dhl.png" },
  { name: "Shadowfax", logo: "shadowfax.png" },
  { name: "Flipkart", logo: "flipkart.png" },
  { name: "City Mall", logo: "citymall.png" },
  { name: "Motherson Sumi", logo: "motherson.png" },
  { name: "Delhivery", logo: "delhivery.png" },
  { name: "TVS Supply Chain", logo: "tvs.png" },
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
          <div className="text-base font-extrabold text-slate-800">{client.name}</div>
        )}
      </div>
      <div className="mt-2 text-sm font-bold text-slate-800">{client.name}</div>
    </div>
  );
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("nvl_tms_v1");
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      fleets: Array.isArray(parsed.fleets) ? parsed.fleets : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      locations: Array.isArray(parsed.locations) ? parsed.locations : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : [],
      lrConfig: parsed.lrConfig || { prefix: "NVL-LR-", lastNumber: 1000 },
    };
  } catch {
    return EMPTY_STATE;
  }
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

async function hashPassword(password) {
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return btoa(unescape(encodeURIComponent(password)));
}

function generateUniqueTripId(existingTrips) {
  const existing = new Set(existingTrips.map((t) => t.tripId));
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  let id = "";
  do {
    id = `TRP-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (existing.has(id));
  return id;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
  const [formNotice, setFormNotice] = useState("");

  const [waQuery, setWaQuery] = useState({
    company: "",
    phone: "",
    lane: "",
    vehicleSize: "22ft",
    message: "",
  });

  const [editingFleetId, setEditingFleetId] = useState(null);
  const [editingClientId, setEditingClientId] = useState(null);
  const [editingLocationId, setEditingLocationId] = useState(null);

  const [fleetForm, setFleetForm] = useState({
    vehicleNo: "",
    vehicleSize: "22ft",
    vendorName: "",
    driverName: "",
    driverPhone: "",
    gpsEnabled: false,
    gpsProvider: "WHEELSEYE",
    gpsDeviceId: "",
    assignedClientId: "",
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

  // Sirf Hub Name + Coordinates (client se)
  const [locationForm, setLocationForm] = useState({
    hubName: "",
    lat: "",
    lng: "",
    radiusMeters: "400",
  });

  const [tripForm, setTripForm] = useState({
    tripDate: new Date().toISOString().slice(0, 10),
    fleetId: "",
    clientId: "",
    originId: "",
    destinationId: "",
    shiftHours: "12",
    tripType: "Regular",
    generateLr: false,
    gpsKm: "",
    boxes: "",
    freightAmount: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
  if (!staffUser) return;
  hydrateSharedOrg().catch(() => {});
}, [staffUser?.email]);

useEffect(() => {
  if (!staffUser) return;
  const timer = setTimeout(() => {
    fetch("/api/tms/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    }).catch(() => {});
  }, 500);
  return () => clearTimeout(timer);
}, [data, staffUser]);

  // Keep orgUsers synced in localStorage whenever updated
  useEffect(() => {
    saveUsers(orgUsers);
  }, [orgUsers]);

  const activeTrips = useMemo(
    () => data.trips.filter((t) => t.status !== "Completed"),
    [data.trips]
  );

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

  const previewNextLr = `${data.lrConfig.prefix}${data.lrConfig.lastNumber + 1}`;

  // Auto Coordination KM from coordinates
  const autoCoordKm = useMemo(() => {
    if (!selectedOrigin || !selectedDest) return 0;
    const lat1 = Number(selectedOrigin.lat);
    const lng1 = Number(selectedOrigin.lng);
    const lat2 = Number(selectedDest.lat);
    const lng2 = Number(selectedDest.lng);
    if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return 0;
    return Number((haversineKm(lat1, lng1, lat2, lng2) * 1.25).toFixed(1));
  }, [selectedOrigin, selectedDest]);

  const isGpsActiveForTrip = Boolean(selectedFleet?.gpsEnabled && selectedFleet?.gpsDeviceId);
  const effectiveKm = useMemo(() => {
    const gKm = Number(tripForm.gpsKm || 0);
    if (isGpsActiveForTrip && gKm > 0) return gKm;
    return autoCoordKm;
  }, [isGpsActiveForTrip, tripForm.gpsKm, autoCoordKm]);

  const clientFleetSummary = useMemo(() => {
    return data.clients.map((client) => {
      const clientFleets = data.fleets.filter((f) => f.assignedClientId === client.id);
      const clientActiveTrips = activeTrips.filter((t) => t.clientId === client.id);

      let placed = 0;
      let reached = 0;
      let initiated = 0;
      let inTransit = 0;
      const busyFleetIds = new Set();

      clientActiveTrips.forEach((t) => {
        busyFleetIds.add(t.fleetId);
        if (t.status === "Placed") placed++;
        else if (t.status === "Reached") reached++;
        else if (t.status === "In Transit") inTransit++;
        else initiated++;
      });

      const empty = clientFleets.filter((f) => !busyFleetIds.has(f.id)).length;

      return {
        clientId: client.id,
        clientName: client.name,
        totalAssigned: clientFleets.length,
        placed,
        reached,
        empty,
        initiated,
        inTransit,
      };
    });
  }, [data.clients, data.fleets, activeTrips]);

  async function hydrateSharedOrg() {
  const [stateRes, usersRes] = await Promise.all([
    fetch("/api/tms/sync"),
    fetch("/api/users"),
  ]);
  if (stateRes.ok) {
    const s = await stateRes.json();
    if (s?.data) setData(s.data);
  }
  if (usersRes.ok) {
    const u = await usersRes.json();
    setOrgUsers(u.users || []);
  }
}

async function deleteRegisteredUser(targetUserId, mode = "hard") {
  const res = await fetch("/api/users", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      targetUserId,
      actorEmail: staffUser?.email,
      mode,
    }),
  });
  const json = await res.json();
  if (!res.ok) return alert(json.error || "Action failed");
  setOrgUsers((prev) =>
    mode === "soft"
      ? prev.map((u) => (u.id === targetUserId ? { ...u, is_active: false } : u))
      : prev.filter((u) => u.id !== targetUserId)
  );
}


    async function hydrateSharedOrg() {
    const [stateRes, usersRes] = await Promise.all([
      fetch("/api/tms/sync"),
      fetch("/api/users"),
    ]);
    if (stateRes.ok) {
      const s = await stateRes.json();
      if (s?.data) setData(s.data);
    }
    if (usersRes.ok) {
      const u = await usersRes.json();
      setOrgUsers(u.users || []);
    }
  }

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
    if (authMode === "signup") {
      if (!authForm.fullName.trim()) {
        setAuthError("Full name enter karein.");
        return;
      }
      if (password !== authForm.confirmPassword) {
        setAuthError("Password aur Confirm Password match nahi kar rahe.");
        return;
      }
    }

    try {
      const endpoint = authMode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: authForm.fullName,
          email,
          password,
          role: authForm.role,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Authentication failed.");
        return;
      }

      const session = {
        id: json.user.id,
        fullName: json.user.fullName,
        email: json.user.email,
        role: json.user.role,
        loggedInAt: new Date().toISOString(),
      };

      setStaffUser(session);
      localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      setShowAuthModal(false);
      setPortalTab("fleet");
      await hydrateSharedOrg();
    } catch (err) {
      setAuthError("Server se connect nahi ho paya. Dobara try karein.");
    }

      const matched = latestUsers.find(
        (u) => u.email.trim().toLowerCase() === email && u.passwordHash === passwordHash
      );
      if (!matched) {
        setAuthError("Is browser mein yeh email/password nahi mila. Sign Up check karein ya spelling verify karein.");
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
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  // --- FLEET CRUD ---
  function saveFleet(e) {
    e.preventDefault();
    setFormNotice("");
    const vehicleNo = fleetForm.vehicleNo.trim().toUpperCase();
    const driverPhone = fleetForm.driverPhone.trim();
    const driverName = fleetForm.driverName.trim();
    if (!vehicleNo) return;

    if (data.fleets.some((f) => f.vehicleNo === vehicleNo && f.id !== editingFleetId)) {
      setFormNotice(`Vehicle ${vehicleNo} pehle se saved hai.`);
      return;
    }

    if (driverPhone || driverName) {
      const driverBusy = data.fleets.some((f) => {
        if (f.id === editingFleetId) return false;
        if (driverPhone && f.driverPhone?.trim() === driverPhone) return true;
        if (!driverPhone && driverName && f.driverName?.trim().toLowerCase() === driverName.toLowerCase()) return true;
        return false;
      });
      if (driverBusy) {
        setFormNotice("Ek driver ko 2 vehicles assign nahi kiye ja sakte.");
        return;
      }
    }

    const payload = {
      ...fleetForm,
      vehicleNo,
      gpsDeviceId: fleetForm.gpsEnabled ? fleetForm.gpsDeviceId.trim() : "",
    };

    if (editingFleetId) {
      setData((prev) => ({
        ...prev,
        fleets: prev.fleets.map((f) => (f.id === editingFleetId ? { ...f, ...payload } : f)),
      }));
      setEditingFleetId(null);
    } else {
      setData((prev) => ({
        ...prev,
        fleets: [{ id: crypto.randomUUID(), ...payload }, ...prev.fleets],
      }));
    }

    setFleetForm({
      vehicleNo: "",
      vehicleSize: "22ft",
      vendorName: "",
      driverName: "",
      driverPhone: "",
      gpsEnabled: false,
      gpsProvider: "WHEELSEYE",
      gpsDeviceId: "",
      assignedClientId: "",
    });
  }

  function editFleet(f) {
    setEditingFleetId(f.id);
    setFormNotice("");
    setFleetForm({
      vehicleNo: f.vehicleNo,
      vehicleSize: f.vehicleSize,
      vendorName: f.vendorName || "",
      driverName: f.driverName || "",
      driverPhone: f.driverPhone || "",
      gpsEnabled: Boolean(f.gpsEnabled),
      gpsProvider: f.gpsProvider || "WHEELSEYE",
      gpsDeviceId: f.gpsDeviceId || "",
      assignedClientId: f.assignedClientId || "",
    });
  }

  function deleteFleet(id) {
    if (activeTrips.some((t) => t.fleetId === id)) {
      alert("Is vehicle ki active trip chal rahi hai; delete nahi ho sakta.");
      return;
    }
    setData((prev) => ({ ...prev, fleets: prev.fleets.filter((f) => f.id !== id) }));
    if (editingFleetId === id) setEditingFleetId(null);
  }

  // --- CLIENT CRUD ---
  function saveClient(e) {
    e.preventDefault();
    if (!clientForm.name.trim()) return;
    const payload = { ...clientForm, gstin: clientForm.gstin.trim().toUpperCase() };

    if (editingClientId) {
      setData((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === editingClientId ? { ...c, ...payload } : c)),
      }));
      setEditingClientId(null);
    } else {
      setData((prev) => ({
        ...prev,
        clients: [{ id: crypto.randomUUID(), ...payload }, ...prev.clients],
      }));
    }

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

  function editClient(c) {
    setEditingClientId(c.id);
    setClientForm({
      name: c.name,
      legalName: c.legalName || "",
      gstin: c.gstin || "",
      billingAddress: c.billingAddress || "",
      stateCode: c.stateCode || "",
      costCode: c.costCode || "",
      costCenter: c.costCenter || "",
      sacCode: c.sacCode || "9965",
      rcmApplicable: c.rcmApplicable || "Yes",
    });
  }

  function deleteClient(id) {
    if (activeTrips.some((t) => t.clientId === id)) {
      alert("Is client ki active trip chal rahi hai; delete nahi ho sakta.");
      return;
    }
    setData((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }));
    if (editingClientId === id) setEditingClientId(null);
  }

  // --- LOCATION CRUD (Hub Name + Coordinates only) ---
  function saveLocation(e) {
    e.preventDefault();
    setFormNotice("");
    const hubName = locationForm.hubName.trim();
    const lat = Number(locationForm.lat);
    const lng = Number(locationForm.lng);

    if (!hubName || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      setFormNotice("Hub Name aur valid Latitude/Longitude coordinates zaroori hain.");
      return;
    }

    const payload = {
      hubName,
      lat,
      lng,
      radiusMeters: Number(locationForm.radiusMeters || 400),
    };

    if (editingLocationId) {
      setData((prev) => ({
        ...prev,
        locations: prev.locations.map((l) => (l.id === editingLocationId ? { ...l, ...payload } : l)),
      }));
      setEditingLocationId(null);
    } else {
      setData((prev) => ({
        ...prev,
        locations: [{ id: crypto.randomUUID(), ...payload }, ...prev.locations],
      }));
    }

    setLocationForm({ hubName: "", lat: "", lng: "", radiusMeters: "400" });
  }

  function editLocation(l) {
    setEditingLocationId(l.id);
    setLocationForm({
      hubName: l.hubName,
      lat: String(l.lat ?? ""),
      lng: String(l.lng ?? ""),
      radiusMeters: String(l.radiusMeters ?? 400),
    });
  }

  function deleteLocation(id) {
    if (activeTrips.some((t) => t.originId === id || t.destinationId === id)) {
      alert("Yeh location kisi active trip mein use ho rahi hai; delete nahi ho sakti.");
      return;
    }
    setData((prev) => ({ ...prev, locations: prev.locations.filter((l) => l.id !== id) }));
    if (editingLocationId === id) setEditingLocationId(null);
  }

  // --- TRIP CREATION ---
  function addTrip(e) {
    e.preventDefault();
    setFormNotice("");
    if (!selectedFleet || !selectedClient) return;

    if (activeTrips.some((t) => t.fleetId === selectedFleet.id)) {
      setFormNotice(`Vehicle ${selectedFleet.vehicleNo} ki ek trip already active hai.`);
      return;
    }

    if (selectedFleet.driverName) {
      const driverBusy = activeTrips.some(
        (t) =>
          t.driverName &&
          t.driverName.trim().toLowerCase() === selectedFleet.driverName.trim().toLowerCase()
      );
      if (driverBusy) {
        setFormNotice(`Driver ${selectedFleet.driverName} already kisi aur active trip par hai.`);
        return;
      }
    }

    const tripId = generateUniqueTripId(data.trips);

    let assignedLrNo = "";
    let nextLastNumber = data.lrConfig.lastNumber;
    if (tripForm.generateLr) {
      nextLastNumber = data.lrConfig.lastNumber + 1;
      assignedLrNo = `${data.lrConfig.prefix}${nextLastNumber}`;
    }

    const gpsKm = Number(tripForm.gpsKm || 0);
    const finalKm = isGpsActiveForTrip && gpsKm > 0 ? gpsKm : autoCoordKm;

    const record = {
      id: crypto.randomUUID(),
      tripId,
      lrNo: assignedLrNo,
      tripDate: tripForm.tripDate,
      fleetId: selectedFleet.id,
      vehicleNo: selectedFleet.vehicleNo,
      vehicleSize: selectedFleet.vehicleSize,
      driverName: selectedFleet.driverName,
      gpsEnabled: Boolean(selectedFleet.gpsEnabled),
      gpsProvider: selectedFleet.gpsProvider || "",
      gpsDeviceId: selectedFleet.gpsDeviceId || "",
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      gstin: selectedClient.gstin,
      costCode: selectedClient.costCode,
      costCenter: selectedClient.costCenter,
      sacCode: selectedClient.sacCode,
      rcmApplicable: selectedClient.rcmApplicable,
      originId: selectedOrigin?.id || "",
      origin: selectedOrigin ? selectedOrigin.hubName : "",
      destinationId: selectedDest?.id || "",
      destination: selectedDest ? selectedDest.hubName : "",
      shiftHours: tripForm.shiftHours,
      tripType: tripForm.tripType,
      coordKm: autoCoordKm,
      gpsKm,
      finalKm,
      kmSource: isGpsActiveForTrip && gpsKm > 0 ? "GPS" : "COORD_AUTO",
      boxes: Number(tripForm.boxes || 0),
      freightAmount: Number(tripForm.freightAmount || 0),
      status: "Trip Initiated",
      timestamps: { initiatedAt: new Date().toISOString() },
    };

    setData((prev) => ({
      ...prev,
      trips: [record, ...prev.trips],
      lrConfig: { ...prev.lrConfig, lastNumber: nextLastNumber },
    }));

    setTripForm((prev) => ({
      ...prev,
      fleetId: "",
      generateLr: false,
      gpsKm: "",
      boxes: "",
      freightAmount: "",
    }));
    setPortalTab("mis");
  }

  function generateLrForExistingTrip(tripRowId) {
    setData((prev) => {
      const target = prev.trips.find((t) => t.id === tripRowId);
      if (!target || target.lrNo) return prev;
      const nextNum = prev.lrConfig.lastNumber + 1;
      const newLr = `${prev.lrConfig.prefix}${nextNum}`;
      return {
        ...prev,
        lrConfig: { ...prev.lrConfig, lastNumber: nextNum },
        trips: prev.trips.map((t) => (t.id === tripRowId ? { ...t, lrNo: newLr } : t)),
      };
    });
  }

  function updateTripStatus(tripRowId, nextStatus) {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => {
        if (t.id !== tripRowId) return t;
        const ts = { ...t.timestamps };
        if (nextStatus === "Placed") ts.placedAt = now;
        if (nextStatus === "In Transit") ts.inTransitAt = now;
        if (nextStatus === "Reached") ts.reachedAt = now;
        if (nextStatus === "Completed") ts.completedAt = now;
        return { ...t, status: nextStatus, timestamps: ts };
      }),
    }));
  }

  function exportMisCsv() {
    const headers = [
      "Trip ID", "LR No", "Date", "Vehicle No", "Size", "GPS Provider", "Device ID",
      "Shift", "Type", "Client", "Origin", "Destination", "Coord KM", "GPS KM",
      "Final KM", "KM Source", "Boxes", "Freight", "Status",
    ];
    const rows = data.trips.map((t) => [
      t.tripId, t.lrNo || "NO-LR", t.tripDate, t.vehicleNo, t.vehicleSize,
      t.gpsProvider || "-", t.gpsDeviceId || "-", `${t.shiftHours}h`, t.tripType,
      t.clientName, t.origin, t.destination, t.coordKm, t.gpsKm, t.finalKm,
      t.kmSource, t.boxes, t.freightAmount, t.status,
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
    const blob = new Blob([JSON.stringify({ data, orgUsers }, null, 2)], { type: "application/json" });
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
        const src = parsed.data || parsed;
        setData({
          fleets: Array.isArray(src.fleets) ? src.fleets : [],
          clients: Array.isArray(src.clients) ? src.clients : [],
          locations: Array.isArray(src.locations) ? src.locations : [],
          trips: Array.isArray(src.trips) ? src.trips : [],
          lrConfig: src.lrConfig || { prefix: "NVL-LR-", lastNumber: 1000 },
        });
        if (Array.isArray(parsed.orgUsers)) {
          setOrgUsers(parsed.orgUsers);
          saveUsers(parsed.orgUsers);
        }
      } catch {
        alert("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <a href="#top" className="flex items-center gap-3">
            <img src="/logo.png" alt="NexaVault Logistics" className="h-16 w-auto max-w-[180px] shrink-0 object-contain" />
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
                onClick={() => { setAuthMode("login"); setAuthError(""); setShowAuthModal(true); }}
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
              <button onClick={handleLogout} className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {staffUser ? (
        <main className="mx-auto max-w-7xl px-6 py-8">
          <div className="mb-6 flex flex-wrap gap-2.5">
            {[
              ["fleet", `Fleet Master (${data.fleets.length})`],
              ["client", `Client Master (${data.clients.length})`],
              ["location", `Location Master (${data.locations.length})`],
              ["trip", "New Trip"],
              ["mis", `MIS Ledger (${data.trips.length})`],
              ["backup", "DB / LR & API Slots"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => { setPortalTab(key); setFormNotice(""); }}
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

          {formNotice && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {formNotice}
            </div>
          )}

          {/* FLEET MASTER */}
          {portalTab === "fleet" && (
            <section className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={saveFleet} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingFleetId ? "Edit Vehicle" : "Add Vehicle to Fleet Master"}
                </h2>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <input required placeholder="Vehicle No (e.g. HR55AB1234)" value={fleetForm.vehicleNo} onChange={(e) => setFleetForm({ ...fleetForm, vehicleNo: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <select value={fleetForm.vehicleSize} onChange={(e) => setFleetForm({ ...fleetForm, vehicleSize: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <option value="20ft">20ft</option>
                    <option value="22ft">22ft</option>
                    <option value="32ft">32ft</option>
                    <option value="EV / Van">EV / Van</option>
                  </select>
                  <input placeholder="Vendor / Owner Name" value={fleetForm.vendorName} onChange={(e) => setFleetForm({ ...fleetForm, vendorName: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Driver Name (Unique)" value={fleetForm.driverName} onChange={(e) => setFleetForm({ ...fleetForm, driverName: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <input placeholder="Driver Mobile" value={fleetForm.driverPhone} onChange={(e) => setFleetForm({ ...fleetForm, driverPhone: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                  <select value={fleetForm.assignedClientId} onChange={(e) => setFleetForm({ ...fleetForm, assignedClientId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                    <option value="">Assigned Client (Optional)</option>
                    {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>

                  <label className="sm:col-span-2 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={fleetForm.gpsEnabled}
                      onChange={(e) => setFleetForm({ ...fleetForm, gpsEnabled: e.target.checked })}
                      className="h-4 w-4 accent-blue-700"
                    />
                    <span>GPS Tracking Enabled (Vendor Device ID)</span>
                  </label>

                  <select
                    disabled={!fleetForm.gpsEnabled}
                    value={fleetForm.gpsProvider}
                    onChange={(e) => setFleetForm({ ...fleetForm, gpsProvider: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm disabled:opacity-50"
                  >
                    {Object.entries(API_SLOTS.gpsVendors).map(([key, v]) => (
                      <option key={key} value={key}>{v.label}</option>
                    ))}
                  </select>
                  <input
                    disabled={!fleetForm.gpsEnabled}
                    placeholder="GPS Device ID / IMEI"
                    value={fleetForm.gpsDeviceId}
                    onChange={(e) => setFleetForm({ ...fleetForm, gpsDeviceId: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm disabled:opacity-50"
                  />
                </div>
                <div className="flex gap-2">
                  <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    {editingFleetId ? "Update Fleet" : "Save Fleet"}
                  </button>
                  {editingFleetId && (
                    <button type="button" onClick={() => setEditingFleetId(null)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600">
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-slate-900">Saved Fleets</h3>
                {data.fleets.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi vehicle save nahi hai.</p>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {data.fleets.map((f) => {
                      const activeTrip = activeTrips.find((t) => t.fleetId === f.id);
                      return (
                        <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <div>
                            <div><strong>{f.vehicleNo}</strong> · {f.vehicleSize} · {f.driverName || "No Driver"}</div>
                            <div className="text-xs text-slate-500">
                              Status: <span className="font-semibold text-blue-700">{activeTrip ? activeTrip.status : "Empty"}</span> · GPS:{" "}
                              {f.gpsEnabled ? `${f.gpsProvider} (${f.gpsDeviceId || "No ID"})` : "Off (Coord KM)"}
                            </div>
                          </div>
                          <div className="flex gap-2 text-xs">
                            <button onClick={() => editFleet(f)} className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">Edit</button>
                            <button onClick={() => deleteFleet(f.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">Delete</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* CLIENT MASTER */}
          {portalTab === "client" && (
            <section className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={saveClient} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingClientId ? "Edit Client" : "Add Client Master (GST & Cost Center)"}
                </h2>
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
                <div className="flex gap-2">
                  <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    {editingClientId ? "Update Client" : "Save Client"}
                  </button>
                  {editingClientId && (
                    <button type="button" onClick={() => setEditingClientId(null)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-slate-900">Saved Clients</h3>
                {data.clients.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi client save nahi hai.</p>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {data.clients.map((c) => (
                      <div key={c.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <div>
                          <div className="font-bold text-slate-900">{c.name} <span className="text-xs text-blue-700">({c.gstin || "No GSTIN"})</span></div>
                          <div className="text-xs text-slate-600">Cost Code: {c.costCode || "—"} · Cost Center: {c.costCenter || "—"} · SAC {c.sacCode}</div>
                        </div>
                        <div className="flex gap-2 text-xs">
                          <button onClick={() => editClient(c)} className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">Edit</button>
                          <button onClick={() => deleteClient(c.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* LOCATION MASTER (Sirf Hub Name + Client Coordinates) */}
          {portalTab === "location" && (
            <section className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={saveLocation} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  {editingLocationId ? "Edit Hub Location" : "Add Location (Hub Name + Coordinates)"}
                </h2>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Hub Name (e.g. Bilaspur Hub)"
                    value={locationForm.hubName}
                    onChange={(e) => setLocationForm({ ...locationForm, hubName: e.target.value })}
                    className="sm:col-span-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    type="number"
                    step="any"
                    placeholder="Latitude (e.g. 28.2541)"
                    value={locationForm.lat}
                    onChange={(e) => setLocationForm({ ...locationForm, lat: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    type="number"
                    step="any"
                    placeholder="Longitude (e.g. 76.8912)"
                    value={locationForm.lng}
                    onChange={(e) => setLocationForm({ ...locationForm, lng: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Geofence Radius (meters, default 400)"
                    value={locationForm.radiusMeters}
                    onChange={(e) => setLocationForm({ ...locationForm, radiusMeters: e.target.value })}
                    className="sm:col-span-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    {editingLocationId ? "Update Location" : "Save Location"}
                  </button>
                  {editingLocationId && (
                    <button type="button" onClick={() => setEditingLocationId(null)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-3 text-lg font-bold text-slate-900">Saved Locations</h3>
                {data.locations.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi location save nahi hai.</p>
                ) : (
                  <div className="space-y-2.5 text-sm">
                    {data.locations.map((l) => (
                      <div key={l.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <div>
                          <strong>{l.hubName}</strong>
                          <div className="text-xs text-slate-500">
                            Coords: {l.lat}, {l.lng} · Geofence: {l.radiusMeters || 400}m
                          </div>
                        </div>
                        <div className="flex gap-2 text-xs">
                          <button onClick={() => editLocation(l)} className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">Edit</button>
                          <button onClick={() => deleteLocation(l.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* NEW TRIP */}
          {portalTab === "trip" && (
            <form onSubmit={addTrip} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">Create New Trip</h2>
                <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  Next Auto LR (if enabled): <strong>{previewNextLr}</strong>
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-3">
                <input type="date" value={tripForm.tripDate} onChange={(e) => setTripForm({ ...tripForm, tripDate: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />

                <select required value={tripForm.fleetId} onChange={(e) => setTripForm({ ...tripForm, fleetId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Available Vehicle</option>
                  {data.fleets.map((f) => {
                    const isBusy = activeTrips.some((t) => t.fleetId === f.id);
                    return (
                      <option key={f.id} value={f.id} disabled={isBusy}>
                        {f.vehicleNo} ({f.vehicleSize}) {isBusy ? "— [Active]" : ""}
                      </option>
                    );
                  })}
                </select>

                <select required value={tripForm.clientId} onChange={(e) => setTripForm({ ...tripForm, clientId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Client</option>
                  {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.costCenter || "No CC"}</option>)}
                </select>

                <select value={tripForm.originId} onChange={(e) => setTripForm({ ...tripForm, originId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Origin Hub</option>
                  {data.locations.map((l) => <option key={l.id} value={l.id}>{l.hubName}</option>)}
                </select>

                <select value={tripForm.destinationId} onChange={(e) => setTripForm({ ...tripForm, destinationId: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="">Select Destination Hub</option>
                  {data.locations.map((l) => <option key={l.id} value={l.id}>{l.hubName}</option>)}
                </select>

                <select value={tripForm.shiftHours} onChange={(e) => setTripForm({ ...tripForm, shiftHours: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="12">Shift: 12 Hours</option>
                  <option value="24">Shift: 24 Hours</option>
                </select>

                <select value={tripForm.tripType} onChange={(e) => setTripForm({ ...tripForm, tripType: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="Regular">Trip Type: Regular</option>
                  <option value="Adhoc">Trip Type: Adhoc</option>
                  <option value="Replacement">Trip Type: Replacement</option>
                </select>

                <input
                  type="number"
                  step="0.1"
                  disabled={!isGpsActiveForTrip}
                  placeholder={isGpsActiveForTrip ? "GPS KM (Priority)" : "GPS Disabled (Using Coord KM)"}
                  value={tripForm.gpsKm}
                  onChange={(e) => setTripForm({ ...tripForm, gpsKm: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm disabled:opacity-50"
                />

                <input type="number" placeholder="Boxes" value={tripForm.boxes} onChange={(e) => setTripForm({ ...tripForm, boxes: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <input type="number" placeholder="Freight Amount (INR)" value={tripForm.freightAmount} onChange={(e) => setTripForm({ ...tripForm, freightAmount: e.target.value })} className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />

                <label className="sm:col-span-2 flex cursor-pointer items-center gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                  <input
                    type="checkbox"
                    checked={tripForm.generateLr}
                    onChange={(e) => setTripForm({ ...tripForm, generateLr: e.target.checked })}
                    className="h-4 w-4 accent-blue-700"
                  />
                  <span>Create LR for this trip ({previewNextLr})</span>
                </label>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
                Auto Coord KM: <strong>{autoCoordKm} km</strong> · GPS: <strong>{isGpsActiveForTrip ? `${selectedFleet.gpsProvider} (${selectedFleet.gpsDeviceId})` : "Disabled"}</strong> · Final KM: <strong>{effectiveKm} km</strong> ({isGpsActiveForTrip && Number(tripForm.gpsKm) > 0 ? "GPS" : "Coord Auto"})
              </div>

              <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                Initiate Trip & Save to MIS
              </button>
            </form>
          )}

          {/* MIS LEDGER */}
          {portalTab === "mis" && (
            <div className="space-y-6">
              {clientFleetSummary.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="mb-4 text-lg font-bold text-slate-900">Client-Wise Fleet Status Summary</h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {clientFleetSummary.map((s) => (
                      <div key={s.clientId} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{s.clientName}</span>
                          <span className="text-xs font-semibold text-slate-500">Assigned: {s.totalAssigned}</span>
                        </div>
                        <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                          <div className="rounded-lg bg-amber-100 p-2"><div className="text-base font-extrabold text-amber-900">{s.initiated}</div><div className="text-[11px] font-semibold text-amber-800">Initiated</div></div>
                          <div className="rounded-lg bg-blue-100 p-2"><div className="text-base font-extrabold text-blue-900">{s.placed}</div><div className="text-[11px] font-semibold text-blue-800">Placed</div></div>
                          <div className="rounded-lg bg-emerald-100 p-2"><div className="text-base font-extrabold text-emerald-900">{s.reached}</div><div className="text-[11px] font-semibold text-emerald-800">Reached</div></div>
                          <div className="rounded-lg bg-slate-200 p-2"><div className="text-base font-extrabold text-slate-900">{s.empty}</div><div className="text-[11px] font-semibold text-slate-700">Empty</div></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">MIS Ledger</h2>
                    <p className="text-xs text-slate-500">Next Auto LR: <strong>{previewNextLr}</strong></p>
                  </div>
                  <button onClick={exportMisCsv} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                    Export MIS CSV
                  </button>
                </div>

                {data.trips.length === 0 ? (
                  <p className="text-sm text-slate-500">Abhi koi trip entry nahi hai.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-2.5 px-3">Trip ID</th>
                          <th className="py-2.5 px-3">LR No</th>
                          <th className="py-2.5 px-3">Vehicle</th>
                          <th className="py-2.5 px-3">Client</th>
                          <th className="py-2.5 px-3">Shift / Type</th>
                          <th className="py-2.5 px-3">Route</th>
                          <th className="py-2.5 px-3">Final KM</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Update</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.trips.map((t) => (
                          <tr key={t.id} className="border-b border-slate-100">
                            <td className="py-2.5 px-3 font-mono font-semibold">{t.tripId}</td>
                            <td className="py-2.5 px-3">
                              {t.lrNo ? (
                                <span className="rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-800">{t.lrNo}</span>
                              ) : (
                                <button onClick={() => generateLrForExistingTrip(t.id)} className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 hover:bg-amber-100">
                                  + Create LR
                                </button>
                              )}
                            </td>
                            <td className="py-2.5 px-3">{t.vehicleNo} ({t.vehicleSize})</td>
                            <td className="py-2.5 px-3">{t.clientName}</td>
                            <td className="py-2.5 px-3">{t.shiftHours}h · {t.tripType}</td>
                            <td className="py-2.5 px-3">{t.origin || "—"} → {t.destination || "—"}</td>
                            <td className="py-2.5 px-3 font-semibold">{t.finalKm} km <span className="text-[10px] text-slate-400">({t.kmSource})</span></td>
                            <td className="py-2.5 px-3"><span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold">{t.status}</span></td>
                            <td className="py-2.5 px-3">
                              <select value={t.status} onChange={(e) => updateTripStatus(t.id, e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1 text-xs">
                                <option value="Trip Initiated">Trip Initiated</option>
                                <option value="Placed">Placed</option>
                                <option value="In Transit">In Transit</option>
                                <option value="Reached">Reached</option>
                                <option value="Completed">Completed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* BACKUP / LR / API SLOTS */}
          {portalTab === "backup" && (
            <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900">LR Series Configuration</h2>
                <div className="mt-3 grid max-w-md gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">LR Prefix</label>
                    <input value={data.lrConfig.prefix} onChange={(e) => setData((prev) => ({ ...prev, lrConfig: { ...prev.lrConfig, prefix: e.target.value } }))} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Last Issued Number</label>
                    <input type="number" value={data.lrConfig.lastNumber} onChange={(e) => setData((prev) => ({ ...prev, lrConfig: { ...prev.lrConfig, lastNumber: Number(e.target.value || 0) } }))} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="font-bold text-slate-900">Configured API Slots (in `API_SLOTS` constant):</div>
                <pre className="mt-2 overflow-x-auto text-slate-700">{JSON.stringify(API_SLOTS, null, 2)}</pre>
              </div>

              <div className="flex flex-wrap gap-3">
                <button onClick={exportJsonBackup} className="rounded-xl bg-blue-700 px-4 py-2.5 font-semibold text-white">Download JSON Backup</button>
                <label className="cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-100">
                  Restore JSON Backup
                         <div className="border-t border-slate-200 pt-5">
                          <h3 className="text-base font-bold text-slate-900">Registered Staff Users</h3>
                           <div className="mt-3 space-y-2 text-xs">
                          {orgUsers.map((u) => (
                               <div
                                key={u.id}
                                 className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5"
                                  >
                                  <div>
                         <strong>{u.full_name || u.fullName}</strong> · {u.email} ·{" "}
                          <span className="font-semibold text-blue-700">{u.role}</span> ·{" "}
                          <span className={u.is_active === false ? "text-rose-600" : "text-emerald-700"}>
                         {u.is_active === false ? "Disabled" : "Active"}
                        </span>
                         </div>
                       {String(staffUser?.role || "").includes("Admin") && u.email !== staffUser?.email && (
          <div className="flex gap-2">
                         <button
              type="button"
              onClick={() => deleteRegisteredUser(u.id, "soft")}
              className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800"
            >
              Disable
            </button>
            <button
              type="button"
              onClick={() => deleteRegisteredUser(u.id, "hard")}
              className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    ))}
  </div>
</div>

                  <input type="file" accept="application/json" onChange={importJsonBackup} className="hidden" />
                </label>
              </div>
            </section>
          )}
        </main>
      ) : (
        /* Public Website */
        <main id="top">
          <section className="relative overflow-hidden border-b border-slate-200 bg-cover bg-center" style={{ backgroundImage: `url(${heroBg})` }}>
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
                    <a href="#contact" className="rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400">
                      Quick WhatsApp Enquiry
                    </a>
                  </div>
                </div>

                <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {[
                    ["500+", "Active Fleet Capacity"],
                    ["20ft & 22ft", "Core Container Specs"],
                    ["Pan-India", "Hub-to-Hub Corridors"],
                  ].map(([stat, label]) => (
                    <div key={label} className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
                      <div className="text-2xl font-extrabold text-amber-300 sm:text-3xl">{stat}</div>
                      <div className="mt-1 text-xs font-medium text-slate-200">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section id="vision" className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Who We Are & Our Vision</div>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Disciplined Fleet Execution & Transparent Supply Chain Governance
              </h2>
            </div>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Our Vision</div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">India’s Most Accountable Logistics Partner</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  To empower enterprises with predictable transit times, zero-excuse vehicle placement, and audit-ready billing across every national logistics corridor.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Core Services</div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">FTL, Dedicated Lanes & Hub Transfers</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Scheduled milk-runs, dark-store replenishment, primary linehaul, and contract fleet deployment with vetted drivers and GPS visibility.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">Financial Precision</div>
                <h3 className="mt-2 text-xl font-bold text-slate-900">GST, Cost Code & Cost Center MIS</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Every trip is mapped to client GSTIN, billing address, SAC code, and cost center so monthly reconciliations close smoothly without disputes.
                </p>
              </div>
            </div>
          </section>

          <section id="clients" className="border-y border-slate-200 bg-white py-20">
            <div className="mx-auto max-w-7xl px-6">
              <div className="text-center">
                <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Enterprise Trust</div>
                <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">Trusted by Industry Leaders</h2>
              </div>
              <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">
                {CLIENTS_LIST.map((client) => <ClientLogoCard key={client.name} client={client} />)}
              </div>
            </div>
          </section>

          <section id="team" className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-blue-700">Governance & Execution</div>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">Board of Directors & Leadership Team</h2>
            </div>

            <div className="mt-10">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">Board of Directors</h3>
              <div className="grid gap-6 md:grid-cols-3">
                {BOARD_DIRECTORS.map((m) => (
                  <div key={m.name} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                    <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">Board of Directors</span>
                    <h4 className="mt-3 text-xl font-bold text-slate-900">{m.name}</h4>
                    <div className="mt-1 text-sm font-semibold text-slate-700">{m.role}</div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{m.focus}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">Core Leadership</h3>
              <div className="grid gap-6 md:grid-cols-2">
                {CORE_LEADERSHIP.map((m) => (
                  <div key={m.name} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                    <span className="inline-block rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">Core Leadership</span>
                    <h4 className="mt-3 text-xl font-bold text-slate-900">{m.name}</h4>
                    <div className="mt-1 text-sm font-semibold text-slate-700">{m.role}</div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{m.focus}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">Operations & Fleet Execution Desk</h3>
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

          <section id="track" className="border-t border-slate-200 bg-white py-20">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6">
              <div id="contact" className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-8">
                <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">24×7 Dispatch & Commercial Desk</div>
                <h2 className="text-2xl font-extrabold text-slate-900">Direct WhatsApp Business Query</h2>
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

          <footer className="border-t border-slate-200 bg-white text-sm text-slate-600">
            <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img src="/logo.png" alt="NexaVault Logistics" className="h-20 w-auto max-w-[240px] object-contain" />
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
                  <div>+91 92893 02010</div>
                  <div>Gurgaon · Haryana Corridors</div>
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

      {showAuthModal && !staffUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleAuthSubmit} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">NexaVault Staff Portal</h2>
              <button type="button" onClick={() => setShowAuthModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs">
              <button type="button" onClick={() => { setAuthMode("login"); setAuthError(""); }} className={`rounded-lg py-2 font-bold ${authMode === "login" ? "bg-blue-700 text-white shadow-xs" : "text-slate-600"}`}>
                Staff Login
              </button>
              <button type="button" onClick={() => { setAuthMode("signup"); setAuthError(""); }} className={`rounded-lg py-2 font-bold ${authMode === "signup" ? "bg-blue-700 text-white shadow-xs" : "text-slate-600"}`}>
                New Staff Sign Up
              </button>
            </div>
            {authMode === "signup" && (
              <>
                <input required placeholder="Full Name" value={authForm.fullName} onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
                <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm">
                  <option value="Admin">Admin</option>
                  <option value="Billing">Billing</option>
                  <option value="Finance & Payroll">Finance & Payroll</option>
                  <option value="MIS Executive">MIS Executive</option>
                  <option value="Operations">Operations</option>
                </select>
              </>
            )}
            <input type="email" required placeholder="name@nexavaultlogistics.com" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
            <input type="password" required placeholder="Password (min 8 chars)" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
            {authMode === "signup" && (
              <input type="password" required placeholder="Confirm Password" value={authForm.confirmPassword} onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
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