import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, ROLES, uid } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Note, Grid, Kpi, Filter, Search, Row } from '../ui.jsx';

const QUARTERS = ['Q1 FY 2026/27', 'Q2 FY 2026/27', 'Q3 FY 2026/27', 'Q4 FY 2026/27', 'Q1 FY 2027/28'];

export function AdminSetup() {
  const { st, update, D } = useStore();
  const s = st.settings;
  const [f, set] = useForm({ queryOverdueDays: 7, ...s });
  const [closed, setClosed] = useState(s.closedQuarters);
  const save = () => update((x) => { Object.assign(x.settings, f, { closedQuarters: closed, renewalWindow: Number(f.renewalWindow), noRecent: Number(f.noRecent), atRisk: Number(f.atRisk), dormant: Number(f.dormant), updateDueDay: Number(f.updateDueDay), queryOverdueDays: Number(f.queryOverdueDays) || 7 }); }, 'Updated year set-up', 'Settings saved');
  return (
    <>
      <Header title="Year set-up" sub="The DLC administrator sets the reporting year, closes quarters and sets the thresholds the system uses." />
      <Grid n={4}><Kpi label="Users" value={st.users.filter((u) => u.active).length} to="/admin/users" /><Kpi label="Units and campuses" value={st.units.length} to="/admin/units" /><Kpi label="Indicators with targets" value={st.indicators.filter((i) => i.target).length + ' of ' + st.indicators.length} to="/admin/targets" /><Kpi label="Agreements" value={D.counts.total} to="/register" /></Grid>
      <Card title="1 · Reporting period" className="formcard">
        <FormGrid>
          <Field label="Reporting financial year" k="fy" type="select" opts={['FY 2025/26', 'FY 2026/27', 'FY 2027/28']} f={f} set={set} />
          <Field label="Current quarter" k="quarter" type="select" opts={['Q1', 'Q2', 'Q3', 'Q4']} f={f} set={set} />
          <Field label="Monthly updates due by day" k="updateDueDay" type="number" f={f} set={set} hint="Of the following month" />
          <Field label="Finance queries overdue after (days)" k="queryOverdueDays" type="number" f={f} set={set} hint="An unanswered query turns red for DLC and the unit" />
          <Field label="Director, DLC (on reports)" k="directorName" f={f} set={set} />
        </FormGrid>
      </Card>
      <Card title="2 · Closed quarters" className="formcard">
        <span className="mut">Units cannot change activities in a closed quarter; they ask DLC to reopen. Monthly updates are never locked by month.</span>
        <div className="radios">{QUARTERS.map((q) => <label key={q} className={'radio' + (closed.includes(q) ? ' on' : '')}><input type="checkbox" checked={closed.includes(q)} onChange={() => setClosed(closed.includes(q) ? closed.filter((x) => x !== q) : [...closed, q])} />{q}</label>)}</div>
      </Card>
      <Card title="3 · Monitoring thresholds (days)" className="formcard">
        <FormGrid n={4}>
          <Field label="No recent activity after" k="noRecent" type="number" f={f} set={set} />
          <Field label="At risk after" k="atRisk" type="number" f={f} set={set} />
          <Field label="Dormant after" k="dormant" type="number" f={f} set={set} />
          <Field label="Renewal alert window" k="renewalWindow" type="number" f={f} set={set} />
        </FormGrid>
      </Card>
      <Card title="4 · Targets and lists" className="formcard">
        <Row><span>Indicator targets for {f.fy}</span><Btn small to="/admin/targets">Set targets</Btn></Row>
        <Row><span>Stages and target days</span><Btn small to="/admin/stages">Edit stages</Btn></Row>
        <Row><span>Dropdown lists, including the Financing detail</span><Btn small to="/admin/lists">Edit lists</Btn></Row>
        <Actions><Btn kind="p" onClick={save}>Save set-up</Btn></Actions>
      </Card>
    </>
  );
}

export function Users() {
  const { st, update } = useStore();
  const [q, setQ] = useState(''); const [r, setR] = useState('All');
  const list = st.users.filter((u) => (!q || (u.name + u.email + u.unit).toLowerCase().includes(q.toLowerCase())) && (r === 'All' || u.role === r));
  return (
    <>
      <Header title="Users and roles" sub={`${st.users.filter((u) => u.active).length} active users`}><Btn kind="p" to="/admin/users/invite" icon="plus">Invite a user</Btn></Header>
      <div className="toolbar"><Search value={q} onChange={setQ} ph="Name, email or unit" /><Filter label="Role" value={r} onChange={setR} opts={[['All', 'All'], ...Object.entries(ROLES)]} /></div>
      <Card>
        <Table minw={900} headers={['User', 'Role', 'Unit', 'Status', '']} rows={list.map((u) => [<Two t={u.name} s={u.email} />, ROLES[u.role], u.unit, <Chip tone={u.active ? 'g' : 'n'}>{u.active ? 'Active' : 'Deactivated'}</Chip>,
          <Btn small onClick={() => update((s) => { const x = s.users.find((y) => y.id === u.id); x.active = !x.active; }, `${u.active ? 'Deactivated' : 'Reactivated'} ${u.name}`, u.active ? 'User deactivated' : 'User reactivated')}>{u.active ? 'Deactivate' : 'Reactivate'}</Btn>])} />
      </Card>
    </>
  );
}

const ROLE_HELP = {
  dlc: 'Creates partnerships, updates stages, reviews updates, writes commentary and reports. Sees all MOUs.',
  unit: 'Sees only the MOUs it works on. Writes monthly updates, logs activities, uploads evidence, suggests partners.',
  legal: 'Sees what is waiting for legal review and can view the portfolio, partners and MOUs.',
  finance: 'Verifies revenue (A-I-A) reported on activities.',
  mgmt: 'Sees the dashboard and reports; comments on MOUs.',
  sdaa: 'Receives the quarterly and consolidated reports; sees what the DG sees and can comment.',
  admin: 'Sets up the year, users, units, lists, stages and targets.',
};
export function InviteUser() {
  const { st, update } = useStore();
  const [f, set] = useForm({ name: '', email: '', role: 'unit', unit: 'L&D', title: '' });
  const save = () => { update((s) => s.users.push({ id: uid('u'), ...f, active: true }), `Invited ${f.email} as ${ROLES[f.role]}`, `Invitation sent to ${f.email}`); go('/admin/users'); };
  return (
    <>
      <Header title="Invite a user" crumb={['Users and roles', '/admin/users']} sub="They get an email to sign in with their KSG account." />
      <Card className="formcard">
        <FormGrid>
          <Field label="Name" k="name" required f={f} set={set} />
          <Field label="KSG email" k="email" type="email" required f={f} set={set} ph="name@ksg.ac.ke" />
          <Field label="Designation" k="title" f={f} set={set} />
          <Field label="Unit" k="unit" type="select" f={f} set={set} opts={st.units.map((u) => u.code)} />
          <Field label="Role" k="role" type="radio" span={2} f={f} set={set} opts={Object.entries(ROLES)} />
        </FormGrid>
        <Note>{ROLE_HELP[f.role]}</Note>
        <Actions><Btn to="/admin/users">Cancel</Btn><Btn kind="p" onClick={save} disabled={!f.name || !f.email.includes('@')}>Send invitation</Btn></Actions>
      </Card>
    </>
  );
}

export function Units() {
  const { st, D, update } = useStore();
  const [f, set, setF] = useForm({ code: '', name: '', location: '' });
  return (
    <>
      <Header title="Units and campuses" sub="Lead and implementing units, and the campuses that run partnership activities." />
      <Card>
        <Table minw={760} headers={['Code', 'Name', 'Location', '>MOUs', 'Status', '']} rows={st.units.map((u) => [<b>{u.code}</b>, u.name, u.location, D.mous.filter((m) => m.units.includes(u.code)).length, <Chip tone={u.active ? 'g' : 'n'}>{u.active ? 'Active' : 'Inactive'}</Chip>,
          <Btn small onClick={() => update((s) => { const x = s.units.find((y) => y.code === u.code); x.active = !x.active; }, `${u.active ? 'Deactivated' : 'Activated'} unit ${u.code}`, 'Unit updated')}>{u.active ? 'Deactivate' : 'Activate'}</Btn>])} />
      </Card>
      <Card title="Add a unit" className="formcard">
        <FormGrid n={3}><Field label="Code" k="code" f={f} set={set} /><Field label="Full name" k="name" f={f} set={set} /><Field label="Location" k="location" f={f} set={set} /></FormGrid>
        <Actions><Btn kind="p" disabled={!f.code || !f.name} onClick={() => { update((s) => { s.units.push({ ...f, active: true }); s.lists['KSG Lead Unit'].push(f.code); }, `Added unit ${f.code}`, 'Unit added'); setF({ code: '', name: '', location: '' }); }}>Add unit</Btn></Actions>
      </Card>
    </>
  );
}

export function Lists() {
  const { st, update } = useStore();
  const keys = Object.keys(st.lists);
  const [k, setK] = useState('Financing detail');
  const [item, setItem] = useState('');
  return (
    <>
      <Header title="Lists and categories" sub="The dropdown options used across the forms." />
      <div className="split">
        <Card title="Lists">{keys.map((x) => <Row key={x}><button className="nav" style={{ flex: 1, background: x === k ? 'var(--gs)' : undefined, color: x === k ? 'var(--g)' : undefined }} onClick={() => setK(x)}>{x}</button><span className="mut">{st.lists[x].length}</span></Row>)}</Card>
        <Card title={k}>
          {st.lists[k].map((v, i) => <Row key={v + i}><span>{v}</span><Btn small kind="ghost" onClick={() => update((s) => { s.lists[k].splice(i, 1); }, `Removed “${v}” from ${k}`, 'Removed')}>Remove</Btn></Row>)}
          <div className="hstack"><input className="f" value={item} onChange={(e) => setItem(e.target.value)} placeholder="New option" aria-label="New option" /><Btn kind="p" disabled={!item.trim()} onClick={() => { update((s) => { s.lists[k].push(item.trim()); }, `Added “${item.trim()}” to ${k}`, 'Added'); setItem(''); }}>Add</Btn></div>
          {k === 'Financing detail' && <Note>Shown as a second dropdown when a unit picks Financing as the main challenge.</Note>}
        </Card>
      </div>
    </>
  );
}

export function Stages() {
  const { st, update } = useStore();
  const [days, setDays] = useState(Object.fromEntries(st.stages.map((s) => [s.code, s.targetDays])));
  return (
    <>
      <Header title="Stages" sub="The fixed stage order. Local MOUs skip AG or Treasury and MFA clearance. Former stage 9 (JTC and workplan) is recorded on the MOU instead." />
      <Card>
        <Table minw={980} headers={['Code', 'Stage', 'Phase', 'Applies to', 'Evidence required', 'Target days']} rows={st.stages.map((s) => [s.code, <b>{s.name}</b>, s.phase, s.applies, <span className="mut">{s.evidence}</span>,
          <input className="f sm w-xs" type="number" aria-label={`Target days for ${s.name}`} value={days[s.code]} onChange={(e) => setDays({ ...days, [s.code]: e.target.value })} />])} />
      </Card>
      <Actions note="Target days colour the stage tracker red when a stage runs over."><Btn kind="p" onClick={() => update((x) => x.stages.forEach((s) => { s.targetDays = Number(days[s.code]) || 0; }), 'Updated stage target days', 'Stage targets saved')}>Save target days</Btn></Actions>
    </>
  );
}

export function IndicatorTargets() {
  const { st, update } = useStore();
  const [t, setT] = useState(Object.fromEntries(st.indicators.map((i) => [i.code, { target: i.target, baseline: i.baseline, active: i.active }])));
  const ch = (code, k, v) => setT({ ...t, [code]: { ...t[code], [k]: v } });
  return (
    <>
      <Header title="Indicator targets" crumb={['Year set-up', '/admin']} sub={`Targets and baselines for ${st.settings.fy}`} />
      <Card>
        <Table minw={980} headers={['Indicator', 'Measure', 'Baseline', 'Target', 'Active']} rows={st.indicators.map((i) => [<Two t={`${i.code} ${i.name}`} s={i.notes} />, i.measure,
          <input className="f sm w-sm" aria-label={`Baseline ${i.code}`} value={t[i.code].baseline} onChange={(e) => ch(i.code, 'baseline', e.target.value)} />,
          <input className="f sm w-sm" aria-label={`Target ${i.code}`} value={t[i.code].target} onChange={(e) => ch(i.code, 'target', e.target.value)} />,
          <input type="checkbox" aria-label={`Active ${i.code}`} checked={t[i.code].active} onChange={(e) => ch(i.code, 'active', e.target.checked)} />])} />
      </Card>
      <Actions><Btn to="/indicators">See results</Btn><Btn kind="p" onClick={() => update((s) => s.indicators.forEach((i) => Object.assign(i, t[i.code])), 'Updated indicator targets', 'Targets saved')}>Save targets</Btn></Actions>
    </>
  );
}

export function Audit() {
  const { st } = useStore();
  const [q, setQ] = useState('');
  const list = st.audit.filter((a) => !q || (a.who + a.what).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Header title="Audit trail" sub="Every change, who made it and when." />
      <div className="toolbar"><Search value={q} onChange={setQ} ph="Person or action" /></div>
      <Card><Table minw={760} headers={['When', 'Who', 'What']} rows={list.map((a) => [fdate(a.at.slice(0, 10)) + ' ' + a.at.slice(11, 16), a.who, a.what])} /></Card>
    </>
  );
}
