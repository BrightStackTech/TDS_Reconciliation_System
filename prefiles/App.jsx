import React, { useState, useMemo, useCallback } from 'react';
import {
  LayoutDashboard, UploadCloud, GitMerge, Table2, AlertTriangle, PhoneCall,
  FileBarChart, History, ShieldCheck, Search, X, Check, ChevronDown,
  ChevronRight, Download, Building2, FileText, Bell, Loader2, Sparkles,
  ArrowUp, ArrowDown, Minus, Mail, Phone as PhoneIcon, User as UserIcon,
  Calendar, Clock, CircleCheck, CircleX, Info, Plus
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import Papa from 'papaparse';

/* ------------------------------------------------------------------ */
/* Design tokens                                                       */
/* ------------------------------------------------------------------ */

const COLORS = {
  bg: '#F4F5F8',
  surface: '#FFFFFF',
  sidebar: '#12172B',
  sidebarActive: '#1D2440',
  gold: '#B8862F',
  goldSoft: '#EFDCB0',
  textPrimary: '#101828',
  textSecondary: '#667085',
  textMuted: '#98A2B3',
  border: '#E4E7EC',
  tally: '#3538CD',
  as26: '#B8862F',
  saarthi: '#0E7490',
  match: { text: '#067647', bg: '#ECFDF3', border: '#ABEFC6' },
  less: { text: '#B42318', bg: '#FEF3F2', border: '#FECDCA' },
  excess: { text: '#B54708', bg: '#FFFAEB', border: '#FEDF89' },
  missing: { text: '#475467', bg: '#F2F4F7', border: '#D0D5DD' },
  pending: { text: '#854D0E', bg: '#FEF9C3', border: '#FDE68A' },
  resolved: { text: '#3538CD', bg: '#EEF4FF', border: '#C7D7FE' },
};

const STATUS_META = {
  'MATCH': { label: 'Match', c: COLORS.match },
  'LESS': { label: 'Less', c: COLORS.less },
  'EXCESS': { label: 'Excess', c: COLORS.excess },
  'MISSING': { label: 'Missing', c: COLORS.missing },
  'PENDING REVIEW': { label: 'Pending Review', c: COLORS.pending },
  'RESOLVED': { label: 'Resolved', c: COLORS.resolved },
  'NOT APPLICABLE': { label: 'Not Applicable', c: COLORS.missing },
};

const RESOLUTION_REASONS = [
  'TDS not deducted', 'TDS deducted but not reflected in 26AS',
  'TDS incorrectly recorded in Tally', 'Wrong TAN', 'Duplicate entry',
  'Timing difference', 'Invoice mismatch', 'Client correction required',
  'Data import error', 'Other',
];
const CONTACT_METHODS = ['Email', 'Phone', 'WhatsApp', 'Other'];
const FOLLOWUP_STATUSES = ['Pending', 'Response Received', 'Correction Expected', 'Resolved', 'Not Resolved', 'No Response'];
const FY_OPTIONS = ['FY 2025-26', 'FY 2024-25', 'FY 2023-24'];
const SOURCE_OPTIONS = ['Tally', 'Form 26AS', 'Saarthi 360'];

const TODAY = new Date('2026-08-20T00:00:00');

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function fmtINR(n) {
  const v = Math.round(n || 0);
  return '₹' + v.toLocaleString('en-IN');
}
function fmtDate(d) {
  if (!d) return '—';
  const dt = typeof d === 'string' ? new Date(d) : d;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtDateTime(d) {
  const dt = typeof d === 'string' ? new Date(d) : d;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ', ' + dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
function daysBetween(a, b) {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
function computeStatus(tally, as26, tolerance = 500) {
  if (tally === 0 && as26 === 0) return 'NOT APPLICABLE';
  if (tally === 0 || as26 === 0) return 'MISSING';
  const diff = tally - as26;
  if (Math.abs(diff) <= tolerance) return 'MATCH';
  return diff > 0 ? 'EXCESS' : 'LESS';
}
function getStatus(c) {
  if (c.matchStatus === 'review') return 'PENDING REVIEW';
  if (c.matchStatus === 'rejected') return 'NOT APPLICABLE';
  return computeStatus(c.tally, c.form26as);
}
function displayStatus(c) {
  if (c.resolved) return 'RESOLVED';
  return getStatus(c);
}
function priorityOf(absDiff) {
  if (absDiff >= 20000) return 'High';
  if (absDiff >= 5000) return 'Medium';
  return 'Low';
}
function agingBucket(days) {
  if (days <= 7) return '0-7 days';
  if (days <= 30) return '8-30 days';
  if (days <= 60) return '31-60 days';
  return '60+ days';
}
function filterByFY(list, fy) {
  return fy === 'All' ? list : list.filter(c => c.fy === fy);
}
function normalizeName(name = '') {
  return name.toUpperCase()
    .replace(/PRIVATE LIMITED|PVT\.?\s*LTD\.?|LIMITED|LTD\.?|PVT\.?|CORPORATION|CORP\.?|CO\.?/g, '')
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function nameSimilarity(a, b) {
  const na = normalizeName(a), nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const setA = new Set(na.split(' ')), setB = new Set(nb.split(' '));
  const inter = [...setA].filter(x => setB.has(x)).length;
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : inter / union;
}
function bestMatch(rawName, list) {
  let best = null, bestScore = 0;
  list.forEach(c => {
    const score = nameSimilarity(rawName, c.name);
    if (score > bestScore) { bestScore = score; best = c; }
  });
  return { company: best, score: bestScore };
}
function exportCSV(filename, rows) {
  if (!rows || rows.length === 0) return;
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */
/* Mock data generation                                                */
/* ------------------------------------------------------------------ */

const RAW_COMPANIES = [
  { id: 'c01', name: 'Bhavya Textiles Pvt Ltd', tan: 'MUMB12345C', pan: 'AABCB1234C', contact: 'Rajesh Mehta', email: 'accounts@bhavyatextiles.in', phone: '+91 98200 11223', fy: 'FY 2025-26', tally: 125000, form26as: 125000, saarthi: 125000, matchConfidence: 99, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 2 },
  { id: 'c02', name: 'Shree Ganesh Enterprises', tan: 'DELI22456D', pan: 'AAOCS5678E', contact: 'Priya Sharma', email: 'finance@shreeganesh.co.in', phone: '+91 98110 44556', fy: 'FY 2025-26', tally: 84000, form26as: 108500, saarthi: 84000, matchConfidence: 96, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 3, openedDaysAgo: 5 },
  { id: 'c03', name: 'Om Sai Industries', tan: 'PUNE33678F', pan: 'AABCO9012F', contact: 'Anil Kumar', email: 'accounts@omsaiind.in', phone: '+91 98220 55667', fy: 'FY 2025-26', tally: 46200, form26as: 46200, saarthi: 46200, matchConfidence: 98, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 2, openedDaysAgo: 1 },
  { id: 'c04', name: 'Vishwakarma Steel Corporation', tan: 'AHMD44789G', pan: 'AABCV3456G', contact: 'Sunita Rao', email: 'accounts@vishwakarmasteel.in', phone: '+91 98250 66778', fy: 'FY 2025-26', tally: 210000, form26as: 192000, saarthi: 210000, matchConfidence: 95, matchMethod: 'PAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 12 },
  { id: 'c05', name: 'Lakshmi Trading Co', tan: 'CHEN55890H', pan: 'AABCL7890H', contact: 'Vikram Singh', email: 'accounts@lakshmitrading.in', phone: '+91 98410 77889', fy: 'FY 2024-25', tally: 63400, form26as: 63400, saarthi: 63400, matchConfidence: 99, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 2, openedDaysAgo: 3 },
  { id: 'c06', name: 'Radhe Krishna Exports', tan: 'SURT66901I', pan: 'AABCR2345I', contact: 'Neha Joshi', email: 'accounts@radhekrishnaexp.in', phone: '+91 98790 88990', fy: 'FY 2025-26', tally: 0, form26as: 38750, saarthi: 0, matchConfidence: 91, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 1, openedDaysAgo: 45 },
  { id: 'c07', name: 'Mahalaxmi Fabrics Pvt Ltd', tan: 'NAGP77012J', pan: 'AABCM4567J', contact: 'Suresh Iyer', email: 'finance@mahalaxmifabrics.in', phone: '+91 98230 99001', fy: 'FY 2025-26', tally: 72300, form26as: 97000, saarthi: 72300, matchConfidence: 97, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 3, openedDaysAgo: 3 },
  { id: 'c08', name: 'Trimurti Logistics Pvt Ltd', tan: 'JAIP88123K', pan: 'AABCT6789K', contact: 'Kavita Nair', email: 'accounts@trimurtilogistics.in', phone: '+91 98290 10112', fy: 'FY 2025-26', tally: 55600, form26as: 55600, saarthi: 55600, matchConfidence: 98, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 2, openedDaysAgo: 1 },
  { id: 'c09', name: 'Sanskar Infra Developers Pvt Ltd', tan: 'INDR99234L', pan: 'AABCS8901L', contact: 'Manoj Gupta', email: 'accounts@sanskarinfra.in', phone: '+91 98270 21223', fy: 'FY 2025-26', tally: 115000, form26as: 115000, saarthi: 115000, matchConfidence: 64, matchMethod: 'Name', matchStatus: 'review', invoiceCount: 3, openedDaysAgo: 20, rawTallyName: 'Sanskaar Infra Developer' },
  { id: 'c10', name: 'Ashirwad Chemicals Ltd', tan: 'LUDH10345M', pan: 'AABCA1235M', contact: 'Deepa Menon', email: 'finance@ashirwadchem.in', phone: '+91 98150 32234', fy: 'FY 2025-26', tally: 148000, form26as: 129500, saarthi: 148000, matchConfidence: 93, matchMethod: 'PAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 65 },
  { id: 'c11', name: 'Ganpati Plastics Pvt Ltd', tan: 'RAJK11456N', pan: 'AABCG2346N', contact: 'Arjun Reddy', email: 'accounts@ganpatiplastics.in', phone: '+91 98980 43345', fy: 'FY 2025-26', tally: 39800, form26as: 39800, saarthi: 39800, matchConfidence: 98, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 2, openedDaysAgo: 4 },
  { id: 'c12', name: 'Shivam Enterprises', tan: 'NASI12567O', pan: 'AABCS3457O', contact: 'Pooja Agarwal', email: 'accounts@shivamenterprises.in', phone: '+91 98600 54456', fy: 'FY 2025-26', tally: 61200, form26as: 76900, saarthi: 61200, matchConfidence: 95, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 3, openedDaysAgo: 34, resolved: true, resolution: { reason: 'Timing difference', remarks: 'TDS was deposited by the deductor in the following quarter; confirmed matching challan reference from client.', resolvedBy: 'Kavita Nair (Accounts Manager)', resolvedAt: '2026-08-05T14:20:00' } },
  { id: 'c13', name: 'Krishna Automotive Pvt Ltd', tan: 'VDOD13678P', pan: 'AABCK4568P', contact: 'Ramesh Patel', email: 'accounts@krishnaauto.in', phone: '+91 98980 65567', fy: 'FY 2025-26', tally: 234500, form26as: 234500, saarthi: 234500, matchConfidence: 99, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 2 },
  { id: 'c14', name: 'Vardhman Textiles Mills', tan: 'COIM14789Q', pan: 'AABCV5679Q', contact: 'Sneha Desai', email: 'finance@vardhmantextiles.in', phone: '+91 98430 76678', fy: 'FY 2024-25', tally: 176000, form26as: 158200, saarthi: 176000, matchConfidence: 94, matchMethod: 'PAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 28 },
  { id: 'c15', name: 'Suryakiran Solar Pvt Ltd', tan: 'BHOP15890R', pan: 'AABCS6780R', contact: 'Amit Verma', email: 'accounts@suryakiransolar.in', phone: '+91 98270 87789', fy: 'FY 2025-26', tally: 88400, form26as: 88400, saarthi: 88400, matchConfidence: 99, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 3, openedDaysAgo: 1 },
  { id: 'c16', name: 'Nakshatra Jewellers Pvt Ltd', tan: 'THAN16901S', pan: 'AABCN7891S', contact: 'Divya Pillai', email: 'accounts@nakshatrajewellers.in', phone: '+91 98200 98890', fy: 'FY 2025-26', tally: 52000, form26as: 0, saarthi: 52000, matchConfidence: 92, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 1, openedDaysAgo: 9 },
  { id: 'c17', name: 'Parth Consultancy Services Pvt Ltd', tan: 'PATN17012T', pan: 'AABCP8902T', contact: 'Sanjay Bhatt', email: 'accounts@parthconsultancy.in', phone: '+91 98330 09901', fy: 'FY 2025-26', tally: 28500, form26as: 28500, saarthi: 28500, matchConfidence: 58, matchMethod: 'Name', matchStatus: 'review', invoiceCount: 2, openedDaysAgo: 40, rawTallyName: 'Parth Consultants' },
  { id: 'c18', name: 'Aaradhya Foods Pvt Ltd', tan: 'RANC18123U', pan: 'AABCA9013U', contact: 'Meera Krishnan', email: 'accounts@aaradhyafoods.in', phone: '+91 98550 10012', fy: 'FY 2025-26', tally: 41300, form26as: 41300, saarthi: 41300, matchConfidence: 97, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 2, openedDaysAgo: 6 },
  { id: 'c19', name: 'Divine Pharma Ltd', tan: 'GZBD19234V', pan: 'AABCD0124V', contact: 'Ajay Chawla', email: 'finance@divinepharma.in', phone: '+91 98100 21123', fy: 'FY 2024-25', tally: 95600, form26as: 132000, saarthi: 95600, matchConfidence: 96, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 90, resolved: true, resolution: { reason: 'Client correction required', remarks: 'Client had wrongly quoted an incorrect TAN on two challans; corrected TDS return filed by deductor, revised 26AS now matches.', resolvedBy: 'Kavita Nair (Accounts Manager)', resolvedAt: '2026-07-22T11:10:00' } },
  { id: 'c20', name: 'Bhagwati Constructions Pvt Ltd', tan: 'INDR20345W', pan: 'AABCB1235W', contact: 'Anita Rao', email: 'accounts@bhagwaticonstructions.in', phone: '+91 98290 32234', fy: 'FY 2025-26', tally: 67800, form26as: 89200, saarthi: 67800, matchConfidence: 95, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 3, openedDaysAgo: 72 },
  { id: 'c21', name: 'Yashoda Hospitality Pvt Ltd', tan: 'LUDH21456X', pan: 'AABCY2346X', contact: 'Rohit Malhotra', email: 'accounts@yashodahospitality.in', phone: '+91 98150 43345', fy: 'FY 2025-26', tally: 158000, form26as: 141000, saarthi: 158000, matchConfidence: 94, matchMethod: 'PAN', matchStatus: 'auto', invoiceCount: 4, openedDaysAgo: 15 },
  { id: 'c22', name: 'Sanmar Industries Pvt Ltd', tan: 'RAJK22567Y', pan: 'AABCS3457Y', contact: 'Kiran Shetty', email: 'accounts@sanmarindustries.in', phone: '+91 98980 54456', fy: 'FY 2024-25', tally: 73900, form26as: 73900, saarthi: 73900, matchConfidence: 98, matchMethod: 'TAN', matchStatus: 'auto', invoiceCount: 3, openedDaysAgo: 4 },
];

// Hand-authored follow-up threads for companies with an active discrepancy
const FOLLOWUPS_SEED = {
  c02: [
    { id: 'f-c02-1', contactedDate: '2026-08-08', method: 'Email', personContacted: 'Priya Sharma', responseReceived: 'Yes', responseDetails: 'Acknowledged the gap, checking with their CA.', expectedResolutionDate: '2026-08-18', nextFollowupDate: '2026-08-15', status: 'Response Received', remarks: 'First reminder sent along with 26AS extract.' },
    { id: 'f-c02-2', contactedDate: '2026-08-15', method: 'Phone', personContacted: 'Priya Sharma', responseReceived: 'Yes', responseDetails: 'Will provide corrected TDS certificate by month end.', expectedResolutionDate: '2026-08-30', nextFollowupDate: '2026-08-20', status: 'Correction Expected', remarks: 'Client confirmed a short deduction on one invoice; correction return to be filed.' },
  ],
  c04: [
    { id: 'f-c04-1', contactedDate: '2026-08-05', method: 'Email', personContacted: 'Sunita Rao', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-08-12', nextFollowupDate: '2026-08-12', status: 'Pending', remarks: 'Initial query on excess TDS in Tally vs 26AS sent.' },
  ],
  c06: [
    { id: 'f-c06-1', contactedDate: '2026-08-18', method: 'WhatsApp', personContacted: 'Neha Joshi', responseReceived: 'Yes', responseDetails: 'Checking with our CA, will confirm if TDS was deducted for this vendor.', expectedResolutionDate: '2026-08-28', nextFollowupDate: '2026-08-25', status: 'Response Received', remarks: 'No Tally/Saarthi record found for this TAN — confirming with client if deduction was made at all.' },
  ],
  c07: [
    { id: 'f-c07-1', contactedDate: '2026-08-17', method: 'Email', personContacted: 'Suresh Iyer', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-08-24', nextFollowupDate: '2026-08-20', status: 'Pending', remarks: 'Reminder sent with invoice-wise breakup attached.' },
  ],
  c10: [
    { id: 'f-c10-1', contactedDate: '2026-07-28', method: 'Phone', personContacted: 'Deepa Menon', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-08-05', nextFollowupDate: '2026-08-10', status: 'No Response', remarks: 'Left voicemail, no callback received.' },
  ],
  c14: [
    { id: 'f-c14-1', contactedDate: '2026-08-14', method: 'Email', personContacted: 'Sneha Desai', responseReceived: 'Yes', responseDetails: 'Their accountant is reviewing the challan-wise mapping and will revert.', expectedResolutionDate: '2026-09-02', nextFollowupDate: '2026-08-28', status: 'Response Received', remarks: '' },
  ],
  c16: [
    { id: 'f-c16-1', contactedDate: '2026-08-11', method: 'Email', personContacted: 'Divya Pillai', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-08-22', nextFollowupDate: '2026-08-22', status: 'Pending', remarks: 'Deduction appears in Tally & Saarthi but is absent from 26AS — asked deductor to confirm return filing status.' },
  ],
  c20: [
    { id: 'f-c20-1', contactedDate: '2026-07-15', method: 'Email', personContacted: 'Anita Rao', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-07-25', nextFollowupDate: '2026-07-25', status: 'No Response', remarks: 'First reminder.' },
    { id: 'f-c20-2', contactedDate: '2026-07-20', method: 'Phone', personContacted: 'Anita Rao', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-08-05', nextFollowupDate: '2026-08-05', status: 'Not Resolved', remarks: 'Spoke to office, was told accountant is on leave; asked to call back.' },
  ],
  c21: [
    { id: 'f-c21-1', contactedDate: '2026-08-13', method: 'Email', personContacted: 'Rohit Malhotra', responseReceived: 'No', responseDetails: '', expectedResolutionDate: '2026-08-25', nextFollowupDate: '2026-08-21', status: 'Pending', remarks: '' },
  ],
  c12: [
    { id: 'f-c12-1', contactedDate: '2026-07-25', method: 'Email', personContacted: 'Pooja Agarwal', responseReceived: 'Yes', responseDetails: 'Confirmed TDS deposited a quarter late; challan copy shared.', expectedResolutionDate: '2026-08-05', nextFollowupDate: null, status: 'Resolved', remarks: 'Matched against challan; closing as timing difference.' },
  ],
  c19: [
    { id: 'f-c19-1', contactedDate: '2026-07-05', method: 'Phone', personContacted: 'Ajay Chawla', responseReceived: 'Yes', responseDetails: 'Identified wrong TAN quoted on 2 challans; revised return being filed.', expectedResolutionDate: '2026-07-20', nextFollowupDate: '2026-07-18', status: 'Correction Expected', remarks: '' },
    { id: 'f-c19-2', contactedDate: '2026-07-20', method: 'Email', personContacted: 'Ajay Chawla', responseReceived: 'Yes', responseDetails: 'Revised 26AS now reflects the correct amount.', expectedResolutionDate: '2026-07-22', nextFollowupDate: null, status: 'Resolved', remarks: 'Verified revised 26AS — closing case.' },
  ],
};

function buildInvoices(company) {
  const count = company.invoiceCount || (company.tally === 0 || company.form26as === 0 ? 1 : 3);
  const fyStart = company.fy === 'FY 2024-25' ? 2024 : company.fy === 'FY 2023-24' ? 2023 : 2025;
  const weights = [];
  let wsum = 0;
  for (let i = 0; i < count; i++) { const w = 0.6 + Math.random() * 0.8; weights.push(w); wsum += w; }
  let tallyLeft = company.tally;
  const invoices = [];
  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1;
    const share = weights[i] / wsum;
    const tdsTally = isLast ? tallyLeft : Math.round(company.tally * share);
    tallyLeft -= tdsTally;
    const monthIdx = Math.floor((i / count) * 12);
    const yr = fyStart + (monthIdx >= 9 ? 1 : 0);
    const month = (monthIdx + 3) % 12;
    invoices.push({
      id: `${company.id}-INV${i + 1}`,
      invoiceNo: `INV/${fyStart}/${company.id.toUpperCase()}/${String(i + 1).padStart(3, '0')}`,
      date: new Date(yr, month, 6 + i * 3).toISOString(),
      invoiceAmount: Math.round(tdsTally / 0.05) || Math.round((company.form26as / count) / 0.05),
      tdsTally,
      tds26AS: tdsTally,
    });
  }
  const sumOthers26 = invoices.slice(0, -1).reduce((s, inv) => s + inv.tds26AS, 0);
  invoices[invoices.length - 1].tds26AS = Math.max(0, company.form26as - sumOthers26);
  return invoices.map(inv => ({
    ...inv,
    difference: inv.tdsTally - inv.tds26AS,
    status: computeStatus(inv.tdsTally, inv.tds26AS, 100),
  }));
}

const IMPORT_HISTORY_SEED = [
  { id: 'imp01', date: '2026-08-20T09:15:00', source: 'Form 26AS', fy: 'FY 2025-26', records: 1245, successful: 1240, failed: 5, status: 'Completed', importedBy: 'Rohit Malhotra (Accounts Executive)' },
  { id: 'imp02', date: '2026-08-20T09:02:00', source: 'Tally', fy: 'FY 2025-26', records: 1198, successful: 1195, failed: 3, status: 'Completed', importedBy: 'Rohit Malhotra (Accounts Executive)' },
  { id: 'imp03', date: '2026-08-12T16:40:00', source: 'Saarthi 360', fy: 'FY 2025-26', records: 340, successful: 340, failed: 0, status: 'Completed', importedBy: 'Rohit Malhotra (Accounts Executive)' },
  { id: 'imp04', date: '2026-07-30T11:20:00', source: 'Form 26AS', fy: 'FY 2024-25', records: 980, successful: 972, failed: 8, status: 'Completed', importedBy: 'Kavita Nair (Accounts Manager)' },
  { id: 'imp05', date: '2026-07-30T11:05:00', source: 'Tally', fy: 'FY 2024-25', records: 965, successful: 963, failed: 2, status: 'Completed', importedBy: 'Kavita Nair (Accounts Manager)' },
  { id: 'imp06', date: '2026-07-10T10:00:00', source: 'Form 26AS', fy: 'FY 2025-26', records: 610, successful: 601, failed: 9, status: 'Completed', importedBy: 'Rohit Malhotra (Accounts Executive)' },
];

const AUDIT_SEED = [
  { id: 'a01', datetime: '2026-08-20T10:32:00', user: 'Rohit Malhotra (Accounts Executive)', action: 'Imported 26AS data', record: 'FY 2025-26 — 1,245 records', oldValue: '—', newValue: '1,240 processed successfully' },
  { id: 'a02', datetime: '2026-08-20T09:02:00', user: 'Rohit Malhotra (Accounts Executive)', action: 'Imported Tally data', record: 'FY 2025-26 — 1,198 records', oldValue: '—', newValue: '1,195 processed successfully' },
  { id: 'a03', datetime: '2026-08-05T14:20:00', user: 'Kavita Nair (Accounts Manager)', action: 'Marked discrepancy resolved', record: 'Shivam Enterprises', oldValue: 'LESS — Investigation Required', newValue: 'RESOLVED — Timing difference' },
  { id: 'a04', datetime: '2026-08-01T12:10:00', user: 'Rohit Malhotra (Accounts Executive)', action: 'Manually confirmed company match', record: 'Ganpati Plastics Pvt Ltd', oldValue: '88% (review)', newValue: '98% (confirmed)' },
  { id: 'a05', datetime: '2026-07-30T11:20:00', user: 'Kavita Nair (Accounts Manager)', action: 'Imported 26AS data', record: 'FY 2024-25 — 980 records', oldValue: '—', newValue: '972 processed successfully' },
  { id: 'a06', datetime: '2026-07-22T11:10:00', user: 'Kavita Nair (Accounts Manager)', action: 'Marked discrepancy resolved', record: 'Divine Pharma Ltd', oldValue: 'LESS — Investigation Required', newValue: 'RESOLVED — Client correction required' },
  { id: 'a07', datetime: '2026-07-20T09:40:00', user: 'Rohit Malhotra (Accounts Executive)', action: 'Logged follow-up response', record: 'Divine Pharma Ltd', oldValue: 'Correction Expected', newValue: 'Resolved' },
  { id: 'a08', datetime: '2026-07-15T15:50:00', user: 'Rohit Malhotra (Accounts Executive)', action: 'Logged follow-up', record: 'Bhagwati Constructions Pvt Ltd', oldValue: '—', newValue: 'No Response' },
  { id: 'a09', datetime: '2026-07-10T10:00:00', user: 'Rohit Malhotra (Accounts Executive)', action: 'Imported 26AS data', record: 'FY 2025-26 — 610 records', oldValue: '—', newValue: '601 processed successfully' },
  { id: 'a10', datetime: '2026-07-05T13:00:00', user: 'Kavita Nair (Accounts Manager)', action: 'Logged follow-up response', record: 'Divine Pharma Ltd', oldValue: 'Pending', newValue: 'Correction Expected' },
];

const CANNED_UPLOAD_MATCHES = [
  { rawName: 'Chandra Enterprises', rawTAN: 'PUNE55678D', tdsAmount: 18400, invoiceNo: 'INV-CE-0114' },
  { rawName: 'Omkar Traders Pvt Ltd', rawTAN: 'INDR44321E', tdsAmount: 9600, invoiceNo: 'INV-OT-0087' },
];

function createInitialState() {
  const companies = RAW_COMPANIES.map(c => ({
    ...c,
    resolved: !!c.resolved,
    resolution: c.resolution || null,
    followups: FOLLOWUPS_SEED[c.id] ? FOLLOWUPS_SEED[c.id].map(f => ({ ...f })) : [],
  }));
  companies.forEach(c => { c.invoices = buildInvoices(c); });
  return {
    companies,
    pendingMatches: [],
    importHistory: IMPORT_HISTORY_SEED.map(x => ({ ...x })),
    auditLog: AUDIT_SEED.map(x => ({ ...x })),
  };
}

/* ------------------------------------------------------------------ */
/* Small presentational components                                     */
/* ------------------------------------------------------------------ */

function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Inter:wght@400;500;600;700&display=swap');
      .font-display { font-family: 'Sora', sans-serif; }
      .font-body { font-family: 'Inter', sans-serif; }
      .tabular { font-variant-numeric: tabular-nums; }
      * { font-family: 'Inter', sans-serif; }
      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-thumb { background: #D0D5DD; border-radius: 8px; }
    `}</style>
  );
}

function StatusBadge({ status, size = 'md' }) {
  const meta = STATUS_META[status] || STATUS_META['NOT APPLICABLE'];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 ${pad} rounded-full font-semibold border whitespace-nowrap`}
      style={{ color: meta.c.text, backgroundColor: meta.c.bg, borderColor: meta.c.border }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.c.text }} />
      {meta.label}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const map = {
    High: { text: '#B42318', bg: '#FEF3F2' },
    Medium: { text: '#B54708', bg: '#FFFAEB' },
    Low: { text: '#475467', bg: '#F2F4F7' },
  };
  const m = map[priority];
  return (
    <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold" style={{ color: m.text, backgroundColor: m.bg }}>
      {priority}
    </span>
  );
}

function TriSourceChip({ tally, as26, saarthi, size = 'sm' }) {
  const max = Math.max(tally, as26, saarthi, 1);
  const h = size === 'lg' ? 44 : 22;
  const barW = size === 'lg' ? 12 : 6;
  const vals = [{ v: tally, c: COLORS.tally }, { v: as26, c: COLORS.as26 }, { v: saarthi, c: COLORS.saarthi }];
  return (
    <div className="flex items-end gap-1" title={`Tally ${fmtINR(tally)} · 26AS ${fmtINR(as26)} · Saarthi 360 ${fmtINR(saarthi)}`}>
      {vals.map((x, i) => (
        <div key={i} style={{ width: barW, height: h, backgroundColor: '#EEF0F4', borderRadius: 2, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
          <div style={{ width: '100%', height: `${Math.max(8, (x.v / max) * 100)}%`, backgroundColor: x.c, borderRadius: 2 }} />
        </div>
      ))}
    </div>
  );
}

function DiffCell({ diff }) {
  const abs = Math.abs(diff);
  if (abs <= 500) return <span className="tabular text-sm" style={{ color: COLORS.textSecondary }}>—</span>;
  const up = diff > 0;
  return (
    <span className="inline-flex items-center gap-1 tabular text-sm font-semibold" style={{ color: up ? COLORS.excess.text : COLORS.less.text }}>
      {up ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
      {fmtINR(abs)}
    </span>
  );
}

function SummaryCard({ label, value, sub, accent, onClick, icon: Icon }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp onClick={onClick}
      className={`text-left bg-white rounded-xl border p-4 flex flex-col gap-2 transition w-full ${onClick ? 'hover:shadow-md hover:-translate-y-0.5 cursor-pointer' : ''}`}
      style={{ borderColor: COLORS.border }}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide" style={{ color: COLORS.textSecondary }}>{label}</span>
        {Icon && <Icon size={16} style={{ color: accent || COLORS.textSecondary }} />}
      </div>
      <div className="text-2xl font-bold font-display tabular" style={{ color: COLORS.textPrimary }}>{value}</div>
      {sub && <div className="text-xs" style={{ color: COLORS.textSecondary }}>{sub}</div>}
    </Comp>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-white rounded-xl border p-4" style={{ borderColor: COLORS.border }}>
      <div className="text-sm font-semibold mb-2 font-display" style={{ color: COLORS.textPrimary }}>{title}</div>
      {children}
    </div>
  );
}

function Th({ children, align = 'left' }) {
  return (
    <th className={`px-3 py-2 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap text-${align}`} style={{ color: COLORS.textSecondary, borderBottom: `1px solid ${COLORS.border}` }}>
      {children}
    </th>
  );
}
function Td({ children, align = 'left', className = '' }) {
  return (
    <td className={`px-3 py-2.5 text-sm text-${align} ${className}`} style={{ color: COLORS.textPrimary, borderBottom: `1px solid ${COLORS.border}` }}>
      {children}
    </td>
  );
}

function Toasts({ toasts }) {
  return (
    <div className="fixed top-4 right-4 z-[80] flex flex-col gap-2" style={{ width: 320 }}>
      {toasts.map(t => (
        <div key={t.id} className="rounded-lg shadow-lg border px-4 py-3 bg-white flex items-start gap-2 animate-pulse-once"
          style={{ borderColor: t.type === 'error' ? COLORS.less.border : COLORS.match.border }}>
          {t.type === 'error' ? <CircleX size={18} style={{ color: COLORS.less.text }} /> : <CircleCheck size={18} style={{ color: COLORS.match.text }} />}
          <span className="text-sm" style={{ color: COLORS.textPrimary }}>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function Modal({ onClose, children, width = 640 }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(16,24,40,0.55)' }} onClick={onClose}>
      <div className="bg-white rounded-2xl w-full shadow-2xl" style={{ maxWidth: width, maxHeight: '88vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return <label className="block text-xs font-semibold mb-1" style={{ color: COLORS.textSecondary }}>{children}</label>;
}
const inputStyle = { borderColor: COLORS.border };
const inputCls = "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2";

/* ------------------------------------------------------------------ */
/* Pages                                                                */
/* ------------------------------------------------------------------ */

function DashboardPage({ companies, globalFY, goTo }) {
  const filtered = filterByFY(companies, globalFY);
  const totals = useMemo(() => {
    const t = { tally: 0, as26: 0, saarthi: 0, match: 0, less: 0, excess: 0, missing: 0, pending: 0, total: filtered.length };
    filtered.forEach(c => {
      t.tally += c.tally; t.as26 += c.form26as; t.saarthi += c.saarthi;
      const s = displayStatus(c);
      if (s === 'MATCH') t.match++;
      else if (s === 'LESS') t.less++;
      else if (s === 'EXCESS') t.excess++;
      else if (s === 'MISSING') t.missing++;
      else if (s === 'PENDING REVIEW') t.pending++;
    });
    return t;
  }, [filtered]);

  const statusData = [
    { name: 'Match', value: totals.match, color: COLORS.match.text },
    { name: 'Less', value: totals.less, color: COLORS.less.text },
    { name: 'Excess', value: totals.excess, color: COLORS.excess.text },
    { name: 'Missing', value: totals.missing, color: COLORS.missing.text },
    { name: 'Pending', value: totals.pending, color: COLORS.pending.text },
  ].filter(d => d.value > 0);

  const sourceData = [
    { name: 'Tally', amount: totals.tally },
    { name: '26AS', amount: totals.as26 },
    { name: 'Saarthi 360', amount: totals.saarthi },
  ];

  const topDiff = [...filtered]
    .filter(c => !c.resolved)
    .map(c => ({ name: c.name.length > 18 ? c.name.slice(0, 17) + '…' : c.name, diff: Math.abs(c.tally - c.form26as) }))
    .filter(c => c.diff > 500)
    .sort((a, b) => b.diff - a.diff)
    .slice(0, 6);

  const agingData = ['0-7 days', '8-30 days', '31-60 days', '60+ days'].map(bucket => ({
    bucket: bucket.replace(' days', 'd'),
    count: filtered.filter(c => !c.resolved && getStatus(c) !== 'MATCH' && getStatus(c) !== 'PENDING REVIEW' && agingBucket(c.openedDaysAgo) === bucket).length,
  }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <SummaryCard label="Total TDS — Tally" value={fmtINR(totals.tally)} icon={Building2} accent={COLORS.tally} sub={`${totals.total} companies · ${globalFY === 'All' ? 'all years' : globalFY}`} />
        <SummaryCard label="Total TDS — 26AS" value={fmtINR(totals.as26)} icon={FileText} accent={COLORS.as26} />
        <SummaryCard label="Total TDS — Saarthi 360" value={fmtINR(totals.saarthi)} icon={ShieldCheck} accent={COLORS.saarthi} />
      </div>
      <div className="grid grid-cols-5 gap-4">
        <SummaryCard label="Matched" value={totals.match} accent={COLORS.match.text} onClick={() => goTo('reconciliation', { status: 'MATCH' })} />
        <SummaryCard label="Less" value={totals.less} accent={COLORS.less.text} onClick={() => goTo('reconciliation', { status: 'LESS' })} />
        <SummaryCard label="Excess" value={totals.excess} accent={COLORS.excess.text} onClick={() => goTo('reconciliation', { status: 'EXCESS' })} />
        <SummaryCard label="Missing" value={totals.missing} accent={COLORS.missing.text} onClick={() => goTo('reconciliation', { status: 'MISSING' })} />
        <SummaryCard label="Pending Review" value={totals.pending} accent={COLORS.pending.text} onClick={() => goTo('reconciliation', { status: 'PENDING REVIEW' })} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="TDS by Source">
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={sourceData}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} width={55} />
              <Tooltip formatter={(v) => fmtINR(v)} />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                {sourceData.map((d, i) => <Cell key={i} fill={[COLORS.tally, COLORS.as26, COLORS.saarthi][i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Reconciliation Status Breakdown">
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                {statusData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Top Companies by TDS Difference">
          {topDiff.length === 0 ? <div className="text-sm py-16 text-center" style={{ color: COLORS.textMuted }}>No material differences for this filter.</div> : (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={topDiff} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={120} />
                <Tooltip formatter={(v) => fmtINR(v)} />
                <Bar dataKey="diff" radius={[0, 4, 4, 0]} fill={COLORS.gold} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard title="Outstanding Discrepancy Aging">
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={agingData}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} vertical={false} />
              <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={30} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} fill={COLORS.less.text} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

function ImportPage({ importForm, setImportForm, onLoadSample, onFileUpload, importResult, importHistory, canAct, goTo }) {
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border p-5" style={{ borderColor: COLORS.border }}>
        <div className="text-sm font-semibold mb-4 font-display" style={{ color: COLORS.textPrimary }}>Import Data</div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <FieldLabel>Source</FieldLabel>
            <select className={inputCls} style={inputStyle} value={importForm.source} onChange={e => setImportForm(f => ({ ...f, source: e.target.value }))}>
              {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Financial Year</FieldLabel>
            <select className={inputCls} style={inputStyle} value={importForm.fy} onChange={e => setImportForm(f => ({ ...f, fy: e.target.value }))}>
              {FY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer ${!canAct ? 'opacity-50 pointer-events-none' : ''}`} style={{ borderColor: COLORS.border, color: COLORS.textPrimary }}>
            <UploadCloud size={16} /> Upload File (CSV)
            <input type="file" accept=".csv" className="hidden" onChange={e => onFileUpload(e)} disabled={!canAct} />
          </label>
          <button onClick={onLoadSample} disabled={!canAct}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white ${!canAct ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}`}
            style={{ backgroundColor: COLORS.sidebar }}>
            <Sparkles size={16} /> Load Sample Data
          </button>
          <span className="text-xs" style={{ color: COLORS.textMuted }}>CSV columns expected: Company Name, TAN, Invoice No, TDS Amount</span>
        </div>
      </div>

      {importResult && (
        <div className="bg-white rounded-xl border p-5" style={{ borderColor: COLORS.match.border }}>
          <div className="flex items-center gap-2 mb-3">
            <CircleCheck size={18} style={{ color: COLORS.match.text }} />
            <span className="text-sm font-semibold font-display" style={{ color: COLORS.textPrimary }}>Import Completed</span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.bg }}>
              <div className="text-xs" style={{ color: COLORS.textSecondary }}>Records Processed</div>
              <div className="text-xl font-bold tabular">{importResult.processed}</div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.match.bg }}>
              <div className="text-xs" style={{ color: COLORS.match.text }}>Successfully Matched</div>
              <div className="text-xl font-bold tabular" style={{ color: COLORS.match.text }}>{importResult.matched}</div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.missing.bg }}>
              <div className="text-xs" style={{ color: COLORS.textSecondary }}>Duplicates</div>
              <div className="text-xl font-bold tabular">{importResult.duplicates}</div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.pending.bg }}>
              <div className="text-xs" style={{ color: COLORS.pending.text }}>Require Review</div>
              <div className="text-xl font-bold tabular" style={{ color: COLORS.pending.text }}>{importResult.review}</div>
            </div>
          </div>
          {importResult.review > 0 && (
            <button onClick={() => goTo('matching')} className="mt-3 text-xs font-semibold underline" style={{ color: COLORS.gold }}>
              Review flagged records on the Data Cleaning &amp; Matching page →
            </button>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border p-5" style={{ borderColor: COLORS.border }}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold font-display" style={{ color: COLORS.textPrimary }}>Recent Imports</span>
          <button onClick={() => goTo('importhistory')} className="text-xs font-semibold" style={{ color: COLORS.gold }}>View Full Import History →</button>
        </div>
        <table className="w-full">
          <thead><tr><Th>Date</Th><Th>Source</Th><Th>FY</Th><Th align="right">Records</Th><Th>Status</Th><Th>Imported By</Th></tr></thead>
          <tbody>
            {importHistory.slice(0, 5).map(h => (
              <tr key={h.id}>
                <Td>{fmtDate(h.date)}</Td><Td>{h.source}</Td><Td>{h.fy}</Td>
                <Td align="right" className="tabular">{h.records.toLocaleString('en-IN')}</Td>
                <Td><StatusBadge status="MATCH" size="sm" /></Td>
                <Td>{h.importedBy}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MatchingPage({ companies, pendingMatches, onConfirmCompany, onRejectCompany, onConfirmPending, onRejectPending, canAct }) {
  const review = companies.filter(c => c.matchStatus === 'review');
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border p-5" style={{ borderColor: COLORS.border }}>
        <div className="text-sm font-semibold mb-1 font-display" style={{ color: COLORS.textPrimary }}>Companies Pending Review</div>
        <div className="text-xs mb-4" style={{ color: COLORS.textSecondary }}>Matched using company-name similarity only — no TAN/PAN match found. Confirm or reject before these appear as reconciled in reports.</div>
        {review.length === 0 ? (
          <div className="text-sm py-6 text-center" style={{ color: COLORS.textMuted }}>No companies awaiting review.</div>
        ) : (
          <div className="space-y-3">
            {review.map(c => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border p-4" style={{ borderColor: COLORS.pending.border, backgroundColor: COLORS.pending.bg + '55' }}>
                <div className="flex-1">
                  <div className="text-sm">
                    <span style={{ color: COLORS.textSecondary }}>Found in Tally: </span>
                    <span className="font-semibold" style={{ color: COLORS.textPrimary }}>"{c.rawTallyName}"</span>
                  </div>
                  <div className="text-sm mt-0.5">
                    <span style={{ color: COLORS.textSecondary }}>Suggested match in Saarthi 360: </span>
                    <span className="font-semibold" style={{ color: COLORS.textPrimary }}>{c.name}</span> <span style={{ color: COLORS.textMuted }}>(TAN {c.tan})</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 rounded-full flex-1 max-w-[160px]" style={{ backgroundColor: '#EEF0F4' }}>
                      <div className="h-1.5 rounded-full" style={{ width: `${c.matchConfidence}%`, backgroundColor: COLORS.pending.text }} />
                    </div>
                    <span className="text-xs font-semibold" style={{ color: COLORS.pending.text }}>{c.matchConfidence}% — Manual Review Required</span>
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button disabled={!canAct} onClick={() => onConfirmCompany(c.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${!canAct ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}`} style={{ backgroundColor: COLORS.match.text }}>
                    <Check size={14} /> Confirm Match
                  </button>
                  <button disabled={!canAct} onClick={() => onRejectCompany(c.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${!canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`} style={{ borderColor: COLORS.less.border, color: COLORS.less.text }}>
                    <X size={14} /> Reject Match
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border p-5" style={{ borderColor: COLORS.border }}>
        <div className="text-sm font-semibold mb-1 font-display" style={{ color: COLORS.textPrimary }}>New Records From Recent Import</div>
        <div className="text-xs mb-4" style={{ color: COLORS.textSecondary }}>Records from your most recent CSV upload that could not be confidently matched to a known TAN.</div>
        {pendingMatches.length === 0 ? (
          <div className="text-sm py-6 text-center" style={{ color: COLORS.textMuted }}>No new records awaiting review. Upload a file on the Import Data page to see matches here.</div>
        ) : (
          <div className="space-y-3">
            {pendingMatches.map(pm => (
              <div key={pm.id} className="flex items-center justify-between rounded-lg border p-4" style={{ borderColor: COLORS.border }}>
                <div className="flex-1">
                  <div className="text-sm">
                    <span style={{ color: COLORS.textSecondary }}>Record from {pm.source} ({pm.fy}): </span>
                    <span className="font-semibold" style={{ color: COLORS.textPrimary }}>"{pm.rawName}"</span>
                    {pm.rawTAN && <span style={{ color: COLORS.textMuted }}> · TAN {pm.rawTAN}</span>}
                  </div>
                  <div className="text-sm mt-0.5">
                    <span style={{ color: COLORS.textSecondary }}>Suggested match: </span>
                    <span className="font-semibold" style={{ color: COLORS.textPrimary }}>{pm.suggestedName || 'No confident suggestion'}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 rounded-full flex-1 max-w-[160px]" style={{ backgroundColor: '#EEF0F4' }}>
                      <div className="h-1.5 rounded-full" style={{ width: `${pm.confidence}%`, backgroundColor: pm.confidence >= 70 ? COLORS.match.text : COLORS.pending.text }} />
                    </div>
                    <span className="text-xs font-semibold" style={{ color: pm.confidence >= 70 ? COLORS.match.text : COLORS.pending.text }}>{pm.confidence}%</span>
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button disabled={!canAct} onClick={() => onConfirmPending(pm.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${!canAct ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}`} style={{ backgroundColor: COLORS.match.text }}>
                    <Check size={14} /> Confirm Match
                  </button>
                  <button disabled={!canAct} onClick={() => onRejectPending(pm.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${!canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`} style={{ borderColor: COLORS.less.border, color: COLORS.less.text }}>
                    <X size={14} /> Reject Match
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ReconciliationPage({ companies, globalFY, filter, setFilter, onOpen }) {
  const rows = useMemo(() => {
    let list = filterByFY(companies, globalFY);
    if (filter.search.trim()) {
      const q = filter.search.trim().toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q) || c.tan.toLowerCase().includes(q));
    }
    if (filter.status !== 'All') {
      list = list.filter(c => displayStatus(c) === filter.status);
    }
    list = [...list];
    if (filter.sort === 'diff_desc') list.sort((a, b) => Math.abs(b.tally - b.form26as) - Math.abs(a.tally - a.form26as));
    else if (filter.sort === 'diff_asc') list.sort((a, b) => Math.abs(a.tally - a.form26as) - Math.abs(b.tally - b.form26as));
    else if (filter.sort === 'tally_desc') list.sort((a, b) => b.tally - a.tally);
    else if (filter.sort === 'name_asc') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [companies, globalFY, filter]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-4 flex flex-wrap items-center gap-3" style={{ borderColor: COLORS.border }}>
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: COLORS.textMuted }} />
          <input value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))} placeholder="Search by company or TAN…"
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm focus:outline-none" style={inputStyle} />
        </div>
        <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" style={inputStyle}>
          {['All', 'MATCH', 'LESS', 'EXCESS', 'MISSING', 'PENDING REVIEW', 'RESOLVED'].map(s => <option key={s} value={s}>{s === 'All' ? 'All Statuses' : STATUS_META[s].label}</option>)}
        </select>
        <select value={filter.sort} onChange={e => setFilter(f => ({ ...f, sort: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" style={inputStyle}>
          <option value="diff_desc">Sort: Difference (High → Low)</option>
          <option value="diff_asc">Sort: Difference (Low → High)</option>
          <option value="tally_desc">Sort: Tally TDS (High → Low)</option>
          <option value="name_asc">Sort: Company Name (A–Z)</option>
        </select>
        <span className="text-xs ml-auto" style={{ color: COLORS.textMuted }}>{rows.length} of {companies.length} companies</span>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: COLORS.border }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr>
              <Th>Company</Th><Th>FY</Th><Th align="right">Tally TDS</Th><Th align="right">26AS TDS</Th>
              <Th align="right">Saarthi TDS</Th><Th align="right">Difference</Th><Th>3-Way</Th><Th>Status</Th><Th>Action</Th>
            </tr></thead>
            <tbody>
              {rows.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => onOpen(c.id)}>
                  <Td>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs" style={{ color: COLORS.textMuted }}>{c.tan}</div>
                  </Td>
                  <Td>{c.fy}</Td>
                  <Td align="right" className="tabular">{fmtINR(c.tally)}</Td>
                  <Td align="right" className="tabular">{fmtINR(c.form26as)}</Td>
                  <Td align="right" className="tabular">{fmtINR(c.saarthi)}</Td>
                  <Td align="right"><DiffCell diff={c.tally - c.form26as} /></Td>
                  <Td><TriSourceChip tally={c.tally} as26={c.form26as} saarthi={c.saarthi} /></Td>
                  <Td><StatusBadge status={displayStatus(c)} /></Td>
                  <Td>
                    <button onClick={(e) => { e.stopPropagation(); onOpen(c.id); }} className="text-xs font-semibold" style={{ color: COLORS.gold }}>View →</button>
                  </Td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><Td className="text-center py-8" align="center"><span style={{ color: COLORS.textMuted }}>No companies match these filters.</span></Td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ShortLessPage({ companies, globalFY, onOpen, onQuickFollowup }) {
  const [sortDesc, setSortDesc] = useState(true);
  const rows = useMemo(() => {
    let list = filterByFY(companies, globalFY).filter(c => !c.resolved && ['LESS', 'EXCESS', 'MISSING'].includes(getStatus(c)));
    list = [...list].sort((a, b) => {
      const da = Math.abs(a.tally - a.form26as), db = Math.abs(b.tally - b.form26as);
      return sortDesc ? db - da : da - db;
    });
    return list;
  }, [companies, globalFY, sortDesc]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-4 flex items-center justify-between" style={{ borderColor: COLORS.border }}>
        <div>
          <div className="text-sm font-semibold font-display" style={{ color: COLORS.textPrimary }}>TDS Short / Less — Requires Investigation</div>
          <div className="text-xs" style={{ color: COLORS.textSecondary }}>{rows.length} open discrepancies · sorted by {sortDesc ? 'highest' : 'lowest'} difference</div>
        </div>
        <button onClick={() => setSortDesc(s => !s)} className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border" style={{ borderColor: COLORS.border, color: COLORS.textPrimary }}>
          <ArrowUp size={13} className={sortDesc ? '' : 'rotate-180'} /> {sortDesc ? 'Highest first' : 'Lowest first'}
        </button>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: COLORS.border }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr>
              <Th>Company</Th><Th>FY</Th><Th align="right">Tally</Th><Th align="right">26AS</Th><Th align="right">Difference</Th>
              <Th>Priority</Th><Th>Contact</Th><Th>Follow-up Status</Th><Th>Action</Th>
            </tr></thead>
            <tbody>
              {rows.map(c => {
                const diff = Math.abs(c.tally - c.form26as);
                const latest = c.followups[c.followups.length - 1];
                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5 cursor-pointer" onClick={() => onOpen(c.id)} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      <div className="font-medium text-sm">{c.name}</div>
                      <div className="text-xs" style={{ color: COLORS.textMuted }}>{c.tan}</div>
                    </td>
                    <Td>{c.fy}</Td>
                    <Td align="right" className="tabular">{fmtINR(c.tally)}</Td>
                    <Td align="right" className="tabular">{fmtINR(c.form26as)}</Td>
                    <Td align="right"><DiffCell diff={c.tally - c.form26as} /></Td>
                    <Td><PriorityBadge priority={priorityOf(diff)} /></Td>
                    <Td>
                      <div className="text-xs">{c.contact}</div>
                      <div className="text-xs" style={{ color: COLORS.textMuted }}>{c.email}</div>
                    </Td>
                    <Td>{latest ? <StatusBadge status={latest.status === 'Resolved' ? 'RESOLVED' : 'PENDING REVIEW'} size="sm" /> : <span className="text-xs" style={{ color: COLORS.textMuted }}>Not contacted</span>}</Td>
                    <Td>
                      <button onClick={() => onQuickFollowup(c.id)} className="text-xs font-semibold" style={{ color: COLORS.gold }}>Add Follow-up →</button>
                    </Td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><Td align="center" className="text-center py-8"><span style={{ color: COLORS.textMuted }}>No open discrepancies for this filter — nice work.</span></Td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FollowupsPage({ companies, onOpen, onQuickFollowup }) {
  const buckets = useMemo(() => {
    const due = [], overdue = [], upcoming = [];
    companies.forEach(c => {
      if (c.resolved || c.followups.length === 0) return;
      const latest = c.followups[c.followups.length - 1];
      if (!latest.nextFollowupDate) return;
      const next = new Date(latest.nextFollowupDate + 'T00:00:00');
      const d = daysBetween(next, TODAY);
      const item = { company: c, latest, next };
      if (d === 0) due.push(item);
      else if (d > 0) overdue.push(item);
      else upcoming.push(item);
    });
    overdue.sort((a, b) => daysBetween(a.next, TODAY) - daysBetween(b.next, TODAY));
    upcoming.sort((a, b) => a.next - b.next);
    return { due, overdue, upcoming };
  }, [companies]);

  function FollowupCard({ item }) {
    const { company: c, latest } = item;
    const diff = Math.abs(c.tally - c.form26as);
    return (
      <div className="rounded-lg border p-3.5" style={{ borderColor: COLORS.border }}>
        <div className="flex items-start justify-between">
          <button onClick={() => onOpen(c.id)} className="font-semibold text-sm text-left hover:underline" style={{ color: COLORS.textPrimary }}>{c.name}</button>
          <PriorityBadge priority={priorityOf(diff)} />
        </div>
        <div className="text-xs mt-1 tabular" style={{ color: COLORS.textSecondary }}>Difference: {fmtINR(diff)}</div>
        <div className="text-xs mt-2" style={{ color: COLORS.textSecondary }}>Last contacted: {fmtDate(latest.contactedDate)} via {latest.method}</div>
        {latest.responseDetails && <div className="text-xs mt-1 italic" style={{ color: COLORS.textMuted }}>"{latest.responseDetails}"</div>}
        <div className="flex items-center justify-between mt-3">
          <StatusBadge status={latest.status === 'Resolved' ? 'RESOLVED' : 'PENDING REVIEW'} size="sm" />
          <button onClick={() => onQuickFollowup(c.id)} className="text-xs font-semibold px-2.5 py-1 rounded-lg border" style={{ borderColor: COLORS.border, color: COLORS.textPrimary }}>Mark Complete</button>
        </div>
      </div>
    );
  }

  function Column({ title, items, tone }) {
    return (
      <div className="bg-white rounded-xl border p-4" style={{ borderColor: COLORS.border }}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold font-display" style={{ color: COLORS.textPrimary }}>{title}</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ color: tone.text, backgroundColor: tone.bg }}>{items.length}</span>
        </div>
        <div className="space-y-3">
          {items.length === 0 && <div className="text-xs py-6 text-center" style={{ color: COLORS.textMuted }}>Nothing here.</div>}
          {items.map(item => <FollowupCard key={item.company.id} item={item} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4">
      <Column title="Due Today" items={buckets.due} tone={COLORS.pending} />
      <Column title="Overdue" items={buckets.overdue} tone={COLORS.less} />
      <Column title="Upcoming" items={buckets.upcoming} tone={COLORS.match} />
    </div>
  );
}

const REPORT_TYPES = [
  { key: 'summary', label: 'TDS Reconciliation Report' },
  { key: 'shortless', label: 'TDS Short / Less Report' },
  { key: 'invoice', label: 'Invoice-wise Difference Report' },
  { key: 'aging', label: 'Aging Report' },
  { key: 'resolution', label: 'Resolution Reason Report' },
  { key: 'followup', label: 'Follow-up Report' },
];

function ReportsPage({ companies, globalFY }) {
  const [reportType, setReportType] = useState('summary');
  const filtered = filterByFY(companies, globalFY);

  const { columns, rows, csvRows, filename } = useMemo(() => {
    if (reportType === 'summary') {
      const cols = ['Company', 'TAN', 'FY', 'Tally TDS', '26AS TDS', 'Saarthi TDS', 'Difference', 'Status'];
      const rws = filtered.map(c => [c.name, c.tan, c.fy, fmtINR(c.tally), fmtINR(c.form26as), fmtINR(c.saarthi), fmtINR(c.tally - c.form26as), displayStatus(c)]);
      const csv = filtered.map(c => ({ Company: c.name, TAN: c.tan, FY: c.fy, TallyTDS: c.tally, TDS26AS: c.form26as, SaarthiTDS: c.saarthi, Difference: c.tally - c.form26as, Status: displayStatus(c) }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'tds_reconciliation_report.csv' };
    }
    if (reportType === 'shortless') {
      const list = filtered.filter(c => !c.resolved && ['LESS', 'EXCESS', 'MISSING'].includes(getStatus(c)));
      const cols = ['Company', 'TAN', 'FY', 'Difference', 'Priority', 'Contact', 'Email', 'Phone'];
      const rws = list.map(c => [c.name, c.tan, c.fy, fmtINR(c.tally - c.form26as), priorityOf(Math.abs(c.tally - c.form26as)), c.contact, c.email, c.phone]);
      const csv = list.map(c => ({ Company: c.name, TAN: c.tan, FY: c.fy, Difference: c.tally - c.form26as, Priority: priorityOf(Math.abs(c.tally - c.form26as)), Contact: c.contact, Email: c.email, Phone: c.phone }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'tds_short_less_report.csv' };
    }
    if (reportType === 'invoice') {
      const cols = ['Company', 'Invoice No', 'Date', 'Invoice Amount', 'TDS Tally', 'TDS 26AS', 'Difference', 'Status'];
      const rws = [];
      const csv = [];
      filtered.forEach(c => c.invoices.forEach(inv => {
        rws.push([c.name, inv.invoiceNo, fmtDate(inv.date), fmtINR(inv.invoiceAmount), fmtINR(inv.tdsTally), fmtINR(inv.tds26AS), fmtINR(inv.difference), inv.status]);
        csv.push({ Company: c.name, InvoiceNo: inv.invoiceNo, Date: fmtDate(inv.date), InvoiceAmount: inv.invoiceAmount, TDSTally: inv.tdsTally, TDS26AS: inv.tds26AS, Difference: inv.difference, Status: inv.status });
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'invoice_wise_difference_report.csv' };
    }
    if (reportType === 'aging') {
      const list = filtered.filter(c => !c.resolved && !['MATCH', 'PENDING REVIEW'].includes(getStatus(c)));
      const cols = ['Company', 'TAN', 'Difference', 'Days Open', 'Aging Bucket'];
      const rws = list.map(c => [c.name, c.tan, fmtINR(c.tally - c.form26as), c.openedDaysAgo, agingBucket(c.openedDaysAgo)]);
      const csv = list.map(c => ({ Company: c.name, TAN: c.tan, Difference: c.tally - c.form26as, DaysOpen: c.openedDaysAgo, AgingBucket: agingBucket(c.openedDaysAgo) }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'aging_report.csv' };
    }
    if (reportType === 'resolution') {
      const list = filtered.filter(c => c.resolved);
      const cols = ['Company', 'TAN', 'Resolution Reason', 'Resolved By', 'Resolved At', 'Remarks'];
      const rws = list.map(c => [c.name, c.tan, c.resolution.reason, c.resolution.resolvedBy, fmtDate(c.resolution.resolvedAt), c.resolution.remarks]);
      const csv = list.map(c => ({ Company: c.name, TAN: c.tan, ResolutionReason: c.resolution.reason, ResolvedBy: c.resolution.resolvedBy, ResolvedAt: fmtDate(c.resolution.resolvedAt), Remarks: c.resolution.remarks }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'resolution_reason_report.csv' };
    }
    // followup
    const cols = ['Company', 'Contacted Date', 'Method', 'Person Contacted', 'Response Received', 'Next Follow-up', 'Status'];
    const rws = []; const csv = [];
    filtered.forEach(c => c.followups.forEach(f => {
      rws.push([c.name, fmtDate(f.contactedDate), f.method, f.personContacted, f.responseReceived, f.nextFollowupDate ? fmtDate(f.nextFollowupDate) : '—', f.status]);
      csv.push({ Company: c.name, ContactedDate: f.contactedDate, Method: f.method, PersonContacted: f.personContacted, ResponseReceived: f.responseReceived, NextFollowup: f.nextFollowupDate || '', Status: f.status });
    }));
    return { columns: cols, rows: rws, csvRows: csv, filename: 'followup_report.csv' };
  }, [reportType, filtered]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-4 flex flex-wrap items-center gap-3" style={{ borderColor: COLORS.border }}>
        <select value={reportType} onChange={e => setReportType(e.target.value)} className="rounded-lg border px-3 py-2 text-sm font-semibold" style={inputStyle}>
          {REPORT_TYPES.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select>
        <span className="text-xs" style={{ color: COLORS.textMuted }}>{rows.length} rows · {globalFY === 'All' ? 'all financial years' : globalFY}</span>
        <button onClick={() => exportCSV(filename, csvRows)} disabled={rows.length === 0}
          className={`ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white ${rows.length === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}`}
          style={{ backgroundColor: COLORS.sidebar }}>
          <Download size={14} /> Export CSV
        </button>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: COLORS.border }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr>{columns.map(c => <Th key={c}>{c}</Th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-gray-50">{r.map((v, j) => <Td key={j}>{v}</Td>)}</tr>
              ))}
              {rows.length === 0 && <tr><Td align="center" className="text-center py-8"><span style={{ color: COLORS.textMuted }}>No data for this report / filter combination.</span></Td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ImportHistoryPage({ importHistory }) {
  return (
    <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: COLORS.border }}>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr><Th>Date</Th><Th>Source</Th><Th>FY</Th><Th align="right">Records</Th><Th align="right">Successful</Th><Th align="right">Failed</Th><Th>Status</Th><Th>Imported By</Th></tr></thead>
          <tbody>
            {importHistory.map(h => (
              <tr key={h.id} className="hover:bg-gray-50">
                <Td>{fmtDateTime(h.date)}</Td><Td>{h.source}</Td><Td>{h.fy}</Td>
                <Td align="right" className="tabular">{h.records.toLocaleString('en-IN')}</Td>
                <Td align="right" className="tabular">{h.successful.toLocaleString('en-IN')}</Td>
                <Td align="right" className="tabular">{h.failed.toLocaleString('en-IN')}</Td>
                <Td><StatusBadge status="MATCH" size="sm" /></Td>
                <Td>{h.importedBy}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AuditTrailPage({ auditLog }) {
  const [q, setQ] = useState('');
  const rows = auditLog.filter(a => !q.trim() || (a.action + a.record).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border p-4" style={{ borderColor: COLORS.border }}>
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: COLORS.textMuted }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search audit trail…" className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm" style={inputStyle} />
        </div>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: COLORS.border }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr><Th>Date / Time</Th><Th>User</Th><Th>Action</Th><Th>Record</Th><Th>Previous Value</Th><Th>New Value</Th></tr></thead>
            <tbody>
              {rows.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <Td className="whitespace-nowrap">{fmtDateTime(a.datetime)}</Td>
                  <Td>{a.user}</Td>
                  <Td>{a.action}</Td>
                  <Td>{a.record}</Td>
                  <Td><span style={{ color: COLORS.textMuted }}>{a.oldValue}</span></Td>
                  <Td>{a.newValue}</Td>
                </tr>
              ))}
              {rows.length === 0 && <tr><Td align="center" className="text-center py-8"><span style={{ color: COLORS.textMuted }}>No matching audit entries.</span></Td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Drill-down + modals                                                 */
/* ------------------------------------------------------------------ */

function CompanyDrilldown({ company, onClose, canAct, canResolve, onAddFollowup, onResolve }) {
  const [tab, setTab] = useState('invoices');
  const diff = company.tally - company.form26as;
  const status = displayStatus(company);
  const needsInvestigation = !company.resolved && ['LESS', 'EXCESS', 'MISSING'].includes(status);

  return (
    <Modal onClose={onClose} width={760}>
      <div className="p-5 border-b flex items-start justify-between" style={{ borderColor: COLORS.border }}>
        <div>
          <div className="text-lg font-bold font-display" style={{ color: COLORS.textPrimary }}>{company.name}</div>
          <div className="text-xs mt-1 flex flex-wrap gap-x-4 gap-y-1" style={{ color: COLORS.textSecondary }}>
            <span>TAN: {company.tan}</span><span>PAN: {company.pan}</span><span>{company.fy}</span>
          </div>
          <div className="text-xs mt-1 flex flex-wrap gap-x-4 gap-y-1" style={{ color: COLORS.textSecondary }}>
            <span className="inline-flex items-center gap-1"><UserIcon size={12} />{company.contact}</span>
            <span className="inline-flex items-center gap-1"><Mail size={12} />{company.email}</span>
            <span className="inline-flex items-center gap-1"><PhoneIcon size={12} />{company.phone}</span>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100"><X size={18} /></button>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-5 gap-3">
          <div className="rounded-lg p-3 border" style={{ borderColor: COLORS.border }}><div className="text-[11px]" style={{ color: COLORS.textSecondary }}>Tally TDS</div><div className="text-base font-bold tabular">{fmtINR(company.tally)}</div></div>
          <div className="rounded-lg p-3 border" style={{ borderColor: COLORS.border }}><div className="text-[11px]" style={{ color: COLORS.textSecondary }}>26AS TDS</div><div className="text-base font-bold tabular">{fmtINR(company.form26as)}</div></div>
          <div className="rounded-lg p-3 border" style={{ borderColor: COLORS.border }}><div className="text-[11px]" style={{ color: COLORS.textSecondary }}>Saarthi TDS</div><div className="text-base font-bold tabular">{fmtINR(company.saarthi)}</div></div>
          <div className="rounded-lg p-3 border" style={{ borderColor: COLORS.border }}><div className="text-[11px]" style={{ color: COLORS.textSecondary }}>Difference</div><div className="text-base"><DiffCell diff={diff} /></div></div>
          <div className="rounded-lg p-3 border flex flex-col justify-between" style={{ borderColor: COLORS.border }}><div className="text-[11px]" style={{ color: COLORS.textSecondary }}>Status</div><StatusBadge status={status} size="sm" /></div>
        </div>

        <div className="flex items-center gap-4">
          <TriSourceChip tally={company.tally} as26={company.form26as} saarthi={company.saarthi} size="lg" />
          <div className="text-xs" style={{ color: COLORS.textSecondary }}>Match confidence: <span className="font-semibold" style={{ color: COLORS.textPrimary }}>{company.matchConfidence}%</span> via {company.matchMethod}</div>
        </div>

        {needsInvestigation && (
          <div className="rounded-lg p-3 flex gap-2 items-start" style={{ backgroundColor: COLORS.pending.bg, border: `1px solid ${COLORS.pending.border}` }}>
            <Info size={16} style={{ color: COLORS.pending.text, marginTop: 2 }} />
            <div className="text-xs" style={{ color: COLORS.pending.text }}>
              <span className="font-semibold">Investigation required.</span> A {status.toLowerCase()} difference does not automatically mean the client paid less — it may be a timing difference, wrong TAN, duplicate entry or import issue. Confirm the reason below before resolving.
            </div>
          </div>
        )}
        {company.resolved && (
          <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.resolved.bg, border: `1px solid ${COLORS.resolved.border}` }}>
            <div className="text-xs font-semibold" style={{ color: COLORS.resolved.text }}>Resolved — {company.resolution.reason}</div>
            <div className="text-xs mt-1" style={{ color: COLORS.textSecondary }}>{company.resolution.remarks}</div>
            <div className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>{company.resolution.resolvedBy} · {fmtDate(company.resolution.resolvedAt)}</div>
          </div>
        )}

        <div className="flex gap-4 border-b" style={{ borderColor: COLORS.border }}>
          {['invoices', 'followups'].map(t => (
            <button key={t} onClick={() => setTab(t)} className="pb-2 text-sm font-semibold" style={{ color: tab === t ? COLORS.textPrimary : COLORS.textMuted, borderBottom: tab === t ? `2px solid ${COLORS.gold}` : '2px solid transparent' }}>
              {t === 'invoices' ? `Invoices (${company.invoices.length})` : `Follow-up History (${company.followups.length})`}
            </button>
          ))}
        </div>

        {tab === 'invoices' ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><Th>Invoice No.</Th><Th>Date</Th><Th align="right">Invoice Amount</Th><Th align="right">TDS Tally</Th><Th align="right">TDS 26AS</Th><Th align="right">Difference</Th><Th>Status</Th></tr></thead>
              <tbody>
                {company.invoices.map(inv => (
                  <tr key={inv.id}>
                    <Td>{inv.invoiceNo}</Td><Td>{fmtDate(inv.date)}</Td>
                    <Td align="right" className="tabular">{fmtINR(inv.invoiceAmount)}</Td>
                    <Td align="right" className="tabular">{fmtINR(inv.tdsTally)}</Td>
                    <Td align="right" className="tabular">{fmtINR(inv.tds26AS)}</Td>
                    <Td align="right"><DiffCell diff={inv.difference} /></Td>
                    <Td><StatusBadge status={inv.status} size="sm" /></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-2">
            {company.followups.length === 0 && <div className="text-sm py-4 text-center" style={{ color: COLORS.textMuted }}>No follow-ups logged yet.</div>}
            {[...company.followups].reverse().map(f => (
              <div key={f.id} className="rounded-lg border p-3" style={{ borderColor: COLORS.border }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{fmtDate(f.contactedDate)} · {f.method} · {f.personContacted}</span>
                  <StatusBadge status={f.status === 'Resolved' ? 'RESOLVED' : 'PENDING REVIEW'} size="sm" />
                </div>
                {f.responseDetails && <div className="text-xs mt-1 italic" style={{ color: COLORS.textSecondary }}>"{f.responseDetails}"</div>}
                {f.remarks && <div className="text-xs mt-1" style={{ color: COLORS.textMuted }}>Remarks: {f.remarks}</div>}
                <div className="text-[11px] mt-1" style={{ color: COLORS.textMuted }}>
                  {f.expectedResolutionDate && `Expected resolution: ${fmtDate(f.expectedResolutionDate)}`}
                  {f.nextFollowupDate && ` · Next follow-up: ${fmtDate(f.nextFollowupDate)}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-5 border-t flex items-center justify-between" style={{ borderColor: COLORS.border }}>
        <button disabled={!canAct} onClick={() => onAddFollowup(company.id)} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border ${!canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`} style={{ borderColor: COLORS.border, color: COLORS.textPrimary }}>
          <Plus size={14} /> Add Follow-up
        </button>
        {company.resolved ? (
          <span className="text-xs font-semibold" style={{ color: COLORS.resolved.text }}>Case closed</span>
        ) : (
          <button disabled={!canResolve} onClick={() => onResolve(company.id)}
            title={!canResolve ? 'Only an Accounts Manager can resolve a discrepancy' : ''}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white ${!canResolve ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}`} style={{ backgroundColor: COLORS.sidebar }}>
            <Check size={14} /> {canResolve ? 'Resolve Discrepancy' : 'Manager Approval Required'}
          </button>
        )}
      </div>
    </Modal>
  );
}

function AddFollowupModal({ company, onClose, onSubmit }) {
  const [form, setForm] = useState({
    contactedDate: '2026-08-20', method: 'Email', personContacted: company.contact,
    responseReceived: 'No', responseDetails: '', expectedResolutionDate: '', nextFollowupDate: '',
    status: 'Pending', remarks: '',
  });
  return (
    <Modal onClose={onClose} width={520}>
      <div className="p-5 border-b" style={{ borderColor: COLORS.border }}>
        <div className="text-base font-bold font-display" style={{ color: COLORS.textPrimary }}>Add Follow-up — {company.name}</div>
      </div>
      <div className="p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div><FieldLabel>Contacted Date</FieldLabel><input type="date" className={inputCls} style={inputStyle} value={form.contactedDate} onChange={e => setForm(f => ({ ...f, contactedDate: e.target.value }))} /></div>
          <div><FieldLabel>Contact Method</FieldLabel>
            <select className={inputCls} style={inputStyle} value={form.method} onChange={e => setForm(f => ({ ...f, method: e.target.value }))}>
              {CONTACT_METHODS.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
        </div>
        <div><FieldLabel>Person Contacted</FieldLabel><input className={inputCls} style={inputStyle} value={form.personContacted} onChange={e => setForm(f => ({ ...f, personContacted: e.target.value }))} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><FieldLabel>Response Received</FieldLabel>
            <select className={inputCls} style={inputStyle} value={form.responseReceived} onChange={e => setForm(f => ({ ...f, responseReceived: e.target.value }))}>
              <option>Yes</option><option>No</option>
            </select>
          </div>
          <div><FieldLabel>Status</FieldLabel>
            <select className={inputCls} style={inputStyle} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              {FOLLOWUP_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div><FieldLabel>Response Details</FieldLabel><textarea rows={2} className={inputCls} style={inputStyle} value={form.responseDetails} onChange={e => setForm(f => ({ ...f, responseDetails: e.target.value }))} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><FieldLabel>Expected Resolution Date</FieldLabel><input type="date" className={inputCls} style={inputStyle} value={form.expectedResolutionDate} onChange={e => setForm(f => ({ ...f, expectedResolutionDate: e.target.value }))} /></div>
          <div><FieldLabel>Next Follow-up Date</FieldLabel><input type="date" className={inputCls} style={inputStyle} value={form.nextFollowupDate} onChange={e => setForm(f => ({ ...f, nextFollowupDate: e.target.value }))} /></div>
        </div>
        <div><FieldLabel>Internal Remarks</FieldLabel><textarea rows={2} className={inputCls} style={inputStyle} value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} /></div>
      </div>
      <div className="p-5 border-t flex justify-end gap-2" style={{ borderColor: COLORS.border }}>
        <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-semibold border" style={{ borderColor: COLORS.border }}>Cancel</button>
        <button onClick={() => onSubmit(company.id, form)} className="px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: COLORS.sidebar }}>Save Follow-up</button>
      </div>
    </Modal>
  );
}

function ResolveModal({ company, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const canSubmit = reason && remarks.trim().length > 0;
  return (
    <Modal onClose={onClose} width={480}>
      <div className="p-5 border-b" style={{ borderColor: COLORS.border }}>
        <div className="text-base font-bold font-display" style={{ color: COLORS.textPrimary }}>Resolve Discrepancy — {company.name}</div>
        <div className="text-xs mt-1" style={{ color: COLORS.textSecondary }}>Difference: {fmtINR(Math.abs(company.tally - company.form26as))}</div>
      </div>
      <div className="p-5 space-y-3">
        <div>
          <FieldLabel>Resolution Reason *</FieldLabel>
          <select className={inputCls} style={inputStyle} value={reason} onChange={e => setReason(e.target.value)}>
            <option value="">Select a reason…</option>
            {RESOLUTION_REASONS.map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Resolution Remarks *</FieldLabel>
          <textarea rows={3} className={inputCls} style={inputStyle} value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="What was found, and how was it confirmed?" />
        </div>
      </div>
      <div className="p-5 border-t flex justify-end gap-2" style={{ borderColor: COLORS.border }}>
        <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-semibold border" style={{ borderColor: COLORS.border }}>Cancel</button>
        <button disabled={!canSubmit} onClick={() => onSubmit(company.id, reason, remarks)} className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${!canSubmit ? 'opacity-50 cursor-not-allowed' : ''}`} style={{ backgroundColor: COLORS.match.text }}>Mark Resolved</button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Shell: Sidebar + Header                                             */
/* ------------------------------------------------------------------ */

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'import', label: 'Import Data', icon: UploadCloud },
  { key: 'matching', label: 'Data Cleaning & Matching', icon: GitMerge },
  { key: 'reconciliation', label: 'Reconciliation', icon: Table2 },
  { key: 'shortless', label: 'TDS Short / Less', icon: AlertTriangle },
  { key: 'followups', label: 'Follow-ups', icon: PhoneCall },
  { key: 'reports', label: 'Reports', icon: FileBarChart },
  { key: 'importhistory', label: 'Import History', icon: History },
  { key: 'audit', label: 'Audit Trail', icon: ShieldCheck },
];

function Sidebar({ page, setPage, reviewCount, dueTodayCount }) {
  return (
    <div className="flex flex-col shrink-0" style={{ width: 248, backgroundColor: COLORS.sidebar, height: '100%' }}>
      <div className="flex items-center gap-2.5 px-5" style={{ height: 64, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold" style={{ border: `1.5px solid ${COLORS.gold}`, color: COLORS.gold }}>S3</div>
        <div>
          <div className="text-white text-sm font-bold font-display leading-tight">Saarthi 360</div>
          <div className="text-[11px] leading-tight" style={{ color: COLORS.textMuted }}>TDS Reconciliation</div>
        </div>
      </div>
      <div className="flex-1 py-3 px-2.5 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          const active = page === item.key;
          const badge = item.key === 'matching' ? reviewCount : item.key === 'followups' ? dueTodayCount : 0;
          return (
            <button key={item.key} onClick={() => setPage(item.key)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition"
              style={{ backgroundColor: active ? COLORS.sidebarActive : 'transparent', color: active ? '#fff' : '#9AA2C0', borderLeft: active ? `2.5px solid ${COLORS.gold}` : '2.5px solid transparent' }}>
              <item.icon size={16} />
              <span className="flex-1 text-left">{item.label}</span>
              {badge > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: COLORS.gold, color: '#fff' }}>{badge}</span>}
            </button>
          );
        })}
      </div>
      <div className="px-5 py-4 text-[11px]" style={{ color: '#5C6389', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        Prototype build · mock data only
      </div>
    </div>
  );
}

const PAGE_TITLES = {
  dashboard: 'Dashboard', import: 'Import Data', matching: 'Data Cleaning & Matching', reconciliation: 'Reconciliation',
  shortless: 'TDS Short / Less', followups: 'Follow-ups', reports: 'Reports', importhistory: 'Import History', audit: 'Audit Trail',
};

function Header({ page, role, setRole, globalFY, setGlobalFY, userLabel }) {
  return (
    <div className="flex items-center justify-between px-6 shrink-0 bg-white" style={{ height: 64, borderBottom: `1px solid ${COLORS.border}` }}>
      <div>
        <div className="text-base font-bold font-display" style={{ color: COLORS.textPrimary }}>{PAGE_TITLES[page]}</div>
        <div className="text-xs" style={{ color: COLORS.textMuted }}>Saarthi 360 / TDS Reconciliation / {PAGE_TITLES[page]}</div>
      </div>
      <div className="flex items-center gap-3">
        <select value={globalFY} onChange={e => setGlobalFY(e.target.value)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={inputStyle}>
          <option value="All">All Financial Years</option>
          {FY_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
        <select value={role} onChange={e => setRole(e.target.value)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ ...inputStyle, color: role === 'Management' ? COLORS.pending.text : COLORS.textPrimary }}>
          <option>Accounts Executive</option><option>Accounts Manager</option><option>Management</option>
        </select>
        <div className="w-px h-6" style={{ backgroundColor: COLORS.border }} />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: COLORS.sidebar }}>
            {userLabel.split(' ').map(w => w[0]).slice(0, 2).join('')}
          </div>
          <div className="text-xs">
            <div className="font-semibold" style={{ color: COLORS.textPrimary }}>{userLabel}</div>
            <div style={{ color: COLORS.textMuted }}>{role}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Root App                                                             */
/* ------------------------------------------------------------------ */

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [role, setRole] = useState('Accounts Executive');
  const [globalFY, setGlobalFY] = useState('All');
  const [state, setState] = useState(() => createInitialState());
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [followupModalId, setFollowupModalId] = useState(null);
  const [resolveModalId, setResolveModalId] = useState(null);
  const [reconFilter, setReconFilter] = useState({ search: '', status: 'All', sort: 'diff_desc' });
  const [importForm, setImportForm] = useState({ source: 'Tally', fy: 'FY 2025-26' });
  const [importResult, setImportResult] = useState(null);
  const [sampleClicks, setSampleClicks] = useState(0);
  const [toasts, setToasts] = useState([]);

  const userLabel = role === 'Accounts Executive' ? 'Rohit Malhotra' : role === 'Accounts Manager' ? 'Kavita Nair' : 'Management';
  const canAct = role !== 'Management';
  const canResolve = role === 'Accounts Manager';
  const companies = state.companies;

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const addAudit = useCallback((action, record, oldValue, newValue) => {
    setState(prev => ({
      ...prev,
      auditLog: [{ id: Date.now() + Math.random(), datetime: new Date().toISOString(), user: `${userLabel} (${role})`, action, record, oldValue: oldValue || '—', newValue: newValue || '—' }, ...prev.auditLog],
    }));
  }, [role, userLabel]);

  function goTo(target, opts) {
    setPage(target);
    if (target === 'reconciliation' && opts && opts.status) {
      setReconFilter(f => ({ ...f, status: opts.status }));
    }
  }

  function confirmMatch(companyId) {
    const c = companies.find(x => x.id === companyId);
    setState(prev => ({ ...prev, companies: prev.companies.map(x => x.id === companyId ? { ...x, matchStatus: 'confirmed', matchConfidence: 97 } : x) }));
    addAudit('Manually confirmed company match', c.name, `${c.matchConfidence}% (review)`, '97% (confirmed)');
    addToast(`Match confirmed for ${c.name}`);
  }
  function rejectMatch(companyId) {
    const c = companies.find(x => x.id === companyId);
    setState(prev => ({ ...prev, companies: prev.companies.map(x => x.id === companyId ? { ...x, matchStatus: 'rejected' } : x) }));
    addAudit('Rejected suggested company match', c.name, `${c.matchConfidence}% (review)`, 'Rejected');
    addToast(`Match rejected for ${c.name}`, 'error');
  }
  function confirmPendingMatch(pmId) {
    const pm = state.pendingMatches.find(x => x.id === pmId);
    if (!pm) return;
    setState(prev => {
      let companiesNext = prev.companies;
      if (pm.suggestedCompanyId) {
        companiesNext = prev.companies.map(c => {
          if (c.id !== pm.suggestedCompanyId) return c;
          const updated = { ...c };
          if (pm.source === 'Tally') updated.tally = c.tally + pm.tdsAmount;
          else if (pm.source === 'Form 26AS') updated.form26as = c.form26as + pm.tdsAmount;
          else updated.saarthi = c.saarthi + pm.tdsAmount;
          return updated;
        });
      }
      return { ...prev, companies: companiesNext, pendingMatches: prev.pendingMatches.filter(x => x.id !== pmId) };
    });
    addAudit('Confirmed match for imported record', pm.rawName, `${pm.confidence}% suggested`, pm.suggestedName ? `Merged into ${pm.suggestedName}` : 'Confirmed as new record');
    addToast(`Match confirmed for "${pm.rawName}"`);
  }
  function rejectPendingMatch(pmId) {
    const pm = state.pendingMatches.find(x => x.id === pmId);
    setState(prev => ({ ...prev, pendingMatches: prev.pendingMatches.filter(x => x.id !== pmId) }));
    if (pm) addAudit('Rejected match for imported record', pm.rawName, `${pm.confidence}% suggested`, 'Rejected');
    addToast('Record rejected', 'error');
  }

  function openFollowupModal(companyId) { setFollowupModalId(companyId); }
  function submitFollowup(companyId, form) {
    const c = companies.find(x => x.id === companyId);
    setState(prev => ({
      ...prev,
      companies: prev.companies.map(x => x.id === companyId ? { ...x, followups: [...x.followups, { id: `f-${companyId}-${Date.now()}`, ...form }] } : x),
    }));
    addAudit('Logged follow-up', c.name, c.followups.length ? c.followups[c.followups.length - 1].status : '—', form.status);
    addToast(`Follow-up saved for ${c.name}`);
    setFollowupModalId(null);
  }

  function openResolveModal(companyId) { setResolveModalId(companyId); }
  function submitResolve(companyId, reason, remarks) {
    const c = companies.find(x => x.id === companyId);
    const status = getStatus(c);
    setState(prev => ({
      ...prev,
      companies: prev.companies.map(x => x.id === companyId ? { ...x, resolved: true, resolution: { reason, remarks, resolvedBy: `${userLabel} (${role})`, resolvedAt: new Date().toISOString() } } : x),
    }));
    addAudit('Marked discrepancy resolved', c.name, `${status} — Investigation Required`, `RESOLVED — ${reason}`);
    addToast(`${c.name} marked resolved`);
    setResolveModalId(null);
  }

  function handleLoadSample() {
    const processed = 110 + Math.floor(Math.random() * 40);
    const duplicates = 3 + Math.floor(Math.random() * 4);
    const review = 1 + Math.floor(Math.random() * 4);
    const matched = processed - duplicates - review;
    const result = { processed, matched, duplicates, review };
    setImportResult(result);
    const entry = { id: `imp-${Date.now()}`, date: new Date().toISOString(), source: importForm.source, fy: importForm.fy, records: processed, successful: matched, failed: processed - matched - duplicates, status: 'Completed', importedBy: `${userLabel} (${role})` };
    setState(prev => ({ ...prev, importHistory: [entry, ...prev.importHistory] }));
    addAudit(`Imported ${importForm.source} data`, `${importForm.fy} — ${processed} records`, '—', `${matched} processed successfully`);
    addToast(`Import completed — ${processed} records processed`);

    if (sampleClicks < CANNED_UPLOAD_MATCHES.length) {
      const canned = CANNED_UPLOAD_MATCHES[sampleClicks];
      const { company: match, score } = bestMatch(canned.rawName, companies);
      const confidence = Math.round(score * 100) || 35;
      setState(prev => ({
        ...prev,
        pendingMatches: [...prev.pendingMatches, {
          id: `pm-${Date.now()}`, rawName: canned.rawName, rawTAN: canned.rawTAN, source: importForm.source, fy: importForm.fy,
          tdsAmount: canned.tdsAmount, invoiceNo: canned.invoiceNo,
          suggestedCompanyId: confidence >= 40 ? match?.id : null, suggestedName: confidence >= 40 ? match?.name : null, confidence,
        }],
      }));
      setSampleClicks(n => n + 1);
    }
  }

  function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
      const rows = parsed.data;
      const knownTANs = new Set(companies.map(c => c.tan));
      const seen = new Set();
      let duplicates = 0, review = 0, matched = 0;
      const newPending = [];
      rows.forEach((row, idx) => {
        const tan = (row.TAN || row.tan || row.Tan || '').toString().trim().toUpperCase();
        const companyName = row['Company Name'] || row.company || row.Company || row['Party Name'] || '';
        const invNo = row['Invoice No'] || row.invoice_no || row.InvoiceNo || `ROW-${idx}`;
        const key = tan + '|' + invNo;
        if (seen.has(key)) { duplicates++; return; }
        seen.add(key);
        if (tan && knownTANs.has(tan)) { matched++; return; }
        review++;
        const { company: sug, score } = bestMatch(companyName, companies);
        const confidence = Math.round(score * 100);
        const tdsAmount = Number(row['TDS Amount'] || row.tds || row.TDS || 0) || 0;
        newPending.push({
          id: `pm-${Date.now()}-${idx}`, rawName: companyName || `Unnamed record ${idx + 1}`, rawTAN: tan, source: importForm.source, fy: importForm.fy,
          tdsAmount, invoiceNo: invNo, suggestedCompanyId: confidence >= 40 ? sug?.id : null, suggestedName: confidence >= 40 ? sug?.name : null, confidence: confidence || 20,
        });
      });
      const result = { processed: rows.length, matched, duplicates, review };
      setImportResult(result);
      const entry = { id: `imp-${Date.now()}`, date: new Date().toISOString(), source: importForm.source, fy: importForm.fy, records: rows.length, successful: matched, failed: rows.length - matched - duplicates - review, status: 'Completed', importedBy: `${userLabel} (${role})` };
      setState(prev => ({ ...prev, importHistory: [entry, ...prev.importHistory], pendingMatches: [...prev.pendingMatches, ...newPending] }));
      addAudit(`Imported ${importForm.source} data from uploaded file`, `${importForm.fy} — ${file.name}`, '—', `${matched} matched, ${review} flagged for review`);
      addToast(`File processed — ${rows.length} rows read`);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const reviewCount = companies.filter(c => c.matchStatus === 'review').length + state.pendingMatches.length;
  const dueTodayCount = companies.filter(c => {
    if (c.resolved || c.followups.length === 0) return false;
    const latest = c.followups[c.followups.length - 1];
    if (!latest.nextFollowupDate) return false;
    return daysBetween(new Date(latest.nextFollowupDate + 'T00:00:00'), TODAY) <= 0;
  }).length;

  const selectedCompany = selectedCompanyId ? companies.find(c => c.id === selectedCompanyId) : null;
  const followupCompany = followupModalId ? companies.find(c => c.id === followupModalId) : null;
  const resolveCompany = resolveModalId ? companies.find(c => c.id === resolveModalId) : null;

  return (
    <div className="w-full h-full flex" style={{ backgroundColor: COLORS.bg, minHeight: 720 }}>
      <GlobalStyle />
      <Sidebar page={page} setPage={setPage} reviewCount={reviewCount} dueTodayCount={dueTodayCount} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header page={page} role={role} setRole={setRole} globalFY={globalFY} setGlobalFY={setGlobalFY} userLabel={userLabel} />
        <div className="flex-1 overflow-y-auto p-6">
          {page === 'dashboard' && <DashboardPage companies={companies} globalFY={globalFY} goTo={goTo} />}
          {page === 'import' && <ImportPage importForm={importForm} setImportForm={setImportForm} onLoadSample={handleLoadSample} onFileUpload={handleFileUpload} importResult={importResult} importHistory={state.importHistory} canAct={canAct} goTo={goTo} />}
          {page === 'matching' && <MatchingPage companies={companies} pendingMatches={state.pendingMatches} onConfirmCompany={confirmMatch} onRejectCompany={rejectMatch} onConfirmPending={confirmPendingMatch} onRejectPending={rejectPendingMatch} canAct={canAct} />}
          {page === 'reconciliation' && <ReconciliationPage companies={companies} globalFY={globalFY} filter={reconFilter} setFilter={setReconFilter} onOpen={setSelectedCompanyId} />}
          {page === 'shortless' && <ShortLessPage companies={companies} globalFY={globalFY} onOpen={setSelectedCompanyId} onQuickFollowup={openFollowupModal} />}
          {page === 'followups' && <FollowupsPage companies={companies} onOpen={setSelectedCompanyId} onQuickFollowup={openFollowupModal} />}
          {page === 'reports' && <ReportsPage companies={companies} globalFY={globalFY} />}
          {page === 'importhistory' && <ImportHistoryPage importHistory={state.importHistory} />}
          {page === 'audit' && <AuditTrailPage auditLog={state.auditLog} />}
        </div>
      </div>

      {selectedCompany && (
        <CompanyDrilldown company={selectedCompany} onClose={() => setSelectedCompanyId(null)} canAct={canAct} canResolve={canResolve}
          onAddFollowup={openFollowupModal} onResolve={openResolveModal} />
      )}
      {followupCompany && <AddFollowupModal company={followupCompany} onClose={() => setFollowupModalId(null)} onSubmit={submitFollowup} />}
      {resolveCompany && <ResolveModal company={resolveCompany} onClose={() => setResolveModalId(null)} onSubmit={submitResolve} />}

      <Toasts toasts={toasts} />
    </div>
  );
}
