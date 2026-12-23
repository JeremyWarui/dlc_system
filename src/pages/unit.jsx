import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, fmonth, kshs, num, thisMonth, monthOptions, dueUpdates, unitMous, periodOf, todayISO, uid, can, HEALTH_COLOR, HEALTH_ORDER, isOpening, amt, short, greetName, openQueries, lastQuery, queryAge, revenueOf } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Note, Empty, Grid, Kpi, KpiBand, FileDrop, Donut, HBars, Row, Filter, Icon, COUNTRIES } from '../ui.jsx';
import { statusChip } from './mou.jsx';
import { NoAccess } from './common.jsx';

const locked = (st, user, iso, reopenedFlag) => user.role === 'unit' && iso && st.settings.closedQuarters.includes(periodOf(iso)) && !reopenedFlag;

/* ------------------------------------------------------------ unit home */
/* Things waiting on the person, one row each, with its own urgency and button. */
export function AttentionCard({ items, title = 'Needs your attention' }) {
  return (
    <Card title={title} right={items.length ? <span className="mut">{items.length} item{items.length > 1 ? 's' : ''}</span> : null}>
      {items.length ? items.map((x) => (
        <Row key={x.key}><Two t={<span className="hstack">{x.t}{x.chip && <Chip tone={x.chip[0]}>{x.chip[1]}</Chip>}</span>} s={x.s} /><Btn small kind={x.main ? 'p' : undefined} to={x.to}>{x.btn}</Btn></Row>
      )) : <span className="mut">Nothing needs you right now.</span>}
    </Card>
  );
}

export function UnitHome() {
  const { D, st, user } = useStore();
  const mine = unitMous(D, user.unit);
  const due = dueUpdates(st, D, user.unit);
  const pending = due.filter((x) => !x.update || x.update.status === 'Draft');
  const myActs = st.activities.filter((a) => mine.some((m) => m.id === a.mouId) && a.unit === user.unit);
  const queries = openQueries(st, user.unit);
  // one card for everything waiting on the unit, most urgent first
  const docs = new Set(st.documents.filter((d) => d.activityId).map((d) => d.activityId));
  const noEvidence = myActs.filter((a) => a.status === 'Completed' && !isOpening(a) && !docs.has(a.id) && !a.evidence).length;
  const shared = st.comments.filter((c) => c.sharedWithUnit && mine.some((m) => m.id === c.mouId));
  const od = Number(st.settings.queryOverdueDays ?? 7);
  const attention = [
    ...queries.map((a) => { const d = queryAge(a); return { key: a.id, t: `Finance query: ${kshs(a.revenue)}`, s: `${a.title.length > 60 ? a.title.slice(0, 58).trim() + '…' : a.title} · ${lastQuery(a)?.reason || ''}`, chip: d > od ? ['r', `${d} days`] : ['a', d ? `${d} day${d > 1 ? 's' : ''}` : 'Today'], to: `/activities/${a.id}/answer`, btn: 'Answer', main: true, rank: d > od ? 0 : 1 }; }),
    pending.length && { key: 'due', t: `${pending.length} monthly update${pending.length > 1 ? 's' : ''} due for ${fmonth(thisMonth())}`, s: `By the ${st.settings.updateDueDay}th of next month · one per MOU`, chip: ['a', 'Due'], to: '/updates/new', btn: 'Write updates', rank: 2 },
    noEvidence && { key: 'ev', t: `${noEvidence} completed activit${noEvidence > 1 ? 'ies need' : 'y needs'} evidence`, s: 'A report, attendance list or photos', to: '/my-activities', btn: 'Show them', rank: 3 },
    shared.length && { key: 'cm', t: `${shared.length} comment${shared.length > 1 ? 's' : ''} from DLC`, s: shared[0].text.length > 72 ? shared[0].text.slice(0, 70).trim() + '…' : shared[0].text, to: '/comments', btn: 'Read', rank: 4 },
  ].filter(Boolean).sort((a, b) => a.rank - b.rank);
  return (
    <>
      <Header title={`Good day, ${greetName(user.name)}`} sub={`${mine.length} MOUs you work on · ${fmonth(thisMonth())} updates: ${due.length - pending.length} of ${due.length} submitted`}>
        <Btn to="/activities/new" icon="plus">Log an activity</Btn><Btn kind="p" to="/updates/new" icon="doc">Write monthly update</Btn>
      </Header>
      <AttentionCard items={attention} />
      <Grid n={4}>
        <Kpi label="MOUs I work on" value={mine.length} to="/register" />
        <Kpi label="Updates due this month" value={pending.length} to="/updates/new" color={pending.length ? '#8A5A00' : undefined} />
        <Kpi label="Activities logged" value={myActs.length} to="/my-activities" />
        <Kpi label="Comments from DLC" value={st.comments.filter((c) => c.sharedWithUnit && mine.some((m) => m.id === c.mouId)).length} to="/comments" />
      </Grid>
      <Card title="My MOUs" right={<span className="mut">Lead or implementing unit</span>}>
        <Table minw={920} headers={['MOU', 'Status', 'Health', `${fmonth(thisMonth())} update`, 'Role', '']} rows={mine.map((m) => {
          const u = due.find((x) => x.mou.id === m.id)?.update;
          return [<Two t={m.partner.short || m.partner.name} s={m.id} to={`/mou/${m.id}`} />, statusChip(m.status), <Chip tone={m.health.tone}>{m.health.label}</Chip>,
            m.status === 'Pending' ? <span className="mut">Not yet signed</span> : u ? <Chip tone={u.status === 'Draft' ? 'n' : 'g'}>{u.status}</Chip> : <Chip tone="a">Due</Chip>,
            m.leadUnit === user.unit ? 'Lead' : 'Implementing',
            m.status !== 'Pending' && (u && u.status !== 'Draft' ? <Btn small to={`/updates/${u.id}`}>View</Btn> : <Btn small kind="p" to={`/updates/new?mou=${m.id}`}>Write update</Btn>)];
        })} />
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ monthly update (units, and DLC's own) */
export function MonthlyUpdate({ params, query }) {
  const { D, st, user, update } = useStore();
  const existing = params?.id ? st.updates.find((u) => u.id === params.id) : null;
  const unit = user.role === 'unit' ? user.unit : 'DLC';
  const mine = user.role === 'unit' ? unitMous(D, user.unit) : D.mous;
  const mouList = mine.filter((m) => m.status !== 'Pending' && m.status !== 'Closed');
  const [f, set] = useForm(existing ? { ...existing } : { mouId: mouList.some((x) => x.id === query.mou) ? query.mou : '', month: query.month || thisMonth(), progress: '', challenges: '', main: '', sub: '', wayForward: '', support: '' });
  if (!existing && !query.mou && user.role === 'unit') {
    const due = dueUpdates(st, D, user.unit);
    return (
      <>
        <Header title="Monthly update" sub={`One short update per MOU for ${fmonth(thisMonth())}. Pick an MOU to start.`} />
        <Card>
          <Table minw={760} headers={['MOU', 'Your role', 'Status', '']} rows={due.map(({ mou, update: u }) => [<Two t={mou.partner.short || mou.partner.name} s={mou.id} />, mou.leadUnit === user.unit ? 'Lead' : 'Implementing',
            u ? <Chip tone={u.status === 'Draft' ? 'n' : 'g'}>{u.status}</Chip> : <Chip tone="a">Due</Chip>,
            u && u.status !== 'Draft' ? <Btn small to={`/updates/${u.id}`}>View</Btn> : <Btn small kind="p" to={u ? `/updates/${u.id}/edit` : `/updates/new?mou=${mou.id}`}>{u ? 'Continue draft' : 'Write update'}</Btn>])} empty="No MOUs in force for your unit." />
        </Card>
      </>
    );
  }
  if (existing && user.role === 'unit' && (existing.unit !== user.unit || existing.status !== 'Draft')) {
    return <><Header title="This update is submitted" crumb={['Monthly update', '/updates/new']} /><Note tone="a">Submitted updates cannot be changed. Ask DLC to reopen it if something is wrong.</Note><Btn to="/reopen/new">Ask DLC to reopen</Btn></>;
  }
  const m = mouList.find((x) => x.id === f.mouId);
  const lastAct = m ? m.acts.filter((a) => a.unit === unit || user.role !== 'unit').slice(-3) : [];
  const save = (status) => {
    let id = existing?.id;
    update((s) => {
      const rec = { ...f, unit: existing?.unit || unit, status, by: user.name, date: todayISO(), reviewed: false, dlcNote: existing?.dlcNote || '' };
      if (rec.main !== 'Financing') rec.sub = '';
      if (existing) Object.assign(s.updates.find((u) => u.id === existing.id), rec);
      else { id = uid('UPD'); s.updates.push({ id, ...rec }); }
    }, `${status === 'Draft' ? 'Saved draft' : 'Submitted'} ${fmonth(f.month)} update for ${f.mouId}`, status === 'Draft' ? 'Draft saved' : 'Update submitted to DLC');
    go(status === 'Draft' ? (user.role === 'unit' ? '/updates/new' : '/updates') : user.role === 'unit' ? '/home' : '/updates');
  };
  const ok = f.mouId && f.progress && f.main && (f.main !== 'Financing' || f.sub);
  return (
    <>
      <Header title={existing ? 'Edit monthly update' : 'Write monthly update'} crumb={[user.role === 'unit' ? 'Monthly update' : 'Monthly updates', user.role === 'unit' ? '/updates/new' : '/updates']} sub={user.role === 'unit' ? `${user.unit} → DLC` : 'DLC writes its own update for MOUs it leads'} />
      <div className="split">
        <Card className="formcard">
          <FormGrid>
            <Field label="MOU" k="mouId" type="select" required f={f} set={set} opts={mouList.map((x) => [x.id, `${x.id} · ${x.partner.short || x.partner.name}`])} disabled={!!existing} />
            <Field label="Month" k="month" type="select" f={f} set={set} opts={monthOptions(6).map((x) => [x, fmonth(x)])} disabled={!!existing} />
            <Field label="Progress this month" k="progress" type="textarea" rows={4} span={2} required f={f} set={set} ph="What was done, with numbers where you have them" />
            <Field label="Challenges" k="challenges" type="textarea" span={2} f={f} set={set} />
            <Field label="Main challenge" k="main" type="select" required f={f} set={set} opts={st.lists['Main Challenge']} />
            {f.main === 'Financing' ? <Field label="Financing: what exactly" k="sub" type="select" required f={f} set={set} opts={st.lists['Financing detail']} /> : <span />}
            <Field label="Next action and way forward" k="wayForward" type="textarea" span={2} f={f} set={set} />
            <Field label="Support needed from DLC or management" k="support" span={2} f={f} set={set} />
          </FormGrid>
          <Actions note="After you submit, only DLC can reopen it."><Btn onClick={() => save('Draft')} disabled={!f.mouId}>Save draft</Btn><Btn kind="p" onClick={() => save('Submitted')} disabled={!ok}>Submit to DLC</Btn></Actions>
        </Card>
        <div className="stack">
          {m && <Card title={m.partner.short || m.partner.name}><span className="mut">{m.id} · {m.leadUnit} leads</span>
            <Row><span>Health</span><Chip tone={m.health.tone}>{m.health.label}</Chip></Row>
            <Row><span>Last activity</span><b>{fdate(m.lastActivity)}</b></Row>
            <b className="text-sm">Recent activities</b>
            {lastAct.length ? lastAct.map((a) => <span key={a.id} className="mut">• {a.title}</span>) : <span className="mut">None logged yet.</span>}
            {can.logActivity(user, m) && <Btn small to={`/activities/new?mou=${m.id}`}>Log an activity first</Btn>}
          </Card>}
          <Note>Keep it short. DLC adds its own commentary and the system builds the monthly report from all units’ updates; three months make the quarterly report.</Note>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ log or edit an activity */
export function ActivityForm({ params, query }) {
  const { D, st, user, update } = useStore();
  const existing = params?.id ? st.activities.find((a) => a.id === params.id) : null;
  const mine = user.role === 'unit' ? unitMous(D, user.unit) : D.mous;
  const list = mine.filter((m) => m.isSigned);
  const led = !existing && query.ledger ? (st.ledger || []).find((e) => e.id === query.ledger && e.status === 'To confirm') : null;
  const [f, set] = useForm(existing ? { ...existing } : { mouId: query.mou || '', title: '', status: 'Completed', date: led?.date || todayISO(), end: '', workplan: false, format: '', area: '', venue: '', officer: user.name, ksgN: '', extN: '', revenue: led ? String(led.amount) : '', contribution: '', valueType: '', valuation: '', valueDesc: '', outcome: '' });
  const [files, setFiles] = useState([]);
  if (existing && locked(st, user, existing.date, existing.reopened)) {
    return <><Header title="This activity is locked" crumb={['My activities', '/my-activities']} sub={`${periodOf(existing.date)} has closed.`} /><Note tone="a">Units cannot change activities after their quarter closes. Ask DLC to reopen it.</Note><div><Btn kind="p" to={`/reopen/new?act=${existing.id}`}>Ask DLC to reopen</Btn></div></>;
  }
  const willLock = locked(st, user, f.date, false);
  const save = () => {
    let id = existing?.id;
    update((s) => {
      const rec = { ...f, ksgN: Number(f.ksgN) || 0, extN: Number(f.extN) || 0, revenue: Number(f.revenue) || 0, contribution: Number(f.contribution) || 0, unit: existing?.unit || (user.role === 'unit' ? user.unit : 'DLC') };
      rec.revenueStatus = rec.revenue ? (existing?.revenue === rec.revenue && existing?.revenueStatus) || 'To verify' : '';
      rec.contribStatus = rec.contribution ? (existing?.contribution === rec.contribution && existing?.contribStatus) || 'To check' : '';
      if (existing) {
        const x = s.activities.find((a) => a.id === existing.id);
        if (rec.revenue !== (existing.revenue || 0) && (existing.revenue || rec.revenue)) rec.revenueLog = [...(existing.revenueLog || (existing.revenueStatus ? [{ kind: 'reported', date: existing.date, by: existing.officer || existing.unit, amount: existing.revenue }] : [])), { kind: existing.revenue ? 'corrected' : 'reported', date: todayISO(), by: user.name, amount: rec.revenue, note: existing.revenue ? `Was ${kshs(existing.revenue)}` : undefined }];
        Object.assign(x, rec);
      } else {
        id = 'ACT-' + String(Math.max(0, ...s.activities.map((a) => Number(a.id.slice(4)) || 0)) + 1).padStart(4, '0');
        if (rec.revenue) rec.revenueLog = [{ kind: 'reported', date: rec.date || todayISO(), by: user.name, amount: rec.revenue }];
        if (led) {
          const e = s.ledger.find((x) => x.id === led.id);
          rec.revenueLog = [{ kind: 'ledger', date: e.date, by: e.by, amount: e.amount, receipt: e.receipt, note: e.note }, { kind: 'verified', date: todayISO(), by: `${user.name} (from the ledger)`, amount: e.amount }];
          rec.revenueStatus = 'Verified'; rec.verifiedRevenue = e.amount; rec.verifiedBy = e.by;
          e.status = 'Linked'; e.activityId = id;
        }
        s.activities.push({ id, ...rec });
      }
      const mo = s.mous.find((x) => x.id === f.mouId);
      if (rec.status === 'Completed' && rec.date && (!mo.lastActivity || rec.date > mo.lastActivity)) mo.lastActivity = rec.date;
      files.forEach((fl) => s.documents.push({ id: uid('DOC'), mouId: f.mouId, activityId: id, name: fl.name, kind: 'Activity evidence', by: user.name, date: todayISO(), size: fl.size }));
    }, `${existing ? 'Edited' : 'Logged'} activity on ${f.mouId}: ${f.title}`, existing ? 'Activity saved' : 'Activity logged');
    go(`/activities/${id}`);
  };
  const ok = f.mouId && f.title && f.status && f.format;
  return (
    <>
      <Header title={existing ? 'Edit activity' : 'Log an activity'} crumb={user.role === 'unit' ? ['My activities', '/my-activities'] : ['Activities', '/activities']} sub="Revenue goes to Finance to verify. DLC checks partner contributions." />
      {led && <Note tone="b" label="From the ledger">Finance recorded {kshs(led.amount)} received on {fdate(led.date)}{led.receipt ? ` (ref ${led.receipt})` : ''}. Saving this activity marks that revenue as verified.</Note>}
      {willLock && <Note tone="a">This date falls in {periodOf(f.date)}, which has closed. Units need DLC to reopen the quarter first.</Note>}
      <Card title="What happened" className="formcard">
        <FormGrid>
          <Field label="MOU" k="mouId" type="select" required span={2} f={f} set={set} opts={list.map((x) => [x.id, `${x.id} · ${x.partner.name}`])} disabled={!!existing} />
          <Field label="Activity title" k="title" required span={2} f={f} set={set} />
          <Field label="Status" k="status" type="radio" span={2} opts={st.lists['Activity Status']} f={f} set={set} />
          <Field label="Date" k="date" type="date" f={f} set={set} />
          <Field label="End date (optional)" k="end" type="date" f={f} set={set} />
          <Field label="Format" k="format" type="select" required f={f} set={set} opts={st.lists['Activity Format']} hint="Meetings and JTC work do not count as delivery" />
          <Field label="Area of collaboration" k="area" type="select" f={f} set={set} opts={st.lists['Area of Collaboration']} />
          <Field label="Campus or venue" k="venue" type="select" f={f} set={set} opts={st.lists['Campus / Venue']} />
          <Field label="Responsible officer" k="officer" f={f} set={set} />
          <Field label="KSG participants" k="ksgN" type="number" f={f} set={set} />
          <Field label="External participants" k="extN" type="number" f={f} set={set} />
          <Field label="From the workplan" k="workplan" type="checkbox" f={f} set={set} span={2} />
        </FormGrid>
      </Card>
      <Card title="Value to KSG" className="formcard">
        <FormGrid>
          <Field label="Revenue to KSG, A-I-A (Kshs)" k="revenue" type="number" f={f} set={set} hint="Finance verifies this" />
          <Field label="Partner contribution, cash or in-kind (Kshs)" k="contribution" type="number" f={f} set={set} hint="DLC checks this" />
          <Field label="Non-cash value" k="valueType" type="select" f={f} set={set} opts={st.lists['Value Type']} />
          <Field label="Valuation basis" k="valuation" type="select" f={f} set={set} opts={st.lists['Valuation Basis']} />
          <Field label="Outcome and remarks" k="outcome" type="textarea" span={2} f={f} set={set} />
        </FormGrid>
        <FileDrop files={files} setFiles={setFiles} label="Attach evidence: report, attendance list, photos" />
        <Actions why={willLock ? 'This quarter is closed. Ask DLC to reopen it first.' : undefined}><Btn to={user.role === 'unit' ? '/my-activities' : '/activities'}>Cancel</Btn><Btn kind="p" onClick={save} disabled={!ok || willLock}>{existing ? 'Save activity' : 'Log activity'}</Btn></Actions>
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ suggest a partner (no decline step) */
export function SuggestPartner() {
  const { st, user, update } = useStore();
  const [f, set] = useForm({ partner: '', country: 'Kenya', scope: 'Local', type: '', area: '', rationale: '', contact: '' });
  const mine = st.interests.filter((i) => i.unit === user.unit);
  const save = () => {
    update((s) => s.interests.unshift({ id: uid('INT'), ...f, unit: user.unit, by: user.name, date: todayISO(), status: 'New', dlcNote: '' }), `${user.unit} suggested ${f.partner}`, 'Suggestion sent to DLC');
    set('partner', ''); set('rationale', ''); set('contact', '');
  };
  return (
    <>
      <Header title="Suggest a partner" sub="Tell DLC about an institution you want to work with. DLC decides whether and when to start a partnership." />
      <div className="split">
        <Card className="formcard">
          <FormGrid>
            <Field label="Institution" k="partner" required span={2} f={f} set={set} />
            <Field label="Country" k="country" type="select" opts={COUNTRIES} f={f} set={set} />
            <Field label="Scope" k="scope" type="select" f={f} set={set} opts={st.lists['Geographic Scope']} />
            <Field label="Institution type" k="type" type="select" f={f} set={set} opts={st.lists['Institution Type']} />
            <Field label="Area of collaboration" k="area" type="select" f={f} set={set} opts={st.lists['Area of Collaboration']} />
            <Field label="Why this partner, and what would you do together?" k="rationale" type="textarea" rows={4} span={2} required f={f} set={set} />
            <Field label="Contact person or email (if known)" k="contact" span={2} f={f} set={set} />
          </FormGrid>
          <Actions><Btn kind="p" onClick={save} disabled={!f.partner || !f.rationale}>Send to DLC</Btn></Actions>
        </Card>
        <Card title="Your suggestions">
          {mine.length === 0 ? <span className="mut">None yet.</span> : mine.map((i) => <Row key={i.id}><Two t={i.partner} s={fdate(i.date)} /><Chip tone={i.status === 'Converted' ? 'g' : i.status === 'New' ? 'b' : 'a'}>{i.status === 'Converted' ? 'Partnership started' : i.status}</Chip></Row>)}
        </Card>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ reopen request */
export function ReopenRequest({ query }) {
  const { st, user, update, D } = useStore();
  const acts = st.activities.filter((a) => a.unit === user.unit && locked(st, user, a.date, a.reopened));
  const ups = st.updates.filter((u) => u.unit === user.unit && u.status === 'Submitted');
  const [f, set] = useForm({ target: query.act ? 'Activity' : 'Activity', targetId: query.act || '', reason: '' });
  const opts = f.target === 'Activity' ? acts.map((a) => [a.id, `${a.id} · ${a.title.slice(0, 50)} (${periodOf(a.date)})`]) : ups.map((u) => [u.id, `${fmonth(u.month)} · ${u.mouId}`]);
  const save = () => {
    const a = st.activities.find((x) => x.id === f.targetId); const u = st.updates.find((x) => x.id === f.targetId);
    update((s) => s.reopen.unshift({ id: uid('RO'), unit: user.unit, by: user.name, date: todayISO(), target: f.target, targetId: f.targetId, quarter: a ? periodOf(a.date) : u ? fmonth(u.month) : '', reason: f.reason, status: 'Pending', decision: '', decidedBy: '' }), `${user.unit} asked DLC to reopen ${f.targetId}`, 'Request sent to DLC');
    go('/my-activities');
  };
  return (
    <>
      <Header title="Ask DLC to reopen" crumb={['My activities', '/my-activities']} sub="Activities lock when their quarter closes, and updates lock when you submit them." />
      <Card className="formcard">
        <FormGrid>
          <Field label="What needs changing" k="target" type="radio" span={2} opts={['Activity', 'Monthly update']} f={f} set={set} />
          <Field label={f.target} k="targetId" type="select" span={2} required f={f} set={set} opts={opts} hint={opts.length ? '' : 'Nothing of yours is locked right now.'} />
          <Field label="What is wrong and what will you change?" k="reason" type="textarea" rows={4} span={2} required f={f} set={set} />
        </FormGrid>
        <Actions><Btn to="/my-activities">Cancel</Btn><Btn kind="p" onClick={save} disabled={!f.targetId || !f.reason}>Send request</Btn></Actions>
      </Card>
      <Card title="Your requests">
        <Table minw={640} headers={['Request', 'Item', 'Sent', 'Status']} rows={st.reopen.filter((r) => r.unit === user.unit).map((r) => [r.id, `${r.target} ${r.targetId}`, fdate(r.date), <Chip tone={r.status === 'Approved' ? 'g' : r.status === 'Pending' ? 'a' : 'r'}>{r.status}</Chip>])} />
      </Card>
    </>
  );
}

/* ------------------------------------------------------------ unit lists */
export function UnitActivities() {
  const { D, st, user } = useStore();
  const ids = new Set(unitMous(D, user.unit).map((m) => m.id));
  const [s, setS] = useState('All');
  const [ev, setEv] = useState('All');
  const [showOB, setShowOB] = useState(false);
  const docs = new Set(st.documents.filter((d) => d.activityId).map((d) => d.activityId));
  const has = (a) => docs.has(a.id) || !!a.evidence;
  const needs = (a) => a.status === 'Completed' && !has(a) && !isOpening(a);
  const all = st.activities.filter((a) => ids.has(a.mouId) && a.unit === user.unit && (s === 'All' || a.status === s));
  const noEv = all.filter(needs).length;
  const ob = all.filter(isOpening);
  const list = all.filter((a) => (showOB || !isOpening(a)) && (ev === 'All' || (ev === 'Needs evidence' ? needs(a) : has(a))));
  return (
    <>
      <Header title="My activities" sub={`${all.length} activities · ${noEv} need evidence`}><Btn to="/reopen/new">Ask DLC to reopen</Btn><Btn kind="p" to="/activities/new" icon="plus">Log an activity</Btn></Header>
      {noEv > 0 && ev !== 'Needs evidence' && <Note tone="a" label="Evidence"><b>{noEv} completed activities have no evidence yet.</b> Open each one and attach a report, attendance list or photos. <button type="button" className="linkbtn" onClick={() => setEv('Needs evidence')}>Show them</button></Note>}
      <div className="toolbar"><Filter label="Status" value={s} onChange={setS} opts={['All', ...st.lists['Activity Status']]} /><Filter label="Evidence" value={ev} onChange={setEv} opts={['All', 'Needs evidence', 'Attached']} />
        {ob.length > 0 && <label className="check"><input type="checkbox" checked={showOB} onChange={(e) => setShowOB(e.target.checked)} />Show {ob.length} opening balances</label>}</div>
      <Card>
        <Table minw={960} headers={['Activity', 'MOU', 'Date', 'Status', 'Evidence', '>Revenue', '']} rows={list.map((a) => {
          const lk = locked(st, user, a.date, a.reopened);
          return [<a href={`#/activities/${a.id}`}>{a.title}</a>, a.mouId, fdate(a.date), <Chip tone={a.status === 'Completed' ? 'g' : 'b'}>{a.status}</Chip>,
            has(a) ? <Chip tone="g">Attached</Chip> : needs(a) ? <span className="mut">None yet</span> : <span className="mut">—</span>, a.revenue ? num(a.revenue) : '—',
            lk ? <span className="mut">Locked · {periodOf(a.date)}</span> : <Btn small to={`/activities/${a.id}/edit`}>Edit</Btn>];
        })} />
      </Card>
    </>
  );
}

export function UnitEvidence() {
  const { D, st, user } = useStore();
  const mine = unitMous(D, user.unit);
  const ids = new Set(mine.map((m) => m.id));
  const docs = st.documents.filter((d) => ids.has(d.mouId) && (d.by === user.name || d.kind === 'Signed agreement' || d.activityId));
  const [mou, setMou] = useState(mine.find((m) => m.isSigned)?.id || '');
  return (
    <>
      <Header title="Documents" sub="Agreements DLC keeps on file, and evidence your unit uploads for its activities.">
        <Filter label="Upload to" value={mou} onChange={setMou} opts={mine.filter((m) => m.isSigned).map((m) => [m.id, `${m.id} · ${m.partner.short || m.partner.name}`])} />
        <Btn kind="p" icon="upload" to={`/mou/${mou}/do/upload`}>Upload evidence</Btn>
      </Header>
      <Card>
        <Table minw={820} headers={['Document', 'MOU', 'Type', 'By', 'Date']} rows={docs.map((d) => [<span className="hstack"><Icon k="file" s={16} />{d.name}</span>, d.mouId, d.kind, d.by, fdate(d.date)])} />
      </Card>
    </>
  );
}

export function UnitDashboard() {
  const { D, st, user } = useStore();
  const mine = unitMous(D, user.unit);
  const ids = new Set(mine.map((m) => m.id));
  const acts = st.activities.filter((a) => ids.has(a.mouId) && a.unit === user.unit);
  const ups = st.updates.filter((u) => u.unit === user.unit);
  const ch = {}; ups.forEach((u) => { ch[u.main] = (ch[u.main] || 0) + 1; });
  const hs = {}; mine.forEach((m) => { hs[m.health.label] = (hs[m.health.label] || 0) + 1; });
  return (
    <>
      <Header title="Unit dashboard" sub={`${user.unit} · its MOUs only`}><Btn to="/reports/unit" icon="print">Print unit summary</Btn></Header>
      <KpiBand items={[[mine.length, 'MOUs', null, '/home', `${mine.filter((m) => m.status === 'Active').length} active`], [acts.length, 'Activities', null, '/my-activities'], [num(acts.reduce((t, a) => t + a.extN, 0)), 'External participants'], ['Kshs ' + short(acts.reduce((t, a) => t + a.revenue, 0)), 'Revenue'], [ups.filter((u) => u.status === 'Submitted').length, 'Updates submitted']]} />
      <Grid n={2}>
        <Card title="Health of my MOUs"><Donut parts={Object.entries(hs).sort((a, b) => HEALTH_ORDER.indexOf(a[0]) - HEALTH_ORDER.indexOf(b[0])).map(([k, v]) => [k, v, HEALTH_COLOR[k] || '#98A2B3'])} center={mine.length} sub="MOUs" /></Card>
        <Card title="Main challenges reported"><HBars items={Object.entries(ch).sort((a, b) => b[1] - a[1])} /></Card>
      </Grid>
      <Card title="MOUs"><Table minw={700} headers={['MOU', 'Status', 'Last activity', '>Value to date (Kshs)']} rows={mine.map((m) => [<Two t={m.partner.short || m.partner.name} s={m.id} to={`/mou/${m.id}`} />, statusChip(m.status), fdate(m.lastActivity), amt(m.value)])} /></Card>
    </>
  );
}
