import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, fmonth, kshs, num, short, pct, thisMonth, monthOptions, monthsOfQuarter, fyOf, quarterOf, periodOf, unitMous, indicatorValue, indicatorStatus, STATUS_COLOR, HEALTH_COLOR, todayISO, daysBetween, verifiedOf, revenueOf } from '../lib.js';
const underQ = (a) => a.revenueStatus === 'Queried' || a.revenueStatus === 'Answered';
import { Card, Header, Btn, Chip, Table, Two, Grid, KpiBand, Donut, HBars, Columns, WorldMap, Filter, Note, Row, Print, Empty } from '../ui.jsx';
import { statusChip } from './mou.jsx';
import { NoAccess } from './common.jsx';

const SCOPES = ['Beyond Africa', 'African', 'Local'];
const STATUSES = ['Active', 'Dormant', 'Expired', 'Pending', 'Closed'];
const latestMonth = (st) => [...new Set(st.updates.filter((u) => u.status === 'Submitted').map((u) => u.month))].sort().reverse()[0] || thisMonth();

/* ------------------------------------------------------------ figures shared by the dashboard and the reports */
function useFigures() {
  const { st, D } = useStore();
  const c = D.counts;
  const month = latestMonth(st);
  const ups = st.updates.filter((u) => u.month === month && u.status === 'Submitted');
  const ch = {}; ups.forEach((u) => { ch[u.main] = (ch[u.main] || 0) + 1; });
  const sub = {}; ups.filter((u) => u.main === 'Financing' && u.sub).forEach((u) => { sub[u.sub] = (sub[u.sub] || 0) + 1; });
  const pipe = st.stages.slice(0, 8).map((s) => [s.name, D.mous.filter((m) => m.status === 'Pending' && m.stage === s.code).length]).filter((x) => x[1] > 0);
  const years = {}; D.mous.filter((m) => m.signed).forEach((m) => { const y = m.signed.slice(0, 4); years[y] = (years[y] || 0) + 1; });
  const yearItems = Object.entries(years).sort().slice(-6);
  const counts = {}; const names = {};
  const region = {};
  st.partners.forEach((p) => { if (p.iso) { counts[p.iso] = (counts[p.iso] || 0) + 1; names[p.iso] = p.country; if (p.scope !== 'Beyond Africa') region[p.iso] = 'Africa'; else if (!region[p.iso]) region[p.iso] = 'Beyond'; } });
  const health = {}; D.mous.filter((m) => m.isSigned && !m.closureType).forEach((m) => { health[m.health.label] = (health[m.health.label] || 0) + 1; });
  const theme = {}; D.mous.forEach((m) => { theme[m.theme] = (theme[m.theme] || 0) + 1; });
  const noDate = st.activities.filter((a) => !a.date).length;
  const toVerify = st.activities.filter((a) => a.revenueStatus === 'To verify').length;
  const noWorkplan = D.inForce.filter((m) => !m.workplan).length;
  const atRisk = D.mous.filter((m) => m.health.key === 'risk').length;
  const longest = D.mous.filter((m) => m.status === 'Pending').sort((a, b) => (b.daysAtStage || 0) - (a.daysAtStage || 0))[0];
  const topSub = Object.entries(sub).sort((a, b) => b[1] - a[1])[0];
  const issues = [
    ['Main challenge reported', `${ch.Financing || 0} of ${ups.length} MOUs reporting in ${fmonth(month)} name Financing as the main challenge${topSub ? `; the most common detail is “${topSub[0]}” (${topSub[1]})` : ''}.`, '/updates'],
    ['Renewal decisions', `${c.expiredNoDecision} agreement${c.expiredNoDecision === 1 ? ' has' : 's have'} expired without a recorded decision and ${c.renewalDue} more fall due within ${Math.round(st.settings.renewalWindow / 30)} months.`, '/register?flag=Renewal'],
    ['Agreements without a workplan', `${noWorkplan} of ${c.inForce} MOUs in force have no approved workplan, so delivery cannot be tracked against plan.`, '/register?flag=Gaps'],
    ['Pipeline', `${c.pending} agreements are in the pipeline${longest ? `; the longest wait is ${longest.partner.short || longest.partner.name} at ${longest.stageName} (${longest.daysAtStage} days)` : ''}.`, '/stages'],
    ['Inactive partnerships', `${c.dormant} MOUs are dormant and ${atRisk} are at risk with no completed activity for over six months.`, '/register?flag=At risk or dormant'],
    ['Data to validate', `${noDate} activities have no date and ${toVerify} revenue entries await Finance verification.`, '/finance'],
  ];
  const scopeRows = STATUSES.map((s) => [s, ...SCOPES.map((sc) => D.mous.filter((m) => m.status === s && m.partner.scope === sc).length)]).filter((r) => r[1] + r[2] + r[3] > 0);
  return { st, D, c, month, ups, ch, sub, pipe, yearItems, counts, names, region, health, theme, issues, scopeRows };
}

const HCOL = HEALTH_COLOR;

function Kpis({ F, links = true }) {
  const { c, D } = F;
  const L = (x) => (links ? x : undefined);
  const fy = F.st.settings.fy;
  const signedFY = D.mous.filter((m) => m.signed && fyOf(m.signed) === fy).length;
  return <KpiBand items={[
    [c.total, 'Agreements', null, L('/register'), `${c.inForce} in force`],
    [c.active, 'Active', null, L('/register?status=Active'), 'Signed, activity in the last 12 months'],
    [c.dormant, 'Dormant', c.dormant ? 'warn' : null, L('/register?status=Dormant'), 'Signed, no activity for 12+ months'],
    [c.expired, 'Expired', c.expired ? 'bad' : null, L('/register?status=Expired'), 'Past expiry date'],
    [signedFY, 'Signed this financial year', null, L('/register'), fy],
    [c.renewalDue, 'Renewals due', c.renewalDue ? 'warn' : null, L('/register?flag=Renewal'), 'In the next 180 days'],
    [c.pending, 'In the pipeline', null, L('/stages'), 'Not yet signed'],
    ['Kshs ' + short(D.revenue + D.contribution), 'Value to date', null, undefined, 'Revenue and partner contributions'],
  ]} />;
}
function StatusDonut({ F }) { const { c } = F; return <Donut parts={[['Active', c.active, STATUS_COLOR.Active, '/register?status=Active'], ['Dormant', c.dormant, STATUS_COLOR.Dormant, '/register?status=Dormant'], ['Expired', c.expired, STATUS_COLOR.Expired, '/register?status=Expired'], ['Pending', c.pending, STATUS_COLOR.Pending, '/register?status=Pending'], ['Closed', c.closed, STATUS_COLOR.Closed]].filter((p) => p[1])} center={c.total} sub="agreements" />; }
function HealthDonut({ F }) { const parts = Object.entries(F.health).map(([k, v]) => [k, v, HCOL[k] || '#98A2B3']); return <Donut parts={parts} center={parts.reduce((t, p) => t + p[1], 0)} sub="signed" />; }
function ScopeTable({ F, report }) {
  const rows = F.scopeRows.map((r) => [report ? r[0] : statusChip(r[0]), r[1], r[2], r[3], <b>{r[1] + r[2] + r[3]}</b>]);
  const tot = [1, 2, 3].map((i) => F.scopeRows.reduce((t, r) => t + r[i], 0));
  rows.push([<b>Total</b>, <b>{tot[0]}</b>, <b>{tot[1]}</b>, <b>{tot[2]}</b>, <b>{tot[0] + tot[1] + tot[2]}</b>]);
  if (report) return <RTable headers={['Status', 'Beyond Africa', 'African', 'Local', 'Total']} rows={rows} />;
  return <Table compact minw={300} headers={['Status', '>Beyond Africa', '>African', '>Local', '>Total']} rows={rows} />;
}
function MapCard({ F }) {
  const [links, setLinks] = useState(false);
  return (
    <Card title="Where our partners are" right={<span className="hstack lg"><span className="mut">{F.c.partners} partners · {F.c.countries} countries</span>
      <span className="seg" role="group" aria-label="Map view"><button type="button" className={links ? '' : 'on'} aria-pressed={!links} onClick={() => setLinks(false)}>Countries</button><button type="button" className={links ? 'on' : ''} aria-pressed={links} onClick={() => setLinks(true)}>Links from Nairobi</button></span></span>}>
      <WorldMap counts={F.counts} names={F.names} region={F.region} links={links} onPick={(iso) => go('/register?country=' + iso)} />
    </Card>
  );
}
function Issues({ F, act = true }) {
  return <Card title="Key issues for attention" right={<span className="mut">Written by the system from the data</span>}>
    {F.issues.map(([a, b, to]) => <Row key={a} top><b className="lbl-col">{a}</b><span className="flex1 lh">{b}</span>{act && <Btn small to={to}>Act</Btn>}</Row>)}
  </Card>;
}
function Challenges({ F }) {
  return <><HBars items={Object.entries(F.ch).sort((a, b) => b[1] - a[1])} />
    {Object.keys(F.sub).length > 0 && <><span className="mut" style={{ marginTop: 'var(--s-2)' }}>Financing, in detail</span><HBars color="#D99A20" items={Object.entries(F.sub).sort((a, b) => b[1] - a[1])} /></>}</>;
}

/* ------------------------------------------------------------ dashboard */
export function Dashboard() {
  const F = useFigures();
  const { st, D, user } = useStore();
  const top = [...D.mous].filter((m) => m.value > 0).sort((a, b) => b.value - a.value).slice(0, 8);
  const watch = D.mous.filter((m) => (m.renewal && !m.renewalDecision) || ['risk', 'dormant'].includes(m.health.key)).slice(0, 6);
  const watchAll = D.mous.filter((m) => (m.renewal && !m.renewalDecision) || ['risk', 'dormant'].includes(m.health.key)).length;
  const recent = [...st.comments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const awaiting = st.comments.filter((c) => c.replies.length === 0).length;
  return (
    <>
      <Header title="Partnerships dashboard" sub={`Portfolio as at ${fdate(todayISO())} · ${st.settings.fy}`}>
        <Btn to="/reports/dashboard" icon="print">Dashboard report</Btn>
        {(user.role === 'mgmt' || user.role === 'sdaa') && <Btn kind="p" to="/comments/new" icon="chat">Comment on an MOU</Btn>}
        {user.role === 'dlc' && <Btn kind="p" to="/reports">Generate report</Btn>}
      </Header>
      <Kpis F={F} />
      <Grid n={3}>
        <Card title="Agreements by status"><StatusDonut F={F} /></Card>
        <Card title="Activity health (signed MOUs)"><HealthDonut F={F} /></Card>
        <Card title="Status by scope"><ScopeTable F={F} /></Card>
      </Grid>
      <MapCard F={F} />
      <Issues F={F} act={user.role === 'dlc' || user.role === 'admin'} />
      <Grid n={3}>
        <Card title="Pipeline by stage" right={<a href="#/stages">Tracker</a>}><HBars items={F.pipe} color="#9C6B30" /></Card>
        <Card title="Agreements signed per year"><Columns items={F.yearItems} /></Card>
        <Card title={`Main challenges · ${fmonth(F.month)}`}><Challenges F={F} /></Card>
      </Grid>
      <Grid n={2}>
        <Card title="Value to KSG by MOU (Kshs)" right={<span className="mut">Revenue plus partner contribution</span>}><HBars items={top.map((m) => [m.partner.short || m.id, m.value, m.contribution > m.revenue ? '#1D4F91' : '#0F6B47', `/mou/${m.id}`])} fmt={short} /></Card>
        <Card title="Agreements by thematic area"><HBars items={Object.entries(F.theme).sort((a, b) => b[1] - a[1])} /></Card>
      </Grid>
      <Grid n={2}>
        <Card title="Watchlist" right={<span className="mut">{watch.length} of {watchAll}</span>}><Table minw={440} headers={['MOU', 'Flag']} rows={watch.map((m) => [<Two t={m.partner.short || m.partner.name} s={m.id} to={`/mou/${m.id}`} />, <span className="chips">{m.renewal && <Chip tone={m.renewal.tone}>{m.renewal.label}</Chip>}{['risk', 'dormant'].includes(m.health.key) && <Chip tone={m.health.tone}>{m.health.label}</Chip>}</span>])} foot={<><span className="mut">Renewals due, at risk and dormant</span><Btn small to="/register?flag=At risk or dormant">See all in the register</Btn></>} /></Card>
        <Card title="Latest comments" right={<span className="mut">{awaiting} awaiting a reply</span>}>
          <div>{recent.map((c) => <Row key={c.id} top><Two t={`${c.author} · ${c.mouId}`} s={c.text.slice(0, 140)} to={`/mou/${c.mouId}/comments`} /><Chip tone={c.replies.length ? 'g' : 'a'}>{c.replies.length ? 'Answered' : 'Awaiting'}</Chip></Row>)}</div>
          <div className="card-foot"><span className="mut">{st.comments.length} comment{st.comments.length === 1 ? '' : 's'} in all</span><Btn small to="/comments">All comments</Btn></div>
        </Card>
      </Grid>
    </>
  );
}

/* ------------------------------------------------------------ report pieces */
function RTable({ headers, rows }) { return <table className="rtable"><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>) : <tr><td colSpan={headers.length}>None.</td></tr>}</tbody></table>; }
function Letterhead({ title, period }) {
  return <div className="letterhead"><div className="hstack lg"><span className="brand-m">KSG</span><div><b>Kenya School of Government</b><div className="mut">Directorate of Linkages and Collaborations</div></div></div><div style={{ textAlign: 'right' }}><b>{title}</b><div className="mut">{period}</div></div></div>;
}
const Sec = ({ n, children }) => <div className="rsec">{n}. {children}</div>;
function Signoff({ a = 'Prepared by: DLC officer', b = 'Approved by: Director, Linkages and Collaborations' }) {
  return <div className="signoff">{[a, b].map((x) => <div key={x}><b>{x}</b><div className="mut">Name, signature and date</div></div>)}</div>;
}
function ReportPage({ title, back = '/reports', controls, children }) {
  return (
    <>
      <div className="noprint"><Header title={title} crumb={['Reports', back]}>{controls}<Print /></Header></div>
      <div className="doc">{children}</div>
    </>
  );
}
/* MOU block: objective, activities, progress and next action, challenges. */
function MouBlock({ m, ups, acts }) {
  return <RTable headers={['Objective', 'Activities', 'Progress and next action', 'Challenges']} rows={[[
    m.objectives || m.theme,
    acts.length ? acts.map((a) => <div key={a.id}>• {a.title}{a.date ? ` (${fdate(a.date)})` : ''}</div>) : 'None recorded in the period.',
    ups.length ? ups.map((u) => <div key={u.id} style={{ marginBottom: 'var(--s-2)' }}><b>{u.unit}:</b> {u.progress}{u.wayForward && <div><i>Next:</i> {u.wayForward}</div>}</div>) : 'No update submitted.',
    ups.length ? ups.map((u) => <div key={u.id}>{u.challenges || '—'} <i>({u.main}{u.sub ? `: ${u.sub}` : ''})</i></div>) : '—',
  ]]} />;
}

/* ------------------------------------------------------------ reports centre */
export function Reports() {
  const { user } = useStore();
  const items = [
    ['Monthly report', 'DLC commentary plus every unit’s update for the month.', '/reports/monthly', 'DLC'],
    ['Quarterly report', 'Consolidates the three monthly reports; choose Full year for the annual report.', '/reports/quarterly', 'DG and management'],
    ['Consolidated report', 'Every agreement in one report: status, progress, challenges and next action, by scope.', '/reports/consolidated', 'DG, SDAA and management'],
    ['Dashboard report', 'The dashboard on two printable pages.', '/reports/dashboard', 'Management'],
    ['MOU report', 'One agreement in full: facts, activities, progress and challenges.', '/reports/mou/MOU-26-012', 'Partner meetings'],
    ['Unit report', 'One implementing unit’s MOUs, activities and updates.', '/reports/unit', 'Heads of units'],
    ['Indicators', 'Corporate workplan targets and portfolio health indicators.', '/indicators', 'SDAA and management'],
  ];
  return (
    <>
      <Header title="Reports" sub="Built from the data as it stands. No approval step: print or save as PDF; signature lines appear on the printout." />
      <Grid n={3}>{items.map(([t, s, to, who]) => <a key={t} href={'#' + to} className="card card-link"><div className="card-h"><h2 className="h2">{t}</h2><Chip tone="n">{who}</Chip></div><span className="mut flex1">{s}</span><span className="card-go">Open report <span aria-hidden="true">→</span></span></a>)}</Grid>
    </>
  );
}

export function MonthlyReport({ query }) {
  const { st, D } = useStore();
  const [month, setMonth] = useState(query.month || latestMonth(st));
  const ups = st.updates.filter((u) => u.month === month && u.status === 'Submitted');
  const com = st.commentary.find((c) => c.month === month);
  const mouIds = [...new Set(ups.map((u) => u.mouId))];
  const ch = {}; ups.forEach((u) => { ch[u.main] = (ch[u.main] || 0) + 1; });
  const acts = st.activities.filter((a) => a.date && a.date.slice(0, 7) === month);
  return (
    <ReportPage title="Monthly report" controls={<Filter label="Month" value={month} onChange={setMonth} opts={monthOptions(8).map((x) => [x, fmonth(x)])} />}>
      <Letterhead title="Monthly partnerships report" period={fmonth(month)} />
      <Sec n={1}>DLC commentary</Sec>
      <p className="pre m0">{com?.text || 'DLC has not written its commentary for this month yet.'}</p>
      <Sec n={2}>At a glance</Sec>
      <RTable headers={['Updates received', 'MOUs in force', 'Activities dated this month', 'Main challenge']} rows={[[ups.length, D.counts.inForce, acts.length, Object.entries(ch).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ') || '—']]} />
      <Sec n={3}>Progress by MOU</Sec>
      {mouIds.length === 0 && <p className="mut">No updates submitted for this month.</p>}
      {mouIds.map((id) => { const m = D.mous.find((x) => x.id === id); return <div key={id} className="vstack"><b>{m.partner.name} <span className="mut">({id} · {m.partner.scope})</span></b><MouBlock m={m} ups={ups.filter((u) => u.mouId === id)} acts={acts.filter((a) => a.mouId === id)} />{ups.filter((u) => u.mouId === id && u.dlcNote).map((u) => <div key={u.id}><i>DLC note:</i> {u.dlcNote}</div>)}</div>; })}
      <Signoff />
    </ReportPage>
  );
}

export function QuarterlyReport({ query }) {
  const F = useFigures();
  const { st, D } = F;
  const [q, setQ] = useState(query.q || st.settings.quarter);
  const [fy, setFy] = useState(st.settings.fy);
  const months = q === 'Full year' ? ['Q1', 'Q2', 'Q3', 'Q4'].flatMap((x) => monthsOfQuarter(x, fy)) : monthsOfQuarter(q, fy);
  const ups = st.updates.filter((u) => months.includes(u.month) && u.status === 'Submitted');
  const inQ = (iso) => iso && fyOf(iso) === fy && (q === 'Full year' || quarterOf(iso) === q);
  const acts = st.activities.filter((a) => inQ(a.date));
  const latest = {}; ups.forEach((u) => { const k = u.mouId + '|' + u.unit; if (!latest[k] || latest[k].month < u.month) latest[k] = u; });
  const L = Object.values(latest);
  const mouIds = [...new Set(L.map((u) => u.mouId))];
  const ch = {}; L.forEach((u) => { ch[u.main] = (ch[u.main] || 0) + 1; });
  const signedQ = D.mous.filter((m) => inQ(m.signed));
  const coms = st.commentary.filter((c) => months.includes(c.month));
  const period = `${q === 'Full year' ? 'Full year' : q} ${fy}`;
  return (
    <ReportPage title="Quarterly report" controls={<><Filter label="Quarter" value={q} onChange={setQ} opts={['Q1', 'Q2', 'Q3', 'Q4', 'Full year']} /><Filter label="Year" value={fy} onChange={setFy} opts={['FY 2025/26', 'FY 2026/27', 'FY 2027/28']} /></>}>
      <Letterhead title={q === 'Full year' ? 'Annual partnerships report' : 'Quarterly partnerships report'} period={period} />
      <Sec n={1}>Summary</Sec>
      <p className="m0">KSG had {D.counts.total} agreements on record: {D.counts.inForce} in force ({D.counts.active} active, {D.counts.dormant} dormant), {D.counts.expired} expired and {D.counts.pending} in the pipeline. In {period}, {signedQ.length} agreement{signedQ.length === 1 ? ' was' : 's were'} signed and {acts.length} dated activit{acts.length === 1 ? 'y was' : 'ies were'} recorded. Units submitted {ups.length} monthly updates; the main challenge reported was {Object.entries(ch).sort((a, b) => b[1] - a[1])[0]?.[0] || 'not stated'}.</p>
      <Sec n={2}>Portfolio status by scope</Sec>
      <ScopeTable F={F} report />
      <Sec n={3}>Agreements signed in the period</Sec>
      <RTable headers={['MOU', 'Partner', 'Scope', 'Date signed', 'Expiry']} rows={signedQ.map((m) => [m.id, m.partner.name, m.partner.scope, fdate(m.signed), fdate(m.expiry)])} />
      <Sec n={4}>Activities</Sec>
      <RTable headers={['Activity', 'MOU', 'Unit', 'Date', 'Participants', 'Revenue (Kshs)']} rows={acts.map((a) => [a.title, a.mouId, a.unit, fdate(a.date), a.ksgN + a.extN, a.revenue ? num(a.revenue) : '—'])} />
      <Sec n={5}>Value to KSG</Sec>
      <RTable headers={['Measure', 'In the period', 'To date']} rows={[['Revenue to KSG, A-I-A (Kshs)', num(acts.reduce((t, a) => t + revenueOf(a), 0)), num(D.revenue)], ['Of which verified by Finance (Kshs)', num(acts.reduce((t, a) => t + verifiedOf(a), 0)), num(st.activities.reduce((t, a) => t + verifiedOf(a), 0))], ['Of which under Finance query (Kshs)', num(acts.filter(underQ).reduce((t, a) => t + (a.revenue || 0), 0)), num(st.activities.filter(underQ).reduce((t, a) => t + (a.revenue || 0), 0))], ['Partner contribution (Kshs)', num(acts.reduce((t, a) => t + a.contribution, 0)), num(D.contribution)], ['External participants reached', num(acts.reduce((t, a) => t + a.extN, 0)), num(st.activities.reduce((t, a) => t + a.extN, 0))]]} />
      <Sec n={6}>Indicators</Sec>
      <RTable headers={['Code', 'Indicator', 'Target', 'Result', 'Status']} rows={st.indicators.filter((i) => i.active).map((i) => { const v = indicatorValue(i.code, st, D, fy, q === 'Full year' ? null : q); const s = indicatorStatus(i, v); return [i.code, i.name, i.target || '—', typeof v === 'number' && v > 9999 ? num(v) : v, s.label]; })} />
      <div className="pagebreak" />
      <Sec n={7}>Progress by MOU (from the monthly updates)</Sec>
      {mouIds.map((id) => { const m = D.mous.find((x) => x.id === id); return <div key={id} className="vstack"><b>{m.partner.name} <span className="mut">({id})</span></b><MouBlock m={m} ups={L.filter((u) => u.mouId === id)} acts={acts.filter((a) => a.mouId === id)} /></div>; })}
      <Sec n={8}>Challenges</Sec>
      <RTable headers={['Main challenge', 'MOUs', 'Detail']} rows={Object.entries(ch).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v, k === 'Financing' ? Object.entries(L.filter((u) => u.main === 'Financing' && u.sub).reduce((o, u) => ({ ...o, [u.sub]: (o[u.sub] || 0) + 1 }), {})).map(([a, b]) => `${a} (${b})`).join('; ') : ''])} />
      <Sec n={9}>Pipeline and renewals</Sec>
      <RTable headers={['MOU', 'Partner', 'Stage or flag', 'Waiting on']} rows={[...D.mous.filter((m) => m.status === 'Pending').map((m) => [m.id, m.partner.name, `${m.stageName} (${m.daysAtStage} days)`, m.pendingWith]), ...D.mous.filter((m) => m.renewal).map((m) => [m.id, m.partner.name, m.renewal.label, m.renewalDecision || 'Decision required'])]} />
      <Sec n={10}>DLC commentary and recommendations</Sec>
      {coms.length ? coms.map((c) => <p key={c.id} className="pre m0"><b>{fmonth(c.month)}:</b> {c.text}</p>) : <p className="mut">No DLC commentary recorded for these months.</p>}
      <Signoff />
    </ReportPage>
  );
}

export function SDAAReport() {
  const F = useFigures();
  const { st, D } = F;
  const latest = (id) => st.updates.filter((u) => u.mouId === id && u.status === 'Submitted').sort((a, b) => b.month.localeCompare(a.month))[0];
  return (
    <ReportPage title="Consolidated report">
      <Letterhead title="Consolidated report on partnership agreements" period={`As at ${fdate(todayISO())}`} />
      <Sec n={1}>Overview</Sec>
      <p className="m0">{D.counts.total} agreements with {D.counts.partners} partners in {D.counts.countries} countries: {SCOPES.map((s) => `${D.mous.filter((m) => m.partner.scope === s).length} ${s}`).join(', ')}.</p>
      <Sec n={2}>Status by scope</Sec>
      <ScopeTable F={F} report />
      {SCOPES.map((s, i) => (
        <React.Fragment key={s}>
          <Sec n={3 + i}>{s} agreements</Sec>
          <RTable headers={['MOU', 'Partner', 'Status', 'Progress', 'Challenges', 'Next action']} rows={D.mous.filter((m) => m.partner.scope === s).map((m) => { const u = latest(m.id); return [m.id, m.partner.name, m.status === 'Pending' ? `Pending: ${m.stageName}` : m.status, u?.progress || '—', u ? `${u.main}${u.sub ? ': ' + u.sub : ''}` : '—', u?.wayForward || m.outstanding || '—']; })} />
        </React.Fragment>
      ))}
      <Sec n={6}>Key issues</Sec>
      <RTable headers={['Issue', 'Detail']} rows={F.issues.map(([a, b]) => [a, b])} />
      <Signoff />
    </ReportPage>
  );
}

export function DashboardReport() {
  const F = useFigures();
  const { st } = F;
  return (
    <ReportPage title="Dashboard report">
      <Letterhead title="Partnerships dashboard" period={`As at ${fdate(todayISO())} · ${st.settings.fy}`} />
      <Kpis F={F} links={false} />
      <Grid n={2}><div><b>Agreements by status</b><StatusDonut F={F} /></div><div><b>Activity health</b><HealthDonut F={F} /></div></Grid>
      <ScopeTable F={F} report />
      <div className="pagebreak" />
      <b>Where our partners are</b>
      <WorldMap counts={F.counts} names={F.names} region={F.region} list={false} />
      <Sec n={1}>Key issues for attention</Sec>
      <RTable headers={['Issue', 'Detail']} rows={F.issues.map(([a, b]) => [a, b])} />
      <Grid n={2}><div><b>Pipeline by stage</b><HBars items={F.pipe} color="#9C6B30" /></div><div><b>Main challenges · {fmonth(F.month)}</b><Challenges F={F} /></div></Grid>
    </ReportPage>
  );
}

export function MOUReport({ params }) {
  const { st, D, user } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  if (!m) return <Card><Empty title="MOU not found" /></Card>;
  if (user.role === 'unit' && !m.units.includes(user.unit)) return <NoAccess />;
  const ups = st.updates.filter((u) => u.mouId === m.id && u.status === 'Submitted').sort((a, b) => b.month.localeCompare(a.month));
  const latestPerUnit = Object.values(ups.reduce((o, u) => (o[u.unit] ? o : { ...o, [u.unit]: u }), {}));
  return (
    <ReportPage title="MOU report" back="/reports" controls={<Filter label="MOU" value={m.id} onChange={(v) => go(`/reports/mou/${v}`)} opts={D.mous.map((x) => [x.id, `${x.id} · ${x.partner.short || x.partner.name}`])} />}>
      <Letterhead title="MOU report" period={`${m.id} · ${fdate(todayISO())}`} />
      <RTable headers={['Partner', 'Scope', 'Status', 'Signed', 'Expiry', 'Lead unit']} rows={[[m.partner.name, m.partner.scope, m.status, fdate(m.signed), fdate(m.expiry), m.leadUnit]]} />
      <Sec n={1}>Objectives and areas of collaboration</Sec>
      <p className="pre m0">{m.objectives || '—'}{m.areas ? '\n\n' + m.areas : ''}</p>
      <Sec n={2}>Activities</Sec>
      <RTable headers={['Activity', 'Date', 'Format', 'Unit', 'Status', 'Revenue (Kshs)']} rows={m.acts.map((a) => [a.title, fdate(a.date), a.format || '—', a.unit, a.status, a.revenue ? num(a.revenue) : '—'])} />
      <Sec n={3}>Progress, challenges and next action</Sec>
      <MouBlock m={m} ups={latestPerUnit} acts={[]} />
      <Sec n={4}>Value to KSG</Sec>
      <RTable headers={['Revenue (A-I-A)', 'Partner contribution', 'Non-cash value']} rows={[[kshs(m.revenue), kshs(m.contribution), m.valueNonCash || '—']]} />
      <Signoff a="Prepared by: DLC officer" b="Director, Linkages and Collaborations" />
    </ReportPage>
  );
}

export function UnitReport() {
  const { st, D, user } = useStore();
  const units = [...new Set(D.mous.flatMap((m) => m.units))].sort();
  const [unit, setUnit] = useState(user.role === 'unit' ? user.unit : 'L&D');
  const mine = unitMous(D, unit);
  const ids = new Set(mine.map((m) => m.id));
  const acts = st.activities.filter((a) => ids.has(a.mouId) && a.unit === unit);
  const ups = st.updates.filter((u) => u.unit === unit && u.status === 'Submitted');
  return (
    <ReportPage title="Unit report" back={user.role === 'unit' ? '/unit-dashboard' : '/reports'} controls={user.role !== 'unit' && <Filter label="Unit" value={unit} onChange={setUnit} opts={units} />}>
      <Letterhead title="Implementing unit report" period={`${unit} · ${fdate(todayISO())}`} />
      <Sec n={1}>MOUs</Sec>
      <RTable headers={['MOU', 'Partner', 'Role', 'Status', 'Last activity']} rows={mine.map((m) => [m.id, m.partner.name, m.leadUnit === unit ? 'Lead' : 'Implementing', m.status, fdate(m.lastActivity)])} />
      <Sec n={2}>Activities</Sec>
      <RTable headers={['Activity', 'MOU', 'Date', 'Status', 'Participants', 'Revenue (Kshs)']} rows={acts.map((a) => [a.title, a.mouId, fdate(a.date), a.status, a.ksgN + a.extN, a.revenue ? num(a.revenue) : '—'])} />
      <Sec n={3}>Latest updates</Sec>
      <RTable headers={['Month', 'MOU', 'Progress', 'Main challenge', 'Next action']} rows={ups.sort((a, b) => b.month.localeCompare(a.month)).slice(0, 20).map((u) => [fmonth(u.month), u.mouId, u.progress, u.main + (u.sub ? `: ${u.sub}` : ''), u.wayForward])} />
      <Signoff a={`Prepared by: ${unit}`} b="Head of unit" />
    </ReportPage>
  );
}

/* ------------------------------------------------------------ indicators */
export function Indicators() {
  const { st, D } = useStore();
  const [fy, setFy] = useState(st.settings.fy);
  const tier = (t) => st.indicators.filter((i) => i.code.startsWith(t));
  const fmt = (v) => (typeof v === 'number' && v > 9999 ? short(v) : v);
  // a quarter that has not started yet stays blank rather than showing a misleading 0
  const future = (q) => fy > st.settings.fy || (fy === st.settings.fy && Number(q.slice(1)) > Number(String(st.settings.quarter || 'Q4').slice(1)));
  const rows = (list) => list.map((i) => {
    const v = indicatorValue(i.code, st, D, fy);
    const s = indicatorStatus(i, v);
    const flow = i.measure === 'Flow';
    return [<Two t={`${i.code} ${i.name}`} s={i.definition} />, i.baseline || '—', i.target || '—', ...['Q1', 'Q2', 'Q3', 'Q4'].map((q) => (flow && !future(q) ? fmt(indicatorValue(i.code, st, D, fy, q)) : '')), <b>{fmt(v)}</b>, <Chip tone={s.tone}>{s.label}</Chip>];
  });
  const H = ['Indicator', '>Baseline', '>Target', '>Q1', '>Q2', '>Q3', '>Q4', '>Result', 'Status'];
  return (
    <>
      <Header title="Indicators" sub="Calculated live from the register and activities. Targets are set by the DLC administrator.">
        <Filter label="Year" value={fy} onChange={setFy} opts={['FY 2025/26', 'FY 2026/27', 'FY 2027/28']} />
      </Header>
      <Card title="Tier 1 · Corporate workplan targets"><Table minw={940} headers={H} rows={rows(tier('T1'))} /></Card>
      <Card title="Tier 2 · Portfolio health (DLC management)"><Table minw={940} headers={H} rows={rows(tier('T2'))} /></Card>
      <span className="mut text-sm">Q1 to Q4 show what each quarter delivered. A blank quarter has not started yet, or the indicator is a snapshot measured once (its current value is under Result).</span>
    </>
  );
}
