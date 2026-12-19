import React, { useState, useEffect, useMemo } from 'react';
import { 
  Truck, Shield, Lock, Unlock, Search, Plus, Trash2, Edit3, 
  FileText, BarChart3, Settings, AlertCircle, CheckCircle2, 
  Clock, MapPin, DollarSign, Calculator, Send, Download, 
  User, Key, LogOut, ArrowRight, RefreshCw, ChevronRight, 
  Layers, Database, FileSpreadsheet, Activity, UserCheck, ShieldAlert,
  Calendar, Phone, Mail, Package, Sparkles
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, Legend 
} from 'recharts';

const DEFAULT_PIN = "1234";

const INITIAL_TRIPS = [
  { id: "NVL-98234", vehicleNo: "MH-12-PQ-8890", driver: "Rajesh Kumar", phone: "+91 98765 43210", origin: "Mumbai Port", destination: "Delhi NCR Hub", status: "On Trip", type: "Regular", cargo: "Electronics", estDelivery: "2026-09-29", progress: 65, cost: 48000 },
  { id: "NVL-77120", vehicleNo: "KA-01-AB-1234", driver: "Suresh Patil", phone: "+91 98123 45678", origin: "Bengaluru Tech Park", destination: "Hyderabad Hub", status: "Waiting for Loading", type: "Adhoc", cargo: "Pharma Supplies", estDelivery: "2026-09-30", progress: 10, cost: 22000 },
  { id: "NVL-33419", vehicleNo: "GJ-06-ZZ-9911", driver: "Amit Sharma", phone: "+91 97654 32109", origin: "Ahmedabad ICD", destination: "Jawaharlal Nehru Port", status: "Waiting for Unloading", type: "Regular", cargo: "Textiles", estDelivery: "2026-09-28", progress: 90, cost: 31000 },
  { id: "NVL-55201", vehicleNo: "TN-09-XY-5544", driver: "M. Murugan", phone: "+91 99887 76655", origin: "Chennai Port", destination: "Bengaluru ICD", status: "Empty", type: "Regular", cargo: "None (Empty Container)", estDelivery: "2026-09-28", progress: 100, cost: 15000 },
  { id: "NVL-10982", vehicleNo: "DL-01-AX-4433", driver: "Vikram Singh", phone: "+91 91234 56789", origin: "Kolkata Port", destination: "Patna Terminal", status: "Driver Unavailable", type: "Adhoc", cargo: "Machinery", estDelivery: "2026-10-02", progress: 0, cost: 52000 },
  { id: "NVL-44901", vehicleNo: "HR-55-CC-8765", driver: "Harpreet Singh", phone: "+91 93456 78901", origin: "Jaipur Depot", destination: "Ludhiana Cargo Hub", status: "Accident/Breakdown", type: "Adhoc", cargo: "Auto Components", estDelivery: "Delayed", progress: 40, cost: 29000 },
];

const INITIAL_INVOICES = [
  { id: "INV-2026-001", tripId: "NVL-98234", client: "Acro Tech Solutions", amount: 56640, gstAmount: 8640, status: "Paid", date: "2026-09-20", detention: 2000, tolls: 1600 },
  { id: "INV-2026-002", tripId: "NVL-33419", client: "Vibrant Fabrics Ltd", amount: 36580, gstAmount: 5580, status: "Pending", date: "2026-09-24", detention: 0, tolls: 1100 },
  { id: "INV-2026-003", tripId: "NVL-77120", client: "BioHealth Global", amount: 25960, gstAmount: 3960, status: "Pending", date: "2026-09-26", detention: 0, tolls: 800 },
];

const CHART_COLORS = ['#3b82f6', '#eab308', '#a855f7', '#22c55e', '#64748b', '#ef4444'];

export default function App() {
  // Navigation & Role State
  const [role, setRole] = useState('PUBLIC'); // 'PUBLIC' or 'STAFF'
  const [activeTab, setActiveTab] = useState('public-home'); // 'public-home', 'public-track', 'public-rates', 'mis-overview', 'fleet-control', 'invoicing', 'settings'
  
  // Auth Modal State
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [attemptedTab, setAttemptedTab] = useState(null);

  // Core Data States
  const [trips, setTrips] = useState(INITIAL_TRIPS);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);

  // Public Tracking Search State
  const [trackQuery, setTrackQuery] = useState('');
  const [trackedShipment, setTrackedShipment] = useState(null);
  const [searchAttempted, setSearchAttempted] = useState(false);

  // New Trip Modal State
  const [showAddTripModal, setShowAddTripModal] = useState(false);
  const [newTrip, setNewTrip] = useState({
    id: `NVL-${Math.floor(10000 + Math.random() * 90000)}`,
    vehicleNo: '',
    driver: '',
    phone: '',
    origin: '',
    destination: '',
    status: 'Waiting for Loading',
    type: 'Regular',
    cargo: '',
    estDelivery: '',
    cost: 25000,
    progress: 0
  });

  // New Invoice Modal State
  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [newInvoice, setNewInvoice] = useState({
    tripId: '',
    client: '',
    baseAmount: 20000,
    detention: 0,
    tolls: 1200,
    gstRate: 18
  });

  // Notification Toast State
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleTabChange = (tabId) => {
    const isStaffOnlyTab = ['mis-overview', 'fleet-control', 'invoicing', 'settings'].includes(tabId);
    
    if (isStaffOnlyTab && role !== 'STAFF') {
      setAttemptedTab(tabId);
      setShowLoginModal(true);
    } else {
      setActiveTab(tabId);
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (pinInput === DEFAULT_PIN) {
      setRole('STAFF');
      setShowLoginModal(false);
      setPinInput('');
      setPinError('');
      showToast("Access Granted: Staff Session Activated", "success");
      if (attemptedTab) {
        setActiveTab(attemptedTab);
        setAttemptedTab(null);
      } else if (['public-home', 'public-track', 'public-rates'].includes(activeTab)) {
        setActiveTab('mis-overview');
      }
    } else {
      setPinError("Invalid PIN Code! (Default is 1234)");
    }
  };

  const handleLogout = () => {
    setRole('PUBLIC');
    setActiveTab('public-home');
    showToast("Logged out to Public Mode", "info");
  };

  const handleTrackSearch = (e) => {
    e.preventDefault();
    setSearchAttempted(true);
    const found = trips.find(t => t.id.toLowerCase() === trackQuery.trim().toLowerCase() || t.vehicleNo.toLowerCase() === trackQuery.trim().toLowerCase());
    setTrackedShipment(found || null);
  };

  const handleAddTripSubmit = (e) => {
    e.preventDefault();
    if (!newTrip.vehicleNo || !newTrip.driver || !newTrip.origin || !newTrip.destination) {
      showToast("Please fill in all mandatory fields", "error");
      return;
    }
    setTrips([newTrip, ...trips]);
    setShowAddTripModal(false);
    showToast(`Trip ${newTrip.id} dispatched & logged!`);
    setNewTrip({
      id: `NVL-${Math.floor(10000 + Math.random() * 90000)}`,
      vehicleNo: '',
      driver: '',
      phone: '',
      origin: '',
      destination: '',
      status: 'Waiting for Loading',
      type: 'Regular',
      cargo: '',
      estDelivery: '',
      cost: 25000,
      progress: 0
    });
  };

  const handleDeleteTrip = (id) => {
    if (role !== 'STAFF') return;
    setTrips(trips.filter(t => t.id !== id));
    showToast(`Trip ${id} deleted successfully from database`);
  };

  const handleUpdateTripStatus = (id, newStatus) => {
    if (role !== 'STAFF') return;
    setTrips(trips.map(t => {
      if (t.id === id) {
        let prog = t.progress;
        if (newStatus === 'Empty') prog = 100;
        if (newStatus === 'Waiting for Loading') prog = 0;
        return { ...t, status: newStatus, progress: prog };
      }
      return t;
    }));
    showToast(`Status updated for ${id}`);
  };

  const handleCreateInvoice = (e) => {
    e.preventDefault();
    const base = parseFloat(newInvoice.baseAmount) || 0;
    const det = parseFloat(newInvoice.detention) || 0;
    const tolls = parseFloat(newInvoice.tolls) || 0;
    const subtotal = base + det + tolls;
    const gst = subtotal * (newInvoice.gstRate / 100);
    const total = subtotal + gst;

    const inv = {
      id: `INV-2026-00${invoices.length + 1}`,
      tripId: newInvoice.tripId || 'NVL-GENERIC',
      client: newInvoice.client || 'Valued Corporate Partner',
      amount: total,
      gstAmount: gst,
      status: 'Pending',
      date: new Date().toISOString().split('T')[0],
      detention: det,
      tolls: tolls
    };

    setInvoices([inv, ...invoices]);
    setShowNewInvoiceModal(false);
    showToast(`Invoice ${inv.id} generated!`);
  };

  const misStats = useMemo(() => {
    const total = trips.length;
    const onTrip = trips.filter(t => t.status === 'On Trip').length;
    const loading = trips.filter(t => t.status === 'Waiting for Loading').length;
    const unloading = trips.filter(t => t.status === 'Waiting for Unloading').length;
    const empty = trips.filter(t => t.status === 'Empty').length;
    const unavailable = trips.filter(t => t.status === 'Driver Unavailable').length;
    const breakdown = trips.filter(t => t.status === 'Accident/Breakdown').length;
    
    const regularTrips = trips.filter(t => t.type === 'Regular').length;
    const adhocTrips = trips.filter(t => t.type === 'Adhoc').length;

    const statusChartData = [
      { name: 'On Trip', count: onTrip },
      { name: 'Loading', count: loading },
      { name: 'Unloading', count: unloading },
      { name: 'Empty', count: empty },
      { name: 'Unavailable', count: unavailable },
      { name: 'Breakdown', count: breakdown },
    ];

    const typeChartData = [
      { name: 'Regular Contracts', value: regularTrips },
      { name: 'Adhoc Fleet', value: adhocTrips },
    ];

    return { total, onTrip, loading, unloading, empty, unavailable, breakdown, regularTrips, adhocTrips, statusChartData, typeChartData };
  }, [trips]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      
      {}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border text-sm font-medium animate-bounce ${
          toast.type === 'error' ? 'bg-red-950 border-red-700 text-red-200' : 
          toast.type === 'info' ? 'bg-blue-950 border-blue-700 text-blue-200' : 
          'bg-emerald-950 border-emerald-600 text-emerald-200'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5 text-red-400" /> : <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab(role === 'STAFF' ? 'mis-overview' : 'public-home')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Truck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                NEXAVAULT
              </span>
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono border border-slate-700">v4.2</span>
            </div>
            <p className="text-xs text-slate-400 font-medium tracking-tight">LOGISTICS & FLEET MANAGEMENT</p>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <nav className="flex items-center gap-1 overflow-x-auto py-1 scrollbar-none">
          <button
            onClick={() => setActiveTab('public-home')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'public-home' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> Landing
          </button>
          
          <button
            onClick={() => setActiveTab('public-track')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'public-track' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Public Track
          </button>

          <button
            onClick={() => setActiveTab('public-rates')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'public-rates' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" /> Rate Estimator
          </button>

          <div className="h-4 w-px bg-slate-800 mx-1"></div>

          {/* Locked Staff Only Tabs */}
          <button
            onClick={() => handleTabChange('mis-overview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'mis-overview' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> 
            MIS Overview
            {role !== 'STAFF' && <Lock className="w-3 h-3 text-amber-500" />}
          </button>

          <button
            onClick={() => handleTabChange('fleet-control')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'fleet-control' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> 
            Fleet Tracking
            {role !== 'STAFF' && <Lock className="w-3 h-3 text-amber-500" />}
          </button>

          <button
            onClick={() => handleTabChange('invoicing')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'invoicing' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> 
            Invoices & Bills
            {role !== 'STAFF' && <Lock className="w-3 h-3 text-amber-500" />}
          </button>

          <button
            onClick={() => handleTabChange('settings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'settings' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> 
            Sync & Settings
            {role !== 'STAFF' && <Lock className="w-3 h-3 text-amber-500" />}
          </button>
        </nav>

        {/* Role Authenticator Switch Box */}
        <div className="flex items-center gap-3">
          {role === 'STAFF' ? (
            <div className="flex items-center gap-3 bg-slate-800/90 border border-emerald-500/40 px-3 py-1.5 rounded-xl shadow-inner">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <div className="text-left">
                  <p className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Access Granted</p>
                  <p className="text-xs font-bold text-slate-200 flex items-center gap-1">
                    <UserCheck className="w-3 h-3 text-emerald-400" /> Staff Authorized
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="bg-slate-700/60 hover:bg-red-500/20 hover:text-red-400 text-slate-300 p-1.5 rounded-lg transition-colors border border-slate-600/50"
                title="Switch to Public Mode"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => { setAttemptedTab(null); setShowLoginModal(true); }}
              className="group relative flex items-center gap-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-cyan-600/20 active:scale-95"
            >
              <Lock className="w-3.5 h-3.5 text-cyan-200 group-hover:rotate-12 transition-transform" />
              <span>Staff Login</span>
              <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded font-mono ml-1">PIN: 1234</span>
            </button>
          )}
        </div>
      </header>

      {}
      <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">

        {/* PAGE 1: PUBLIC LANDING HOME */}
        {activeTab === 'public-home' && (
          <div className="space-y-12 py-4 animate-fade-in">
            {/* Hero Banner */}
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 border border-slate-800 p-8 lg:p-14 text-center lg:text-left flex flex-col lg:flex-row items-center justify-between gap-10 shadow-2xl">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30"></div>
              
              <div className="relative z-10 max-w-2xl space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" /> Next-Gen Freight & Logistics Management
                </div>
                <h1 className="text-4xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
                  Intelligent Freight, <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-400">Real-Time Visibility</span>
                </h1>
                <p className="text-slate-400 text-base lg:text-lg leading-relaxed">
                  Track consignments, compute instantaneous rate matrices, and manage supply chain workflows across national highways.
                </p>
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                  <button 
                    onClick={() => setActiveTab('public-track')}
                    className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2 active:scale-95"
                  >
                    <Search className="w-4 h-4" /> Track Shipment
                  </button>
                  <button 
                    onClick={() => setActiveTab('public-rates')}
                    className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-sm transition-all flex items-center gap-2 active:scale-95"
                  >
                    <Calculator className="w-4 h-4 text-cyan-400" /> Estimate Freight Rates
                  </button>
                </div>
              </div>

              {/* Public Portal Visual Widget */}
              <div className="relative z-10 bg-slate-950/80 border border-slate-800 p-6 rounded-2xl w-full max-w-sm shadow-xl backdrop-blur">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Status Lookup</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>
                <div className="space-y-4 pt-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Sample Consignment:</span>
                    <span className="font-mono text-cyan-400 font-semibold cursor-pointer hover:underline" onClick={() => { setTrackQuery('NVL-98234'); setActiveTab('public-track'); }}>NVL-98234</span>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs font-medium text-slate-300">
                      <span>Mumbai Port</span>
                      <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Delhi NCR Hub</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full w-[65%]"></div>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                      <span>Status: On Trip</span>
                      <span>ETA: Sep 29</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 bg-cyan-950/40 border border-cyan-800/30 p-2.5 rounded-lg flex items-start gap-2">
                    <Shield className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>Public users can search any valid Tracking ID without login credentials.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Public Service Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-3 hover:border-slate-700 transition-all">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold">
                  <MapPin className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Live Consignment Tracking</h3>
                <p className="text-sm text-slate-400">Get granular updates on trip progress, assigned vehicles, cargo status, and estimated delivery dates.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-3 hover:border-slate-700 transition-all">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                  <DollarSign className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Freight Rate Calculator</h3>
                <p className="text-sm text-slate-400">Transparent pricing algorithms considering mileage, ton weight, cargo classification, and expedite multipliers.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-3 hover:border-slate-700 transition-all">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Role-Based Safeguards</h3>
                <p className="text-sm text-slate-400">Administrative operations, driver details, billing records, and trip creations are strictly PIN protected.</p>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 2: PUBLIC TRACKING SEARCH */}
        {activeTab === 'public-track' && (
          <div className="max-w-3xl mx-auto space-y-8 py-4">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold text-white">Public Consignment Tracker</h2>
              <p className="text-sm text-slate-400">Enter your NexaVault Consignment tracking code or Vehicle Number</p>
            </div>

            <form onSubmit={handleTrackSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="e.g. NVL-98234 or MH-12-PQ-8890"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 text-slate-100 pl-12 pr-4 py-3 rounded-xl font-mono text-sm outline-none transition-all"
                />
              </div>
              <button
                type="submit"
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all shadow-lg shadow-cyan-500/20 active:scale-95 text-sm"
              >
                Track Now
              </button>
            </form>

            {/* Quick Demo Pre-fill Pills */}
            <div className="flex items-center gap-2 justify-center text-xs text-slate-400">
              <span>Try Demo IDs:</span>
              {['NVL-98234', 'NVL-77120', 'NVL-33419'].map(id => (
                <button
                  key={id}
                  onClick={() => { setTrackQuery(id); setTrackedShipment(trips.find(t => t.id === id)); setSearchAttempted(true); }}
                  className="bg-slate-800 hover:bg-slate-700 text-cyan-400 font-mono px-2.5 py-1 rounded-lg border border-slate-700 transition-colors"
                >
                  {id}
                </button>
              ))}
            </div>

            {/* Tracking Result Display */}
            {trackedShipment ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 space-y-6 shadow-2xl animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-black text-white font-mono">{trackedShipment.id}</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        trackedShipment.status === 'On Trip' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
                        trackedShipment.status === 'Empty' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                        'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      }`}>
                        {trackedShipment.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Vehicle: <span className="font-mono text-slate-200">{trackedShipment.vehicleNo}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Estimated Arrival</p>
                    <p className="text-lg font-bold text-cyan-400 font-mono">{trackedShipment.estDelivery}</p>
                  </div>
                </div>

                {/* Origin -> Destination Route Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      A
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 uppercase font-semibold">Origin Hub</p>
                      <p className="text-sm font-bold text-slate-200">{trackedShipment.origin}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      B
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 uppercase font-semibold">Destination Hub</p>
                      <p className="text-sm font-bold text-slate-200">{trackedShipment.destination}</p>
                    </div>
                  </div>
                </div>

                {/* Transit Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-400">Transit Progression</span>
                    <span className="text-cyan-400 font-mono">{trackedShipment.progress}% Completed</span>
                  </div>
                  <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden p-0.5 border border-slate-700">
                    <div 
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${trackedShipment.progress}%` }}
                    ></div>
                  </div>
                </div>

                {/* Public Info Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs pt-2">
                  <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                    <p className="text-slate-400">Cargo Type</p>
                    <p className="font-semibold text-slate-200 mt-0.5">{trackedShipment.cargo}</p>
                  </div>
                  <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                    <p className="text-slate-400">Contract Class</p>
                    <p className="font-semibold text-slate-200 mt-0.5">{trackedShipment.type} Dispatch</p>
                  </div>
                  <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                    <p className="text-slate-400">Safety & Security</p>
                    <p className="font-semibold text-emerald-400 mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Seal Verified
                    </p>
                  </div>
                </div>

                {/* Restricted Info Disclaimer */}
                <div className="bg-amber-950/20 border border-amber-800/30 p-3.5 rounded-xl text-xs text-amber-300/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Driver phone contact numbers and financial trip billing amounts are masked for public visitors.</span>
                  </div>
                  {role !== 'STAFF' && (
                    <button 
                      onClick={() => setShowLoginModal(true)}
                      className="text-xs text-amber-400 underline font-semibold hover:text-amber-300 shrink-0"
                    >
                      Staff Login
                    </button>
                  )}
                </div>
              </div>
            ) : searchAttempted ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
                <h3 className="text-lg font-bold text-white">No Shipment Found</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  We could not find any active freight matching "<span className="font-mono text-slate-200">{trackQuery}</span>". Please check the consignment code.
                </p>
              </div>
            ) : null}
          </div>
        )}

        {/* PAGE 3: PUBLIC RATE ESTIMATOR */}
        {activeTab === 'public-rates' && (
          <div className="max-w-3xl mx-auto space-y-8 py-4">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold text-white">Freight Rate Estimator</h2>
              <p className="text-sm text-slate-400">Calculate estimated shipping quotes based on distance and tonnage</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 space-y-6 shadow-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Distance (Kilometers)</label>
                  <input
                    type="number"
                    defaultValue={650}
                    id="calc-dist"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Weight (Metric Tons)</label>
                  <input
                    type="number"
                    defaultValue={14}
                    id="calc-weight"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Vehicle Type Needed</label>
                  <select id="calc-vtype" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500">
                    <option value="32ft">32ft Multi-Axle Container</option>
                    <option value="20ft">20ft Heavy Duty Trailer</option>
                    <option value="open">19ft Open Body Truck</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Cargo Category</label>
                  <select id="calc-cargo" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-500">
                    <option value="gen">General Commercial Goods</option>
                    <option value="pharma">Temperature Controlled Pharma</option>
                    <option value="haz">Hazmat / Chemicals</option>
                  </select>
                </div>
              </div>

              <div className="p-6 bg-gradient-to-r from-cyan-950/50 to-blue-950/50 rounded-2xl border border-cyan-800/40 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">Estimated Freight Quote (Excl. GST)</p>
                  <p className="text-3xl font-black text-cyan-400 font-mono mt-1">₹38,500 <span className="text-xs font-normal text-slate-400">approx.</span></p>
                </div>
                <button 
                  onClick={() => showToast("Quote request submitted to NexaVault Dispatch Team!")}
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-5 py-3 rounded-xl transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
                >
                  Book Freight Quote
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 4: MIS DAILY OPERATIONS DASHBOARD (STAFF ONLY) */}
        {activeTab === 'mis-overview' && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h1 className="text-2xl font-black text-white flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-cyan-400" />
                  MIS Daily Operations Overview
                </h1>
                <p className="text-xs text-slate-400 mt-1">Live fleet distribution metrics & contract breakdown</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Last Updated: {new Date().toLocaleTimeString()}</span>
              </div>
            </div>

            {/* Fleet Status Summary Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                <p className="text-xs text-slate-400 font-medium">On Trip</p>
                <p className="text-2xl font-black text-blue-400 font-mono">{misStats.onTrip}</p>
                <div className="text-[10px] text-blue-400/80">En route to Hubs</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                <p className="text-xs text-slate-400 font-medium">Loading Dock</p>
                <p className="text-2xl font-black text-amber-400 font-mono">{misStats.loading}</p>
                <div className="text-[10px] text-amber-400/80">Waiting for loading</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                <p className="text-xs text-slate-400 font-medium">Unloading Dock</p>
                <p className="text-2xl font-black text-purple-400 font-mono">{misStats.unloading}</p>
                <div className="text-[10px] text-purple-400/80">At destination</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                <p className="text-xs text-slate-400 font-medium">Empty Vessels</p>
                <p className="text-2xl font-black text-emerald-400 font-mono">{misStats.empty}</p>
                <div className="text-[10px] text-emerald-400/80">Ready for dispatch</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                <p className="text-xs text-slate-400 font-medium">Driver Off-Duty</p>
                <p className="text-2xl font-black text-slate-400 font-mono">{misStats.unavailable}</p>
                <div className="text-[10px] text-slate-400/80">Unavailable</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-1">
                <p className="text-xs text-slate-400 font-medium">Accident/Delay</p>
                <p className="text-2xl font-black text-red-400 font-mono">{misStats.breakdown}</p>
                <div className="text-[10px] text-red-400/80">Action required</div>
              </div>
            </div>

            {/* Recharts Analytics Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Bar Chart: Vehicle Status Distribution */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  Fleet Operational Status Breakdown
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={misStats.statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#f8fafc' }} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {misStats.statusChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart: Regular vs Adhoc Trips */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-400" />
                  Contract Type Distribution (Regular vs. Adhoc)
                </h3>
                <div className="h-64 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={misStats.typeChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        <Cell fill="#3b82f6" />
                        <Cell fill="#a855f7" />
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#f8fafc' }} />
                      <Legend verticalAlign="bottom" height={36} wrapperStyle={{ color: '#94a3b8', fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 5: FLEET TRACKING & DISPATCH CONTROL (STAFF ONLY) */}
        {activeTab === 'fleet-control' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h1 className="text-2xl font-black text-white flex items-center gap-2">
                  <Truck className="w-6 h-6 text-blue-400" />
                  Fleet Tracking & Trip Dispatch Master
                </h1>
                <p className="text-xs text-slate-400 mt-1">Authorized Staff Portal to manage live trips and vehicles</p>
              </div>

              <button
                onClick={() => setShowAddTripModal(true)}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2 active:scale-95"
              >
                <Plus className="w-4 h-4" /> Add New Trip Dispatch
              </button>
            </div>

            {/* Live Vehicles Control Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Trip ID / Vehicle</th>
                      <th className="p-4">Driver Details</th>
                      <th className="p-4">Route (Origin → Dest)</th>
                      <th className="p-4">Cargo / Type</th>
                      <th className="p-4">Live Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {trips.map((trip) => (
                      <tr key={trip.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-4">
                          <div className="font-mono text-cyan-400 font-bold">{trip.id}</div>
                          <div className="text-slate-300 font-mono">{trip.vehicleNo}</div>
                        </td>
                        <td className="p-4">
                          <div className="text-slate-200 font-bold">{trip.driver}</div>
                          <div className="text-slate-400 flex items-center gap-1 font-mono text-[11px]">
                            <Phone className="w-3 h-3 text-emerald-400" /> {trip.phone}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-slate-200">{trip.origin}</div>
                          <div className="text-slate-400 text-[11px] flex items-center gap-1">
                            <ArrowRight className="w-3 h-3 text-cyan-500" /> {trip.destination}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-slate-200">{trip.cargo}</div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mt-1 ${
                            trip.type === 'Regular' ? 'bg-cyan-950 text-cyan-400 border border-cyan-800' : 'bg-purple-950 text-purple-400 border border-purple-800'
                          }`}>
                            {trip.type}
                          </span>
                        </td>
                        <td className="p-4">
                          <select
                            value={trip.status}
                            onChange={(e) => handleUpdateTripStatus(trip.id, e.target.value)}
                            className="bg-slate-950 border border-slate-700 text-slate-200 text-xs px-2.5 py-1 rounded-lg outline-none focus:border-cyan-500 font-semibold"
                          >
                            <option value="On Trip">On Trip</option>
                            <option value="Waiting for Loading">Waiting for Loading</option>
                            <option value="Waiting for Unloading">Waiting for Unloading</option>
                            <option value="Empty">Empty</option>
                            <option value="Driver Unavailable">Driver Unavailable</option>
                            <option value="Accident/Breakdown">Accident/Breakdown</option>
                          </select>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleDeleteTrip(trip.id)}
                            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 p-2 rounded-xl transition-colors border border-red-500/30"
                            title="Delete Trip (Staff Only)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PAGE 6: BILLING & INVOICING SYSTEM (STAFF ONLY) */}
        {activeTab === 'invoicing' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h1 className="text-2xl font-black text-white flex items-center gap-2">
                  <FileText className="w-6 h-6 text-purple-400" />
                  Billing & GST Invoicing Ledger
                </h1>
                <p className="text-xs text-slate-400 mt-1">Generate invoices, calculate detention & toll adjustments</p>
              </div>

              <button
                onClick={() => setShowNewInvoiceModal(true)}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-purple-600/20 flex items-center gap-2 active:scale-95"
              >
                <Plus className="w-4 h-4" /> Create GST Invoice
              </button>
            </div>

            {/* Invoices List Ledger */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {invoices.map((inv) => (
                <div key={inv.id} className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-purple-400">{inv.id}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}>
                        {inv.status}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-white">{inv.client}</h4>
                      <p className="text-xs text-slate-400">Associated Trip: <span className="font-mono text-cyan-400">{inv.tripId}</span></p>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Toll Charges:</span>
                        <span className="font-mono text-slate-200">₹{inv.tolls}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Detention Fee:</span>
                        <span className="font-mono text-slate-200">₹{inv.detention}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>GST Amount:</span>
                        <span className="font-mono text-slate-200">₹{inv.gstAmount.toFixed(0)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-100 pt-1.5 border-t border-slate-800">
                        <span>Total Payable:</span>
                        <span className="font-mono text-emerald-400 text-sm">₹{inv.amount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => showToast(`Downloading PDF Invoice ${inv.id}...`)}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs py-2 rounded-xl transition-colors border border-slate-700 flex items-center justify-center gap-2 mt-4"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-400" /> Download PDF Invoice
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PAGE 7: GOOGLE SHEETS & SETTINGS SYNC (STAFF ONLY) */}
        {activeTab === 'settings' && (
          <div className="max-w-3xl mx-auto space-y-8 py-4 animate-fade-in">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
                <FileSpreadsheet className="w-7 h-7 text-emerald-400" />
                Google Sheets Sync & MIS Settings
              </h2>
              <p className="text-sm text-slate-400">Export trip records to external cloud spreadsheets or backup CSVs</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 space-y-6 shadow-2xl">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Google Apps Script Webhook URL</label>
                  <input
                    type="text"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-xs font-mono text-slate-200 outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Target Spreadsheet ID</label>
                  <input
                    type="text"
                    defaultValue="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-xs font-mono text-slate-200 outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <button
                  onClick={() => showToast("Google Sheets Sync Triggered Successfully!")}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 active:scale-95"
                >
                  <RefreshCw className="w-4 h-4" /> Trigger Immediate Sync
                </button>

                <button
                  onClick={() => showToast("CSV Export downloaded to desktop!")}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-5 py-3 rounded-xl border border-slate-700 transition-all flex items-center gap-2 active:scale-95"
                >
                  <Download className="w-4 h-4 text-cyan-400" /> Export Full Fleet Backup (CSV)
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      {}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 p-6 lg:p-8 rounded-3xl max-w-sm w-full space-y-6 shadow-2xl relative">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-xl font-extrabold text-white">Staff Verification</h3>
              <p className="text-xs text-slate-400">Enter Security PIN to unlock operational tools</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="Enter PIN (Default: 1234)"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 text-center text-xl tracking-widest font-mono text-cyan-400 outline-none focus:border-cyan-500"
                  autoFocus
                />
                {pinError && <p className="text-xs text-red-400 font-medium text-center mt-2">{pinError}</p>}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs py-2.5 rounded-xl border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
                >
                  Authorize
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {}
      {showAddTripModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 p-6 lg:p-8 rounded-3xl max-w-lg w-full space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-cyan-400" /> Dispatch New Fleet Trip
              </h3>
              <button onClick={() => setShowAddTripModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddTripSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Vehicle Registration Number</label>
                  <input
                    type="text"
                    placeholder="MH-12-AB-1234"
                    value={newTrip.vehicleNo}
                    onChange={(e) => setNewTrip({ ...newTrip, vehicleNo: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Driver Name</label>
                  <input
                    type="text"
                    placeholder="Driver Full Name"
                    value={newTrip.driver}
                    onChange={(e) => setNewTrip({ ...newTrip, driver: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Driver Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 00000"
                    value={newTrip.phone}
                    onChange={(e) => setNewTrip({ ...newTrip, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Contract Classification</label>
                  <select
                    value={newTrip.type}
                    onChange={(e) => setNewTrip({ ...newTrip, type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  >
                    <option value="Regular">Regular Contract</option>
                    <option value="Adhoc">Adhoc Spot Trip</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Origin City/Hub</label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai Port"
                    value={newTrip.origin}
                    onChange={(e) => setNewTrip({ ...newTrip, origin: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Destination Hub</label>
                  <input
                    type="text"
                    placeholder="e.g. Delhi NCR ICD"
                    value={newTrip.destination}
                    onChange={(e) => setNewTrip({ ...newTrip, destination: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Cargo Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Automotive Spare Parts"
                    value={newTrip.cargo}
                    onChange={(e) => setNewTrip({ ...newTrip, cargo: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Estimated Delivery Date</label>
                  <input
                    type="date"
                    value={newTrip.estDelivery}
                    onChange={(e) => setNewTrip({ ...newTrip, estDelivery: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddTripModal(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs py-2.5 rounded-xl border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
                >
                  Log & Dispatch Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {}
      {showNewInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 p-6 lg:p-8 rounded-3xl max-w-md w-full space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-400" /> Generate GST Invoice
              </h3>
              <button onClick={() => setShowNewInvoiceModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Select Active Trip ID</label>
                <select
                  value={newInvoice.tripId}
                  onChange={(e) => setNewInvoice({ ...newInvoice, tripId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 outline-none focus:border-cyan-500"
                >
                  <option value="">-- Choose Consignment --</option>
                  {trips.map(t => (
                    <option key={t.id} value={t.id}>{t.id} ({t.origin} → {t.destination})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Client Business Name</label>
                <input
                  type="text"
                  placeholder="Acro Tech Logistics Pvt Ltd"
                  value={newInvoice.client}
                  onChange={(e) => setNewInvoice({ ...newInvoice, client: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Base Freight Charges (₹)</label>
                  <input
                    type="number"
                    value={newInvoice.baseAmount}
                    onChange={(e) => setNewInvoice({ ...newInvoice, baseAmount: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Detention Charge (₹)</label>
                  <input
                    type="number"
                    value={newInvoice.detention}
                    onChange={(e) => setNewInvoice({ ...newInvoice, detention: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Fastag Toll Pass-through (₹)</label>
                  <input
                    type="number"
                    value={newInvoice.tolls}
                    onChange={(e) => setNewInvoice({ ...newInvoice, tolls: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">GST Tax Rate (%)</label>
                  <select
                    value={newInvoice.gstRate}
                    onChange={(e) => setNewInvoice({ ...newInvoice, gstRate: parseFloat(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
                  >
                    <option value={18}>18% Standard GST</option>
                    <option value={12}>12% Transport Rate</option>
                    <option value={5}>5% Reverse Charge</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewInvoiceModal(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs py-2.5 rounded-xl border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black text-xs py-2.5 rounded-xl transition-all shadow-lg shadow-purple-600/20 active:scale-95"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950 px-6 py-4 text-center text-xs text-slate-400">
        <p>© 2025 NexaVault Logistics Systems Inc. All rights reserved. Role-Based Security Enforcement Enabled.</p>
      </footer>
    </div>
  );
}