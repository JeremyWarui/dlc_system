// Routing, formatting and every figure the screens derive from the data.
import { useEffect, useState } from 'react';

/* ------------------------------------------------------------ routing (hash based, so Vercel needs no rewrites) */
export function parseHash() {
  const raw = (window.location.hash || '#/').slice(1);
  const [path, qs] = raw.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  return { path: path || '/', query };
}
export function useRoute() {
  const [r, setR] = useState(parseHash());
  useEffect(() => {
    const on = () => { setR(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}
export function go(path) { window.location.hash = path; }
export function matchRoute(pattern, path) {
  const a = pattern.split('/').filter(Boolean), b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

/* ------------------------------------------------------------ dates and numbers */
export const TODAY = new Date();
export const todayISO = () => new Date().toISOString().slice(0, 10);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function fdate(iso) {
  if (!iso) return '—';
  const d = new Date(iso.slice(0, 10) + 'T00:00:00');
  if (isNaN(d)) return iso;
  return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmonth(ym) {
  if (!ym) return '—';
  const [y, m] = ym.split('-').map(Number);
  return `${MONL[m - 1]} ${y}`;
}
export function daysBetween(a, b = todayISO()) {
  if (!a) return null;
  return Math.round((new Date(b + 'T00:00:00') - new Date(a.slice(0, 10) + 'T00:00:00')) / 864e5);
}
export function addYears(iso, n) {
  const d = new Date(iso + 'T00:00:00'); d.setFullYear(d.getFullYear() + Number(n)); return d.toISOString().slice(0, 10);
}
export const kshs = (n) => 'Kshs ' + Math.round(n || 0).toLocaleString('en-GB');
export const num = (n) => Math.round(n || 0).toLocaleString('en-GB');
/* Compact figures for summary cards: 256.4M, 14.4M, 928K. Tables keep full figures. */
export function short(n) {
  n = n || 0;
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return Math.round(n / 1e3) + 'K';
  return String(Math.round(n));
}
/* Money in tables: full figure, or a dash when there is none. */
/* "Ms. Grace Gichuru" -> "Grace"; role accounts like "Head of L&D (demo)" keep their full name. */
export function greetName(name = '') {
  const n = name.replace(/\s*\(demo\)/i, '').replace(/^(Mr|Ms|Mrs|Dr|Prof)\.?\s+/, '').trim();
  return /\b(of|officer|office|head|unit)\b/i.test(n) ? n : n.split(' ')[0];
}
export const amt = (n) => (n ? num(n) : '—');
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

/* Kenyan financial year: July to June. Q1 = Jul–Sep. */
export function fyOf(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00'); const y = d.getFullYear(); const m = d.getMonth() + 1;
  const start = m >= 7 ? y : y - 1;
  return `FY ${start}/${String(start + 1).slice(2)}`;
}
export function quarterOf(iso) {
  if (!iso) return '';
  const m = new Date(iso + 'T00:00:00').getMonth() + 1;
  return m >= 7 && m <= 9 ? 'Q1' : m >= 10 ? 'Q2' : m <= 3 ? 'Q3' : 'Q4';
}
export function periodOf(iso) { return iso ? `${quarterOf(iso)} ${fyOf(iso)}` : ''; }
export function monthsOfQuarter(q, fy) {
  const start = Number(fy.slice(3, 7));
  const map = { Q1: [[start, 7], [start, 8], [start, 9]], Q2: [[start, 10], [start, 11], [start, 12]], Q3: [[start + 1, 1], [start + 1, 2], [start + 1, 3]], Q4: [[start + 1, 4], [start + 1, 5], [start + 1, 6]] };
  return (map[q] || []).map(([y, m]) => `${y}-${String(m).padStart(2, '0')}`);
}
export function monthOptions(n = 8) {
  const out = []; const d = new Date(); d.setDate(1);
  for (let i = 0; i < n; i++) { out.push(d.toISOString().slice(0, 7)); d.setMonth(d.getMonth() - 1); }
  return out;
}
export const thisMonth = () => todayISO().slice(0, 7);

/* ------------------------------------------------------------ derived records */
export function stageIndex(stages, code) { return stages.findIndex((s) => s.code === code); }
export function nextStage(stages, mou, partner) {
  const local = (partner?.scope || '') === 'Local';
  let i = stageIndex(stages, mou.stage) + 1;
  while (i < stages.length && local && (stages[i].code === 'S5' || stages[i].code === 'S6')) i++;
  return stages[i] || null;
}
export function applicableStages(stages, partner) {
  const local = (partner?.scope || '') === 'Local';
  return stages.filter((s) => !(local && (s.code === 'S5' || s.code === 'S6')));
}

export const isSigned = (m) => !!m.signed || (!!m.sheetStatus && m.sheetStatus !== 'Pending');
export function health(m, s) {
  if (!isSigned(m)) return { key: 'pipeline', label: 'Not yet signed', tone: 'w' };
  if (!m.lastActivity) return { key: 'none', label: 'No dated activity', tone: 'n' };
  const d = daysBetween(m.lastActivity);
  if (d > s.dormant) return { key: 'dormant', label: 'Dormant: 12+ months', tone: 'r', days: d };
  if (d > s.atRisk) return { key: 'risk', label: 'At risk: 6+ months', tone: 'a', days: d };
  if (d > s.noRecent) return { key: 'quiet', label: 'No recent activity: 90+ days', tone: 'a', days: d };
  return { key: 'ok', label: 'On track', tone: 'g', days: d };
}
export function status(m, s) {
  if (m.closureType) return 'Closed';
  if (!isSigned(m)) return 'Pending';
  if (m.expiry && m.expiry < todayISO()) return 'Expired';
  // keep the sheet's own call on dormancy for MOUs whose activities are not yet dated
  if (health(m, s).key === 'dormant' || (!m.lastActivity && m.sheetStatus === 'Dormant')) return 'Dormant';
  return 'Active';
}
export const STATUS_TONE = { Active: 'g', Dormant: 'a', Expired: 'r', Pending: 'w', Closed: 'n' };
/* Revenue on an activity: what the unit reported, what Finance confirmed, and the figure to count.
   revenueStatus: 'To verify' -> 'Verified' | 'Queried' -> 'Answered' -> back to Finance. */
export const QUERY_REASONS = ['Amount differs from the ledger', 'Payment not found in the ledger', 'No receipt or proof of payment', 'Wrong MOU or activity', 'Not A-I-A revenue', 'Other'];
export const verifiedOf = (a) => (a.revenueStatus === 'Verified' ? (a.verifiedRevenue ?? a.revenue ?? 0) : 0);
export const revenueOf = (a) => (a.revenueStatus === 'Verified' && a.verifiedRevenue != null ? a.verifiedRevenue : a.revenue || 0);
export const lastQuery = (a) => [...(a.revenueLog || [])].reverse().find((e) => e.kind === 'queried');
export const queryAge = (a) => { const q = lastQuery(a); return q ? daysBetween(q.date) : 0; };
export const overdueDays = (st) => Number(st.settings.queryOverdueDays ?? 7);
/* Queries waiting on DLC or the unit (optionally one unit's). */
export const openQueries = (st, unit) => st.activities.filter((a) => a.revenueStatus === 'Queried' && (!unit || a.unit === unit));
export const ledgerToConfirm = (st) => (st.ledger || []).filter((e) => e.status === 'To confirm');

/* Activities migrated from the old register as one lump sum per MOU. */
export const isOpening = (a) => /^opening balance/i.test(a.title || '');
export const HEALTH_COLOR = { 'On track': '#0F6B47', 'No recent activity: 90+ days': '#E0B44C', 'At risk: 6+ months': '#D99A20', 'Dormant: 12+ months': '#C62828', 'No dated activity': '#D0D5DD', 'Not yet signed': '#9C6B30' };
export const HEALTH_ORDER = Object.keys(HEALTH_COLOR);
export const STATUS_COLOR = { Active: '#0F6B47', Dormant: '#D99A20', Expired: '#C62828', Pending: '#9C6B30', Closed: '#98A2B3' };

export function renewal(m, s) {
  if (!m.expiry || !isSigned(m) || m.closureType) return null;
  const d = -daysBetween(m.expiry);
  if (d < 0) return { label: m.renewalDecision ? `Expired: ${m.renewalDecision}` : 'Expired: decision required', tone: 'r', days: d };
  if (d <= s.renewalWindow) return { label: `Renewal due in ${d} days`, tone: 'a', days: d };
  return null;
}

/* One object every screen can read: MOUs enriched with partner, status, money and flags. */
export function derive(st) {
  const s = st.settings;
  const P = Object.fromEntries(st.partners.map((p) => [p.id, p]));
  const actBy = {};
  st.activities.forEach((a) => { (actBy[a.mouId] = actBy[a.mouId] || []).push(a); });
  const mous = st.mous.map((m) => {
    const acts = actBy[m.id] || [];
    const revenue = acts.reduce((t, a) => t + revenueOf(a), 0);
    const contribution = acts.reduce((t, a) => t + (a.contribution || 0), 0);
    const partner = P[m.partnerId] || { name: m.partnerId, scope: '', country: '' };
    const stt = status(m, s);
    const gaps = [];
    if (!m.focal && !m.officer) gaps.push('No focal officer');
    const signedOk = isSigned(m);
    if (signedOk && !m.workplan) gaps.push('No workplan');
    if (signedOk && !m.jtc) gaps.push('No JTC');
    const stg = st.stages.find((x) => x.code === m.stage);
    return { ...m, isSigned: signedOk, partner, acts, revenue, contribution, value: revenue + contribution, status: stt, health: health(m, s), renewal: renewal(m, s), gaps, stageName: stg?.name || '', daysAtStage: m.stageSince ? daysBetween(m.stageSince) : null };
  });
  const by = (k) => mous.filter((m) => m.status === k).length;
  const inForce = mous.filter((m) => m.status === 'Active' || m.status === 'Dormant');
  const countries = new Set(st.partners.filter((p) => p.iso).map((p) => p.iso));
  return {
    mous, P, inForce,
    counts: { total: mous.length, active: by('Active'), dormant: by('Dormant'), expired: by('Expired'), pending: by('Pending'), closed: by('Closed'), inForce: inForce.length,
      renewalDue: mous.filter((m) => m.renewal && m.renewal.days >= 0).length, expiredNoDecision: mous.filter((m) => m.status === 'Expired' && !m.renewalDecision).length,
      partners: st.partners.length, countries: countries.size },
    revenue: mous.reduce((t, m) => t + m.revenue, 0),
    contribution: mous.reduce((t, m) => t + m.contribution, 0),
  };
}

export function mouById(D, id) { return D.mous.find((m) => m.id === id); }

/* MOUs an implementing unit works on (lead or implementing). */
export function unitMous(D, unit) { return D.mous.filter((m) => m.units.includes(unit) || (unit && m.units.includes('All campuses') && unit.includes('Campus'))); }

/* Which monthly updates are due for a unit this month. */
export function dueUpdates(st, D, unit, month = thisMonth()) {
  return unitMous(D, unit).filter((m) => m.status !== 'Pending' && m.status !== 'Closed').map((m) => {
    const u = st.updates.find((x) => x.mouId === m.id && x.unit === unit && x.month === month);
    return { mou: m, update: u };
  });
}

/* ------------------------------------------------------------ indicators */
export function indicatorValue(code, st, D, fy = st.settings.fy, q = null) {
  const inP = (a) => a.date && fyOf(a.date) === fy && (!q || quarterOf(a.date) === q);
  const done = st.activities.filter((a) => a.status === 'Completed' && inP(a));
  const delivery = (a) => a.format && a.format !== 'Meeting / Engagement' && a.format !== 'JTC / Workplan';
  const signedIn = (m) => m.signed && fyOf(m.signed) === fy && (!q || quarterOf(m.signed) === q);
  const inForce = D.inForce;
  switch (code) {
    case 'T1.1': return new Set(done.filter(delivery).map((a) => a.mouId)).size;
    case 'T1.2': return done.filter((a) => a.format === 'Programme Delivery').length;
    case 'T1.3': return done.reduce((t, a) => t + (a.contribution || 0), 0);
    case 'T1.4': return D.mous.filter((m) => signedIn(m) && m.theme === 'Research & Publications').length;
    case 'T1.5': return D.mous.filter((m) => signedIn(m) && m.type === 'Data Sharing Agreement').length;
    case 'T1.6': return D.mous.filter((m) => signedIn(m) && m.theme === 'Consultancy & Advisory Services').length;
    case 'T1.7': return D.mous.filter((m) => m.status === 'Pending' && m.theme === 'Research & Publications').length;
    case 'T1.8': return new Set(inForce.filter((m) => m.partner.type === 'Professional Body').map((m) => m.partnerId)).size;
    case 'T2.1': return pct(inForce.filter((m) => m.focal || m.officer).length, inForce.length) + '%';
    case 'T2.2': return pct(inForce.filter((m) => m.workplan).length, inForce.length) + '%';
    case 'T2.3': return pct(new Set(done.filter(delivery).map((a) => a.mouId)).size, inForce.length) + '%';
    case 'T2.4': return D.mous.filter((m) => ['risk', 'dormant'].includes(m.health.key)).length;
    case 'T2.5': { const due = D.mous.filter((m) => m.renewal); return pct(due.filter((m) => m.renewalDecision).length, due.length) + '%'; }
    case 'T2.6': return done.reduce((t, a) => t + revenueOf(a), 0);
    case 'T2.7': return done.reduce((t, a) => t + (a.extN || 0), 0);
    case 'T2.8': return done.filter((a) => a.format === 'Meeting / Engagement').length;
    case 'T2.9': return D.counts.pending;
    default: return '';
  }
}
export function indicatorStatus(ind, val) {
  if (!ind.active) return { label: 'Inactive', tone: 'n' };
  const t = parseFloat(String(ind.target).replace(/[^0-9.]/g, ''));
  if (isNaN(t)) return { label: 'No target', tone: 'n' };
  const v = parseFloat(String(val).replace(/[^0-9.]/g, '')) || 0;
  const lowerBetter = ind.code === 'T2.4';
  const met = lowerBetter ? v <= t : v >= t;
  return met ? { label: 'Target met', tone: 'g' } : { label: 'Below target', tone: 'a' };
}

/* ------------------------------------------------------------ roles */
export const ROLES = {
  dlc: 'DLC officer', admin: 'DLC administrator', unit: 'Implementing unit', legal: 'Legal Services',
  finance: 'Finance', mgmt: 'DG and management', sdaa: 'SDAA',
};
export const can = {
  editMou: (u) => u.role === 'dlc' || u.role === 'admin',
  createPartnership: (u) => u.role === 'dlc' || u.role === 'admin',
  updateStage: (u, m) => u.role === 'dlc' || u.role === 'admin' || (u.role === 'legal' && m?.stage === 'S4'),
  comment: (u) => ['mgmt', 'sdaa', 'dlc'].includes(u.role),
  logActivity: (u, m) => u.role === 'dlc' || (u.role === 'unit' && m?.units.includes(u.unit)),
  upload: (u) => u.role === 'dlc' || u.role === 'unit' || u.role === 'admin',
  verifyRevenue: (u) => u.role === 'finance',
  seeAll: (u) => u.role !== 'unit',
};
export const uid = (p) => `${p}-${Date.now().toString(36).slice(-5).toUpperCase()}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
