import React, { useState, useMemo, useCallback } from 'react';
import {
  LayoutDashboard, UploadCloud, GitMerge, AlertTriangle,
  History, ShieldCheck, Search, Check, Download, Building2,
  FileText, Loader2, Sparkles, Mail, Phone as PhoneIcon,
  User as UserIcon, CircleCheck, CircleX, Info, Plus,
  Pencil, Filter, Users, Save, CheckCircle2, ChevronRight,
  ArrowUpRight, Clock, Calendar, RefreshCw
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

/* ================================================================== */
/*  EMBEDDED DATASET & SEED GENERATOR                                 */
/* ================================================================== */
const RAW = {
  meta: {
    fys: ["FY 2019-20", "FY 2020-21", "FY 2021-22", "FY 2022-23", "FY 2023-24", "FY 2024-25"],
    totals: { tally: 20228141.18, as26: 25899115.2 },
    counts: { tallyTxns: 3764, as26Txns: 4877, entities: 1711, rows: 2501, saarthi: 730 }
  }
};

// Seed sample companies for rich state initialization
const SAMPLE_COMPANIES = [
  {
    id: "COMP001",
    name: "AMY Softech Pvt Ltd",
    tan: "AAACY8497Q",
    pan: "AAACY8497",
    gstin: "27AAACY8497Q1ZX",
    fy: "FY 2023-24",
    tallyAmount: 450000.00,
    as26Amount: 450000.00,
    difference: 0,
    status: "Matched",
    discrepancyType: "None",
    isClean: true,
    contacts: {
      primary: { name: "Rajesh Kumar", designation: "Finance Manager", department: "Accounts", email: "rajesh@amysoftech.com", phone: "+91 98200 12345", type: "Primary" },
      alternates: []
    },
    followUpHistory: []
  },
  {
    id: "COMP002",
    name: "OMG Network India Private Limited",
    tan: "AABCO4529J",
    pan: "AABCO4529",
    gstin: "27AABCO4529J1ZY",
    fy: "FY 2023-24",
    tallyAmount: 1250000.00,
    as26Amount: 1100000.00,
    difference: 150000.00,
    status: "Short Deduction",
    discrepancyType: "Rate Mismatch",
    isClean: true,
    contacts: {
      primary: { name: "Anish Sharma", designation: "General Manager", department: "Finance", email: "anish.s@omgnetwork.in", phone: "+91 98331 45678", type: "Primary" },
      alternates: []
    },
    followUpHistory: [
      {
        id: "FU001",
        date: "2026-08-21",
        contactPerson: "Anish Sharma",
        department: "Finance",
        method: "Email",
        status: "Mailed",
        notes: "Sent initial discrepancy report regarding short deduction in Q3.",
        responseReceived: false,
        responseDetails: "",
        nextFollowUpDate: "2026-08-24"
      },
      {
        id: "FU002",
        date: "2026-08-24",
        contactPerson: "Anish Sharma",
        department: "Finance",
        method: "Call",
        status: "Call Not Picked Up",
        notes: "Tried calling on mobile. Unreachable.",
        responseReceived: false,
        responseDetails: "",
        nextFollowUpDate: "2026-08-25"
      },
      {
        id: "FU003",
        date: "2026-08-26",
        contactPerson: "Anish Sharma",
        department: "Finance",
        method: "Call",
        status: "Check & Revert",
        notes: "Spoke regarding TDS shortfall. Client requested 2 days to verify with CA.",
        responseReceived: true,
        responseDetails: "Client said they will check with their CA and revert.",
        nextFollowUpDate: "2026-08-29"
      }
    ]
  },
  {
    id: "COMP003",
    name: "Manipal Digital Systems Private Limited",
    tan: "AAECM9196J",
    pan: "AAECM9196",
    gstin: "29AAECM9196J1ZU",
    fy: "FY 2023-24",
    tallyAmount: 890000.00,
    as26Amount: 950000.00,
    difference: -60000.00,
    status: "Excess Deduction",
    discrepancyType: "26AS Higher",
    isClean: true,
    contacts: {
      primary: { name: "Suresh Menon", designation: "Sr. Accountant", department: "Accounts", email: "suresh.m@manipaldigital.com", phone: "+91 97411 88990", type: "Primary" },
      alternates: []
    },
    followUpHistory: [
      {
        id: "FU004",
        date: "2026-08-22",
        contactPerson: "Suresh Menon",
        department: "Accounts",
        method: "WhatsApp",
        status: "TDS Paid",
        notes: "Client confirmed extra tax challan was deposited.",
        responseReceived: true,
        responseDetails: "Shared payment challan scan via WhatsApp.",
        nextFollowUpDate: ""
      }
    ]
  },
  {
    id: "COMP004",
    name: "Local Bandhan Private Limited",
    tan: "AAECL7814J",
    pan: "AAECL7814",
    gstin: "19AAECL7814J1ZV",
    fy: "FY 2023-24",
    tallyAmount: 320000.00,
    as26Amount: 0.00,
    difference: 320000.00,
    status: "Missing in 26AS",
    discrepancyType: "Non-Filing",
    isClean: false,
    contacts: {
      primary: { name: "Priya Das", designation: "HR Head", department: "Human Resources", email: "priya@localbandhan.com", phone: "+91 91630 11223", type: "Primary" },
      alternates: []
    },
    followUpHistory: [
      {
        id: "FU005",
        date: "2026-08-20",
        contactPerson: "Priya Das",
        department: "Human Resources",
        method: "Call",
        status: "HR Left",
        notes: "Informed that Priya Das left the organization last week. Need new contact.",
        responseReceived: true,
        responseDetails: "Receptionist informed HR has resigned.",
        nextFollowUpDate: "2026-08-27"
      }
    ]
  },
  {
    id: "COMP005",
    name: "Willow Stone Realty Private Limited",
    tan: "AACCW3153D",
    pan: "AACCW3153",
    gstin: "27AACCW3153D1ZQ",
    fy: "FY 2023-24",
    tallyAmount: 2100000.00,
    as26Amount: 1800000.00,
    difference: 300000.00,
    status: "Short Deduction",
    discrepancyType: "Section Mismatch",
    isClean: true,
    contacts: {
      primary: { name: "Vikram Mehta", designation: "VP Tax", department: "Finance", email: "vmehta@willowstone.com", phone: "+91 98210 99887", type: "Primary" },
      alternates: []
    },
    followUpHistory: [
      {
        id: "FU006",
        date: "2026-08-25",
        contactPerson: "Vikram Mehta",
        department: "Finance",
        method: "Email",
        status: "Mail Reply",
        notes: "Received confirmation of revised filing.",
        responseReceived: true,
        responseDetails: "Sent Form 16A correction acknowledgment.",
        nextFollowUpDate: ""
      }
    ]
  }
];

const INITIAL_IMPORT_HISTORY = [
  { id: "IMP001", dateTime: "2026-08-25 10:15 AM", fileName: "Tally_Ledger_Q4_2024.xlsx", source: "Tally", fy: "FY 2023-24", recordCount: 3764, status: "Success", importedBy: "Admin User" },
  { id: "IMP002", dateTime: "2026-08-25 10:30 AM", fileName: "Form26AS_AY2024-25.txt", source: "Form 26AS", fy: "FY 2023-24", recordCount: 4877, status: "Success", importedBy: "Admin User" }
];

const STATUS_CHECKLIST = [
  "Call Not Picked Up",
  "Call Tomorrow",
  "HR Left",
  "Form Received",
  "TDS Paid",
  "Check & Revert",
  "Mailed",
  "Mail Reply"
];

/* ================================================================== */
/*  MAIN TDS RECONCILIATION APPLICATION                              */
/* ================================================================== */
export default function TDSReconciliationApp() {
  // Navigation State (Exact 5 Tabs)
  const [activeTab, setActiveTab] = useState('reconciliation');

  // Master State with Synchronized Data Architecture
  const [companies, setCompanies] = useState(SAMPLE_COMPANIES);
  const [importHistory, setImportHistory] = useState(INITIAL_IMPORT_HISTORY);

  // Selected Detail Modal / Company View
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [companyForFollowUp, setCompanyForFollowUp] = useState(null);

  // Helper getters for Synchronized State
  const selectedCompany = useMemo(() => {
    return companies.find(c => c.id === selectedCompanyId) || null;
  }, [companies, selectedCompanyId]);

  // Derived Follow-Up List (Companies with at least 1 follow-up)
  const followUpCompanies = useMemo(() => {
    return companies.filter(c => c.followUpHistory && c.followUpHistory.length > 0);
  }, [companies]);

  // Sync / Action Handlers
  const handleAddFollowUp = useCallback((companyId, newFollowUp, updatedContact) => {
    setCompanies(prevCompanies => {
      return prevCompanies.map(comp => {
        if (comp.id === companyId) {
          const updatedHistory = [...(comp.followUpHistory || []), { ...newFollowUp, id: `FU_${Date.now()}` }];
          let updatedContacts = { ...comp.contacts };
          
          if (updatedContact && updatedContact.isNew) {
            updatedContacts.alternates = [...(updatedContacts.alternates || []), updatedContact.data];
          }

          return {
            ...comp,
            contacts: updatedContacts,
            followUpHistory: updatedHistory
          };
        }
        return comp;
      });
    });
  }, []);

  const handleUpdateCompanyContacts = useCallback((companyId, newPrimary, newAlternate) => {
    setCompanies(prev => prev.map(comp => {
      if (comp.id === companyId) {
        const alts = comp.contacts.alternates || [];
        return {
          ...comp,
          contacts: {
            primary: newPrimary || comp.contacts.primary,
            alternates: newAlternate ? [...alts, newAlternate] : alts
          }
        };
      }
      return comp;
    }));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* GLOBAL TOP NAVIGATION (EXACTLY 5 HORIZONTAL TABS) */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 text-white p-2 rounded-lg shadow">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-white leading-none">TDS Saarthi Workbench</h1>
                <p className="text-xs text-slate-400 mt-1">Enterprise Reconciliation & Client CRM</p>
              </div>
            </div>

            {/* Exactly 5 Tabs Navigation */}
            <nav className="flex space-x-1 sm:space-x-2">
              <NavButton
                id="dashboard"
                label="Dashboard"
                icon={<LayoutDashboard className="w-4 h-4" />}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              />
              <NavButton
                id="data-import"
                label="Data Import & Cleaning"
                icon={<UploadCloud className="w-4 h-4" />}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              />
              <NavButton
                id="reconciliation"
                label="Reconciliation"
                icon={<GitMerge className="w-4 h-4" />}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              />
              <NavButton
                id="followup-report"
                label="Follow-up Report"
                icon={<PhoneIcon className="w-4 h-4" />}
                badge={followUpCompanies.length}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              />
              <NavButton
                id="import-history"
                label="Import History"
                icon={<History className="w-4 h-4" />}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              />
            </nav>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && <DashboardTab companies={companies} />}
        {activeTab === 'data-import' && <DataImportCleaningTab companies={companies} setCompanies={setCompanies} setImportHistory={setImportHistory} />}
        {activeTab === 'reconciliation' && (
          <ReconciliationTab
            companies={companies}
            onSelectCompany={(id) => setSelectedCompanyId(id)}
            onOpenFollowUpModal={(comp) => {
              setCompanyForFollowUp(comp);
              setIsFollowUpModalOpen(true);
            }}
          />
        )}
        {activeTab === 'followup-report' && (
          <FollowUpReportTab
            companies={followUpCompanies}
            allCompanies={companies}
            onSelectCompany={(id) => setSelectedCompanyId(id)}
            onOpenFollowUpModal={(comp) => {
              setCompanyForFollowUp(comp);
              setIsFollowUpModalOpen(true);
            }}
          />
        )}
        {activeTab === 'import-history' && <ImportHistoryTab history={importHistory} />}
      </main>

      {/* COMPANY DETAIL DRAWER / MODAL */}
      {selectedCompany && (
        <CompanyDetailModal
          company={selectedCompany}
          onClose={() => setSelectedCompanyId(null)}
          onAddFollowUp={() => {
            setCompanyForFollowUp(selectedCompany);
            setIsFollowUpModalOpen(true);
          }}
          onUpdateContacts={handleUpdateCompanyContacts}
        />
      )}

      {/* FOLLOW-UP ENTRY FORM MODAL */}
      {isFollowUpModalOpen && companyForFollowUp && (
        <FollowUpFormModal
          company={companyForFollowUp}
          onClose={() => {
            setIsFollowUpModalOpen(false);
            setCompanyForFollowUp(null);
          }}
          onSubmit={(followUpData, contactData) => {
            handleAddFollowUp(companyForFollowUp.id, followUpData, contactData);
            setIsFollowUpModalOpen(false);
            setCompanyForFollowUp(null);
          }}
        />
      )}
    </div>
  );
}

/* ================================================================== */
/*  NAV BUTTON COMPONENT                                             */
/* ================================================================== */
function NavButton({ id, label, icon, activeTab, setActiveTab, badge }) {
  const isActive = activeTab === id;
  return (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center space-x-2 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
        isActive
          ? 'bg-blue-600 text-white shadow'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`}
    >
      {icon}
      <span className="hidden md:inline">{label}</span>
      {badge !== undefined && (
        <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
          isActive ? 'bg-white text-blue-700' : 'bg-slate-700 text-slate-200'
        }`}>
          {badge}
        </span>
      )}
    </button>
  );
}

/* ================================================================== */
/*  TAB 1: DASHBOARD                                                 */
/* ================================================================== */
function DashboardTab({ companies }) {
  const totals = useMemo(() => {
    let tallySum = 0;
    let as26Sum = 0;
    let mismatchCount = 0;

    companies.forEach(c => {
      tallySum += c.tallyAmount;
      as26Sum += c.as26Amount;
      if (Math.abs(c.difference) > 1) mismatchCount++;
    });

    return {
      tallySum,
      as26Sum,
      diffSum: tallySum - as26Sum,
      totalCount: companies.length,
      mismatchCount,
      cleanCount: companies.length - mismatchCount
    };
  }, [companies]);

  const chartData = [
    { name: 'Tally Total', amount: totals.tallySum },
    { name: '26AS Total', amount: totals.as26Sum }
  ];

  const pieData = [
    { name: 'Matched Position', value: totals.cleanCount, color: '#10B981' },
    { name: 'Discrepancy / Mismatch', value: totals.mismatchCount, color: '#EF4444' }
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900">Overall Reconciliation Dashboard</h2>
        <p className="text-sm text-slate-500 mt-0.5">High-level view of Tally vs Form 26AS alignment across all master records.</p>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Total Tally Amount</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">₹{totals.tallySum.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
          <p className="text-xs text-slate-500 mt-1">Booked ledger expenses</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Total Form 26AS Amount</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-2">₹{totals.as26Sum.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
          <p className="text-xs text-slate-500 mt-1">ITD Reported credits</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Net Reconciliation Difference</p>
          <p className={`text-2xl font-extrabold mt-2 ${totals.diffSum !== 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            ₹{Math.abs(totals.diffSum).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">{totals.diffSum >= 0 ? 'Short Deduction in 26AS' : 'Excess Credit in 26AS'}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Discrepancy Entities</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-2">{totals.mismatchCount} / {totals.totalCount}</p>
          <p className="text-xs text-slate-500 mt-1">{((totals.mismatchCount / totals.totalCount) * 100).toFixed(1)}% require investigation</p>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Total Amount Comparison</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Amount']} />
                <Bar dataKey="amount" fill="#3B82F6" radius={[6, 6, 0, 0]} barSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Reconciliation Status Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  TAB 2: DATA IMPORT & CLEANING                                    */
/* ================================================================== */
function DataImportCleaningTab({ companies, setCompanies, setImportHistory }) {
  const [tallyFile, setTallyFile] = useState(null);
  const [as26File, setAs26File] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSimulatedImport = (type) => {
    setIsProcessing(true);
    setTimeout(() => {
      const newHistoryEntry = {
        id: `IMP_${Date.now()}`,
        dateTime: new Date().toISOString().replace('T', ' ').substring(0, 16),
        fileName: type === 'Tally' ? (tallyFile ? tallyFile.name : 'Uploaded_Tally_Data.csv') : (as26File ? as26File.name : 'Uploaded_26AS_Data.txt'),
        source: type,
        fy: 'FY 2023-24',
        recordCount: Math.floor(Math.random() * 200) + 50,
        status: 'Success',
        importedBy: 'Current User'
      };

      setImportHistory(prev => [newHistoryEntry, ...prev]);
      setIsProcessing(false);
      alert(`${type} File imported successfully! History logged.`);
    }, 1000);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900">Data Import & Cleaning Workspace</h2>
        <p className="text-sm text-slate-500 mt-0.5">Import source ledgers and execute fuzzy matching & entity standardization.</p>
      </div>

      {/* WORKFLOW STEP INDICATOR */}
      <div className="flex items-center justify-center space-x-4 bg-slate-100 p-3 rounded-lg border border-slate-200">
        <span className="font-semibold text-blue-700 text-xs px-2.5 py-1 bg-blue-100 rounded-full">1. IMPORT</span>
        <ChevronRight className="w-4 h-4 text-slate-400" />
        <span className="font-semibold text-slate-700 text-xs px-2.5 py-1 bg-white rounded-full border border-slate-300">2. CLEAN</span>
        <ChevronRight className="w-4 h-4 text-slate-400" />
        <span className="font-semibold text-slate-700 text-xs px-2.5 py-1 bg-white rounded-full border border-slate-300">3. MATCH</span>
        <ChevronRight className="w-4 h-4 text-slate-400" />
        <span className="font-semibold text-slate-700 text-xs px-2.5 py-1 bg-white rounded-full border border-slate-300">4. RECONCILE</span>
      </div>

      {/* SECTION A: TWO SEPARATED IMPORT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* TALLY IMPORT CARD */}
        <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col justify-between hover:border-blue-400 transition-colors">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-lg">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">TALLY IMPORT</h3>
                <p className="text-xs text-slate-500">Dedicated Tally ledger upload area</p>
              </div>
            </div>

            <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200 mb-4">
              <div className="flex justify-between text-xs text-slate-600">
                <span>File Name:</span>
                <span className="font-medium text-slate-900">{tallyFile ? tallyFile.name : 'No file chosen'}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Supported Format:</span>
                <span className="font-medium text-slate-900">XLSX, CSV, XML</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Validation:</span>
                <span className="font-medium text-emerald-600">Ready for parse</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <input
              type="file"
              id="tally-upload"
              className="hidden"
              onChange={(e) => setTallyFile(e.target.files[0])}
            />
            <label
              htmlFor="tally-upload"
              className="w-full py-2 px-4 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer hover:bg-slate-100"
            >
              Choose Tally File
            </label>
            <button
              onClick={() => handleSimulatedImport('Tally')}
              disabled={isProcessing}
              className="w-full py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-2"
            >
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              <span>Upload Tally Data</span>
            </button>
          </div>
        </div>

        {/* FORM 26AS IMPORT CARD */}
        <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col justify-between hover:border-blue-400 transition-colors">
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-blue-100 text-blue-700 rounded-lg">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">FORM 26AS IMPORT</h3>
                <p className="text-xs text-slate-500">Dedicated Income Tax Portal upload area</p>
              </div>
            </div>

            <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200 mb-4">
              <div className="flex justify-between text-xs text-slate-600">
                <span>File Name:</span>
                <span className="font-medium text-slate-900">{as26File ? as26File.name : 'No file chosen'}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Supported Format:</span>
                <span className="font-medium text-slate-900">TXT, HTML, PDF</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Validation:</span>
                <span className="font-medium text-blue-600">Ready for parse</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <input
              type="file"
              id="as26-upload"
              className="hidden"
              onChange={(e) => setAs26File(e.target.files[0])}
            />
            <label
              htmlFor="as26-upload"
              className="w-full py-2 px-4 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer hover:bg-slate-100"
            >
              Choose Form 26AS File
            </label>
            <button
              onClick={() => handleSimulatedImport('Form 26AS')}
              disabled={isProcessing}
              className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-2"
            >
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              <span>Upload Form 26AS</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION B: DATA CLEANING & MATCHING */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Data Cleaning & Fuzzy Matching Queue</h3>
            <p className="text-xs text-slate-500">Standardize company names, handle TAN/PAN mappings, and confirm high-confidence matches.</p>
          </div>
          <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-full">
            1 Entity Pending Review
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <th className="p-3">Source Company Name</th>
                <th className="p-3">TAN / PAN</th>
                <th className="p-3">Matched Candidate</th>
                <th className="p-3 text-center">Confidence</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {companies.map((comp) => (
                <tr key={comp.id} className="hover:bg-slate-50">
                  <td className="p-3 font-semibold text-slate-900">{comp.name}</td>
                  <td className="p-3 text-slate-600">
                    <div>TAN: <span className="font-mono">{comp.tan}</span></div>
                    <div>PAN: <span className="font-mono">{comp.pan}</span></div>
                  </td>
                  <td className="p-3">
                    {comp.isClean ? (
                      <span className="text-emerald-700 font-medium flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Standardized</span>
                      </span>
                    ) : (
                      <span className="text-slate-700 font-medium">{comp.name} (Suggested)</span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${
                      comp.isClean ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {comp.isClean ? '100%' : '88% Match'}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    {!comp.isClean ? (
                      <button
                        onClick={() => {
                          setCompanies(prev => prev.map(c => c.id === comp.id ? { ...c, isClean: true } : c));
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded font-bold hover:bg-blue-700"
                      >
                        Save & Mark Clean
                      </button>
                    ) : (
                      <span className="text-slate-400 italic">Cleaned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  TAB 3: RECONCILIATION                                            */
/* ================================================================== */
function ReconciliationTab({ companies, onSelectCompany, onOpenFollowUpModal }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.tan.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.pan.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [companies, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Master Reconciliation Workspace</h2>
          <p className="text-sm text-slate-500 mt-0.5">Complete reconciliation position for all companies, regardless of follow-up status.</p>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Company Name, TAN, PAN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Matched">Matched</option>
            <option value="Short Deduction">Short Deduction</option>
            <option value="Excess Deduction">Excess Deduction</option>
            <option value="Missing in 26AS">Missing in 26AS</option>
          </select>
        </div>
      </div>

      {/* MASTER RECONCILIATION TABLE */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-xs font-semibold uppercase tracking-wider">
                <th className="p-3">Company Details</th>
                <th className="p-3">TAN / PAN</th>
                <th className="p-3 text-right">Tally Amount</th>
                <th className="p-3 text-right">26AS Amount</th>
                <th className="p-3 text-right">Difference</th>
                <th className="p-3 text-center">Reconciled Status</th>
                <th className="p-3">Contact Person</th>
                <th className="p-3 text-center">Follow-up Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredCompanies.map((comp) => {
                const latestFollowUp = comp.followUpHistory && comp.followUpHistory.length > 0
                  ? comp.followUpHistory[comp.followUpHistory.length - 1]
                  : null;

                return (
                  <tr key={comp.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-semibold text-slate-900">
                      <button
                        onClick={() => onSelectCompany(comp.id)}
                        className="text-blue-600 hover:underline text-left font-bold"
                      >
                        {comp.name}
                      </button>
                      <div className="text-[10px] text-slate-500 font-normal">{comp.fy}</div>
                    </td>
                    <td className="p-3 font-mono text-slate-600">
                      <div>{comp.tan}</div>
                      <div className="text-[10px] text-slate-400">{comp.pan}</div>
                    </td>
                    <td className="p-3 text-right font-medium">₹{comp.tallyAmount.toLocaleString('en-IN')}</td>
                    <td className="p-3 text-right font-medium text-blue-600">₹{comp.as26Amount.toLocaleString('en-IN')}</td>
                    <td className={`p-3 text-right font-bold ${comp.difference === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      ₹{Math.abs(comp.difference).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        comp.status === 'Matched' ? 'bg-emerald-100 text-emerald-800' :
                        comp.status === 'Short Deduction' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {comp.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-800">{comp.contacts.primary.name}</div>
                      <div className="text-[10px] text-slate-500">{comp.contacts.primary.phone}</div>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => onOpenFollowUpModal(comp)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center justify-center space-x-1 mx-auto"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Follow Up</span>
                      </button>
                      {latestFollowUp && (
                        <div className="text-[10px] text-slate-500 mt-1">
                          Last: <span className="font-semibold text-slate-700">{latestFollowUp.status}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  TAB 4: FOLLOW-UP REPORT (WORK QUEUE & HISTORY)                   */
/* ================================================================== */
function FollowUpReportTab({ companies, allCompanies, onSelectCompany, onOpenFollowUpModal }) {
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [periodFilter, setPeriodFilter] = useState('Current Month');
  const [isSelectCompanyOpen, setIsSelectCompanyOpen] = useState(false);

  // Toggle status checklist filter
  const toggleStatus = (status) => {
    setSelectedStatuses(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  // Filter follow-up records based on status checklist
  const filteredFollowUps = useMemo(() => {
    return companies.filter(comp => {
      const latest = comp.followUpHistory[comp.followUpHistory.length - 1];
      if (!latest) return false;

      if (selectedStatuses.length > 0) {
        return selectedStatuses.includes(latest.status);
      }
      return true;
    });
  }, [companies, selectedStatuses]);

  // Operational Summary KPI Cards
  const kpis = useMemo(() => {
    let pendingResp = 0;
    let notPicked = 0;
    let checkRevert = 0;
    let tdsPaid = 0;

    companies.forEach(comp => {
      const latest = comp.followUpHistory[comp.followUpHistory.length - 1];
      if (latest) {
        if (!latest.responseReceived) pendingResp++;
        if (latest.status === 'Call Not Picked Up') notPicked++;
        if (latest.status === 'Check & Revert') checkRevert++;
        if (latest.status === 'TDS Paid') tdsPaid++;
      }
    });

    return {
      totalFollowedUp: companies.length,
      pendingResp,
      notPicked,
      checkRevert,
      tdsPaid
    };
  }, [companies]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Follow-up Work Queue & History Report</h2>
          <p className="text-sm text-slate-500 mt-0.5">Specific queue of companies where follow-up activity has been recorded. Manage responses and avoid client irritation.</p>
        </div>

        <button
          onClick={() => setIsSelectCompanyOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Follow-up</span>
        </button>
      </div>

      {/* OPERATIONAL KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Total Followed Up</p>
          <p className="text-xl font-black text-slate-900 mt-1">{kpis.totalFollowedUp}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-bold text-amber-600 uppercase">Pending Response</p>
          <p className="text-xl font-black text-amber-600 mt-1">{kpis.pendingResp}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-bold text-rose-600 uppercase">Call Not Picked Up</p>
          <p className="text-xl font-black text-rose-600 mt-1">{kpis.notPicked}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-bold text-blue-600 uppercase">Check & Revert</p>
          <p className="text-xl font-black text-blue-600 mt-1">{kpis.checkRevert}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-bold text-emerald-600 uppercase">TDS Paid / Form Recd</p>
          <p className="text-xl font-black text-emerald-600 mt-1">{kpis.tdsPaid}</p>
        </div>
      </div>

      {/* FILTER BAR WITH STATUS CHECKLIST & PERIOD FILTER */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Follow-up Status Checklist Filter:</span>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500">Period:</span>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-1 text-xs font-medium focus:ring-1 focus:ring-blue-500"
            >
              <option value="Current Year">Current Year</option>
              <option value="Current Quarter">Current Quarter</option>
              <option value="Current Month">Current Month</option>
            </select>
          </div>
        </div>

        {/* STATUS CHECKLIST BADGES */}
        <div className="flex flex-wrap gap-2">
          {STATUS_CHECKLIST.map((status) => {
            const isChecked = selectedStatuses.includes(status);
            return (
              <label
                key={status}
                onClick={() => toggleStatus(status)}
                className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border flex items-center space-x-1.5 ${
                  isChecked
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {}}
                  className="hidden"
                />
                <span>{status}</span>
              </label>
            );
          })}
          {selectedStatuses.length > 0 && (
            <button
              onClick={() => setSelectedStatuses([])}
              className="text-xs text-rose-600 underline font-medium px-2 py-1"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* FOLLOW-UP REPORT TABLE */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800 text-white text-xs font-semibold uppercase tracking-wider">
                <th className="p-3">Company</th>
                <th className="p-3">Contact Person</th>
                <th className="p-3">Department</th>
                <th className="p-3">Last Contacted</th>
                <th className="p-3">Method</th>
                <th className="p-3">Client Response</th>
                <th className="p-3">Current Status</th>
                <th className="p-3">Next Follow-up</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredFollowUps.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500 italic">
                    No follow-up records found matching the selected status filters.
                  </td>
                </tr>
              ) : (
                filteredFollowUps.map((comp) => {
                  const latest = comp.followUpHistory[comp.followUpHistory.length - 1];
                  return (
                    <tr key={comp.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 font-bold text-slate-900">
                        <button
                          onClick={() => onSelectCompany(comp.id)}
                          className="text-blue-600 hover:underline text-left font-bold"
                        >
                          {comp.name}
                        </button>
                        <div className="text-[10px] text-slate-400 font-mono">{comp.tan}</div>
                      </td>
                      <td className="p-3 font-medium text-slate-800">{latest.contactPerson}</td>
                      <td className="p-3 text-slate-600">{latest.department || 'N/A'}</td>
                      <td className="p-3 text-slate-700 font-medium">{latest.date}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold border border-slate-200">
                          {latest.method}
                        </span>
                      </td>
                      <td className="p-3 text-slate-800 max-w-xs truncate" title={latest.responseDetails || 'No response'}>
                        {latest.responseDetails || <span className="text-slate-400 italic">Pending Response</span>}
                      </td>
                      <td className="p-3">
                        <span className="px-2.5 py-1 bg-blue-100 text-blue-800 font-extrabold rounded-full text-[11px]">
                          {latest.status}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-amber-700">
                        {latest.nextFollowUpDate || <span className="text-slate-400 font-normal">None</span>}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => onOpenFollowUpModal(comp)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold border border-slate-300 shadow-sm"
                        >
                          + Follow Up
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SELECT COMPANY MODAL (FOR ADD FOLLOW-UP FROM REPORT) */}
      {isSelectCompanyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900">Select Company to Follow Up</h3>
              <button onClick={() => setIsSelectCompanyOpen(false)} className="text-slate-400 hover:text-slate-600">
                <CircleX className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">Choose a company from master reconciliation list to record interaction:</p>
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {allCompanies.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setIsSelectCompanyOpen(false);
                    onOpenFollowUpModal(c);
                  }}
                  className="p-3 hover:bg-blue-50 cursor-pointer flex justify-between items-center transition-colors"
                >
                  <div>
                    <div className="font-bold text-xs text-slate-900">{c.name}</div>
                    <div className="text-[10px] text-slate-500">TAN: {c.tan}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/*  TAB 5: IMPORT HISTORY                                            */
/* ================================================================== */
function ImportHistoryTab({ history }) {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900">Import History Log</h2>
        <p className="text-sm text-slate-500 mt-0.5">Audit trail of all Tally and Form 26AS data uploads processed into the workbench.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-xs font-semibold uppercase tracking-wider">
                <th className="p-3">Import Date / Time</th>
                <th className="p-3">File Name</th>
                <th className="p-3">Source Type</th>
                <th className="p-3">Financial Year</th>
                <th className="p-3 text-right">Record Count</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Imported By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {history.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-3 font-medium text-slate-800">{item.dateTime}</td>
                  <td className="p-3 font-bold text-blue-600">{item.fileName}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                      item.source === 'Tally' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {item.source}
                    </span>
                  </td>
                  <td className="p-3 text-slate-700">{item.fy}</td>
                  <td className="p-3 text-right font-mono font-medium">{item.recordCount.toLocaleString()}</td>
                  <td className="p-3 text-center">
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-3 text-slate-600">{item.importedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  COMPANY DETAIL DRAWER / MODAL (RECONCILIATION DETAIL)            */
/* ================================================================== */
function CompanyDetailModal({ company, onClose, onAddFollowUp, onUpdateContacts }) {
  const [activeSubTab, setActiveSubTab] = useState('info');
  const [showAddAltContact, setShowAddAltContact] = useState(false);
  const [newAltContact, setNewAltContact] = useState({ name: '', designation: '', department: '', email: '', phone: '' });

  const latestFollowUp = company.followUpHistory && company.followUpHistory.length > 0
    ? company.followUpHistory[company.followUpHistory.length - 1]
    : null;

  const handleSaveAltContact = (e) => {
    e.preventDefault();
    onUpdateContacts(company.id, null, { ...newAltContact, type: 'Alternate' });
    setShowAddAltContact(false);
    setNewAltContact({ name: '', designation: '', department: '', email: '', phone: '' });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* MODAL HEADER */}
        <div className="bg-slate-900 text-white p-5 flex justify-between items-start">
          <div>
            <h2 className="text-lg font-bold">{company.name}</h2>
            <div className="flex items-center space-x-3 text-xs text-slate-300 mt-1">
              <span>TAN: <strong className="font-mono">{company.tan}</strong></span>
              <span>•</span>
              <span>PAN: <strong className="font-mono">{company.pan}</strong></span>
              <span>•</span>
              <span>{company.fy}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white">
            <CircleX className="w-6 h-6" />
          </button>
        </div>

        {/* RECONCILIATION SUMMARY BANNER */}
        <div className="bg-slate-100 p-4 border-b border-slate-200 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-white p-2 rounded border border-slate-200">
            <span className="text-slate-500 block">Tally Amount</span>
            <span className="font-bold text-slate-900">₹{company.tallyAmount.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white p-2 rounded border border-slate-200">
            <span className="text-slate-500 block">Form 26AS Amount</span>
            <span className="font-bold text-blue-600">₹{company.as26Amount.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white p-2 rounded border border-slate-200">
            <span className="text-slate-500 block">Difference</span>
            <span className={`font-bold ${company.difference === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              ₹{Math.abs(company.difference).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* LATEST FOLLOW-UP CONTEXT BANNER */}
        {latestFollowUp && (
          <div className="bg-amber-50 border-b border-amber-200 p-3 px-5 text-xs text-amber-900 flex justify-between items-center">
            <div>
              <span className="font-bold">Follow-up Status: </span>
              <span className="bg-amber-200 font-extrabold px-2 py-0.5 rounded">{latestFollowUp.status}</span>
              <span className="ml-2 font-medium text-amber-800">| Last Contact: {latestFollowUp.date}</span>
            </div>
            {latestFollowUp.nextFollowUpDate && (
              <span className="font-bold text-amber-900">Next Follow-up: {latestFollowUp.nextFollowUpDate}</span>
            )}
          </div>
        )}

        {/* SUB TABS */}
        <div className="flex border-b border-slate-200 bg-white px-5">
          <button
            onClick={() => setActiveSubTab('info')}
            className={`py-3 px-4 text-xs font-bold border-b-2 ${
              activeSubTab === 'info' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            Company & Contact Details
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center space-x-1 ${
              activeSubTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            <span>Follow-up History Timeline</span>
            <span className="bg-slate-200 px-1.5 py-0.5 rounded-full text-[10px] text-slate-700">
              {company.followUpHistory ? company.followUpHistory.length : 0}
            </span>
          </button>
        </div>

        {/* BODY CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {activeSubTab === 'info' ? (
            <div className="space-y-6">
              {/* PRIMARY CONTACT SECTION */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <h4 className="text-xs font-bold uppercase text-slate-700 flex items-center space-x-1">
                    <UserIcon className="w-4 h-4 text-blue-600" />
                    <span>Primary Contact</span>
                  </h4>
                  <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">Primary</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><span className="text-slate-500">Name:</span> <p className="font-bold text-slate-900">{company.contacts.primary.name}</p></div>
                  <div><span className="text-slate-500">Designation:</span> <p className="font-medium text-slate-800">{company.contacts.primary.designation}</p></div>
                  <div><span className="text-slate-500">Department:</span> <p className="font-medium text-slate-800">{company.contacts.primary.department}</p></div>
                  <div><span className="text-slate-500">Phone:</span> <p className="font-mono text-slate-800">{company.contacts.primary.phone}</p></div>
                  <div className="col-span-2"><span className="text-slate-500">Email:</span> <p className="font-medium text-blue-600">{company.contacts.primary.email}</p></div>
                </div>
              </div>

              {/* ALTERNATE CONTACTS SECTION */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold uppercase text-slate-700">Alternate Contacts</h4>
                  <button
                    onClick={() => setShowAddAltContact(!showAddAltContact)}
                    className="text-xs text-blue-600 font-bold hover:underline flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Alternate Contact</span>
                  </button>
                </div>

                {showAddAltContact && (
                  <form onSubmit={handleSaveAltContact} className="bg-blue-50 p-4 rounded-xl border border-blue-200 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text" placeholder="Name *" required
                        value={newAltContact.name} onChange={(e) => setNewAltContact({ ...newAltContact, name: e.target.value })}
                        className="p-2 border rounded"
                      />
                      <input
                        type="text" placeholder="Designation"
                        value={newAltContact.designation} onChange={(e) => setNewAltContact({ ...newAltContact, designation: e.target.value })}
                        className="p-2 border rounded"
                      />
                      <input
                        type="text" placeholder="Department"
                        value={newAltContact.department} onChange={(e) => setNewAltContact({ ...newAltContact, department: e.target.value })}
                        className="p-2 border rounded"
                      />
                      <input
                        type="text" placeholder="Phone"
                        value={newAltContact.phone} onChange={(e) => setNewAltContact({ ...newAltContact, phone: e.target.value })}
                        className="p-2 border rounded"
                      />
                      <input
                        type="email" placeholder="Email" className="p-2 border rounded col-span-2"
                        value={newAltContact.email} onChange={(e) => setNewAltContact({ ...newAltContact, email: e.target.value })}
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <button type="button" onClick={() => setShowAddAltContact(false)} className="px-3 py-1 bg-slate-200 rounded">Cancel</button>
                      <button type="submit" className="px-3 py-1 bg-blue-600 text-white font-bold rounded">Save Contact</button>
                    </div>
                  </form>
                )}

                {company.contacts.alternates && company.contacts.alternates.length > 0 ? (
                  company.contacts.alternates.map((alt, idx) => (
                    <div key={idx} className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs grid grid-cols-2 gap-2">
                      <div><span className="text-slate-500">Name:</span> <p className="font-bold">{alt.name}</p></div>
                      <div><span className="text-slate-500">Dept:</span> <p>{alt.department}</p></div>
                      <div><span className="text-slate-500">Phone:</span> <p>{alt.phone}</p></div>
                      <div><span className="text-slate-500">Email:</span> <p className="text-blue-600">{alt.email}</p></div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">No alternate contacts added yet.</p>
                )}
              </div>
            </div>
          ) : (
            /* HISTORICAL TIMELINE */
            <div className="space-y-4">
              {!company.followUpHistory || company.followUpHistory.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-8">No follow-ups recorded yet for this company.</p>
              ) : (
                <div className="relative border-l-2 border-slate-200 ml-4 space-y-6">
                  {company.followUpHistory.map((fu, idx) => (
                    <div key={fu.id || idx} className="relative pl-6">
                      <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-blue-600 border-2 border-white" />
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                        <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                          <span className="font-bold text-slate-900">{fu.date}</span>
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-extrabold rounded-full text-[10px]">
                            {fu.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-slate-600">
                          <div>Contact: <span className="font-semibold text-slate-800">{fu.contactPerson}</span></div>
                          <div>Method: <span className="font-semibold text-slate-800">{fu.method}</span></div>
                        </div>
                        <div>
                          <span className="text-slate-500 font-semibold block">Notes:</span>
                          <p className="text-slate-800 bg-white p-2 rounded border border-slate-100">{fu.notes}</p>
                        </div>
                        {fu.responseReceived && (
                          <div className="bg-emerald-50 p-2 rounded border border-emerald-200 text-emerald-900">
                            <span className="font-bold block">Client Response:</span>
                            <p>{fu.responseDetails}</p>
                          </div>
                        )}
                        {fu.nextFollowUpDate && (
                          <div className="text-amber-800 font-bold">
                            Next Follow-up Scheduled: {fu.nextFollowUpDate}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* MODAL FOOTER ACTION */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <button onClick={onClose} className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100">
            Close
          </button>
          <button
            onClick={() => {
              onClose();
              onAddFollowUp();
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow flex items-center space-x-1"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Follow-up</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  FOLLOW-UP ENTRY FORM MODAL                                       */
/* ================================================================== */
function FollowUpFormModal({ company, onClose, onSubmit }) {
  const [selectedContactOption, setSelectedContactOption] = useState('primary');
  const [newContactData, setNewContactData] = useState({ name: '', designation: '', department: '', email: '', phone: '' });

  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [method, setMethod] = useState('Call');
  const [notes, setNotes] = useState('');
  const [responseReceived, setResponseReceived] = useState(true);
  const [responseDetails, setResponseDetails] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [status, setStatus] = useState('Check & Revert');

  const handleSubmit = (e) => {
    e.preventDefault();

    let contactPersonName = company.contacts.primary.name;
    let department = company.contacts.primary.department;
    let isNewContact = false;

    if (selectedContactOption === 'new') {
      contactPersonName = newContactData.name;
      department = newContactData.department;
      isNewContact = true;
    } else if (selectedContactOption.startsWith('alt_')) {
      const idx = parseInt(selectedContactOption.split('_')[1], 10);
      const alt = company.contacts.alternates[idx];
      contactPersonName = alt.name;
      department = alt.department;
    }

    const followUpPayload = {
      date,
      contactPerson: contactPersonName,
      department,
      method,
      status,
      notes,
      responseReceived,
      responseDetails,
      nextFollowUpDate
    };

    const contactPayload = isNewContact ? { isNew: true, data: { ...newContactData, type: 'Alternate' } } : null;

    onSubmit(followUpPayload, contactPayload);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-sm">Record Real-World Interaction</h3>
            <p className="text-xs text-slate-400">{company.name} ({company.tan})</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <CircleX className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* CONTACT SELECTION */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">Select Contact Person *</label>
            <select
              value={selectedContactOption}
              onChange={(e) => setSelectedContactOption(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded font-medium text-slate-800 focus:ring-1 focus:ring-blue-500"
            >
              <option value="primary">Primary: {company.contacts.primary.name} ({company.contacts.primary.department})</option>
              {company.contacts.alternates && company.contacts.alternates.map((alt, i) => (
                <option key={i} value={`alt_${i}`}>Alternate: {alt.name} ({alt.department})</option>
              ))}
              <option value="new">+ Add New Contact Person</option>
            </select>
          </div>

          {/* NEW CONTACT INPUT FIELDS */}
          {selectedContactOption === 'new' && (
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 grid grid-cols-2 gap-2">
              <input
                type="text" placeholder="Full Name *" required
                value={newContactData.name} onChange={(e) => setNewContactData({ ...newContactData, name: e.target.value })}
                className="p-1.5 border rounded"
              />
              <input
                type="text" placeholder="Designation"
                value={newContactData.designation} onChange={(e) => setNewContactData({ ...newContactData, designation: e.target.value })}
                className="p-1.5 border rounded"
              />
              <input
                type="text" placeholder="Department"
                value={newContactData.department} onChange={(e) => setNewContactData({ ...newContactData, department: e.target.value })}
                className="p-1.5 border rounded"
              />
              <input
                type="text" placeholder="Phone"
                value={newContactData.phone} onChange={(e) => setNewContactData({ ...newContactData, phone: e.target.value })}
                className="p-1.5 border rounded"
              />
              <input
                type="email" placeholder="Email" className="p-1.5 border rounded col-span-2"
                value={newContactData.email} onChange={(e) => setNewContactData({ ...newContactData, email: e.target.value })}
              />
            </div>
          )}

          {/* FOLLOW UP DETAILS */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">Date of Contact *</label>
              <input
                type="date" required value={date} onChange={(e) => setDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="font-bold text-slate-800 block mb-1">Interaction Method *</label>
              <select
                value={method} onChange={(e) => setMethod(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded font-medium"
              >
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-800 block mb-1">Follow-up Status (Checklist Category) *</label>
            <select
              value={status} onChange={(e) => setStatus(e.target.value)}
              className="w-full p-2 border border-blue-500 bg-blue-50/50 rounded font-bold text-blue-900"
            >
              {STATUS_CHECKLIST.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-800 block mb-1">Notes / Discussion Details</label>
            <textarea
              rows={2} placeholder="Free-text notes about what was discussed..."
              value={notes} onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded"
            />
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox" id="resp-rec"
                checked={responseReceived} onChange={(e) => setResponseReceived(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <label htmlFor="resp-rec" className="font-bold text-slate-800">Response Received from Client?</label>
            </div>

            {responseReceived && (
              <div>
                <label className="font-bold text-slate-700 block mb-1">Client Response Details</label>
                <textarea
                  rows={2} placeholder="Example: Client said they will check with their CA and revert."
                  value={responseDetails} onChange={(e) => setResponseDetails(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded"
                />
              </div>
            )}
          </div>

          <div>
            <label className="font-bold text-slate-800 block mb-1">Next Follow-up Date (Optional)</label>
            <input
              type="date" value={nextFollowUpDate} onChange={(e) => setNextFollowUpDate(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded"
            />
          </div>

          <div className="flex justify-end space-x-2 border-t border-slate-200 pt-3">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded font-semibold text-slate-600 hover:bg-slate-100">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded shadow">
              Save Follow-up
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}