import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, fmonth, kshs, num, short, daysBetween, addYears, todayISO, unitMous, can, nextStage, applicableStages, STATUS_TONE, uid } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Note, Empty, Dl, Tabs, Filter, Search, StageBar, Grid, Kpi, Row, FileDrop, Icon, RichText, COUNTRIES, isoOfCountry } from '../ui.jsx';
import { Thread, NoAccess } from './common.jsx';

export const statusChip = (s) => <Chip tone={STATUS_TONE[s] || 'n'}>{s}</Chip>;
export const nextMouId = (st) => { const n = Math.max(0, ...st.mous.map((m) => Number(m.id.slice(-3)) || 0)) + 1; return `MOU-${todayISO().slice(2, 4)}-${String(n).padStart(3, '0')}`; };
export const nextPartnerId = (st) => `P-${String(Math.max(0, ...st.partners.map((p) => Number(p.id.slice(2)) || 0)) + 1).padStart(3, '0')}`;

/* ------------------------------------------------------------ register */
export function Register({ query }) {
  const { D, user, st } = useStore();
  const [q, setQ] = useState(query.q || '');
  const [fs, setFs] = useState(query.status || 'All');
  const [scope, setScope] = useState('All');
  const [unit, setUnit] = useState('All');
  const [flag, setFlag] = useState(query.flag || 'All');
  const [country, setCountry] = useState(query.country || '');
  let list = user.role === 'unit' ? unitMous(D, user.unit) : D.mous;
  const t = q.toLowerCase();
  list = list.filter((m) => (!t || [m.id, m.partner.name, m.partner.short, m.theme].join(' ').toLowerCase().includes(t))
    && (fs === 'All' || m.status === fs) && (scope === 'All' || m.partner.scope === scope) && (unit === 'All' || m.units.includes(unit))
    && (!country || m.partner.iso === country) && (flag === 'All' || (flag === 'Renewal' && m.renewal) || (flag === 'At risk or dormant' && ['risk', 'dormant'].includes(m.health.key)) || (flag === 'Gaps' && m.gaps.length)));
  const csv = () => {
    const rows = [['MOU', 'Partner', 'Scope', 'Status', 'Signed', 'Expiry', 'Lead unit', 'Revenue (Kshs)', 'Partner contribution (Kshs)']].concat(list.map((m) => [m.id, m.partner.name, m.partner.scope, m.status, m.signed, m.expiry, m.leadUnit, m.revenue, m.contribution]));
    const blob = new Blob([rows.map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mou-register.csv'; a.click();
  };
  return (
    <>
      <Header title="MOU register" sub={`${list.length} of ${user.role === 'unit' ? unitMous(D, user.unit).length : D.mous.length} agreements`}>
        <Btn onClick={csv} icon="file">Export CSV</Btn>
        {can.createPartnership(user) && <Btn kind="p" to="/mou/new" icon="plus">New partnership</Btn>}
      </Header>
      <div className="toolbar">
        <Search value={q} onChange={setQ} ph="Partner, MOU number or theme" />
        <Filter label="Status" value={fs} onChange={setFs} opts={['All', 'Active', 'Dormant', 'Pending', 'Expired', 'Closed']} />
        <Filter label="Scope" value={scope} onChange={setScope} opts={['All', 'Local', 'African', 'Beyond Africa']} />
        {user.role !== 'unit' && <Filter label="Unit" value={unit} onChange={setUnit} opts={['All', ...st.lists['KSG Lead Unit']]} />}
        <Filter label="Flag" value={flag} onChange={setFlag} opts={['All', 'Renewal', 'At risk or dormant', 'Gaps']} />
        {country && <button type="button" className="btn filter-chip" onClick={() => { setCountry(''); go('/register'); }} aria-label="Clear country filter">Country: {st.partners.find((p) => p.iso === country)?.country || country}<span aria-hidden="true">×</span></button>}
      </div>
      <Card>
        <Table minw={940} headers={['MOU', 'Partner', 'Scope', 'Status', 'Stage or health', 'Signed', 'Expiry', 'Lead unit', '>Value (Kshs)']} rows={list.map((m) => [
          <a href={`#/mou/${m.id}`} className="link-strong">{m.id}</a>,
          <Two t={m.partner.short || m.partner.name} s={m.partner.short ? m.partner.name.slice(0, 52) : m.partner.country} />,
          <span className="wrap">{m.partner.scope}</span>, statusChip(m.status),
          m.status === 'Pending' ? <span>{m.stageName} <span className="mut">· {m.daysAtStage ?? '—'} days</span></span> : <span className="chips"><Chip tone={m.health.tone}>{m.health.label}</Chip>{m.renewal && <Chip tone={m.renewal.tone}>{m.renewal.label}</Chip>}</span>,
          fdate(m.signed), fdate(m.expiry), m.leadUnit, <span className="num">{m.value ? num(m.value) : '—'}</span>])} />
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ MOU record with tabs */
function MouHead({ m, tab }) {
  const { user } = useStore();
  const base = `/mou/${m.id}`;
  return (
    <>
      <Header title={m.partner.name} crumb={user.role === 'unit' ? ['My MOUs', '/home'] : ['MOU register', '/register']} sub={`${m.id} · ${m.type} · ${m.partner.scope}${m.partner.country ? ' · ' + m.partner.country : ''}`}>
        {statusChip(m.status)}
        {can.editMou(user) && <Btn to={`${base}/do/edit`}>Edit MOU</Btn>}
        {can.updateStage(user, m) && m.status === 'Pending' && <Btn kind="p" to={`${base}/do/stage`}>Update stage</Btn>}
        {can.logActivity(user, m) && m.isSigned && <Btn kind="p" to={`/activities/new?mou=${m.id}`} icon="plus">Log activity</Btn>}
        {user.role !== 'unit' && <Btn to={`/reports/mou/${m.id}`} icon="print">MOU report</Btn>}
      </Header>
      <Tabs active={tab} items={[['overview', 'Overview', base], ['activities', `Activities (${m.acts.length})`, `${base}/activities`], ['updates', 'Monthly updates', `${base}/updates`], ['stages', 'Stages', `${base}/stages`], ['documents', 'Documents', `${base}/documents`], ['comments', 'Comments', `${base}/comments`]]} />
    </>
  );
}

export function MOUDetail({ params }) {
  const { D, st, user, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  if (!m) return <Card><Empty title="MOU not found" /></Card>;
  if (user.role === 'unit' && !m.units.includes(user.unit)) return <NoAccess />;
  const tab = params.tab || 'overview';
  const stages = applicableStages(st.stages, m.partner);
  let body;
  if (tab === 'overview') {
    const last = st.updates.filter((u) => u.mouId === m.id && u.status === 'Submitted').sort((a, b) => b.month.localeCompare(a.month))[0];
    body = (
      <div className="split">
        <div className="stack">
          <Card title="About this agreement">
            <Dl items={[['Primary thematic area', m.theme], ['Agreement type', m.type], ['Areas of collaboration', m.areas && <RichText text={m.areas} />], ['Objectives and expected benefits', m.objectives && <RichText text={m.objectives} />]]} />
          </Card>
          <Card title="Latest monthly update" right={last && <a href={`#/updates/${last.id}`}>Open</a>}>
            {last ? <Dl n={1} items={[['Month', `${fmonth(last.month)} · ${last.unit}`], ['Progress', last.progress], ['Challenges', last.challenges], ['Main challenge', last.main + (last.sub ? ` · ${last.sub}` : '')], ['Next action', last.wayForward]]} /> : <Empty title="No update yet" />}
          </Card>
          {m.status === 'Pending' && <Card title="Where it is" right={<a href={`#/mou/${m.id}/stages`}>All stages</a>}>
            <StageBar stages={stages} current={m.stage} />
            <Dl items={[['Current stage', m.stageName], ['Days at this stage', m.daysAtStage ?? '—'], ['Waiting on', m.pendingWith || '—'], ['Outstanding action', m.outstanding || '—'], ['Next stage', nextStage(st.stages, m, m.partner)?.name || '—']]} />
          </Card>}
        </div>
        <div className="stack">
          <Card title="Key facts">
            <Dl n={1} items={[['Signed', fdate(m.signed)], ['Expires', fdate(m.expiry)], ['Lead unit', m.leadUnit], ['Implementing units', m.units.join(', ')], ['DLC officer', m.officer || m.focal || 'Not assigned'], ['JTC formed', m.jtc ? 'Yes' : 'No'], ['Workplan approved', m.workplan ? 'Yes' : 'No']]} />
            {can.editMou(user) && <Btn small to={`/mou/${m.id}/do/assign`}>Assign units and officer</Btn>}
          </Card>
          <Card title="Health">
            <span className="chips"><Chip tone={m.health.tone}>{m.health.label}</Chip>{m.renewal && <Chip tone={m.renewal.tone}>{m.renewal.label}</Chip>}{m.gaps.map((g) => <Chip key={g} tone="n">{g}</Chip>)}</span>
            <Dl n={1} items={[['Last activity', fdate(m.lastActivity)], ['Revenue to KSG (A-I-A)', kshs(m.revenue)], ['Partner contribution', kshs(m.contribution)], ['Non-cash value', m.valueNonCash || '—']]} />
            {m.renewal && can.editMou(user) && <Btn small kind="p" to={`/mou/${m.id}/do/renewal`}>Record renewal decision</Btn>}
          </Card>
        </div>
      </div>
    );
  } else if (tab === 'activities') {
    body = <Card title="Activities" right={can.logActivity(user, m) && m.isSigned && <Btn small kind="p" to={`/activities/new?mou=${m.id}`}>Log activity</Btn>}>
      <Table minw={860} headers={['Activity', 'Date', 'Format', 'Unit', 'Status', '>Revenue (Kshs)', '>Partner contribution']} rows={m.acts.map((a) => [<a href={`#/activities/${a.id}`}>{a.title}</a>, fdate(a.date), a.format || '—', a.unit, <Chip tone={a.status === 'Completed' ? 'g' : a.status === 'Ongoing' ? 'b' : 'n'}>{a.status}</Chip>, a.revenue ? num(a.revenue) : '—', a.contribution ? num(a.contribution) : '—'])} /></Card>;
  } else if (tab === 'updates') {
    const ups = st.updates.filter((u) => u.mouId === m.id).sort((a, b) => b.month.localeCompare(a.month));
    body = <Card title="Monthly updates" right={(user.role === 'unit' || user.role === 'dlc') && <Btn small kind="p" to={`/updates/new?mou=${m.id}`}>Write update</Btn>}>
      <Table minw={760} headers={['Month', 'Unit', 'Main challenge', 'Status', '']} rows={ups.map((u) => [fmonth(u.month), u.unit, u.main + (u.sub ? ` · ${u.sub}` : ''), <Chip tone={u.status === 'Draft' ? 'n' : u.reviewed ? 'g' : 'b'}>{u.status === 'Draft' ? 'Draft' : u.reviewed ? 'Reviewed by DLC' : 'Submitted'}</Chip>, <Btn small to={`/updates/${u.id}`}>Open</Btn>])} /></Card>;
  } else if (tab === 'stages') {
    const ci = stages.findIndex((s) => s.code === m.stage);
    body = <Card title="Stages" right={can.updateStage(user, m) && m.status === 'Pending' && <Btn small kind="p" to={`/mou/${m.id}/do/stage`}>Update stage</Btn>}>
      <StageBar stages={stages} current={m.stage} done={m.signed && m.stage === 'S12'} />
      <Table minw={760} headers={['Stage', 'Phase', 'Status', 'Completed', 'Evidence required']} rows={stages.map((s, i) => {
        const log = st.stageLog.filter((l) => l.mouId === m.id && l.stage === s.code).slice(-1)[0];
        const stt = log?.status || (i < ci ? 'Completed' : i === ci ? 'In Progress' : 'Not started');
        return [<b>{s.name}</b>, s.phase, <Chip tone={stt === 'Completed' ? 'g' : stt === 'In Progress' ? 'a' : 'n'}>{stt}</Chip>, fdate(log?.end), <span className="mut">{s.evidence}</span>];
      })} /></Card>;
  } else if (tab === 'documents') {
    const docs = st.documents.filter((d) => d.mouId === m.id);
    body = <Card title="Documents" right={can.upload(user) && <Btn small kind="p" to={`/mou/${m.id}/do/upload`} icon="upload">Upload</Btn>}>
      <Table minw={700} headers={['Document', 'Type', 'Uploaded by', 'Date', '>Size']} rows={docs.map((d) => [<span className="hstack"><Icon k="file" s={16} />{d.name}</span>, d.kind, d.by, fdate(d.date), d.size])} empty="No documents yet." /></Card>;
  } else if (tab === 'comments') {
    let cs = st.comments.filter((c) => c.mouId === m.id);
    if (user.role === 'unit') cs = cs.filter((c) => c.sharedWithUnit);
    body = <Card title="Comments" right={can.comment(user) && <Btn small kind="p" to={`/comments/new?mou=${m.id}`}>Add comment</Btn>}>
      {cs.length === 0 ? <Empty title="No comments on this MOU" /> : cs.map((c) => <Thread key={c.id} c={c} compact />)}</Card>;
  }
  return <><MouHead m={m} tab={tab} />{body}</>;
}

/* ------------------------------------------------------------ edit, assign */
export function EditMOU({ params }) {
  const { D, st, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  const [f, set] = useForm({ type: m.type, theme: m.theme, ref: m.ref, areas: m.areas, objectives: m.objectives, signed: m.signed, expiry: m.expiry, jtc: m.jtc, workplan: m.workplan, folder: m.folder, remarks: m.remarks, valueNonCash: m.valueNonCash });
  const save = () => { update((s) => Object.assign(s.mous.find((x) => x.id === m.id), f), `Edited ${m.id}`, 'MOU saved'); go(`/mou/${m.id}`); };
  return (
    <>
      <Header title={`Edit ${m.id}`} crumb={[m.partner.name, `/mou/${m.id}`]} sub="Stage changes go through Update stage, so the stage log stays complete." />
      <Card className="formcard">
        <FormGrid>
          <Field label="Agreement type" k="type" type="select" opts={st.lists['Agreement Type']} f={f} set={set} />
          <Field label="Primary thematic area" k="theme" type="select" opts={st.lists['Area of Collaboration']} f={f} set={set} />
          <Field label="Areas of collaboration (as per MOU)" k="areas" type="textarea" rows={4} f={f} set={set} span={2} />
          <Field label="Objectives and expected benefits" k="objectives" type="textarea" f={f} set={set} span={2} />
          <Field label="Date signed" k="signed" type="date" f={f} set={set} />
          <Field label="Expiry date" k="expiry" type="date" f={f} set={set} />
          <Field label="JCC / MFA reference" k="ref" f={f} set={set} />
          <Field label="Document folder link" k="folder" f={f} set={set} ph="https://" />
          <Field label="JTC formed" k="jtc" type="checkbox" f={f} set={set} />
          <Field label="Workplan approved" k="workplan" type="checkbox" f={f} set={set} />
          <Field label="Non-cash value to KSG" k="valueNonCash" type="select" opts={st.lists['Value Type']} f={f} set={set} />
          <Field label="Remarks" k="remarks" f={f} set={set} />
        </FormGrid>
        <Actions><Btn to={`/mou/${m.id}`}>Cancel</Btn><Btn kind="p" onClick={save}>Save changes</Btn></Actions>
      </Card>
    </>
  );
}

export function AssignMOU({ params }) {
  const { D, st, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  const [lead, setLead] = useState(m.leadUnit);
  const [units, setUnits] = useState(m.units.filter((u) => u !== m.leadUnit));
  const [officer, setOfficer] = useState(m.officer || '');
  const all = st.units.filter((u) => u.active && !['Legal Services', 'Finance'].includes(u.code)).map((u) => u.code);
  const toggle = (u) => setUnits(units.includes(u) ? units.filter((x) => x !== u) : [...units, u]);
  const save = () => { update((s) => { const x = s.mous.find((y) => y.id === m.id); x.leadUnit = lead; x.units = [lead, ...units.filter((u) => u !== lead)]; x.officer = officer; }, `Assigned units on ${m.id}`, 'Assignments saved'); go(`/mou/${m.id}`); };
  return (
    <>
      <Header title="Assign units and DLC officer" crumb={[m.partner.name, `/mou/${m.id}`]} sub="Every implementing unit sees this MOU and reports monthly on its part." />
      <Card className="formcard">
        <FormGrid>
          <Field label="Lead unit" f={{}} set={() => {}}><select className="f" value={lead} onChange={(e) => setLead(e.target.value)}>{all.map((u) => <option key={u}>{u}</option>)}</select></Field>
          <Field label="DLC officer" f={{}} set={() => {}} hint="For now every DLC officer sees all MOUs; this names who follows it up."><select className="f" value={officer} onChange={(e) => setOfficer(e.target.value)}><option value="">Not assigned</option>{st.officers.map((o) => <option key={o.email}>{o.name}</option>)}</select></Field>
        </FormGrid>
        <fieldset className="fld"><legend className="lbl">Other implementing units</legend>
          <div className="radios">{all.filter((u) => u !== lead).map((u) => <label key={u} className={'radio' + (units.includes(u) ? ' on' : '')}><input type="checkbox" checked={units.includes(u)} onChange={() => toggle(u)} />{u}</label>)}</div>
        </fieldset>
        <Actions><Btn to={`/mou/${m.id}`}>Cancel</Btn><Btn kind="p" onClick={save}>Save</Btn></Actions>
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ stage update (DLC; Legal at stage 4) */
export function StageUpdate({ params }) {
  const { D, st, user, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  const nxt = nextStage(st.stages, m, m.partner);
  const cur = st.stages.find((s) => s.code === m.stage);
  const [f, set] = useForm({ outcome: 'Completed', date: todayISO(), pendingWith: m.pendingWith || 'KSG (DLC)', action: m.outstanding || '', follow: '', remarks: '', years: 5 });
  const [files, setFiles] = useState([]);
  if (!can.updateStage(user, m)) return <NoAccess />;
  const signing = m.stage === 'S8' && f.outcome === 'Completed';
  const save = () => {
    update((s) => {
      const x = s.mous.find((y) => y.id === m.id);
      s.stageLog.push({ id: uid('SL'), mouId: m.id, stage: m.stage, status: f.outcome, start: m.stageSince, end: f.outcome === 'Completed' ? f.date : '', officer: user.name, pendingWith: f.pendingWith, action: f.action, remarks: f.remarks });
      if (f.outcome === 'Completed') {
        if (signing) { x.signed = f.date; x.expiry = addYears(f.date, f.years); x.stage = 'S10'; x.pendingWith = ''; x.outstanding = ''; x.stageSince = ''; x.lastActivity = ''; }
        else if (nxt) { x.stage = nxt.code; x.stageSince = f.date; x.pendingWith = f.pendingWith; x.outstanding = f.action; }
      } else { x.pendingWith = f.pendingWith; x.outstanding = f.action; }
      files.forEach((fl) => s.documents.push({ id: uid('DOC'), mouId: m.id, activityId: '', name: fl.name, kind: `Evidence: ${cur?.name}`, by: user.name, date: todayISO(), size: fl.size }));
    }, `${m.id}: ${cur?.name} ${f.outcome.toLowerCase()}${f.outcome === 'Completed' && nxt ? ' → ' + (signing ? 'Implementation' : nxt.name) : ''}`, signing ? 'Signed: the MOU is now in force' : 'Stage updated');
    go(user.role === 'legal' ? '/legal' : `/mou/${m.id}/stages`);
  };
  return (
    <>
      <Header title="Update stage" crumb={[m.partner.name, `/mou/${m.id}`]} sub={`${m.id} · now at ${cur?.name}${m.daysAtStage != null ? ` for ${m.daysAtStage} days` : ''}`} />
      <Card className="formcard">
        <StageBar stages={applicableStages(st.stages, m.partner)} current={m.stage} />
        <Note>Evidence for this stage: <b>{cur?.evidence}</b>. {m.partner.scope === 'Local' ? 'Local MOUs skip AG or Treasury and MFA clearance.' : ''}</Note>
        <FormGrid>
          <Field label="Outcome" k="outcome" type="radio" span={2} opts={[['Completed', `Completed: move to ${signing ? 'Implementation' : nxt?.name || 'next'}`], ['In Progress', 'Still in progress'], ['On Hold', 'On hold']]} f={f} set={set} />
          <Field label={f.outcome === 'Completed' ? (signing ? 'Date signed' : 'Date completed') : 'Date of this update'} k="date" type="date" f={f} set={set} />
          {signing ? <Field label="Duration (years)" k="years" type="number" f={f} set={set} hint="Sets the expiry date" /> : <Field label="Now waiting on" k="pendingWith" type="select" opts={st.lists['Pending With']} f={f} set={set} />}
          {!signing && <Field label="Outstanding action" k="action" f={f} set={set} ph="What has to happen next" />}
          {!signing && <Field label="Next follow-up" k="follow" type="date" f={f} set={set} />}
          <Field label="Remarks" k="remarks" type="textarea" span={2} f={f} set={set} />
        </FormGrid>
        <FileDrop files={files} setFiles={setFiles} label={`Attach evidence: ${cur?.evidence}`} />
        <Actions note="Saved to the stage log with your name and the date."><Btn to={`/mou/${m.id}`}>Cancel</Btn><Btn kind="p" onClick={save}>Save stage update</Btn></Actions>
      </Card>
    </>
  );
}

export function RenewalDecision({ params }) {
  const { D, st, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  const [f, set] = useForm({ decision: m.renewalDecision || 'Renew', reason: '', start: true });
  const save = () => {
    let newId = '';
    update((s) => {
      const x = s.mous.find((y) => y.id === m.id); x.renewalDecision = f.decision;
      if (f.decision === 'Let Lapse') { x.closureType = 'Expired without Renewal'; x.closureDate = m.expiry < todayISO() ? m.expiry : todayISO(); }
      if (f.decision === 'Renew' && f.start) {
        newId = nextMouId(s);
        s.mous.push({ ...x, id: newId, previous: m.id, signed: '', expiry: '', stage: 'S3', stageSince: todayISO(), pendingWith: 'KSG (DLC)', outstanding: 'Draft the renewal agreement', lastActivity: '', renewalDecision: '', closureType: '', jtc: false, workplan: false, sheetStatus: 'Pending' });
      }
      x.remarks = [x.remarks, f.reason && `Renewal: ${f.reason}`].filter(Boolean).join(' · ');
    }, `${m.id}: renewal decision ${f.decision}`, 'Renewal decision recorded');
    go(newId ? `/mou/${newId}` : `/mou/${m.id}`);
  };
  return (
    <>
      <Header title="Renewal decision" crumb={[m.partner.name, `/mou/${m.id}`]} sub={`${m.id} · ${m.renewal?.label || 'Expires ' + fdate(m.expiry)}`} />
      <div className="split">
        <Card className="formcard">
          <FormGrid n={1}>
            <Field label="Decision" k="decision" type="radio" opts={st.lists['Renewal Decision']} f={f} set={set} />
            <Field label="Reason" k="reason" type="textarea" rows={4} f={f} set={set} ph="What the end-term review found and why" />
            {f.decision === 'Renew' && <Field label="Start the renewal agreement in the pipeline now (at Drafting MOU)" k="start" type="checkbox" f={f} set={set} />}
          </FormGrid>
          {f.decision === 'Let Lapse' && <Note tone="a">The MOU will be closed as “Expired without Renewal”. Its record and reports stay available.</Note>}
          <Actions><Btn to={`/mou/${m.id}`}>Cancel</Btn><Btn kind="p" onClick={save}>Record decision</Btn></Actions>
        </Card>
        <Card title="What happened under this MOU">
          <Dl n={1} items={[['Signed', fdate(m.signed)], ['Expiry', fdate(m.expiry)], ['Activities recorded', m.acts.length], ['Value to KSG', kshs(m.value)], ['Health', m.health.label]]} />
        </Card>
      </div>
    </>
  );
}

export function UploadDocument({ params, query }) {
  const { D, st, user, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  const [files, setFiles] = useState([]);
  const kinds = user.role === 'unit' ? ['Activity evidence', 'Attendance list', 'Activity report', 'Photos'] : ['Signed agreement', 'Draft agreement', 'Correspondence', 'Clearance letter', 'Minutes', 'Review report', 'Activity evidence'];
  const acts = m.acts.filter((a) => user.role !== 'unit' || a.unit === user.unit || m.units.includes(user.unit));
  const [f, set] = useForm({ kind: kinds[0], activityId: query.act || '' });
  if (user.role === 'unit' && !m.units.includes(user.unit)) return <NoAccess />;
  const save = () => {
    update((s) => files.forEach((fl) => s.documents.push({ id: uid('DOC'), mouId: m.id, activityId: f.activityId, name: fl.name, kind: f.kind, by: user.name, date: todayISO(), size: fl.size })), `Uploaded ${files.length} document(s) to ${m.id}`, `${files.length} document${files.length > 1 ? 's' : ''} uploaded`);
    go(user.role === 'unit' ? '/my-documents' : `/mou/${m.id}/documents`);
  };
  return (
    <>
      <Header title="Upload documents" crumb={[m.partner.name, `/mou/${m.id}/documents`]} sub={user.role === 'unit' ? 'Units upload evidence for their own activities.' : 'DLC keeps the agreement file.'} />
      <Card className="formcard">
        <FormGrid>
          <Field label="Document type" k="kind" type="select" opts={kinds} f={f} set={set} />
          <Field label="Activity (for evidence)" k="activityId" type="select" opts={acts.map((a) => [a.id, a.title.slice(0, 60)])} f={f} set={set} required={user.role === 'unit'} />
        </FormGrid>
        <FileDrop files={files} setFiles={setFiles} />
        <Actions><Btn to={`/mou/${m.id}/documents`}>Cancel</Btn><Btn kind="p" onClick={save} disabled={!files.length || (user.role === 'unit' && !f.activityId)}>Upload</Btn></Actions>
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ create a partnership (DLC only) */
export function CreatePartnership({ query }) {
  const { st, update } = useStore();
  const interest = st.interests.find((i) => i.id === query.interest);
  const [f, set] = useForm({ partnerMode: interest ? 'new' : 'existing', partnerId: '', name: interest?.partner || '', short: '', country: interest?.country || '', scope: interest?.scope || 'Local', ptype: interest?.type || '',
    type: 'MOU', theme: interest?.area || '', origin: interest ? 'KSG-initiated' : '', lead: interest?.unit || 'DLC', stage: 'S1', objectives: interest?.rationale || '', officer: '' });
  const ok = (f.partnerMode === 'existing' ? f.partnerId : f.name && f.country) && f.theme && f.lead;
  const save = () => {
    let id;
    update((s) => {
      let pid = f.partnerId;
      if (f.partnerMode === 'new') { pid = nextPartnerId(s); s.partners.push({ id: pid, name: f.name, short: f.short, country: f.country, iso: isoOfCountry(f.country), scope: f.scope, type: f.ptype, head: '', headTitle: '', address: '', email: interest?.contact || '', phone: '', web: '', remarks: '' }); }
      id = nextMouId(s);
      s.mous.push({ id, partnerId: pid, type: f.type, ref: '', theme: f.theme, areas: '', objectives: f.objectives, signed: '', expiry: '', focal: '', leadUnit: f.lead, units: [f.lead], folder: '', renewalDecision: '', previous: '', closureType: '', closureDate: '', remarks: f.origin ? `Origin: ${f.origin}` : '', jtc: false, workplan: false, stage: f.stage, stageSince: todayISO(), pendingWith: 'KSG (DLC)', outstanding: '', lastActivity: '', valueNonCash: '', officer: f.officer, sheetStatus: 'Pending' });
      if (interest) { const i = s.interests.find((x) => x.id === interest.id); i.status = 'Converted'; i.mouId = id; }
    }, 'Created a new partnership', 'Partnership created in the pipeline');
    go(`/mou/${id}`);
  };
  return (
    <>
      <Header title="New partnership" crumb={['MOU register', '/register']} sub="Only DLC creates partnerships. It starts in the pipeline and moves through the stages." />
      {interest && <Note tone="g" label="From a unit suggestion">{interest.unit} suggested {interest.partner}. Their details are filled in below.</Note>}
      <Card title="Partner" className="formcard">
        <FormGrid>
          <Field label="Partner" k="partnerMode" type="radio" span={2} opts={[['existing', 'Existing partner'], ['new', 'New partner']]} f={f} set={set} />
          {f.partnerMode === 'existing' ? <Field label="Choose partner" k="partnerId" type="select" span={2} required opts={st.partners.map((p) => [p.id, `${p.name}${p.short ? ' (' + p.short + ')' : ''}`])} f={f} set={set} /> : <>
            <Field label="Partner name" k="name" required f={f} set={set} />
            <Field label="Short name" k="short" f={f} set={set} />
            <Field label="Country (HQ)" k="country" type="select" opts={COUNTRIES} required f={f} set={set} />
            <Field label="Scope" k="scope" type="select" opts={st.lists['Geographic Scope']} f={f} set={set} />
            <Field label="Institution type" k="ptype" type="select" opts={st.lists['Institution Type']} f={f} set={set} span={2} />
          </>}
        </FormGrid>
      </Card>
      <Card title="Agreement" className="formcard">
        <FormGrid>
          <Field label="Agreement type" k="type" type="select" opts={st.lists['Agreement Type']} f={f} set={set} />
          <Field label="Primary thematic area" k="theme" type="select" required opts={st.lists['Area of Collaboration']} f={f} set={set} />
          <Field label="Origin" k="origin" type="select" opts={st.lists.Origin} f={f} set={set} />
          <Field label="Lead unit" k="lead" type="select" required opts={st.lists['KSG Lead Unit']} f={f} set={set} />
          <Field label="Starting stage" k="stage" type="select" opts={st.stages.slice(0, 8).map((s) => [s.code, s.name])} f={f} set={set} />
          <Field label="DLC officer" k="officer" type="select" opts={st.officers.map((o) => o.name)} f={f} set={set} />
          <Field label="Objectives" k="objectives" type="textarea" span={2} f={f} set={set} />
        </FormGrid>
        <Actions><Btn to="/register">Cancel</Btn><Btn kind="p" onClick={save} disabled={!ok}>Create partnership</Btn></Actions>
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ stage tracker: a list, longest waiting first */
export function StageTracker() {
  const { D, st } = useStore();
  const [w, setW] = useState('All');
  const list = D.mous.filter((m) => m.status === 'Pending' && (w === 'All' || m.pendingWith === w)).sort((a, b) => (b.daysAtStage || 0) - (a.daysAtStage || 0));
  const target = (m) => st.stages.find((s) => s.code === m.stage)?.targetDays || 0;
  return (
    <>
      <Header title="Stage tracker" sub={`${list.length} agreements in the pipeline, longest waiting first`} />
      <div className="toolbar"><Filter label="Waiting on" value={w} onChange={setW} opts={['All', ...st.lists['Pending With']]} /></div>
      <Card>
        <Table minw={940} headers={['MOU', 'Progress', 'Current stage', '>Days at stage', 'Waiting on', 'Next stage', '']} rows={list.map((m) => [
          <Two t={m.partner.short || m.partner.name} s={m.id} to={`/mou/${m.id}`} />,
          <StageBar stages={applicableStages(st.stages, m.partner)} current={m.stage} />,
          m.stageName,
          <span className={'strong' + (m.daysAtStage > target(m) && target(m) ? ' text-red' : '')}>{m.daysAtStage ?? '—'}{target(m) ? <span className="mut"> / {target(m)}</span> : null}</span>,
          m.pendingWith || '—', nextStage(st.stages, m, m.partner)?.name || '—',
          <Btn small to={`/mou/${m.id}/do/stage`}>Update</Btn>])} />
      </Card>
      <span className="mut">Days in red are over the target set for that stage. Targets are set under Administration › Stages.</span>
    </>
  );
}
