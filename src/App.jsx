import React, { useState, useEffect } from 'react';

function Redirect({ to }) { useEffect(() => { go(to); }, [to]); return null; }
import { useStore } from './store.jsx';
import { useRoute, matchRoute, go, ROLES, dueUpdates, openQueries, queryAge, overdueDays, ledgerToConfirm } from './lib.js';
import { Icon } from './ui.jsx';
import { notificationsFor, searchAll } from './pages/common.jsx';
import * as C from './pages/common.jsx';
import * as M from './pages/mou.jsx';
import * as U from './pages/unit.jsx';
import * as W from './pages/work.jsx';
import * as P from './pages/partners.jsx';
import * as R from './pages/reports.jsx';
import * as X from './pages/admin.jsx';
import * as F from './pages/finance.jsx';

/* Sidebar per role: [path, label, icon, badgeKey] */
const NAV = {
  // entries starting with '§' are section headings
  dlc: [['§', 'Overview'], ['/dashboard', 'Dashboard', 'chart'], ['/home', 'My desk', 'home'], ['§', 'Work'], ['/updates', 'Monthly updates', 'doc', 'updates'], ['/interest', 'Partnership interest', 'spark', 'interest'], ['/comments', 'Comments', 'chat', 'comments'], ['/stages', 'Stage tracker', 'steps'], ['/revenue-queries', 'Finance queries', 'coins', 'queries'], ['§', 'Records'], ['/register', 'MOU register', 'list'], ['/partners', 'Partners', 'users'], ['/activities', 'Activities', 'plus'], ['§', 'Reporting'], ['/reports', 'Reports', 'file'], ['/indicators', 'Indicators', 'target']],
  unit: [['/unit-dashboard', 'Dashboard', 'chart'], ['/home', 'My desk', 'home'], ['/updates/new', 'Monthly update', 'doc', 'due'], ['/activities/new', 'Log an activity', 'plus'], ['/my-activities', 'My activities', 'check'], ['/revenue-queries', 'Finance queries', 'coins', 'queries'], ['/my-documents', 'Documents', 'file'], ['/comments', 'Comments from DLC', 'chat'], ['/suggest', 'Suggest a partner', 'spark'], ['/reports/unit', 'Unit report', 'print']],
  legal: [['/dashboard', 'Dashboard', 'chart'], ['/legal', 'My desk', 'home', 'legal'], ['/register', 'MOU register', 'list'], ['/partners', 'Partners', 'users']],
  finance: [['/dashboard', 'Dashboard', 'chart'], ['/finance', 'My desk', 'home', 'finance'], ['/finance/verified', 'Verified revenue', 'target'], ['/register', 'MOU register', 'list'], ['/reports', 'Reports', 'file']],
  mgmt: [['/dashboard', 'Dashboard', 'chart'], ['/register', 'MOU register', 'list'], ['/partners', 'Partners', 'users'], ['/reports', 'Reports', 'file'], ['/indicators', 'Indicators', 'target'], ['/comments', 'My comments', 'chat']],
  admin: [['/dashboard', 'Dashboard', 'chart'], ['§', 'Set-up'], ['/admin', 'Year set-up', 'home'], ['/admin/users', 'Users and roles', 'users'], ['/admin/units', 'Units and campuses', 'globe'], ['/admin/lists', 'Lists and categories', 'list'], ['/admin/stages', 'Stages', 'steps'], ['/admin/targets', 'Indicator targets', 'target'], ['§', 'Records'], ['/admin/audit', 'Audit trail', 'clock'], ['/register', 'MOU register', 'doc']],
};
NAV.sdaa = NAV.mgmt;
/* Where each role lands after signing in: the dashboard first. */
export const HOME = { dlc: '/dashboard', unit: '/unit-dashboard', legal: '/dashboard', finance: '/dashboard', mgmt: '/dashboard', sdaa: '/dashboard', admin: '/dashboard' };
/* Each role's desk: the work waiting for them. */
const DESK = { legal: '/legal', finance: '/finance', mgmt: '/dashboard', sdaa: '/dashboard', admin: '/admin' };

/* Every page. roles: who may open it (omit = everyone signed in). */
const ROUTES = [
  ['/home', ({ user }) => (user.role === 'unit' ? <U.UnitHome /> : user.role === 'dlc' ? <W.DLCHome /> : <Redirect to={DESK[user.role]} />)],
  ['/dashboard', R.Dashboard],
  ['/register', M.Register],
  ['/stages', M.StageTracker, ['dlc', 'admin', 'legal']],
  ['/mou/new', M.CreatePartnership, ['dlc', 'admin']],
  ['/mou/:id', M.MOUDetail],
  ['/mou/:id/:tab', M.MOUDetail],
  ['/mou/:id/do/edit', M.EditMOU, ['dlc', 'admin']],
  ['/mou/:id/do/assign', M.AssignMOU, ['dlc', 'admin']],
  ['/mou/:id/do/stage', M.StageUpdate, ['dlc', 'admin', 'legal']],
  ['/mou/:id/do/renewal', M.RenewalDecision, ['dlc', 'admin']],
  ['/mou/:id/do/upload', M.UploadDocument, ['dlc', 'admin', 'unit']],
  ['/partners', P.Partners],
  ['/partners/new', P.PartnerForm, ['dlc', 'admin']],
  ['/partners/:id', P.PartnerProfile],
  ['/partners/:id/edit', P.PartnerForm, ['dlc', 'admin']],
  ['/interest', W.InterestQueue, ['dlc', 'admin']],
  ['/interest/:id', W.InterestDetail, ['dlc', 'admin']],
  ['/suggest', U.SuggestPartner, ['unit']],
  ['/activities', W.Activities, ['dlc', 'admin', 'finance', 'mgmt', 'sdaa']],
  ['/activities/new', U.ActivityForm, ['dlc', 'unit']],
  ['/activities/:id/answer', F.AnswerQuery, ['dlc', 'unit']],
  ['/revenue-queries', F.RevenueQueries, ['dlc', 'admin', 'unit']],
  ['/ledger/:id', F.LedgerConfirm, ['dlc']],
  ['/activities/:id', W.ActivityDetail],
  ['/activities/:id/edit', U.ActivityForm, ['dlc', 'unit']],
  ['/updates', W.PeriodUpdates, ['dlc', 'admin']],
  ['/updates/new', U.MonthlyUpdate, ['unit', 'dlc']],
  ['/updates/:id', W.UpdateReview],
  ['/updates/:id/edit', U.MonthlyUpdate, ['unit', 'dlc']],
  ['/commentary', W.DLCCommentary, ['dlc']],
  ['/reopen/new', U.ReopenRequest, ['unit']],
  ['/reopen/:id', W.ReopenApprove, ['dlc', 'admin']],
  ['/my-activities', U.UnitActivities, ['unit']],
  ['/my-documents', U.UnitEvidence, ['unit']],
  ['/unit-dashboard', U.UnitDashboard, ['unit']],
  ['/comments', C.CommentsInbox],
  ['/comments/new', C.NewComment, ['mgmt', 'sdaa', 'dlc']],
  ['/notifications', C.Notifications],
  ['/profile', C.Profile],
  ['/search', C.SearchResults],
  ['/reports', R.Reports, ['dlc', 'admin', 'finance', 'mgmt', 'sdaa']],
  ['/reports/monthly', R.MonthlyReport],
  ['/reports/quarterly', R.QuarterlyReport],
  ['/reports/consolidated', R.SDAAReport],
  ['/reports/sdaa', R.SDAAReport],
  ['/reports/dashboard', R.DashboardReport],
  ['/reports/unit', R.UnitReport],
  ['/reports/mou/:id', R.MOUReport],
  ['/indicators', R.Indicators],
  ['/legal', W.LegalHome, ['legal', 'dlc', 'admin']],
  ['/legal/:id', W.LegalReview, ['legal', 'dlc', 'admin']],
  ['/finance', F.FinanceCheck, ['finance', 'dlc', 'admin']],
  ['/finance/record', F.RecordRevenue, ['finance']],
  ['/finance/verified', W.VerifiedRevenue, ['finance', 'dlc', 'admin', 'mgmt', 'sdaa']],
  ['/finance/:id', F.RevenueVerify, ['finance']],
  ['/contributions/:id', W.ContributionCheck, ['dlc', 'admin']],
  ['/admin', X.AdminSetup, ['admin']],
  ['/admin/users', X.Users, ['admin']],
  ['/admin/users/invite', X.InviteUser, ['admin']],
  ['/admin/units', X.Units, ['admin']],
  ['/admin/lists', X.Lists, ['admin']],
  ['/admin/stages', X.Stages, ['admin']],
  ['/admin/targets', X.IndicatorTargets, ['admin']],
  ['/admin/audit', X.Audit, ['admin', 'dlc']],
];

function findRoute(path) {
  for (const [pat, Comp, roles] of ROUTES) {
    const p = matchRoute(pat, path);
    if (p) return { Comp, roles, params: p };
  }
  return null;
}

/* Top-bar search: matches appear as you type; Enter or "See all" opens the full results page. */
function TopSearch({ q, setQ, path }) {
  const { st, D, user } = useStore();
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  useEffect(() => { if (!path.startsWith('/search')) setQ(''); setOpen(false); }, [path]);
  const r = searchAll(st, D, user, q);
  const groups = [
    ['MOUs', r.mous.slice(0, 4).map((m) => [`/mou/${m.id}`, m.partner.short || m.partner.name, `${m.id} · ${m.status}`])],
    ['Partners', r.partners.slice(0, 3).map((p) => [`/partners/${p.id}`, p.name, p.country || ''])],
    ['Activities', r.acts.slice(0, 3).map((a) => [`/activities/${a.id}`, a.title, a.mouId])],
  ].filter(([, l]) => l.length);
  const flat = groups.flatMap(([, l]) => l);
  const total = r.mous.length + r.partners.length + r.acts.length;
  const all = () => { setOpen(false); go('/search?q=' + encodeURIComponent(q)); };
  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, -1)); }
    else if (e.key === 'Escape') { setOpen(false); }
  };
  let n = -1;
  return (
    <form role="search" className="topsearch" onSubmit={(e) => { e.preventDefault(); if (hi >= 0 && flat[hi]) { setOpen(false); go(flat[hi][0]); } else all(); }}>
      <Icon k="search" s={16} color="#5D6B7A" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(-1); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={key}
        placeholder="Search MOUs, partners, activities" aria-label="Search MOUs, partners, activities" role="combobox" aria-expanded={open && !!r.t} aria-controls="topsearch-l" autoComplete="off" />
      {open && r.t && (
        <div className="ts-pop" id="topsearch-l" role="listbox">
          {groups.length === 0 && <div className="ts-none">No matches for “{q}”</div>}
          {groups.map(([g, l]) => (
            <div key={g} className="ts-grp"><div className="ts-gh">{g}</div>
              {l.map(([to, t, s]) => { n += 1; const i = n; return (
                <a key={to} href={'#' + to} role="option" aria-selected={i === hi} className="ts-item" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)} onMouseEnter={() => setHi(i)}>
                  <span className="ts-t">{t}</span><span className="ts-s">{s}</span></a>); })}
            </div>))}
          {total > 0 && <button type="button" className="ts-all" onMouseDown={(e) => e.preventDefault()} onClick={all}>See all {total} results</button>}
        </div>
      )}
    </form>
  );
}

function Shell({ children, path }) {
  const { user, st, D, setUserId, reset, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const notes = notificationsFor(user, st, D);
  const badge = {
    due: notes.filter((n) => n.kind === 'due').length,
    interest: st.interests.filter((i) => i.status === 'New').length,
    updates: st.updates.filter((u) => u.status === 'Submitted' && !u.reviewed).length + st.reopen.filter((r) => r.status === 'Pending').length,
    comments: st.comments.filter((c) => c.replies.length === 0).length,
    legal: D.mous.filter((m) => m.stage === 'S4' && m.status === 'Pending').length,
    finance: st.activities.filter((a) => a.revenueStatus === 'To verify' || a.revenueStatus === 'Answered').length,
    queries: openQueries(st, user.role === 'unit' ? user.unit : undefined).length + (user.role === 'dlc' ? ledgerToConfirm(st).length : 0),
  };
  // red only when something is overdue: last month's unit updates past the due day
  const today = new Date();
  const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonth = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  const overdue = user.role === 'unit' && today.getDate() > Number(st.settings.updateDueDay || 5) && dueUpdates(st, D, user.unit, prevMonth).some((x) => !x.update || x.update.status === 'Draft');
  const hot = { due: overdue, queries: openQueries(st, user.role === 'unit' ? user.unit : undefined).some((a) => queryAge(a) > overdueDays(st)) };
  const initials = user.name.replace(/\(.*\)/, '').replace(/^(Mr|Ms|Mrs|Dr|Prof)\.?\s+/, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const label = user.role === 'unit' ? `Implementing unit · ${user.unit}` : user.role === 'dlc' && user.id === 'u2' ? 'Director, DLC' : ROLES[user.role];
  return (
    <div className="app">
      <nav className={'side' + (open ? ' open' : '')} aria-label="Main" onClick={() => setOpen(false)}>
        <a className="brand" href={'#' + HOME[user.role]}><span className="brand-m" aria-hidden="true">KSG</span><span><b>Partnerships</b><span>{label}</span></span></a>
        {NAV[user.role].map(([to, t, ic, b], i) => {
          if (to === '§') return <div key={'h' + i} className="nav-h">{t}</div>;
          const on = path === to || (to !== '/home' && to.length > 1 && path.startsWith(to + '/') && !NAV[user.role].some(([o]) => o !== to && o.startsWith(to) && path.startsWith(o)));
          return <a key={to} href={'#' + to} className={'nav' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined}><Icon k={ic} />{t}{b && badge[b] > 0 && <span className={'badge' + (hot[b] ? ' hot' : '')} aria-label={`${badge[b]} ${hot[b] ? 'overdue' : 'waiting'}`}>{badge[b]}</span>}</a>;
        })}
        <div className="side-foot">
          <button className="nav" onClick={() => { setUserId(''); go('/'); }}><Icon k="users" />Switch role</button>
          <button className="nav" onClick={reset}><Icon k="reset" />Reset demo data</button>
        </div>
      </nav>
      <div className="main-col">
        <div className="topbar">
          <button className="iconbtn menu-btn" aria-label="Open menu" onClick={() => setOpen(!open)}><Icon k="menu" /></button>
          <TopSearch q={q} setQ={setQ} path={path} />
          <div className="top-r">
            <a href="#/notifications" className="iconbtn" aria-label={`Notifications, ${notes.length}`}><Icon k="bell" />{notes.length > 0 && <span className="dot">{notes.length}</span>}</a>
            <span className="who"><b>{user.name}</b><span>{user.title}</span></span>
            <a href="#/profile" className="avatar" aria-label="My profile">{initials}</a>
          </div>
        </div>
        <div className="demo-bar noprint"><span className="demo-long">Demo prototype with test data. Changes are saved in this browser only.</span><span className="demo-short">Demo · test data</span><span><button onClick={() => { setUserId(''); go('/'); }}>Switch role</button></span></div>
        <main className="content" id="main">{children}</main>
      </div>
      {toast && <div className="toast" role="status"><Icon k="check" s={16} />{toast}</div>}
    </div>
  );
}

export default function App() {
  const { user, toast } = useStore();
  const { path, query } = useRoute();
  if (path === '/forgot') return <C.ForgotPassword />;
  if (!user || path === '/' || path === '/signin') return <>{<C.SignIn />}{toast && <div className="toast" role="status">{toast}</div>}</>;
  const r = findRoute(path);
  let body;
  if (!r) body = <C.NotFound />;
  else if (r.roles && !r.roles.includes(user.role)) body = <C.NoAccess />;
  else { const Comp = r.Comp; body = <Comp params={r.params} query={query} user={user} key={path} />; }
  return <Shell path={path}>{body}</Shell>;
}
