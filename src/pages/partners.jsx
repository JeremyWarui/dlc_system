import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { go, fdate, kshs, num, can, amt } from '../lib.js';
import { Card, Header, Btn, Chip, Table, Two, Field, FormGrid, Actions, useForm, Empty, Dl, Filter, Search, Row, COUNTRIES, isoOfCountry } from '../ui.jsx';
import { statusChip, nextPartnerId } from './mou.jsx';
import { NoAccess } from './common.jsx';

const ISO = { Netherlands: 'NLD', China: 'CHN', Canada: 'CAN', Italy: 'ITA', Estonia: 'EST', France: 'FRA', Tanzania: 'TZA', Egypt: 'EGY', Ghana: 'GHA', Burundi: 'BDI', Morocco: 'MAR', Zimbabwe: 'ZWE', Angola: 'AGO', 'South Africa': 'ZAF', Mozambique: 'MOZ', Ethiopia: 'ETH', Rwanda: 'RWA', Djibouti: 'DJI', Malawi: 'MWI', Kenya: 'KEN', India: 'IND', Namibia: 'NAM', 'DR Congo': 'COD', Uganda: 'UGA', Botswana: 'BWA', Pakistan: 'PAK', Senegal: 'SEN', Russia: 'RUS', Germany: 'DEU', 'United Kingdom': 'GBR', 'United States': 'USA', Singapore: 'SGP', Nigeria: 'NGA', Zambia: 'ZMB', Japan: 'JPN', 'South Korea': 'KOR', Brazil: 'BRA', Turkey: 'TUR' };
export const isoOf = (c) => isoOfCountry(c) || ISO[c] || '';

function relation(D, id) {
  const ms = D.mous.filter((m) => m.partnerId === id);
  if (ms.some((m) => m.status === 'Active')) return ['Active', 'g'];
  if (ms.some((m) => m.status === 'Dormant')) return ['Dormant', 'a'];
  if (ms.some((m) => m.status === 'Pending')) return ['Prospective', 'w'];
  if (ms.length) return ['Former', 'n'];
  return ['No agreement', 'n'];
}
const missing = (p) => [!p.head && 'Head of institution', !p.email && 'Official email', !p.country && 'Country'].filter(Boolean);

export function Partners() {
  const { st, D, user } = useStore();
  const [q, setQ] = useState(''); const [scope, setScope] = useState('All'); const [rel, setRel] = useState('All'); const [type, setType] = useState('All');
  if (user.role === 'unit') return <NoAccess />;
  const list = st.partners.filter((p) => (!q || (p.name + p.short + p.country).toLowerCase().includes(q.toLowerCase())) && (scope === 'All' || p.scope === scope) && (type === 'All' || p.type === type) && (rel === 'All' || relation(D, p.id)[0] === rel));
  return (
    <>
      <Header title="Partners" sub={`${list.length} partners in ${new Set(list.map((p) => p.country).filter(Boolean)).size} countries`}>{can.editMou(user) && <Btn kind="p" to="/partners/new" icon="plus">Add partner</Btn>}</Header>
      <div className="toolbar"><Search value={q} onChange={setQ} ph="Partner or country" /><Filter label="Scope" value={scope} onChange={setScope} opts={['All', 'Local', 'African', 'Beyond Africa']} /><Filter label="Type" value={type} onChange={setType} opts={['All', ...st.lists['Institution Type']]} /><Filter label="Relationship" value={rel} onChange={setRel} opts={['All', 'Active', 'Dormant', 'Prospective', 'Former']} /></div>
      <Card>
        <Table minw={940} headers={['Partner', 'Country', 'Scope', 'Type', 'Relationship', '>MOUs', 'Profile']} rows={list.map((p) => { const [r, t] = relation(D, p.id); const mi = missing(p); return [
          <Two t={p.short || p.name} s={p.short ? p.name.slice(0, 60) : ''} to={`/partners/${p.id}`} />, p.country || '—', p.scope, <span className="mut">{p.type}</span>, <Chip tone={t}>{r}</Chip>, D.mous.filter((m) => m.partnerId === p.id).length,
          mi.length ? <Chip tone="a">{mi.length} missing</Chip> : <Chip tone="g">Complete</Chip>]; })} />
      </Card>
    </>
  );
}

export function PartnerProfile({ params }) {
  const { st, D, user } = useStore();
  const p = st.partners.find((x) => x.id === params.id);
  if (!p) return <Card><Empty title="Partner not found" /></Card>;
  if (user.role === 'unit') return <NoAccess />;
  const ms = D.mous.filter((m) => m.partnerId === p.id);
  const [r, t] = relation(D, p.id);
  const mi = missing(p);
  const value = ms.reduce((s, m) => s + m.value, 0);
  return (
    <>
      <Header title={p.name} crumb={['Partners', '/partners']} sub={`${p.id} · ${p.short || ''} · ${p.country || 'Country not recorded'} · ${p.scope}`}>
        <Chip tone={t}>{r}</Chip>
        {can.editMou(user) && <Btn to={`/partners/${p.id}/edit`}>Edit profile</Btn>}
        {can.createPartnership(user) && <Btn kind="p" to="/mou/new">New agreement</Btn>}
      </Header>
      <div className="split">
        <div className="stack">
          <Card title="Agreements"><Table minw={640} headers={['MOU', 'Status', 'Signed', 'Expiry', '>Value (Kshs)']} rows={ms.map((m) => [<a href={`#/mou/${m.id}`}>{m.id}</a>, statusChip(m.status), fdate(m.signed), fdate(m.expiry), amt(m.value)])} /></Card>
          <Card title="Contact"><Dl items={[['Head of institution', p.head], ['Designation', p.headTitle], ['Address', p.address], ['Official email', p.email], ['Telephone', p.phone], ['Website', p.web]]} /></Card>
        </div>
        <div className="stack">
          <Card title="At a glance"><Row><span>Institution type</span><b>{p.type || '—'}</b></Row><Row><span>Partner since</span><b>{fdate(ms.map((m) => m.signed).filter(Boolean).sort()[0])}</b></Row><Row><span>Value to KSG to date</span><b>{kshs(value)}</b></Row></Card>
          <Card title="Profile completeness">{mi.length ? <><span className="mut">DLC keeps partner profiles current. Missing:</span>{mi.map((x) => <Chip key={x} tone="a">{x}</Chip>)}</> : <Chip tone="g">Complete</Chip>}{p.remarks && <span className="mut">{p.remarks}</span>}</Card>
        </div>
      </div>
    </>
  );
}

export function PartnerForm({ params }) {
  const { st, update } = useStore();
  const p = params?.id ? st.partners.find((x) => x.id === params.id) : null;
  const [f, set] = useForm(p ? { ...p } : { name: '', short: '', country: '', scope: 'Local', type: '', head: '', headTitle: '', address: '', email: '', phone: '', web: '', remarks: '' });
  const save = () => {
    let id = p?.id;
    update((s) => { const rec = { ...f, iso: isoOf(f.country) || f.iso || '' }; if (p) Object.assign(s.partners.find((x) => x.id === p.id), rec); else { id = nextPartnerId(s); s.partners.push({ id, ...rec }); } }, `${p ? 'Updated' : 'Added'} partner ${f.name}`, p ? 'Partner profile saved' : 'Partner added');
    go(`/partners/${id}`);
  };
  return (
    <>
      <Header title={p ? `Edit ${p.short || p.name}` : 'Add partner'} crumb={p ? [p.name, `/partners/${p.id}`] : ['Partners', '/partners']} />
      <Card title="Institution" className="formcard">
        <FormGrid>
          <Field label="Partner name" k="name" required span={2} f={f} set={set} />
          <Field label="Short name or acronym" k="short" f={f} set={set} />
          <Field label="Institution type" k="type" type="select" opts={st.lists['Institution Type']} f={f} set={set} />
          <Field label="Country (HQ)" k="country" type="select" opts={COUNTRIES} f={f} set={set} />
          <Field label="Scope" k="scope" type="select" opts={st.lists['Geographic Scope']} f={f} set={set} />
        </FormGrid>
      </Card>
      <Card title="Contact" className="formcard">
        <FormGrid>
          <Field label="Head of institution" k="head" f={f} set={set} />
          <Field label="Designation" k="headTitle" f={f} set={set} />
          <Field label="Official email" k="email" type="email" f={f} set={set} />
          <Field label="Telephone" k="phone" f={f} set={set} />
          <Field label="Address" k="address" type="textarea" rows={2} span={2} f={f} set={set} />
          <Field label="Website" k="web" f={f} set={set} />
          <Field label="Remarks" k="remarks" f={f} set={set} />
        </FormGrid>
        <Actions><Btn to={p ? `/partners/${p.id}` : '/partners'}>Cancel</Btn><Btn kind="p" onClick={save} disabled={!f.name}>Save</Btn></Actions>
      </Card>
    </>
  );
}
