import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, fmonth, kshs, num, thisMonth, monthOptions, todayISO, uid, periodOf, applicableStages, isOpening, greetName } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Note, Empty, Grid, Kpi, Dl, Row, Filter, Search, StageBar, FileDrop, Icon } from '../ui.jsx';
import { statusChip } from './mou.jsx';
import { NoAccess } from './common.jsx';

/* ------------------------------------------------------------ DLC home: the work queue */
export function DLCHome() {
  const { D, st, user } = useStore();
  const m = thisMonth();
  const submitted = st.updates.filter((u) => u.month === m && u.status === 'Submitted');
  const unreviewed = st.updates.filter((u) => u.status === 'Submitted' && !u.reviewed);
  const reopen = st.reopen.filter((r) => r.status === 'Pending');
  const interest = st.interests.filter((i) => i.status === 'New');
  const noReply = st.comments.filter((c) => c.replies.length === 0);
  const stuck = D.mous.filter((x) => x.status === 'Pending').sort((a, b) => (b.daysAtStage || 0) - (a.daysAtStage || 0)).slice(0, 5);
  const renew = D.mous.filter((x) => x.renewal && !x.renewalDecision).sort((a, b) => a.renewal.days - b.renewal.days).slice(0, 6);
  const contrib = st.activities.filter((a) => a.contribStatus === 'To check');
  const expected = D.mous.filter((x) => x.status === 'Active' || x.status === 'Dormant').length;
  return (
    <>
      <Header title={`Good day, ${greetName(user.name)}`} sub="What needs DLC today">
        <Btn to="/commentary" icon="doc">Write DLC commentary</Btn><Btn kind="p" to="/mou/new" icon="plus">New partnership</Btn>
      </Header>
      <Grid n={5}>
        <Kpi label="Updates to review" value={unreviewed.length} to="/updates" />
        <Kpi label={`${fmonth(m)} updates in`} value={`${submitted.length}`} note={`MOUs in force: ${expected}`} to="/updates" />
        <Kpi label="Reopen requests" value={reopen.length} to={reopen[0] ? `/reopen/${reopen[0].id}` : '/updates'} />
        <Kpi label="Partner suggestions" value={interest.length} to="/interest" />
        <Kpi label="Comments awaiting reply" value={noReply.length} to="/comments" />
      </Grid>
      <div className="split">
        <div className="stack">
          <Card title="Waiting longest in the pipeline" right={<a href="#/stages">Stage tracker</a>}>
            <Table minw={640} headers={['MOU', 'Stage', '>Days', 'Waiting on', '']} rows={stuck.map((x) => [<Two t={x.partner.short || x.partner.name} s={x.id} to={`/mou/${x.id}`} />, x.stageName, x.daysAtStage, x.pendingWith, <Btn small to={`/mou/${x.id}/do/stage`}>Update</Btn>])} />
          </Card>
          <Card title="Renewals" right={<a href="#/register?flag=Renewal">All</a>}>
            <Table minw={600} headers={['MOU', 'Expiry', 'Flag', '']} rows={renew.map((x) => [<Two t={x.partner.short || x.partner.name} s={x.id} to={`/mou/${x.id}`} />, fdate(x.expiry), <Chip tone={x.renewal.tone}>{x.renewal.label}</Chip>, <Btn small to={`/mou/${x.id}/do/renewal`}>Decide</Btn>])} />
          </Card>
        </div>
        <div className="stack">
          <Card title="Requests">
            {reopen.map((r) => <Row key={r.id}><Two t={`${r.unit}: reopen ${r.quarter}`} s={r.reason.slice(0, 70)} /><Btn small to={`/reopen/${r.id}`}>Review</Btn></Row>)}
            {interest.map((i) => <Row key={i.id}><Two t={i.partner} s={`Suggested by ${i.unit}`} /><Btn small to={`/interest/${i.id}`}>Review</Btn></Row>)}
            {contrib.slice(0, 3).map((a) => <Row key={a.id}><Two t={`Check contribution: ${kshs(a.contribution)}`} s={a.title.slice(0, 60)} /><Btn small to={`/contributions/${a.id}`}>Check</Btn></Row>)}
            {!reopen.length && !interest.length && !contrib.length && <span className="mut">No requests waiting.</span>}
          </Card>
          <Card title="Comments from management" right={<a href="#/comments">All</a>}>
            {noReply.length ? noReply.map((c) => <Row key={c.id}><Two t={`${c.author} on ${c.mouId}`} s={c.text.slice(0, 80)} /><Btn small to={`/mou/${c.mouId}/comments`}>Reply</Btn></Row>) : <span className="mut">All answered.</span>}
          </Card>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ partnership interest from units */
export function InterestQueue() {
  const { st } = useStore();
  const [s, setS] = useState('Open');
  const list = st.interests.filter((i) => s === 'All' || (s === 'Open' ? i.status !== 'Converted' : i.status === s));
  return (
    <>
      <Header title="Partnership interest" sub="Units suggest partners; DLC decides whether to start a partnership. There is no decline step: suggestions stay on file." />
      <div className="toolbar"><Filter label="Show" value={s} onChange={setS} opts={['Open', 'New', 'Under review', 'On hold', 'Converted', 'All']} /></div>
      <Card>
        <Table minw={900} headers={['Institution', 'Suggested by', 'Area', 'Date', 'Status', '']} rows={list.map((i) => [<Two t={i.partner} s={`${i.country} · ${i.scope}`} to={`/interest/${i.id}`} />, i.unit, i.area, fdate(i.date), <Chip tone={i.status === 'New' ? 'b' : i.status === 'Converted' ? 'g' : 'a'}>{i.status === 'Converted' ? 'Partnership started' : i.status}</Chip>, <Btn small to={`/interest/${i.id}`}>Review</Btn>])} />
      </Card>
    </>
  );
}
export function InterestDetail({ params }) {
  const { st, update } = useStore();
  const i = st.interests.find((x) => x.id === params.id);
  const [note, setNote] = useState(i?.dlcNote || '');
  if (!i) return <Card><Empty title="Not found" /></Card>;
  const setStatus = (status) => update((s) => Object.assign(s.interests.find((x) => x.id === i.id), { status, dlcNote: note }), `Interest ${i.id}: ${status}`, `Marked ${status.toLowerCase()}`);
  return (
    <>
      <Header title={i.partner} crumb={['Partnership interest', '/interest']} sub={`Suggested by ${i.unit} · ${fdate(i.date)}`}>
        <Chip tone={i.status === 'New' ? 'b' : i.status === 'Converted' ? 'g' : 'a'}>{i.status}</Chip>
      </Header>
      <div className="split">
        <Card title="The suggestion"><Dl items={[['Country', i.country], ['Scope', i.scope], ['Institution type', i.type], ['Area of collaboration', i.area], ['Why', i.rationale], ['Contact', i.contact], ['Suggested by', i.by]]} /></Card>
        <Card title="DLC decision">
          <div className="fld"><label className="lbl" htmlFor="dn">Note to the unit</label><textarea id="dn" className="f" rows={4} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          {i.status === 'Converted' ? <Btn kind="p" to={`/mou/${i.mouId}`}>Open the partnership</Btn> : <>
            <Btn kind="p" to={`/mou/new?interest=${i.id}`}>Start a partnership</Btn>
            <Btn onClick={() => setStatus('Under review')}>Mark under review</Btn>
            <Btn onClick={() => setStatus('On hold')}>Put on hold</Btn></>}
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ activities */
export function Activities() {
  const { st, D } = useStore();
  const [q, setQ] = useState(''); const [s, setS] = useState('All'); const [u, setU] = useState('All'); const [p, setP] = useState('All');
  const periods = [...new Set(st.activities.map((a) => periodOf(a.date)).filter(Boolean))].sort().reverse();
  const list = st.activities.filter((a) => (!q || (a.title + a.mouId).toLowerCase().includes(q.toLowerCase())) && (s === 'All' || a.status === s) && (u === 'All' || a.unit === u) && (p === 'All' || (p === 'Not dated' ? !a.date : periodOf(a.date) === p)));
  const tot = list.reduce((t, a) => t + a.revenue, 0);
  const [showOB, setShowOB] = useState(false);
  const ob = list.filter(isOpening);
  const shown = showOB ? list : list.filter((a) => !isOpening(a));
  return (
    <>
      <Header title="Activities" sub={`${list.length} activities · ${kshs(tot)} revenue`}><Btn kind="p" to="/activities/new" icon="plus">Log an activity</Btn></Header>
      <div className="toolbar"><Search value={q} onChange={setQ} ph="Activity or MOU" /><Filter label="Status" value={s} onChange={setS} opts={['All', ...st.lists['Activity Status']]} /><Filter label="Unit" value={u} onChange={setU} opts={['All', ...new Set(st.activities.map((a) => a.unit))]} /><Filter label="Quarter" value={p} onChange={setP} opts={['All', 'Not dated', ...periods]} /></div>
      <Card>
        <Table minw={940} headers={['Activity', 'MOU', 'Unit', 'Date', 'Status', '>Revenue (Kshs)', 'Finance', '>Contribution']} rows={[...(ob.length && !showOB ? [[<button type="button" className="linkbtn" onClick={() => setShowOB(true)}>Opening balances from the original register · {ob.length} entries · show</button>, '', '', '', '', num(ob.reduce((t, a) => t + a.revenue, 0)), '', '']] : ob.length ? [[<button type="button" className="linkbtn" onClick={() => setShowOB(false)}>Hide the {ob.length} opening balances</button>, '', '', '', '', '', '', '']] : []), ...shown.map((a) => [<a href={`#/activities/${a.id}`}>{a.title.slice(0, 70)}</a>, <a href={`#/mou/${a.mouId}`}>{a.mouId}</a>, a.unit, fdate(a.date), <Chip tone={a.status === 'Completed' ? 'g' : 'b'}>{a.status}</Chip>, a.revenue ? num(a.revenue) : '—', a.revenueStatus ? <Chip tone={a.revenueStatus === 'Verified' ? 'g' : a.revenueStatus === 'Queried' ? 'r' : 'a'}>{a.revenueStatus}</Chip> : '', a.contribution ? num(a.contribution) : '—'])]} />
      </Card>
    </>
  );
}
export function ActivityDetail({ params }) {
  const { st, D, user } = useStore();
  const a = st.activities.find((x) => x.id === params.id);
  if (!a) return <Card><Empty title="Activity not found" /></Card>;
  const m = D.mous.find((x) => x.id === a.mouId);
  if (user.role === 'unit' && !m.units.includes(user.unit)) return <NoAccess />;
  const docs = st.documents.filter((d) => d.activityId === a.id);
  const canEdit = user.role === 'dlc' || (user.role === 'unit' && a.unit === user.unit);
  return (
    <>
      <Header title={a.title} crumb={[m.partner.short || m.partner.name, `/mou/${m.id}/activities`]} sub={`${a.id} · ${m.id} · ${a.unit}`}>
        <Chip tone={a.status === 'Completed' ? 'g' : 'b'}>{a.status}</Chip>
        {canEdit && <Btn to={`/activities/${a.id}/edit`}>Edit</Btn>}
        {canEdit && <Btn to={`/mou/${m.id}/do/upload?act=${a.id}`} icon="upload">Add evidence</Btn>}
        {user.role === 'finance' && a.revenueStatus && <Btn kind="p" to={`/finance/${a.id}`}>Verify revenue</Btn>}
        {user.role === 'dlc' && a.contribution > 0 && <Btn kind="p" to={`/contributions/${a.id}`}>Check contribution</Btn>}
      </Header>
      <div className="split">
        <Card title="Details"><Dl items={[['Date', fdate(a.date) + (a.end ? ' – ' + fdate(a.end) : '')], ['Quarter', periodOf(a.date) || 'Not dated'], ['Format', a.format], ['Area', a.area], ['Venue', a.venue], ['Officer', a.officer], ['KSG participants', a.ksgN], ['External participants', a.extN], ['From workplan', a.workplan ? 'Yes' : 'No'], ['Outcome and remarks', a.outcome]]} /></Card>
        <div className="stack">
          <Card title="Value to KSG">
            <Row><span>Revenue (A-I-A)</span><b>{kshs(a.revenue)}</b></Row>
            {a.revenueStatus && <Row><span>Finance</span><Chip tone={a.revenueStatus === 'Verified' ? 'g' : a.revenueStatus === 'Queried' ? 'r' : 'a'}>{a.revenueStatus}</Chip></Row>}
            <Row><span>Partner contribution</span><b>{kshs(a.contribution)}</b></Row>
            {a.contribStatus && <Row><span>DLC check</span><Chip tone={a.contribStatus === 'Checked' ? 'g' : 'a'}>{a.contribStatus}</Chip></Row>}
            <Row><span>Non-cash value</span><span>{a.valueType || '—'}</span></Row>
          </Card>
          <Card title="Evidence">{docs.length ? docs.map((d) => <Row key={d.id}><span className="hstack"><Icon k="file" s={16} />{d.name}</span><span className="mut">{fdate(d.date)}</span></Row>) : <span className="mut">No evidence attached.</span>}</Card>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ monthly updates (DLC) */
export function PeriodUpdates() {
  const { st, D } = useStore();
  const [month, setMonth] = useState(st.updates.some((u) => u.month === thisMonth()) ? thisMonth() : '2026-11');
  const [view, setView] = useState('All');
  const inForce = D.mous.filter((m) => m.status === 'Active' || m.status === 'Dormant');
  const ups = st.updates.filter((u) => u.month === month && u.status === 'Submitted');
  const missing = inForce.filter((m) => !ups.some((u) => u.mouId === m.id));
  const list = ups.filter((u) => view === 'All' || (view === 'To review' ? !u.reviewed : u.reviewed));
  const reopen = st.reopen.filter((r) => r.status === 'Pending');
  return (
    <>
      <Header title="Monthly updates" sub={`${fmonth(month)}: ${ups.length} submitted, ${missing.length} MOUs in force without an update`}>
        <Btn to={`/reports/monthly?month=${month}`} icon="print">Monthly report</Btn><Btn to="/commentary">DLC commentary</Btn><Btn kind="p" to="/updates/new">Write DLC update</Btn>
      </Header>
      {reopen.length > 0 && <Note tone="a" label="Reopen requests">{reopen.map((r) => <span key={r.id}>{r.unit} asks to reopen {r.target.toLowerCase()} {r.targetId}. <a href={`#/reopen/${r.id}`}>Review</a> </span>)}</Note>}
      <div className="toolbar"><Filter label="Month" value={month} onChange={setMonth} opts={monthOptions(8).map((x) => [x, fmonth(x)])} /><Filter label="Show" value={view} onChange={setView} opts={['All', 'To review', 'Reviewed']} /></div>
      <Card>
        <Table minw={980} headers={['MOU', 'Unit', 'Main challenge', 'Submitted', 'Review', '']} rows={list.map((u) => { const m = D.mous.find((x) => x.id === u.mouId); return [<Two t={m?.partner.short || m?.partner.name} s={u.mouId} />, u.unit, u.main + (u.sub ? ` · ${u.sub}` : ''), fdate(u.date), <Chip tone={u.reviewed ? 'g' : 'a'}>{u.reviewed ? 'Reviewed' : 'To review'}</Chip>, <Btn small to={`/updates/${u.id}`}>Read</Btn>]; })} />
      </Card>
      <Card title={`No update yet (${missing.length})`}>
        <Table minw={700} headers={['MOU', 'Lead unit', 'Implementing units']} rows={missing.map((m) => [<Two t={m.partner.short || m.partner.name} s={m.id} to={`/mou/${m.id}`} />, m.leadUnit, m.units.join(', ')])} />
      </Card>
    </>
  );
}

/* One screen for reading an update: DLC reviews it, others read it. */
export function UpdateReview({ params }) {
  const { st, D, user, update } = useStore();
  const u = st.updates.find((x) => x.id === params.id);
  const [note, setNote] = useState(u?.dlcNote || '');
  const [ask, setAsk] = useState('');
  if (!u) return <Card><Empty title="Update not found" /></Card>;
  const m = D.mous.find((x) => x.id === u.mouId);
  if (user.role === 'unit' && !m.units.includes(user.unit)) return <NoAccess />;
  const isDlc = user.role === 'dlc' || user.role === 'admin';
  const others = st.updates.filter((x) => x.mouId === u.mouId && x.id !== u.id).sort((a, b) => b.month.localeCompare(a.month)).slice(0, 3);
  return (
    <>
      <Header title={`${fmonth(u.month)} update`} crumb={isDlc ? ['Monthly updates', '/updates'] : [m.partner.short || m.partner.name, `/mou/${m.id}/updates`]} sub={`${m.partner.name} · ${u.mouId} · from ${u.unit}`}>
        <Chip tone={u.status === 'Draft' ? 'n' : u.reviewed ? 'g' : 'b'}>{u.status === 'Draft' ? 'Draft' : u.reviewed ? 'Reviewed by DLC' : 'Submitted'}</Chip>
        {user.role === 'unit' && u.status === 'Draft' && u.unit === user.unit && <Btn kind="p" to={`/updates/${u.id}/edit`}>Continue editing</Btn>}
        {user.role === 'unit' && u.status === 'Submitted' && <Btn to="/reopen/new">Ask DLC to reopen</Btn>}
      </Header>
      <div className="split">
        <Card title="What the unit reported">
          <Dl n={1} items={[['Progress', u.progress], ['Challenges', u.challenges], ['Main challenge', u.main + (u.sub ? ` · ${u.sub}` : '')], ['Next action and way forward', u.wayForward], u.support && ['Support needed', u.support], ['Submitted by', `${u.by} · ${fdate(u.date)}`]]} />
        </Card>
        <div className="stack">
          {isDlc && u.status === 'Submitted' ? <Card title="DLC review">
            <div className="fld"><label className="lbl" htmlFor="dn">DLC note (goes into the monthly report)</label><textarea id="dn" className="f" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
            <Btn kind="p" onClick={() => { update((s) => Object.assign(s.updates.find((x) => x.id === u.id), { reviewed: true, dlcNote: note }), `Reviewed ${fmonth(u.month)} update for ${u.mouId}`, 'Marked reviewed'); go('/updates'); }}>Mark reviewed</Btn>
            <div className="fld"><label className="lbl" htmlFor="aq">Ask the unit a question</label><textarea id="aq" className="f" rows={2} value={ask} onChange={(e) => setAsk(e.target.value)} /></div>
            <Btn disabled={!ask.trim()} onClick={() => { update((s) => s.comments.unshift({ id: uid('C'), mouId: u.mouId, author: user.name, role: 'dlc', date: todayISO(), text: ask.trim(), sharedWithUnit: true, replies: [] }), `Asked ${u.unit} about ${u.mouId}`, `Question sent to ${u.unit}`); setAsk(''); }}>Send question</Btn>
            <Btn kind="ghost" onClick={() => { update((s) => Object.assign(s.updates.find((x) => x.id === u.id), { status: 'Draft', reviewed: false }), `Reopened ${u.id} for ${u.unit}`, 'Reopened: the unit can edit it again'); }}>Reopen for the unit</Btn>
          </Card> : u.dlcNote ? <Card title="DLC note"><span className="pre">{u.dlcNote}</span></Card> : null}
          <Card title="Earlier updates">{others.length ? others.map((x) => <Row key={x.id}><a href={`#/updates/${x.id}`}>{fmonth(x.month)}</a><span className="mut">{x.unit}</span></Row>) : <span className="mut">None.</span>}</Card>
        </div>
      </div>
    </>
  );
}

export function DLCCommentary() {
  const { st, user, update } = useStore();
  const [month, setMonth] = useState(thisMonth());
  const cur = st.commentary.find((c) => c.month === month);
  const [text, setText] = useState(cur?.text || '');
  const ups = st.updates.filter((u) => u.month === month && u.status === 'Submitted');
  const ch = {}; ups.forEach((u) => { ch[u.main] = (ch[u.main] || 0) + 1; });
  const save = () => update((s) => { const c = s.commentary.find((x) => x.month === month); if (c) Object.assign(c, { text, by: user.name, date: todayISO() }); else s.commentary.push({ id: uid('DC'), month, text, by: user.name, date: todayISO() }); }, `Saved DLC commentary for ${fmonth(month)}`, 'Commentary saved');
  return (
    <>
      <Header title="DLC commentary" crumb={['Monthly updates', '/updates']} sub="DLC’s own view of the month. It opens the monthly report, above the units’ updates." />
      <div className="split">
        <Card className="formcard">
          <Filter label="Month" value={month} onChange={(v) => { setMonth(v); setText(st.commentary.find((c) => c.month === v)?.text || ''); }} opts={monthOptions(6).map((x) => [x, fmonth(x)])} />
          <div className="fld"><label className="lbl" htmlFor="ct">Commentary</label><textarea id="ct" className="f" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Overall progress, what stands out, recommendations for management" /></div>
          <Actions note={cur ? `Last saved by ${cur.by}, ${fdate(cur.date)}` : ''}><Btn to={`/reports/monthly?month=${month}`}>Preview report</Btn><Btn kind="p" onClick={save}>Save</Btn></Actions>
        </Card>
        <Card title={`What units reported in ${fmonth(month)}`}>
          <Row><span>Updates submitted</span><b>{ups.length}</b></Row>
          {Object.entries(ch).map(([k, v]) => <Row key={k}><span>Main challenge: {k}</span><b>{v}</b></Row>)}
        </Card>
      </div>
    </>
  );
}

export function ReopenApprove({ params }) {
  const { st, update } = useStore();
  const r = st.reopen.find((x) => x.id === params.id);
  const [note, setNote] = useState('');
  if (!r) return <Card><Empty title="Request not found" /></Card>;
  const a = st.activities.find((x) => x.id === r.targetId); const u = st.updates.find((x) => x.id === r.targetId);
  const decide = (status) => {
    update((s) => {
      Object.assign(s.reopen.find((x) => x.id === r.id), { status, decision: note, decidedBy: 'DLC' });
      if (status === 'Approved') { const ax = s.activities.find((x) => x.id === r.targetId); if (ax) ax.reopened = true; const ux = s.updates.find((x) => x.id === r.targetId); if (ux) { ux.status = 'Draft'; ux.reviewed = false; } }
    }, `${status} reopen request ${r.id} from ${r.unit}`, status === 'Approved' ? 'Reopened: the unit can edit it now' : 'Request declined');
    go('/home');
  };
  return (
    <>
      <Header title="Reopen request" crumb={['Home', '/home']} sub={`${r.unit} · ${fdate(r.date)}`}><Chip tone={r.status === 'Pending' ? 'a' : r.status === 'Approved' ? 'g' : 'r'}>{r.status}</Chip></Header>
      <div className="split">
        <Card title="What they want to change">
          <Dl n={1} items={[['Item', `${r.target} ${r.targetId}`], ['Period', r.quarter], ['Reason', r.reason], ['Requested by', r.by]]} />
          {a && <Note>Activity: <a href={`#/activities/${a.id}`}>{a.title}</a> · {fdate(a.date)}</Note>}
          {u && <Note>Update: <a href={`#/updates/${u.id}`}>{fmonth(u.month)} · {u.mouId}</a></Note>}
        </Card>
        <Card title="Decision">
          {r.status === 'Pending' ? <>
            <div className="fld"><label className="lbl" htmlFor="rn">Note to the unit</label><textarea id="rn" className="f" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
            <Btn kind="p" onClick={() => decide('Approved')}>Approve and reopen</Btn><Btn onClick={() => decide('Declined')}>Decline</Btn>
          </> : <span className="mut">Decided: {r.status}{r.decision ? ` · ${r.decision}` : ''}</span>}
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ Legal Services */
export function LegalHome() {
  const { D, st } = useStore();
  const plate = D.mous.filter((m) => m.stage === 'S4' && m.status === 'Pending');
  const soon = D.mous.filter((m) => m.status === 'Pending' && m.stage === 'S3');
  const done = st.stageLog.filter((l) => l.stage === 'S4' && l.status === 'Completed').slice(-5).reverse();
  return (
    <>
      <Header title="My plate" sub="Agreements waiting for KSG legal review. DLC can also record the legal stage for you." />
      <Grid n={3}><Kpi label="Waiting for legal review" value={plate.length} /><Kpi label="Coming next (at drafting)" value={soon.length} /><Kpi label="Cleared recently" value={done.length} /></Grid>
      <Card title="Waiting for you">
        <Table minw={820} headers={['MOU', 'Scope', '>Days with Legal', 'Outstanding', '']} rows={plate.map((m) => [<Two t={m.partner.name} s={m.id} to={`/mou/${m.id}`} />, m.partner.scope, <b style={{ color: m.daysAtStage > 21 ? '#B42318' : undefined }}>{m.daysAtStage}</b>, m.outstanding || '—', <Btn small kind="p" to={`/legal/${m.id}`}>Review</Btn>])} empty="Nothing is waiting for legal review." />
      </Card>
      <Card title="Coming next"><Table minw={600} headers={['MOU', 'Stage', '>Days']} rows={soon.map((m) => [<Two t={m.partner.name} s={m.id} to={`/mou/${m.id}`} />, m.stageName, m.daysAtStage])} /></Card>
    </>
  );
}
export function LegalReview({ params }) {
  const { D, st, user, update } = useStore();
  const m = D.mous.find((x) => x.id === params.id);
  const [f, set] = useForm({ outcome: 'Cleared', comments: '', date: todayISO() });
  const [files, setFiles] = useState([]);
  if (!m) return <Card><Empty title="MOU not found" /></Card>;
  const next = m.partner.scope === 'Local' ? 'S7' : 'S5';
  const save = () => {
    update((s) => {
      const x = s.mous.find((y) => y.id === m.id);
      s.stageLog.push({ id: uid('SL'), mouId: m.id, stage: 'S4', status: f.outcome === 'Cleared' ? 'Completed' : 'In Progress', start: m.stageSince, end: f.outcome === 'Cleared' ? f.date : '', officer: user.name, pendingWith: f.outcome === 'Cleared' ? '' : 'KSG (DLC)', action: f.outcome, remarks: f.comments });
      if (f.outcome === 'Cleared') { x.stage = next; x.stageSince = f.date; x.pendingWith = next === 'S5' ? 'Attorney General' : 'Partner'; x.outstanding = ''; }
      else { x.pendingWith = 'KSG (DLC)'; x.outstanding = 'Address Legal Services comments'; }
      files.forEach((fl) => s.documents.push({ id: uid('DOC'), mouId: m.id, activityId: '', name: fl.name, kind: 'Legal opinion', by: user.name, date: todayISO(), size: fl.size }));
    }, `Legal review of ${m.id}: ${f.outcome}`, f.outcome === 'Cleared' ? 'Cleared: moved to the next stage' : 'Returned to DLC with comments');
    go(user.role === 'legal' ? '/legal' : `/mou/${m.id}/stages`);
  };
  return (
    <>
      <Header title="Legal review" crumb={['My plate', '/legal']} sub={`${m.partner.name} · ${m.id} · with Legal for ${m.daysAtStage ?? '—'} days`} />
      <div className="split">
        <Card className="formcard">
          <StageBar stages={applicableStages(st.stages, m.partner)} current={m.stage} />
          <FormGrid>
            <Field label="Outcome" k="outcome" type="radio" span={2} opts={[['Cleared', `Cleared: send on to ${next === 'S5' ? 'AG or Treasury' : 'partner concurrence'}`], ['Cleared with changes', 'Cleared with changes'], ['Returned to DLC', 'Returned to DLC']]} f={f} set={set} />
            <Field label="Date" k="date" type="date" f={f} set={set} />
            <span />
            <Field label="Legal comments" k="comments" type="textarea" rows={5} span={2} f={f} set={set} />
          </FormGrid>
          <FileDrop files={files} setFiles={setFiles} label="Attach legal opinion or marked-up draft" />
          <Actions><Btn to="/legal">Cancel</Btn><Btn kind="p" onClick={save}>Save review</Btn></Actions>
        </Card>
        <Card title="The agreement"><Dl n={1} items={[['Partner', m.partner.name], ['Scope', m.partner.scope], ['Type', m.type], ['Theme', m.theme], ['Objectives', m.objectives], ['Lead unit', m.leadUnit]]} />
          {st.documents.filter((d) => d.mouId === m.id).map((d) => <Row key={d.id}><span className="hstack"><Icon k="file" s={16} />{d.name}</span></Row>)}</Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ Finance verifies revenue; DLC checks contributions */
export function FinanceCheck() {
  const { st } = useStore();
  const list = st.activities.filter((a) => a.revenueStatus === 'To verify' || a.revenueStatus === 'Queried');
  return (
    <>
      <Header title="Revenue to verify" sub={`${list.length} activities · ${kshs(list.reduce((t, a) => t + a.revenue, 0))} reported by units and DLC`} />
      <Note>Confirm each figure against the receipt or ledger. Only verified revenue counts in reports to management as confirmed A-I-A.</Note>
      <Card><Table minw={900} headers={['Activity', 'MOU', 'Unit', 'Date', '>Reported (Kshs)', 'Status', '']} rows={list.map((a) => [<a href={`#/activities/${a.id}`}>{a.title.slice(0, 60)}</a>, a.mouId, a.unit, fdate(a.date), num(a.revenue), <Chip tone={a.revenueStatus === 'Queried' ? 'r' : 'a'}>{a.revenueStatus}</Chip>, <Btn small kind="p" to={`/finance/${a.id}`}>Verify</Btn>])} empty="Nothing waiting. Well done." /></Card>
    </>
  );
}
export function RevenueVerify({ params }) {
  const { st, D, user, update } = useStore();
  const a = st.activities.find((x) => x.id === params.id);
  const [f, set] = useForm({ outcome: 'Verified', amount: a?.revenue || 0, receipt: '', note: '' });
  if (!a) return <Card><Empty title="Not found" /></Card>;
  const m = D.mous.find((x) => x.id === a.mouId);
  const save = () => { update((s) => { const x = s.activities.find((y) => y.id === a.id); x.revenueStatus = f.outcome; x.revenue = Number(f.amount) || 0; x.financeNote = [f.receipt && `Receipt ${f.receipt}`, f.note].filter(Boolean).join(' · '); x.verifiedBy = user.name; }, `Finance ${f.outcome.toLowerCase()} revenue on ${a.id}`, f.outcome === 'Verified' ? 'Revenue verified' : 'Queried: DLC will follow up'); go('/finance'); };
  return (
    <>
      <Header title="Verify revenue" crumb={['Revenue to verify', '/finance']} sub={`${a.title} · ${m.partner.short || m.partner.name}`} />
      <div className="split">
        <Card className="formcard">
          <FormGrid>
            <Field label="Outcome" k="outcome" type="radio" span={2} opts={[['Verified', 'Matches the ledger'], ['Queried', 'Query it']]} f={f} set={set} />
            <Field label="Confirmed amount (Kshs)" k="amount" type="number" f={f} set={set} hint={`Reported: ${kshs(a.revenue)}`} />
            <Field label="Receipt or ledger reference" k="receipt" f={f} set={set} />
            <Field label="Note" k="note" type="textarea" span={2} f={f} set={set} />
          </FormGrid>
          <Actions><Btn to="/finance">Cancel</Btn><Btn kind="p" onClick={save}>Save</Btn></Actions>
        </Card>
        <Card title="Activity"><Dl n={1} items={[['MOU', `${m.id} · ${m.partner.name}`], ['Unit', a.unit], ['Date', fdate(a.date)], ['Format', a.format], ['Participants', `${a.ksgN} KSG · ${a.extN} external`], ['Outcome', a.outcome]]} /></Card>
      </div>
    </>
  );
}
export function VerifiedRevenue() {
  const { st, D } = useStore();
  const list = st.activities.filter((a) => a.revenueStatus === 'Verified');
  const byMou = {}; list.forEach((a) => { byMou[a.mouId] = (byMou[a.mouId] || 0) + a.revenue; });
  const total = list.reduce((t, a) => t + a.revenue, 0);
  const all = st.activities.reduce((t, a) => t + a.revenue, 0);
  return (
    <>
      <Header title="Verified revenue" sub={`${kshs(total)} verified of ${kshs(all)} reported`}><Btn to="/reports" icon="print">Reports</Btn></Header>
      <Grid n={3}><Kpi label="Verified" value={kshs(total)} /><Kpi label="Still to verify" value={kshs(all - total)} to="/finance" /><Kpi label="MOUs with verified revenue" value={Object.keys(byMou).length} /></Grid>
      <Card title="By MOU"><Table minw={700} headers={['MOU', 'Partner', '>Verified (Kshs)']} rows={Object.entries(byMou).sort((a, b) => b[1] - a[1]).map(([id, v]) => [<a href={`#/mou/${id}`}>{id}</a>, D.mous.find((m) => m.id === id)?.partner.name, num(v)])} /></Card>
    </>
  );
}
export function ContributionCheck({ params }) {
  const { st, D, user, update } = useStore();
  const a = st.activities.find((x) => x.id === params.id);
  const [f, set] = useForm({ outcome: 'Checked', amount: a?.contribution || 0, kind: 'Cash', basis: a?.valuation || '', note: '' });
  if (!a) return <Card><Empty title="Not found" /></Card>;
  const m = D.mous.find((x) => x.id === a.mouId);
  const save = () => { update((s) => { const x = s.activities.find((y) => y.id === a.id); x.contribStatus = f.outcome; x.contribution = Number(f.amount) || 0; x.valuation = f.basis; x.contribNote = f.note; }, `DLC ${f.outcome.toLowerCase()} partner contribution on ${a.id}`, 'Contribution recorded'); go('/home'); };
  return (
    <>
      <Header title="Check partner contribution" crumb={['Home', '/home']} sub={`${a.title} · ${m.partner.name}`} />
      <Card className="formcard">
        <FormGrid>
          <Field label="Outcome" k="outcome" type="radio" span={2} opts={[['Checked', 'Confirmed with the partner'], ['Queried', 'Needs follow-up']]} f={f} set={set} />
          <Field label="Contribution (Kshs)" k="amount" type="number" f={f} set={set} hint={`Reported: ${kshs(a.contribution)}`} />
          <Field label="Cash or in-kind" k="kind" type="select" opts={['Cash', 'In-kind']} f={f} set={set} />
          <Field label="Valuation basis" k="basis" type="select" opts={st.lists['Valuation Basis']} f={f} set={set} />
          <Field label="How it was confirmed" k="note" f={f} set={set} />
        </FormGrid>
        <Actions><Btn to="/home">Cancel</Btn><Btn kind="p" onClick={save}>Save</Btn></Actions>
      </Card>
    </>
  );
}
