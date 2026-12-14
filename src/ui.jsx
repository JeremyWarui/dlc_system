// Shared building blocks: the same components the canvas designs use.
import React, { useState, useEffect, useRef } from 'react';
import geo from './data/world-geo.json';
import { fdate } from './lib.js';

export const G = '#0F6B47';
const TONES = { g: [G, '#EAF4EF'], a: ['#8A5A00', '#FCF3E2'], r: ['#B42318', '#FDECEA'], b: ['#1D4F91', '#EAF1FB'], n: ['#475467', '#EEF0F3'], o: ['#556100', '#F1F4D9'], w: ['#7A4A1F', '#F5ECE3'] };

const ICONS = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  doc: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  file: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></>,
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  bell: <><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  steps: <path d="M4 18h4v-4h4v-4h4V6h4" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.4.6 4 2.7 4 6" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  print: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  logout: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></>,
  scale: <path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0zM8 21h8" />,
  reset: <path d="M4 4v6h6M20 12A8 8 0 0 0 5.3 7.3L4 10M4 12a8 8 0 0 0 14.7 4.7" />,
};
export function Icon({ k, s = 18, color = 'currentColor' }) {
  return <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[k]}</svg>;
}

export function Chip({ children, tone = 'g' }) {
  const [fg, bg] = TONES[tone] || TONES.n;
  return <span className="chip" style={{ color: fg, background: bg }}>{children}</span>;
}

export function Btn({ children, to, onClick, kind, small, type, disabled, icon, title }) {
  const cls = 'btn' + (kind === 'p' ? ' p' : '') + (kind === 'danger' ? ' danger' : '') + (kind === 'ghost' ? ' ghost' : '') + (small ? ' s' : '');
  const inner = <>{icon && <Icon k={icon} s={16} />}{children}</>;
  if (to) return <a className={cls} href={'#' + to} title={title}>{inner}</a>;
  return <button className={cls} type={type || 'button'} onClick={onClick} disabled={disabled} title={title}>{inner}</button>;
}
export const A = ({ to, children, style, className }) => <a href={'#' + to} style={style} className={className}>{children}</a>;

export function Card({ title, right, children, style, className = '' }) {
  return (
    <section className={'card ' + className} style={style}>
      {(title || right) && <div className="card-h"><h2 className="h2">{title}</h2>{right}</div>}
      {children}
    </section>
  );
}

export function Header({ title, sub, crumb, children }) {
  return (
    <div className="page-h">
      <div className="page-h-l">
        {crumb && <a href={'#' + crumb[1]} className="crumb">← {crumb[0]}</a>}
        <h1>{title}</h1>
        {sub && <span className="mut sub">{sub}</span>}
      </div>
      {children && <div className="page-h-r">{children}</div>}
    </div>
  );
}

export function Kpi({ label, value, note, to, color }) {
  const inner = <><span className="mut">{label}</span><span className="kv" style={color ? { color } : null}>{value}</span>{note && <span className="mut">{note}</span>}</>;
  return to ? <a className="kpi" href={'#' + to}>{inner}</a> : <div className="kpi">{inner}</div>;
}
export function tint(hex, a) {
  const h = hex.replace('#', ''); const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return '#' + c.map((x) => Math.round(x * a + 255 * (1 - a)).toString(16).padStart(2, '0')).join('');
}
/* Summary figures. items: [value, label, tone, link, note]. Tiles stay white; tone 'warn' or 'bad' tints one only when it needs attention. */
export function KpiBand({ items }) {
  return (
    <div className={'kpiband' + (items.length > 6 ? ' dense' : '')} style={{ '--n': items.length, '--n2': Math.ceil(items.length / 2) }}>
      {items.map(([v, l, tone, to, note], i) => {
        const cls = 'kb' + (tone === 'warn' || tone === 'bad' ? ' ' + tone : '');
        const inner = <><span className="kb-l">{l}</span><span className="kb-v">{v}</span>{note && <span className="kb-n">{note}</span>}</>;
        return to ? <a key={i} href={'#' + to} className={cls}>{inner}</a> : <div key={i} className={cls}>{inner}</div>;
      })}
    </div>
  );
}

export function Grid({ n = 2, children, gap = 16, min }) {
  return <div className="grid" style={{ gridTemplateColumns: min ? `repeat(auto-fit, minmax(${min}px, 1fr))` : `repeat(${n}, minmax(0, 1fr))`, gap }}>{children}</div>;
}

/* Table: headers like ['Name', '>Amount'] where '>' right-aligns and '' marks an actions column.
   Columns of short values (ids, dates, chips) never wrap; columns of plain numbers right-align. */
const textOf = (c) => {
  if (c == null || typeof c === 'boolean') return '';
  if (typeof c === 'string' || typeof c === 'number') return String(c);
  if (Array.isArray(c)) return c.map(textOf).join('');
  if (React.isValidElement(c)) return c.props && c.props.t !== undefined ? null : textOf(c.props.children);
  return null;
};
const isShort = (c) => { const t = textOf(c); return t !== null && t.length <= 22; };
const isNum = (c) => { const t = textOf(c); return t !== null && /^[\s\d,.\-—–%KMBkshs]*$/.test(t) && /\d|^\s*[—–-]\s*$/.test(t); };
/* A click anywhere on a row opens the row's first link, unless the click was on a control. */
function rowClick(e) {
  if (e.target.closest('a, button, input, select, textarea, label')) return;
  if (window.getSelection && String(window.getSelection())) return;
  const a = e.currentTarget.querySelector('a[href^="#"]');
  if (a) window.location.hash = a.getAttribute('href').slice(1);
}
export function Table({ headers, rows, minw = 720, empty = 'Nothing to show yet.', flush = true, compact, pageSize = 25, pageFrom = 30, foot }) {
  const meta = headers.map((h, j) => {
    const act = h === '';
    const cells = rows.map((r) => r[j]).filter((c) => textOf(c) !== '');
    const right = act || h.startsWith('>') || (cells.length > 0 && cells.some((c) => /\d/.test(textOf(c) || '')) && cells.every(isNum));
    const nw = act || (cells.length > 0 && cells.every(isShort));
    return { act, right, cls: [act && 'act', right && 'r', nw && 'nw'].filter(Boolean).join(' ') || undefined };
  });
  const paged = rows.length > pageFrom;
  const [size, setSize] = useState(pageSize);
  const [page, setPage] = useState(0);
  const pages = paged && size ? Math.ceil(rows.length / size) : 1;
  useEffect(() => { if (page > pages - 1) setPage(0); }, [rows.length, pages, page]);
  const p = Math.min(page, pages - 1);
  const view = paged && size ? rows.slice(p * size, p * size + size) : rows;
  const wrap = useRef(null);
  const turn = (n) => { setPage(n); const el = wrap.current; if (el && el.getBoundingClientRect().top < 70) el.scrollIntoView({ block: 'start' }); };
  return (
    <div ref={wrap} className={'tbl-wrap' + (flush ? ' flush' : '') + (compact ? ' compact' : '') + (paged ? ' paged' : '')}>
      <div className="tbl-scroll">
        <table style={{ minWidth: minw }}>
          <thead><tr>{headers.map((h, i) => <th key={i} className={meta[i].cls}>{h.replace(/^>/, '') || <span className="sr">Actions</span>}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={headers.length} className="empty-row">{empty}</td></tr>}
            {view.map((r, i) => <tr key={p * size + i} onClick={rowClick}>{r.map((c, j) => <td key={j} className={meta[j]?.cls} data-label={headers[j] ? headers[j].replace(/^>/, '') : undefined}>{meta[j]?.act ? <div className="act-in">{c}</div> : c}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      {paged && (
        <div className="pager">
          <span className="mut">{size ? `${p * size + 1}–${Math.min(rows.length, p * size + size)} of ${rows.length}` : `All ${rows.length}`}</span>
          <div className="pager-r">
            <label className="pager-size"><span className="mut">Rows</span>
              <select className="f" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }}>
                {[25, 50, 100].filter((n) => n < rows.length).map((n) => <option key={n} value={n}>{n}</option>)}<option value={0}>All</option>
              </select>
            </label>
            {size > 0 && <>
              <Btn small onClick={() => turn(p - 1)} disabled={p === 0}>‹ Previous</Btn>
              <span className="mut num">Page {p + 1} of {pages}</span>
              <Btn small onClick={() => turn(p + 1)} disabled={p >= pages - 1}>Next ›</Btn>
            </>}
          </div>
        </div>
      )}
      {foot && <div className="pager">{foot}</div>}
    </div>
  );
}
export const Two = ({ t, s, to }) => (
  <div className="two">{to ? <a href={'#' + to} className="two-t">{t}</a> : <span className="two-t">{t}</span>}{s && <span className="mut">{s}</span>}</div>
);

/* ------------------------------------------------------------ forms */
export function useForm(init) {
  const [f, setF] = useState(init);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return [f, set, setF];
}
let fid = 0;
/* Searchable dropdown for long lists (MOUs, countries, units): type to narrow, arrows and Enter to pick. */
export function Combo({ id, value, onChange, opts, required, disabled, ph = 'Type to search…' }) {
  const items = (opts || []).map((o) => (typeof o === 'string' ? [o, o] : o));
  const labelOf = (v) => (items.find(([x]) => x === v) || [])[1] || '';
  const [text, setText] = useState(labelOf(value));
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const list = useRef(null);
  useEffect(() => { if (!open) setText(labelOf(value)); }, [value, open]);
  const q = text.trim().toLowerCase();
  const shown = open && q && q !== labelOf(value).toLowerCase() ? items.filter(([, l]) => l.toLowerCase().includes(q)) : items;
  const pick = (v) => { onChange(v); setText(labelOf(v)); setOpen(false); };
  useEffect(() => { const el = list.current?.querySelector('[aria-selected="true"]'); if (el) el.scrollIntoView({ block: 'nearest' }); }, [hi, open]);
  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (shown[hi]) pick(shown[hi][0]); }
    else if (e.key === 'Escape') { setOpen(false); }
  };
  return (
    <div className="combo">
      <input id={id} className="f" role="combobox" aria-expanded={open} aria-controls={id + '-l'} aria-autocomplete="list" autoComplete="off"
        aria-activedescendant={open && shown[hi] ? `${id}-o${hi}` : undefined} value={text} placeholder={ph} required={required} disabled={disabled}
        onChange={(e) => { setText(e.target.value); setOpen(true); setHi(0); if (!e.target.value) onChange(''); }}
        onFocus={(e) => { e.target.select(); setOpen(true); setHi(Math.max(0, items.findIndex(([x]) => x === value))); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={key} />
      {open && !disabled && (
        <ul className="combo-l" role="listbox" id={id + '-l'} ref={list}>
          {shown.length === 0 && <li className="combo-none">No match for “{text}”</li>}
          {shown.map(([v, l], i) => <li key={v} id={`${id}-o${i}`} role="option" aria-selected={i === hi} className={v === value ? 'cur' : undefined} onMouseDown={(e) => { e.preventDefault(); pick(v); }} onMouseEnter={() => setHi(i)}>{l}</li>)}
        </ul>
      )}
    </div>
  );
}

/* Date box that reads 14 Dec 2026 whatever the browser's language; the native calendar still does the picking. */
export function DateInput({ id, value, onChange, required, disabled }) {
  return (
    <div className={'datein f' + (disabled ? ' off' : '')}>
      <span className={value ? '' : 'ph'}>{value ? fdate(value) : 'Pick a date'}</span>
      <Icon k="calendar" s={16} color="#5D6B7A" />
      <input id={id} type="date" value={value || ''} onChange={(e) => onChange(e.target.value)} required={required} disabled={disabled}
        onClick={(e) => { try { e.currentTarget.showPicker(); } catch (_) { /* older browsers open it themselves */ } }} />
    </div>
  );
}

export function Field({ label, k, f, set, type = 'text', opts, rows = 3, span = 1, hint, ph, required, disabled, children }) {
  const [id] = useState(() => 'f' + ++fid);
  const v = f ? f[k] ?? '' : '';
  const on = (e) => set(k, type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value);
  let c;
  if (children) c = children;
  else if (type === 'select' && (opts || []).length > 15) c = <Combo id={id} value={v} onChange={(x) => set(k, x)} opts={opts} required={required} disabled={disabled} />;
  else if (type === 'date') c = <DateInput id={id} value={v} onChange={(x) => set(k, x)} required={required} disabled={disabled} />;
  else if (type === 'select') c = <select id={id} className="f" value={v} onChange={on} required={required} disabled={disabled}><option value="">Select…</option>{(opts || []).map((o) => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select>;
  else if (type === 'textarea') c = <textarea id={id} className="f" rows={rows} value={v} onChange={on} placeholder={ph} required={required} disabled={disabled} />;
  else if (type === 'radio') {
    return (
      <fieldset className="fld" style={{ gridColumn: `span ${span}` }}>
        <legend className="lbl">{label}{required && <span className="req"> *</span>}</legend>
        <div className="radios">{opts.map((o) => { const [val, lab] = typeof o === 'string' ? [o, o] : o; return (
          <label key={val} className={'radio' + (v === val ? ' on' : '')}><input type="radio" name={id} checked={v === val} onChange={() => set(k, val)} disabled={disabled} />{lab}</label>); })}</div>
        {hint && <span className="mut">{hint}</span>}
      </fieldset>
    );
  } else if (type === 'checkbox') {
    return <label className="check" style={{ gridColumn: `span ${span}` }}><input type="checkbox" checked={!!v} onChange={(e) => set(k, e.target.checked)} disabled={disabled} />{label}</label>;
  } else c = <input id={id} className="f" type={type} value={v} onChange={on} placeholder={ph} required={required} disabled={disabled} />;
  return (
    <div className="fld" style={{ gridColumn: `span ${span}` }}>
      <label className="lbl" htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>
      {c}
      {hint && <span className="mut">{hint}</span>}
    </div>
  );
}
export function FormGrid({ n = 2, children }) { return <div className="fgrid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{children}</div>; }
/* Form footer. When the main button is greyed out, say why instead of leaving people guessing. */
export function Actions({ note, children, why = 'Fill in the fields marked * to continue.' }) {
  const blocked = React.Children.toArray(children).some((c) => c && c.props && c.props.kind === 'p' && c.props.disabled);
  return <div className="actions"><span className={blocked ? 'why' : 'mut'}>{blocked ? why : note}</span><div className="actions-b">{children}</div></div>;
}

export function FileDrop({ files, setFiles, label = 'Drop files or browse', multiple = true }) {
  const [id] = useState(() => 'up' + ++fid);
  const add = (list) => setFiles([...(files || []), ...Array.from(list).map((x) => ({ name: x.name, size: (x.size / 1024 / 1024).toFixed(1) + ' MB' }))]);
  return (
    <div className="fld">
      <label htmlFor={id} className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
        <Icon k="upload" s={20} color="#5D6B7A" />{label}<span className="mut text-xs">The demo keeps the file name only</span>
      </label>
      <input id={id} type="file" multiple={multiple} className="sr" onChange={(e) => add(e.target.files)} />
      {(files || []).length > 0 && <div className="files">{files.map((x, i) => <span key={i} className="filechip"><Icon k="file" s={14} />{x.name}<button type="button" aria-label={'Remove ' + x.name} onClick={() => setFiles(files.filter((_, j) => j !== i))}>×</button></span>)}</div>}
    </div>
  );
}

export function Note({ children, tone = 'b', label = 'Note' }) {
  const [fg, bg] = TONES[tone];
  return <div role="note" className="note" style={{ background: bg }}><b style={{ color: fg }}>{label} · </b>{children}</div>;
}
export function Empty({ title, children }) { return <div className="emptyb"><b>{title}</b>{children && <span className="mut">{children}</span>}</div>; }
export function Dl({ items, n = 2 }) {
  return <dl className="dl" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{items.filter(Boolean).map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v || '—'}</dd></div>)}</dl>;
}
export function Tabs({ items, active }) {
  return <nav className="tabs" aria-label="Sections">{items.map(([key, label, to]) => <a key={key} href={'#' + to} className={'tab' + (key === active ? ' on' : '')} aria-current={key === active ? 'page' : undefined}>{label}</a>)}</nav>;
}
export function Filter({ label, value, onChange, opts }) {
  return <label className="filter">{label}<select className="f" value={value} onChange={(e) => onChange(e.target.value)}>{opts.map((o) => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></label>;
}
export function Search({ value, onChange, ph = 'Search' }) {
  return <label className="searchbox"><Icon k="search" s={16} color="#5D6B7A" /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={ph} aria-label={ph} /></label>;
}
export function Row({ children, top }) { return <div className="row" style={top ? { alignItems: 'flex-start' } : null}>{children}</div>; }

/* ------------------------------------------------------------ charts */
export function Bar({ pct, color = G, h = 8 }) {
  return <div className="bar" style={{ height: h }} aria-hidden="true"><div style={{ width: Math.max(0, Math.min(100, pct)) + '%', height: h, background: color }} /></div>;
}
export function HBars({ items, color = G, total, fmt = (v) => v.toLocaleString('en-GB') }) {
  const mx = total || Math.max(1, ...items.map((x) => x[1]));
  return <div className="hbars">{items.map(([l, v, c, to]) => (
    <div key={l} className="hb"><div className="hb-t">{to ? <a href={'#' + to}>{l}</a> : <span>{l}</span>}<b className="num">{fmt(v)}</b></div><Bar pct={(v / mx) * 100} color={c || color} /></div>))}</div>;
}
export function Donut({ parts, center, sub, size = 150 }) {
  const total = parts.reduce((t, p) => t + p[1], 0) || 1;
  let acc = 0; const r = 52, C = 2 * Math.PI * r;
  return (
    <div className="donut">
      <svg width={size} height={size} viewBox="0 0 136 136" role="img" aria-label={`${center} ${sub}: ` + parts.map((p) => `${p[0]} ${p[1]}`).join(', ')}>
        <circle cx="68" cy="68" r={r} fill="none" stroke="#EEF0F3" strokeWidth="20" />
        {parts.filter((p) => p[1] > 0).map(([l, v, c]) => { const len = (v / total) * C; const el = <circle key={l} cx="68" cy="68" r={r} fill="none" stroke={c} strokeWidth="20" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 68 68)" />; acc += len; return el; })}
        <text x="68" y="66" textAnchor="middle" fontSize="24" fontWeight="700" fill="#101828">{center}</text>
        <text x="68" y="86" textAnchor="middle" fontSize="12" fill="#5D6B7A">{sub}</text>
      </svg>
      <div className="legend">{parts.map(([l, v, c, to]) => <div key={l} className="lg"><span><i style={{ background: c }} />{to ? <a href={'#' + to}>{l}</a> : l}</span><b className="num">{v}</b></div>)}</div>
    </div>
  );
}
export function Columns({ items, color = G, height = 160 }) {
  const mx = Math.max(1, ...items.map((x) => x[1]));
  return (
    <div className="cols" style={{ minHeight: height + 48 }}>
      {items.map(([l, v]) => (
        <div key={l} className="col">
          <div className="col-area"><b className="num">{v}</b><div className="col-bar" style={{ height: `calc(${Math.max(2, (v / mx) * 100)}% - 22px)`, minHeight: 3, background: color }} /></div>
          <span className="col-l">{l}</span>
        </div>))}
    </div>
  );
}
export function StageBar({ stages, current, skip = [], done }) {
  const ci = stages.findIndex((s) => s.code === current);
  return <div className="stagebar" aria-hidden="true">{stages.map((s, i) => <span key={s.code} style={{ background: skip.includes(s.code) ? '#F4F6F8' : (done || i < ci) ? G : i === ci ? '#D99A20' : '#E4E7EC' }} />)}</div>;
}

/* World map: real country outlines, partner countries shaded by how many partners they hold.
   links draws a faint line from Nairobi to each partner country. list shows every partner country beside the map. */
/* Every country by its plain English name, for country pickers; isoOfCountry turns a name back into its ISO code. */
export const COUNTRIES = Object.values(geo.names).sort((a, b) => a.localeCompare(b));
const NAME_TO_ISO = Object.fromEntries(Object.entries(geo.names).map(([iso, n]) => [n, iso]));
export const isoOfCountry = (name) => NAME_TO_ISO[name] || '';
const MAP_SHADES = ['#E9ECEF', '#8CC7A6', '#2F8A5E', '#0A4E34'];
export function WorldMap({ counts, names, region = {}, links = false, list = true, onPick }) {
  const max = Math.max(1, ...Object.values(counts));
  const shade = (n) => (!n ? MAP_SHADES[0] : n === 1 ? MAP_SHADES[1] : n < max ? MAP_SHADES[2] : MAP_SHADES[3]);
  const [tip, setTip] = useState(null);
  const box = useRef(null);
  const label = (iso) => `${names[iso] || iso} · ${counts[iso]} partner${counts[iso] === 1 ? '' : 's'}`;
  const move = (e, iso) => { const r = box.current.getBoundingClientRect(); setTip({ iso, x: e.clientX - r.left, y: e.clientY - r.top }); };
  const partnerC = geo.c.filter((c) => c.iso && counts[c.iso]);
  const ke = geo.c.find((c) => c.iso === 'KEN');
  const [nx, ny] = geo.nbo;
  const arc = ([x, y]) => { const mx = (nx + x) / 2, my = (ny + y) / 2, dx = x - nx, dy = y - ny, k = 0.18; return `M${nx},${ny} Q${mx - dy * k},${my + dx * k} ${x},${y}`; };
  const groups = [['Kenya', (i) => i === 'KEN'], ['Rest of Africa', (i) => i !== 'KEN' && region[i] === 'Africa'], ['Beyond Africa', (i) => i !== 'KEN' && region[i] !== 'Africa']]
    .map(([t, fn]) => [t, Object.entries(counts).filter(([i]) => fn(i)).sort((a, b) => b[1] - a[1] || (names[a[0]] || '').localeCompare(names[b[0]] || ''))])
    .filter(([, l]) => l.length);
  const pick = (iso) => onPick && onPick(iso);
  const legend = [[MAP_SHADES[0], 'No partner'], [MAP_SHADES[1], '1 partner'], max > 2 && [MAP_SHADES[2], `2–${max - 1} partners`], [MAP_SHADES[3], `${max} partners`]].filter(Boolean);
  return (
    <div className={'wm' + (list ? ' wm-list' : '')}>
      <div className="wm-map" ref={box} onMouseLeave={() => setTip(null)}>
        <svg viewBox={`0 0 ${geo.w} ${geo.h}`} role="img" aria-label={'World map of partner countries: ' + Object.entries(counts).map(([k, n]) => `${names[k] || k} ${n}`).join(', ')}>
          {geo.c.map((c, i) => { const n = c.iso ? counts[c.iso] || 0 : 0; return (
            <path key={i} d={c.d} fill={shade(n)} className={n ? 'wm-on' + (tip?.iso === c.iso ? ' hot' : '') : undefined}
              onMouseMove={n ? (e) => move(e, c.iso) : undefined} onMouseLeave={n ? () => setTip(null) : undefined} onClick={n ? () => pick(c.iso) : undefined} />); })}
          {links && <g className="wm-links">
            {partnerC.filter((c) => c.iso !== 'KEN').map((c) => <path key={c.iso} d={arc(c.p)} />)}
            {partnerC.filter((c) => c.iso !== 'KEN').map((c) => <circle key={c.iso} cx={c.p[0]} cy={c.p[1]} r="2.6" className="wm-end" />)}
            <circle cx={nx} cy={ny} r="4.5" className="wm-nbo" />
          </g>}
          {ke && counts.KEN ? <text x={ke.p[0] + 16} y={ke.p[1] + 4} className="wm-ke">Kenya · {counts.KEN}</text> : null}
        </svg>
        {tip && <div className="wm-tip" style={{ left: tip.x, top: tip.y }}>{label(tip.iso)}</div>}
      </div>
      {list && <div className="wm-side">
        {groups.map(([t, l]) => (
          <div key={t} className="wm-grp">
            <div className="wm-gh"><span>{t}</span><span className="num">{l.reduce((a, [, n]) => a + n, 0)}</span></div>
            {l.map(([iso, n]) => <button key={iso} type="button" className={'wm-row' + (tip?.iso === iso ? ' hot' : '')} onClick={() => pick(iso)}
              onMouseEnter={() => { const c = geo.c.find((x) => x.iso === iso); if (c && box.current) { const r = box.current.getBoundingClientRect(); setTip({ iso, x: (c.p[0] / geo.w) * r.width, y: (c.p[1] / geo.h) * r.height }); } }}
              onMouseLeave={() => setTip(null)}><span><i style={{ background: shade(n) }} />{names[iso] || iso}</span><b className="num">{n}</b></button>)}
          </div>))}
      </div>}
      <div className="wlegend">{legend.map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}{links && <span><b className="wm-line" />Link from Nairobi</span>}</div>
    </div>
  );
}

/* Long text typed as "1. … 2. …" (often with hard line breaks) shown as a tidy numbered list. */
export function RichText({ text }) {
  if (!text) return '—';
  const flat = String(text).replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  const parts = flat.split(/(?:^|\s)(?=\d{1,2}[.)]\s*\S)/).map((x) => x.trim()).filter(Boolean);
  const items = parts.filter((x) => /^\d{1,2}[.)]/.test(x));
  if (items.length < 2) return <span style={{ whiteSpace: 'normal' }}>{flat}</span>;
  const lead = parts[0] && !/^\d{1,2}[.)]/.test(parts[0]) ? parts[0] : null;
  return <>{lead && <p className="rt-lead">{lead}</p>}<ol className="rt-list">{items.map((x, i) => <li key={i}>{x.replace(/^\d{1,2}[.)]\s*/, '')}</li>)}</ol></>;
}

export function Print({ label = 'Print or save as PDF' }) { return <Btn icon="print" onClick={() => window.print()}>{label}</Btn>; }
