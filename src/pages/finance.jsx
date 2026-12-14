import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, kshs, num, todayISO, uid, QUERY_REASONS, isOpening, lastQuery, queryAge, overdueDays, openQueries, ledgerToConfirm, verifiedOf } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Note, Empty, Grid, Kpi, Dl, Row, FileDrop } from '../ui.jsx';
import { NoAccess } from './common.jsx';

/* ------------------------------------------------------------ Revenue: Finance verifies, queries go to DLC and the unit, answers come back */

export const revTone = (s) => (s === 'Verified' ? 'g' : s === 'Queried' ? 'r' : s === 'Answered' ? 'b' : 'a');
export const RevChip = ({ a }) => (a.revenueStatus ? <Chip tone={revTone(a.revenueStatus)}>{a.revenueStatus === 'Queried' ? 'Queried by Finance' : a.revenueStatus === 'Answered' ? 'Answered, back with Finance' : a.revenueStatus}</Chip> : null);

const LOG_LABEL = { reported: 'Reported', verified: 'Verified by Finance', queried: 'Queried by Finance', answered: 'Query answered', corrected: 'Amount corrected', ledger: 'Recorded from the ledger' };

/* Everything that happened to the revenue figure, oldest first. */
export function RevenueHistory({ a }) {
  const log = a.revenueLog && a.revenueLog.length ? a.revenueLog : a.revenueStatus ? [{ kind: 'reported', date: a.date, by: a.officer || a.unit, amount: a.revenue }] : [];
  if (!log.length) return <span className="mut">No revenue reported on this activity.</span>;
  return (
    <ol className="revlog">
      {log.map((e, i) => (
        <li key={i} className={'revlog-' + e.kind}>
          <div className="revlog-h"><b>{LOG_LABEL[e.kind] || e.kind}</b>{e.amount != null && <span className="num">{kshs(e.amount)}</span>}</div>
          {e.reason && <div className="revlog-r">{e.reason}</div>}
          {e.note && <div>{e.note}</div>}
          {e.receipt && <div className="mut">Ref: {e.receipt}</div>}
          {e.files && e.files.length > 0 && <div className="mut">Attached: {e.files.join(', ')}</div>}
          <div className="mut text-xs">{e.by} · {fdate(e.date)}</div>
        </li>
      ))}
    </ol>
  );
}

/* Card shown on the activity page: figures, status, history and the next step for whoever is looking. */
export function RevenueCard({ a }) {
  const { user } = useStore();
  if (!a.revenueStatus) return null;
  const q = lastQuery(a);
  const canAnswer = a.revenueStatus === 'Queried' && (user.role === 'dlc' || (user.role === 'unit' && a.unit === user.unit));
  return (
    <Card title="Revenue check" right={<RevChip a={a} />}>
      <Row><span>Reported</span><b className="num">{kshs(a.revenue)}</b></Row>
      {a.revenueStatus === 'Verified' && <Row><span>Verified by Finance</span><b className="num">{kshs(verifiedOf(a))}</b></Row>}
      {a.revenueStatus === 'Queried' && q && <Note tone="a" label="Finance query"><b>{q.reason}.</b> {q.note} <span className="mut">({queryAge(a)} days ago)</span></Note>}
      {canAnswer && <div><Btn kind="p" to={`/activities/${a.id}/answer`}>Answer Finance query</Btn></div>}
      {user.role === 'finance' && ['To verify', 'Answered'].includes(a.revenueStatus) && <div><Btn kind="p" to={`/finance/${a.id}`}>{a.revenueStatus === 'Answered' ? 'Review the answer' : 'Verify revenue'}</Btn></div>}
      <details className="revlog-d" open={a.revenueStatus !== 'Verified'}><summary>History</summary><RevenueHistory a={a} /></details>
    </Card>
  );
}

/* Finance: everything waiting on Finance, answered queries first. */
export function FinanceCheck() {
  const { st, D, user } = useStore();
  const waiting = st.activities.filter((a) => a.revenueStatus === 'Answered' || a.revenueStatus === 'To verify').sort((a, b) => (a.revenueStatus === 'Answered' ? -1 : 1) - (b.revenueStatus === 'Answered' ? -1 : 1));
  const queried = openQueries(st);
  const ledger = (st.ledger || []).filter((e) => e.status !== 'Linked');
  const mou = (id) => D.mous.find((m) => m.id === id);
  return (
    <>
      <Header title="Revenue to verify" sub={`${waiting.length} waiting on Finance · ${queried.length} queried, waiting on DLC or units`}>
        {user.role === 'finance' && <Btn kind="p" to="/finance/record" icon="plus">Record revenue from the ledger</Btn>}
      </Header>
      <Note>Confirm each figure against the receipt or ledger. Only verified revenue counts in reports as confirmed A-I-A. Query anything that does not match; DLC and the unit are told straight away.</Note>
      <Card title="Waiting on Finance">
        <Table minw={900} headers={['Activity', 'MOU', 'Unit', 'Date', '>Reported (Kshs)', 'Status', '']} empty="Nothing waiting. Well done."
          rows={waiting.map((a) => [<a href={`#/activities/${a.id}`}>{a.title.slice(0, 60)}</a>, a.mouId, a.unit, fdate(a.date), num(a.revenue), <RevChip a={a} />, user.role === 'finance' ? <Btn small kind="p" to={`/finance/${a.id}`}>{a.revenueStatus === 'Answered' ? 'Review' : 'Verify'}</Btn> : null])} />
      </Card>
      <Card title="Queried: waiting on DLC or the unit">
        <Table minw={900} headers={['Activity', 'Unit', 'Reason', '>Days open', '>Reported (Kshs)']} empty="No open queries."
          rows={queried.map((a) => { const d = queryAge(a); return [<a href={`#/activities/${a.id}`}>{a.title.slice(0, 60)}</a>, a.unit, lastQuery(a)?.reason || '—', <span className={d > overdueDays(st) ? 'text-red strong' : undefined}>{d}</span>, num(a.revenue)]; })} />
      </Card>
      {ledger.length > 0 && <Card title="Revenue Finance recorded from the ledger">
        <Table minw={800} headers={['MOU', 'Received', '>Amount (Kshs)', 'Reference', 'Status']}
          rows={ledger.map((e) => [<Two t={mou(e.mouId)?.partner.short || e.mouId} s={e.mouId} to={`/mou/${e.mouId}`} />, fdate(e.date), num(e.amount), e.receipt || '—', e.status === 'Returned' ? <span><Chip tone="r">Returned by DLC</Chip> <span className="mut">{e.dlcNote}</span></span> : <Chip tone="a">With DLC to confirm</Chip>])} />
      </Card>}
    </>
  );
}

/* Finance: verify, correct or query one figure. */
export function RevenueVerify({ params }) {
  const { st, D, user, update } = useStore();
  const a = st.activities.find((x) => x.id === params.id);
  const [f, set] = useForm({ outcome: 'Verified', amount: a?.revenue || 0, receipt: '', reason: '', note: '' });
  if (!a) return <Card><Empty title="Not found" /></Card>;
  const m = D.mous.find((x) => x.id === a.mouId);
  const answer = [...(a.revenueLog || [])].reverse().find((e) => e.kind === 'answered');
  const isQuery = f.outcome === 'Queried';
  const ok = isQuery ? f.reason && f.note.trim() : f.outcome === 'Different' ? Number(f.amount) > 0 : true;
  const save = () => {
    update((s) => {
      const x = s.activities.find((y) => y.id === a.id);
      x.revenueLog = x.revenueLog || [{ kind: 'reported', date: x.date, by: x.officer || x.unit, amount: x.revenue }];
      if (isQuery) {
        x.revenueStatus = 'Queried';
        x.revenueLog.push({ kind: 'queried', date: todayISO(), by: user.name, reason: f.reason, note: f.note, receipt: f.receipt });
      } else {
        const amt = f.outcome === 'Different' ? Number(f.amount) : x.revenue;
        x.revenueStatus = 'Verified';
        x.verifiedRevenue = amt;
        x.verifiedBy = user.name;
        x.revenueLog.push({ kind: 'verified', date: todayISO(), by: user.name, amount: amt, note: f.outcome === 'Different' ? [`Ledger shows ${kshs(amt)} against ${kshs(x.revenue)} reported`, f.note].filter(Boolean).join('. ') : f.note, receipt: f.receipt });
      }
    }, isQuery ? `Finance queried revenue on ${a.id} (${f.reason})` : `Finance verified revenue on ${a.id}`, isQuery ? `Queried: ${a.unit} and DLC have been told` : 'Revenue verified');
    go('/finance');
  };
  return (
    <>
      <Header title={a.revenueStatus === 'Answered' ? 'Review the answer' : 'Verify revenue'} crumb={['Revenue to verify', '/finance']} sub={`${a.title} · ${m.partner.short || m.partner.name}`} />
      {answer && a.revenueStatus === 'Answered' && <Note tone="b" label={`Answer from ${answer.by}`}>{answer.note}{answer.amount != null && <> New amount: <b>{kshs(answer.amount)}</b>.</>}{answer.files?.length ? <> Attached: {answer.files.join(', ')}.</> : null}</Note>}
      <div className="split">
        <Card className="formcard">
          <FormGrid>
            <Field label="Outcome" k="outcome" type="radio" span={2} opts={[['Verified', 'Matches the ledger'], ['Different', 'Ledger shows a different amount'], ['Queried', 'Query it']]} f={f} set={set} />
            {f.outcome === 'Different' && <Field label="Amount in the ledger (Kshs)" k="amount" type="number" required f={f} set={set} hint={`Reported: ${kshs(a.revenue)}. The reported figure is kept for the record.`} />}
            {isQuery && <Field label="Reason" k="reason" type="select" required opts={QUERY_REASONS} f={f} set={set} />}
            <Field label="Receipt or ledger reference" k="receipt" f={f} set={set} />
            <Field label={isQuery ? 'What DLC or the unit needs to do' : 'Note'} k="note" type="textarea" span={2} required={isQuery} f={f} set={set} ph={isQuery ? 'For example: no receipt matches this amount. Please attach the bank slip or correct the figure.' : ''} />
          </FormGrid>
          <Actions why={isQuery ? 'Pick a reason and say what is needed.' : undefined}><Btn to="/finance">Cancel</Btn><Btn kind="p" onClick={save} disabled={!ok}>{isQuery ? 'Send query' : 'Save'}</Btn></Actions>
        </Card>
        <div className="stack">
          <Card title="Activity"><Dl n={1} items={[['MOU', `${m.id} · ${m.partner.name}`], ['Unit', a.unit], ['Date', fdate(a.date)], ['Reported', kshs(a.revenue)], ['Participants', `${a.ksgN} KSG · ${a.extN} external`]]} /></Card>
          <Card title="History"><RevenueHistory a={a} /></Card>
        </div>
      </div>
    </>
  );
}

/* DLC or the unit: answer a Finance query. Allowed even in a closed quarter, since it only touches the revenue figure. */
export function AnswerQuery({ params }) {
  const { st, D, user, update } = useStore();
  const a = st.activities.find((x) => x.id === params.id);
  const [f, set] = useForm({ how: 'correct', amount: a?.revenue || 0, note: '' });
  const [files, setFiles] = useState([]);
  if (!a) return <Card><Empty title="Not found" /></Card>;
  if (user.role === 'unit' && a.unit !== user.unit) return <NoAccess />;
  const m = D.mous.find((x) => x.id === a.mouId);
  const q = lastQuery(a);
  if (a.revenueStatus !== 'Queried') return <><Header title="No open query" crumb={[a.title.slice(0, 40), `/activities/${a.id}`]} /><Note>This activity has no open Finance query.</Note></>;
  const ok = f.note.trim() && (f.how !== 'correct' || Number(f.amount) >= 0) && (f.how !== 'proof' || files.length);
  const save = () => {
    update((s) => {
      const x = s.activities.find((y) => y.id === a.id);
      x.revenueLog = x.revenueLog || [];
      if (f.how === 'correct' && Number(f.amount) !== x.revenue) { x.revenueLog.push({ kind: 'corrected', date: todayISO(), by: user.name, amount: Number(f.amount), note: `Was ${kshs(x.revenue)}` }); x.revenue = Number(f.amount); }
      x.revenueLog.push({ kind: 'answered', date: todayISO(), by: user.name, note: f.note, amount: f.how === 'correct' ? Number(f.amount) : undefined, files: files.map((fl) => fl.name) });
      x.revenueStatus = 'Answered';
      files.forEach((fl) => s.documents.push({ id: uid('DOC'), mouId: x.mouId, activityId: x.id, name: fl.name, kind: 'Proof of payment', by: user.name, date: todayISO(), size: fl.size }));
    }, `Answered Finance query on ${a.id}`, 'Answer sent to Finance');
    go(`/activities/${a.id}`);
  };
  return (
    <>
      <Header title="Answer Finance query" crumb={[a.title.slice(0, 40), `/activities/${a.id}`]} sub={`${m.id} · ${m.partner.short || m.partner.name} · reported ${kshs(a.revenue)}`} />
      {q && <Note tone="a" label={`Finance asked, ${fdate(q.date)}`}><b>{q.reason}.</b> {q.note}</Note>}
      <Card className="formcard">
        <FormGrid>
          <Field label="Your answer" k="how" type="radio" span={2} opts={[['correct', 'Correct the amount'], ['proof', 'Attach proof of payment'], ['explain', 'The amount is right']]} f={f} set={set} />
          {f.how === 'correct' && <Field label="Correct amount (Kshs)" k="amount" type="number" required f={f} set={set} hint={`Reported: ${kshs(a.revenue)}`} />}
          {f.how === 'proof' && <div style={{ gridColumn: 'span 2' }}><FileDrop files={files} setFiles={setFiles} label="Attach the receipt, bank slip or invoice" /></div>}
          <Field label="Note to Finance" k="note" type="textarea" span={2} required f={f} set={set} ph="Explain the figure or what you changed." />
        </FormGrid>
        <Actions why={f.how === 'proof' && !files.length ? 'Attach the proof of payment and add a note.' : 'Add a note to Finance to continue.'}><Btn to={`/activities/${a.id}`}>Cancel</Btn><Btn kind="p" onClick={save} disabled={!ok}>Send to Finance</Btn></Actions>
      </Card>
    </>
  );
}

/* DLC: open queries across all units, plus ledger revenue Finance recorded. */
export function RevenueQueries() {
  const { st, D, user } = useStore();
  const qs = openQueries(st, user.role === 'unit' ? user.unit : undefined).sort((a, b) => queryAge(b) - queryAge(a));
  const answered = st.activities.filter((a) => a.revenueStatus === 'Answered' && (user.role !== 'unit' || a.unit === user.unit));
  const ledger = user.role === 'unit' ? [] : ledgerToConfirm(st);
  const od = overdueDays(st);
  const late = qs.filter((a) => queryAge(a) > od).length;
  const mou = (id) => D.mous.find((m) => m.id === id);
  return (
    <>
      <Header title="Finance queries" sub={`${qs.length} open${late ? ` · ${late} older than ${od} days` : ''} · ${answered.length} answered, back with Finance`} />
      <Grid n={3}><Kpi label="Open queries" value={qs.length} /><Kpi label={`Older than ${od} days`} value={late} /><Kpi label="Ledger revenue to confirm" value={ledger.length} /></Grid>
      <Card title="Open queries">
        <Table minw={900} headers={['Activity', 'Unit', 'Finance asked', '>Days open', '>Reported (Kshs)', '']} empty="No open queries."
          rows={qs.map((a) => { const q = lastQuery(a); const d = queryAge(a); return [<Two t={a.title.slice(0, 60)} s={`${a.mouId} · ${a.id}`} to={`/activities/${a.id}`} />, a.unit, <span><b>{q?.reason}</b><br /><span className="mut">{q?.note?.slice(0, 90)}</span></span>, <span className={d > od ? 'text-red strong' : undefined}>{d}</span>, num(a.revenue), <Btn small kind="p" to={`/activities/${a.id}/answer`}>Answer</Btn>]; })} />
      </Card>
      {ledger.length > 0 && <Card title="Revenue Finance found in the ledger">
        <Table minw={800} headers={['MOU', 'Received', '>Amount (Kshs)', 'Reference', 'Note', '']}
          rows={ledger.map((e) => [<Two t={mou(e.mouId)?.partner.short || e.mouId} s={e.mouId} to={`/mou/${e.mouId}`} />, fdate(e.date), num(e.amount), e.receipt || '—', e.note || '—', <Btn small kind="p" to={`/ledger/${e.id}`}>Confirm</Btn>])} />
      </Card>}
      {answered.length > 0 && <Card title="Answered, back with Finance">
        <Table minw={700} headers={['Activity', 'Unit', '>Amount (Kshs)']} rows={answered.map((a) => [<Two t={a.title.slice(0, 60)} s={a.mouId} to={`/activities/${a.id}`} />, a.unit, num(a.revenue)])} />
      </Card>}
    </>
  );
}

/* Finance: record revenue found in the ledger that nobody reported. DLC then ties it to an activity. */
export function RecordRevenue() {
  const { D, user, update } = useStore();
  const [f, set] = useForm({ mouId: '', amount: '', date: todayISO(), receipt: '', note: '' });
  const ok = f.mouId && Number(f.amount) > 0 && f.date;
  const save = () => {
    update((s) => { s.ledger = s.ledger || []; s.ledger.push({ id: uid('LED'), mouId: f.mouId, amount: Number(f.amount), date: f.date, receipt: f.receipt, note: f.note, by: user.name, status: 'To confirm' }); }, `Finance recorded ledger revenue of ${kshs(Number(f.amount))} on ${f.mouId}`, 'Sent to DLC to confirm');
    go('/finance');
  };
  return (
    <>
      <Header title="Record revenue from the ledger" crumb={['Revenue to verify', '/finance']} sub="For money received under an MOU that no unit has reported. DLC ties it to an activity, and it then counts as verified." />
      <Card className="formcard">
        <FormGrid>
          <Field label="MOU" k="mouId" type="select" span={2} required opts={D.mous.map((m) => [m.id, `${m.id} · ${m.partner.name}`])} f={f} set={set} />
          <Field label="Amount (Kshs)" k="amount" type="number" required f={f} set={set} />
          <Field label="Date received" k="date" type="date" required f={f} set={set} />
          <Field label="Receipt or ledger reference" k="receipt" f={f} set={set} />
          <Field label="Note for DLC" k="note" type="textarea" span={2} f={f} set={set} ph="For example: fees for the October cohort, paid by bank transfer." />
        </FormGrid>
        <Actions><Btn to="/finance">Cancel</Btn><Btn kind="p" onClick={save} disabled={!ok}>Send to DLC</Btn></Actions>
      </Card>
    </>
  );
}

/* DLC: tie ledger revenue to an existing activity, log a new one, or send it back to Finance. */
export function LedgerConfirm({ params }) {
  const { st, D, user, update } = useStore();
  const e = (st.ledger || []).find((x) => x.id === params.id);
  const [f, set] = useForm({ how: 'link', activityId: '', note: '' });
  if (!e) return <Card><Empty title="Not found" /></Card>;
  const m = D.mous.find((x) => x.id === e.mouId);
  // only activities with no revenue yet: one that already reports revenue is verified by Finance directly
  const acts = st.activities.filter((a) => a.mouId === e.mouId && !a.revenue && !isOpening(a));
  const ok = f.how === 'new' || (f.how === 'link' && f.activityId) || (f.how === 'return' && f.note.trim());
  const save = () => {
    if (f.how === 'new') { go(`/activities/new?mou=${e.mouId}&ledger=${e.id}`); return; }
    update((s) => {
      const x = s.ledger.find((y) => y.id === e.id);
      if (f.how === 'return') { x.status = 'Returned'; x.dlcNote = f.note; return; }
      const a = s.activities.find((y) => y.id === f.activityId);
      a.revenueLog = a.revenueLog || [];
      a.revenueLog.push({ kind: 'ledger', date: e.date, by: e.by, amount: e.amount, receipt: e.receipt, note: e.note });
      a.revenueLog.push({ kind: 'verified', date: todayISO(), by: `${user.name} (from the ledger)`, amount: e.amount });
      a.revenue = e.amount;
      a.revenueStatus = 'Verified'; a.verifiedRevenue = e.amount; a.verifiedBy = e.by;
      x.status = 'Linked'; x.activityId = a.id;
    }, f.how === 'return' ? `Returned ledger revenue ${e.id} to Finance` : `Linked ledger revenue ${e.id} to ${f.activityId}`, f.how === 'return' ? 'Returned to Finance' : 'Linked and verified');
    go('/revenue-queries');
  };
  return (
    <>
      <Header title="Confirm ledger revenue" crumb={['Finance queries', '/revenue-queries']} sub={`${kshs(e.amount)} received ${fdate(e.date)} · ${m.id} · ${m.partner.name}`} />
      <Note label={`From ${e.by}`}>{e.note || 'No note.'}{e.receipt && <> Reference: {e.receipt}.</>}</Note>
      <Card className="formcard">
        <FormGrid>
          <Field label="What is it for?" k="how" type="radio" span={2} opts={[['link', 'An activity already logged'], ['new', 'An activity not yet logged'], ['return', 'Not under this MOU']]} f={f} set={set} />
          {f.how === 'link' && <Field label="Activity" k="activityId" type="select" span={2} required opts={acts.map((a) => [a.id, `${a.date ? fdate(a.date) + ' · ' : ''}${a.title.length > 70 ? a.title.slice(0, 68).trim() + '…' : a.title}${a.revenue ? ` · reported ${kshs(a.revenue)}` : ''}`])} f={f} set={set} hint={acts.length ? 'Only activities with no revenue reported are listed. The ledger amount becomes their verified figure.' : 'Every activity on this MOU already reports revenue. Log a new activity, or send it back to Finance.'} />}
          {f.how === 'new' && <p className="mut" style={{ gridColumn: 'span 2', margin: 0 }}>You'll go to the activity form with the MOU and amount filled in. Saving it marks the revenue as verified.</p>}
          {f.how === 'return' && <Field label="Note to Finance" k="note" type="textarea" span={2} required f={f} set={set} />}
        </FormGrid>
        <Actions><Btn to="/revenue-queries">Cancel</Btn><Btn kind="p" onClick={save} disabled={!ok}>{f.how === 'new' ? 'Continue to activity form' : f.how === 'return' ? 'Return to Finance' : 'Link and verify'}</Btn></Actions>
      </Card>
    </>
  );
}
