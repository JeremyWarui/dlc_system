import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, fmonth, thisMonth, dueUpdates, unitMous, ROLES, uid, todayISO, kshs, openQueries, lastQuery, queryAge, overdueDays, ledgerToConfirm } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Note, Empty, Icon, Row, Filter } from '../ui.jsx';

/* Every role lands on its dashboard after signing in. */
const HOME = { dlc: '/dashboard', unit: '/unit-dashboard', legal: '/dashboard', finance: '/dashboard', mgmt: '/dashboard', sdaa: '/dashboard', admin: '/dashboard' };

/* ------------------------------------------------------------ sign-in with a role picker */
export function SignIn() {
  const { st, setUserId, setToast } = useStore();
  const [email, setEmail] = useState('');
  const demo = st.users.filter((u) => ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9'].includes(u.id));
  const enter = (u) => { setUserId(u.id); go(HOME[u.role]); };
  const byEmail = (e) => {
    e.preventDefault();
    const u = st.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.active);
    if (u) enter(u); else setToast('No demo user with that email. Pick a role below.');
  };
  return (
    <div className="signin">
      <div className="signin-l">
        <div className="hstack lg"><span className="brand-m" style={{ background: '#fff', color: 'var(--g)' }}>KSG</span><b>Kenya School of Government</b></div>
        <div className="vstack lg">
          <h1>Partnerships and MOU monitoring</h1>
          <p>One place for the Directorate of Linkages and Collaborations, implementing units, Legal Services, Finance and management to track every agreement from first contact to renewal.</p>
        </div>
        <span className="text-sm" style={{ color: '#CFE6DA' }}>Demo prototype · test data from the DLC workbook</span>
      </div>
      <div className="signin-r">
        <div><h2 className="h-xl">Sign in</h2><span className="mut">In the live system staff sign in with their KSG account.</span></div>
        <form onSubmit={byEmail} className="hstack" style={{ alignItems: 'flex-end' }}>
          <div className="fld flex1"><label className="lbl" htmlFor="em">KSG email</label><input id="em" className="f" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@ksg.ac.ke" /></div>
          <Btn kind="p" type="submit">Continue</Btn>
        </form>
        <a href="#/forgot" className="text-sm">Forgot your password?</a>
        <div className="divider-text">or try the demo as</div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--s-2)' }}>
          {demo.map((u) => (
            <button key={u.id} className="persona" onClick={() => enter(u)}>
              <span className="avatar" aria-hidden="true">{u.id === 'u2' ? 'DIR' : { dlc: 'DLC', admin: 'ADM', unit: 'UNIT', legal: 'LEG', finance: 'FIN', mgmt: 'DG', sdaa: 'SDAA' }[u.role]}</span>
              <span className="two"><span className="two-t">{u.id === 'u2' ? 'Director, DLC' : u.role === 'unit' ? `Unit: ${u.unit}` : ROLES[u.role]}</span><span className="mut">{u.name}</span></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  return (
    <div className="signin">
      <div className="signin-l"><b>Kenya School of Government</b><h1>Reset your password</h1><span /></div>
      <div className="signin-r">
        {sent ? <><Note tone="g" label="Sent">If {email || 'that address'} has an account, a reset link is on its way. It expires in 30 minutes.</Note><Btn to="/" kind="p">Back to sign in</Btn></> : (
          <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="vstack lg">
            <span className="mut">Enter your KSG email and we will send a link to set a new password.</span>
            <div className="fld"><label className="lbl" htmlFor="fe">KSG email</label><input id="fe" className="f" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@ksg.ac.ke" /></div>
            <Actions><Btn to="/">Back</Btn><Btn kind="p" type="submit">Send reset link</Btn></Actions>
          </form>)}
      </div>
    </div>
  );
}

export const NotFound = () => <Card><Empty title="Page not found">The link may be out of date. <a href="#/home">Go home</a></Empty></Card>;
export const NoAccess = () => <Card><Empty title="Your role cannot open this page">Ask DLC if you need access, or switch role in the demo.</Empty></Card>;

/* ------------------------------------------------------------ notifications built from the data */
export function notificationsFor(user, st, D) {
  if (!user) return [];
  const out = [];
  const m = thisMonth();
  if (user.role === 'unit') {
    dueUpdates(st, D, user.unit, m).filter((x) => !x.update || x.update.status === 'Draft').forEach((x) => out.push({ kind: 'due', tone: 'a', text: `Monthly update for ${fmonth(m)} is due: ${x.mou.partner.short || x.mou.partner.name}`, to: `/updates/new?mou=${x.mou.id}`, date: todayISO() }));
    st.comments.filter((c) => c.sharedWithUnit && D.mous.find((x) => x.id === c.mouId)?.units.includes(user.unit)).forEach((c) => out.push({ kind: 'comment', tone: 'b', text: `DLC shared a comment on ${c.mouId}`, to: `/mou/${c.mouId}/comments`, date: c.date }));
    st.reopen.filter((r) => r.unit === user.unit && r.status !== 'Pending').forEach((r) => out.push({ kind: 'reopen', tone: r.status === 'Approved' ? 'g' : 'r', text: `Your reopen request ${r.id} was ${r.status.toLowerCase()}`, to: '/my-activities', date: r.date }));
  }
  if (user.role === 'dlc' || user.role === 'admin') {
    openQueries(st).forEach((a) => out.push({ kind: 'query', tone: queryAge(a) > overdueDays(st) ? 'r' : 'a', text: `Finance queried ${kshs(a.revenue)} on ${a.mouId} (${a.unit}): ${lastQuery(a)?.reason || ''}`, to: `/activities/${a.id}/answer`, date: lastQuery(a)?.date }));
    ledgerToConfirm(st).forEach((e) => out.push({ kind: 'ledger', tone: 'b', text: `Finance recorded ${kshs(e.amount)} on ${e.mouId} from the ledger. Confirm which activity it is for.`, to: `/ledger/${e.id}`, date: e.date }));
    st.reopen.filter((r) => r.status === 'Pending').forEach((r) => out.push({ kind: 'reopen', tone: 'a', text: `${r.unit} asks to reopen ${r.quarter}`, to: `/reopen/${r.id}`, date: r.date }));
    st.interests.filter((i) => i.status === 'New').forEach((i) => out.push({ kind: 'interest', tone: 'b', text: `${i.unit} suggested a partner: ${i.partner}`, to: `/interest/${i.id}`, date: i.date }));
    st.comments.filter((c) => c.replies.length === 0).forEach((c) => out.push({ kind: 'comment', tone: 'b', text: `${c.author} commented on ${c.mouId}`, to: `/mou/${c.mouId}/comments`, date: c.date }));
    st.updates.filter((u) => u.status === 'Submitted' && !u.reviewed && u.month === m).forEach((u) => out.push({ kind: 'update', tone: 'g', text: `${u.unit} submitted the ${fmonth(u.month)} update for ${u.mouId}`, to: `/updates/${u.id}`, date: u.date }));
    D.mous.filter((x) => x.renewal && x.renewal.days < 0 && !x.renewalDecision).forEach((x) => out.push({ kind: 'renewal', tone: 'r', text: `${x.id} has expired without a renewal decision`, to: `/mou/${x.id}/do/renewal`, date: x.expiry }));
  }
  if (user.role === 'legal') D.mous.filter((x) => x.stage === 'S4' && x.status === 'Pending').forEach((x) => out.push({ kind: 'legal', tone: 'a', text: `${x.id} (${x.partner.short || x.partner.name}) is waiting for legal review`, to: `/legal/${x.id}`, date: x.stageSince }));
  if (user.role === 'finance') {
    st.activities.filter((a) => a.revenueStatus === 'Answered').forEach((a) => out.push({ kind: 'finance', tone: 'b', text: `${a.unit} answered your query on ${a.mouId}: ${a.title.slice(0, 50)}`, to: `/finance/${a.id}`, date: todayISO() }));
    st.activities.filter((a) => a.revenueStatus === 'To verify').forEach((a) => out.push({ kind: 'finance', tone: 'a', text: `Revenue to verify: ${a.title.slice(0, 60)}`, to: `/finance/${a.id}`, date: a.date }));
    (st.ledger || []).filter((e) => e.status === 'Returned').forEach((e) => out.push({ kind: 'finance', tone: 'r', text: `DLC returned ledger revenue ${kshs(e.amount)} on ${e.mouId}: ${e.dlcNote || ''}`, to: '/finance', date: e.date }));
  }
  if (user.role === 'unit') openQueries(st, user.unit).forEach((a) => out.push({ kind: 'query', tone: queryAge(a) > overdueDays(st) ? 'r' : 'a', text: `Finance queried ${kshs(a.revenue)} on ${a.title.slice(0, 50)}`, to: `/activities/${a.id}/answer`, date: lastQuery(a)?.date }));
  if (user.role === 'mgmt' || user.role === 'sdaa') st.comments.filter((c) => c.author === user.name && c.replies.length).forEach((c) => out.push({ kind: 'reply', tone: 'g', text: `DLC replied to your comment on ${c.mouId}`, to: `/mou/${c.mouId}/comments`, date: c.replies[c.replies.length - 1].date }));
  return out;
}

export function Notifications() {
  const { user, st, D } = useStore();
  const n = notificationsFor(user, st, D);
  return (
    <>
      <Header title="Notifications" sub="Built from what is waiting on you. Email alerts follow the same rules." />
      <Card>
        {n.length === 0 ? <Empty title="You are all caught up" /> : n.map((x, i) => (
          <Row key={i}><span className="hstack lg"><Chip tone={x.tone}>{x.kind}</Chip><a href={'#' + x.to} className="link-plain">{x.text}</a></span><span className="mut">{fdate(x.date)}</span></Row>))}
      </Card>
    </>
  );
}

export function Profile() {
  const { user, update } = useStore();
  const [f, set] = useForm({ name: user.name, title: user.title, phone: user.phone || '', alerts: user.alerts ?? true, digest: user.digest || 'Weekly' });
  return (
    <>
      <Header title="My profile" sub={`${ROLES[user.role]}${user.unit ? ' · ' + user.unit : ''}`} />
      <Card title="Details" className="formcard">
        <FormGrid>
          <Field label="Name" k="name" f={f} set={set} />
          <Field label="Designation" k="title" f={f} set={set} />
          <Field label="Email" k="email" f={{ email: user.email }} set={() => {}} disabled hint="Comes from your KSG account" />
          <Field label="Telephone" k="phone" f={f} set={set} />
          <Field label="Email alerts" k="alerts" type="checkbox" f={f} set={set} span={2} />
          <Field label="Summary email" k="digest" type="radio" opts={['Daily', 'Weekly', 'None']} f={f} set={set} span={2} />
        </FormGrid>
        <Actions note="Role and unit are set by the DLC administrator."><Btn kind="p" onClick={() => update((s) => Object.assign(s.users.find((u) => u.id === user.id), f), 'Updated own profile', 'Profile saved')}>Save</Btn></Actions>
      </Card>
    </>
  );
}

/* One search used by the top bar (as you type) and the full results page. */
export function searchAll(st, D, user, q) {
  const t = (q || '').trim().toLowerCase();
  const visible = user.role === 'unit' ? unitMous(D, user.unit) : D.mous;
  const ids = new Set(visible.map((m) => m.id));
  const hit = (...xs) => t && xs.some((x) => (x || '').toLowerCase().includes(t));
  return {
    t,
    mous: visible.filter((m) => hit(m.id, m.partner.name, m.partner.short, m.theme, m.leadUnit)),
    partners: user.role === 'unit' ? [] : st.partners.filter((p) => hit(p.name, p.short, p.country)),
    acts: st.activities.filter((a) => ids.has(a.mouId) && hit(a.title, a.id)),
  };
}
export function SearchResults({ query }) {
  const { st, D, user } = useStore();
  const [q, setQ] = useState(query.q || '');
  const { t, mous, partners, acts } = searchAll(st, D, user, q);
  return (
    <>
      <Header title="Search" sub={t ? `${mous.length + partners.length + acts.length} results for “${q}”` : 'Type a partner, MOU number or activity'} />
      <form onSubmit={(e) => { e.preventDefault(); go('/search?q=' + encodeURIComponent(q)); }} className="toolbar"><input className="f w-search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /><Btn kind="p" type="submit">Search</Btn></form>
      <Card title={`MOUs (${mous.length})`}><Table headers={['MOU', 'Partner', 'Status']} minw={500} rows={mous.slice(0, 20).map((m) => [<a href={`#/mou/${m.id}`}>{m.id}</a>, m.partner.name, <Chip tone={{ Active: 'g', Pending: 'w', Dormant: 'a', Expired: 'r' }[m.status] || 'n'}>{m.status}</Chip>])} /></Card>
      {user.role !== 'unit' && <Card title={`Partners (${partners.length})`}><Table headers={['Partner', 'Country', 'Scope']} minw={500} rows={partners.slice(0, 20).map((p) => [<a href={`#/partners/${p.id}`}>{p.name}</a>, p.country || '—', p.scope])} /></Card>}
      <Card title={`Activities (${acts.length})`}><Table headers={['Activity', 'MOU', 'Status']} minw={500} rows={acts.slice(0, 20).map((a) => [<a href={`#/activities/${a.id}`}>{a.title}</a>, a.mouId, a.status])} /></Card>
    </>
  );
}

/* ------------------------------------------------------------ comment threads (DG, management, SDAA ↔ DLC ↔ units) */
export function Thread({ c, compact }) {
  const { user, update, D } = useStore();
  const [reply, setReply] = useState('');
  const [writing, setWriting] = useState(false);
  const m = D.mous.find((x) => x.id === c.mouId);
  const canReply = user.role === 'dlc' || ((user.role === 'mgmt' || user.role === 'sdaa') && c.author === user.name) || (user.role === 'unit' && c.sharedWithUnit);
  const send = () => {
    if (!reply.trim()) return;
    update((s) => s.comments.find((x) => x.id === c.id).replies.push({ author: user.name, role: user.role, date: todayISO(), text: reply.trim() }), `Replied to a comment on ${c.mouId}`, 'Reply posted');
    setReply('');
    setWriting(false);
  };
  return (
    <div className="thread">
      <div className="msg">
        <div className="msg-h"><b>{c.author} <span className="mut">· {ROLES[c.role]}</span></b><span className="mut">{fdate(c.date)}{!compact && <> · <a href={`#/mou/${c.mouId}/comments`}>{c.mouId}</a> {m?.partner.short}</>}</span></div>
        <span className="pre">{c.text}</span>
        <span className="chips">{c.sharedWithUnit ? <Chip tone="b">Shared with {m?.leadUnit}</Chip> : <Chip tone="n">Management and DLC only</Chip>}{c.replies.length === 0 && <Chip tone="a">Awaiting DLC reply</Chip>}</span>
      </div>
      {c.replies.map((r, i) => <div key={i} className="msg reply"><div className="msg-h"><b>{r.author} <span className="mut">· {ROLES[r.role]}</span></b><span className="mut">{fdate(r.date)}</span></div><span className="pre">{r.text}</span></div>)}
      {canReply && !writing && <div className="thread-acts">
        <Btn small onClick={() => setWriting(true)} icon="chat">Reply</Btn>
        {user.role === 'dlc' && !c.sharedWithUnit && <Btn small onClick={() => update((s) => { s.comments.find((x) => x.id === c.id).sharedWithUnit = true; }, `Shared comment thread ${c.id} with ${m?.leadUnit}`, `Thread shared with ${m?.leadUnit}`)}>Share with unit</Btn>}
      </div>}
      {canReply && writing && <div className="msg reply" style={{ gap: 'var(--s-2)' }}>
        <label className="lbl" htmlFor={'r' + c.id}>Reply</label>
        <textarea id={'r' + c.id} className="f" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} autoFocus />
        <div className="hstack" style={{ justifyContent: 'flex-end' }}>
          <Btn small onClick={() => { setWriting(false); setReply(''); }}>Cancel</Btn>
          <Btn small kind="p" onClick={send} disabled={!reply.trim()} title={reply.trim() ? undefined : 'Write a reply first'}>Post reply</Btn>
        </div>
      </div>}
    </div>
  );
}

export function CommentsInbox() {
  const { st, user, D } = useStore();
  const [show, setShow] = useState('All');
  let list = st.comments;
  if (user.role === 'mgmt' || user.role === 'sdaa') list = list.filter((c) => c.role === user.role || c.author === user.name);
  if (user.role === 'unit') list = list.filter((c) => c.sharedWithUnit && D.mous.find((m) => m.id === c.mouId)?.units.includes(user.unit));
  if (show === 'Awaiting reply') list = list.filter((c) => c.replies.length === 0);
  if (show === 'Answered') list = list.filter((c) => c.replies.length > 0);
  const title = user.role === 'dlc' ? 'Comments' : user.role === 'unit' ? 'Comments from DLC' : 'My comments';
  const sub = user.role === 'dlc' ? 'From the DG, management and SDAA. Reply, and share a thread with the implementing unit when they need to act.' : user.role === 'unit' ? 'Threads DLC has shared with your unit.' : 'Questions you have asked DLC about MOUs, and their replies.';
  return (
    <>
      <Header title={title} sub={sub}>{(user.role === 'mgmt' || user.role === 'sdaa' || user.role === 'dlc') && <Btn kind="p" to="/comments/new" icon="chat">Ask DLC about an MOU</Btn>}</Header>
      <div className="toolbar"><Filter label="Show" value={show} onChange={setShow} opts={['All', 'Awaiting reply', 'Answered']} /></div>
      {list.length === 0 ? <Card><Empty title="No comments here yet" /></Card> : [...list].sort((a, b) => b.date.localeCompare(a.date)).map((c) => <Card key={c.id}><Thread c={c} /></Card>)}
    </>
  );
}

export function NewComment({ query }) {
  const { D, user, update } = useStore();
  const [f, set] = useForm({ mouId: query.mou || '', text: '' });
  const save = () => {
    if (!f.mouId || !f.text.trim()) return;
    const id = uid('C');
    update((s) => s.comments.unshift({ id, mouId: f.mouId, author: user.name, role: user.role, date: todayISO(), text: f.text.trim(), sharedWithUnit: false, replies: [] }), `Commented on ${f.mouId}`, 'Comment sent to DLC');
    go(`/mou/${f.mouId}/comments`);
  };
  return (
    <>
      <Header title="Ask DLC about an MOU" crumb={['Comments', '/comments']} sub="DLC replies here and can share the thread with the implementing unit." />
      <Card className="formcard">
        <FormGrid n={1}>
          <Field label="MOU" k="mouId" type="select" required f={f} set={set} opts={D.mous.map((m) => [m.id, `${m.id} · ${m.partner.name}`])} />
          <Field label="Your comment or question" k="text" type="textarea" rows={5} required f={f} set={set} />
        </FormGrid>
        <Actions note="Visible to DLC. You will be notified when they reply."><Btn to="/comments">Cancel</Btn><Btn kind="p" onClick={save} disabled={!f.mouId || !f.text.trim()}>Send to DLC</Btn></Actions>
      </Card>
    </>
  );
}
