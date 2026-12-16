/*
 * Deterministic generators (ported from the data build so the mock Saarthi
 * contacts / PAN / GSTIN are stable and reproducible), plus name
 * normalisation, standardisation and similarity.
 */
import type { Contact } from '@/types';

export function fnv(input: string | number): number {
  let h = 0x811c9dc5;
  const s = String(input);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FN = ['Rajesh', 'Priya', 'Amit', 'Sunita', 'Vikram', 'Neha', 'Suresh', 'Kavita', 'Manoj', 'Deepa', 'Arjun', 'Pooja', 'Ramesh', 'Sneha', 'Anil', 'Divya', 'Sanjay', 'Meera', 'Ajay', 'Anita', 'Rohit', 'Kiran', 'Nikhil', 'Shweta', 'Prakash', 'Rekha', 'Vivek', 'Anjali', 'Harish', 'Swati'];
export const LN = ['Sharma', 'Mehta', 'Patel', 'Rao', 'Singh', 'Joshi', 'Iyer', 'Nair', 'Gupta', 'Menon', 'Reddy', 'Agarwal', 'Desai', 'Pillai', 'Bhatt', 'Krishnan', 'Chawla', 'Malhotra', 'Shetty', 'Verma', 'Kulkarni', 'Deshpande', 'Banerjee', 'Chopra', 'Jain', 'Kapoor', 'Naidu', 'Sinha', 'Bose', 'Pandey'];
const ROLES = ['Relationship Manager', 'Account Manager', 'Key Account Manager', 'Client Partner', 'Engagement Manager'];
const DEPTS = ['Sales', 'Client Servicing', 'Key Accounts', 'Business Development', 'Partnerships'];
const STATE: Record<string, string> = { MUM: '27', THA: '27', PNE: '27', PUN: '27', NAS: '27', NAG: '27', DEL: '07', GUR: '06', CHE: '33', COI: '33', BLR: '29', BAN: '29', HYD: '36', AHM: '24', SUR: '24', KOL: '19', CAL: '19', JAI: '08', LKO: '09', CHD: '04', IND: '23', BHO: '23', PAT: '10', RAN: '20', GZB: '09', RTK: '06', JDH: '08' };

export function domainFrom(std: string): string {
  const toks = (std || '').toLowerCase().split(/\s+/).filter((t) => /^[a-z0-9]+$/.test(t));
  const d = toks.slice(0, 2).join('') || 'company';
  return d.slice(0, 22) + '.co.in';
}

export function makePan(seed: string): string {
  const h = fnv('PAN' + seed);
  let a = '';
  for (let i = 0; i < 3; i++) a += LET[(h >>> (i * 5)) % 26];
  const h2 = fnv('PAN2' + seed);
  return `${a}C${LET[h2 % 26]}${(h2 >>> 5) % 10}${(h2 >>> 9) % 10}${(h2 >>> 13) % 10}${(h2 >>> 17) % 10}${LET[(h2 >>> 21) % 26]}`;
}

export function makeGstin(seed: string, pan: string): string {
  const sc = STATE[String(seed).slice(0, 3).toUpperCase()] || '27';
  const h = fnv('GST' + seed);
  return `${sc}${pan}${(h % 9) + 1}Z${(h >>> 4) % 10}`;
}

export function makeContact(seed: string, std: string, kind?: string): Contact {
  const h = fnv((kind || 'orig') + seed);
  const fn = FN[h % FN.length];
  const ln = LN[(h >>> 5) % LN.length];
  const dom = domainFrom(std);
  const p1 = String(90000 + (h % 10000)).slice(0, 5);
  const p2 = String(10000 + ((h >>> 7) % 90000)).slice(0, 5);
  return {
    name: `${fn} ${ln}`,
    email: `${fn.toLowerCase()}.${ln.toLowerCase()}@${dom}`,
    phone: `+91 ${p1} ${p2}`,
    role: ROLES[fnv('R' + seed) % ROLES.length],
    dept: DEPTS[fnv('D' + seed) % DEPTS.length],
  };
}

const SUFFIX_RE = /\b(PRIVATE LIMITED|PVT\.?\s*LTD\.?|LIMITED|LTD\.?|PVT\.?|LLP)\b/g;

/** The app's cleaning engine: raw import -> standardized / canonical-ish. */
export function normStd(raw: string | null | undefined): string {
  let s = (raw || '').toUpperCase();
  s = s.replace(/\(.*?\)/g, ' ');
  s = s.replace(SUFFIX_RE, ' ');
  s = s.replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  return s;
}

export function normName(name: string | null | undefined): string {
  let s = (name || '').toUpperCase();
  s = s.replace(SUFFIX_RE, ' ').replace(/\bCO\b|\bCORP\b|\bCORPORATION\b/g, ' ');
  s = s.replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  return s;
}

/** Jaccard similarity of normalised name tokens (0..1). */
export function nameSim(a: string, b: string): number {
  const na = normName(a);
  const nb = normName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const A = new Set(na.split(' '));
  const B = new Set(nb.split(' '));
  let inter = 0;
  A.forEach((x) => {
    if (B.has(x)) inter++;
  });
  const union = new Set([...A, ...B]).size;
  return union === 0 ? 0 : inter / union;
}
