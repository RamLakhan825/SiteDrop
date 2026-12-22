import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api, rs, label } from '../api';

const TABS = ['Dashboard', 'Orders', 'Products', 'Quotes', 'Parchas', 'Banners'];
const COLORS = { awaiting_payment: '#f59e0b', paid: '#16a34a', packed: '#0ea5e9', on_the_way: '#6366f1', delivered: '#15803d', cancelled: '#94a3b8', expired: '#94a3b8', rejected: '#ef4444', refund_due: '#dc2626' };

function Bars({ rows }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return rows.map(r => <div className="bar" key={r.name}>
    <span>{r.name}</span><i style={{ width: `${r.value / max * 100}%`, background: r.color }} /><b>{r.text}</b>
  </div>);
}

export default function Admin() {
  const [tab, setTab] = useState('Dashboard');
  const [s, setS] = useState(null);
  const [d, setD] = useState({});
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    try {
      const [stats, orders, quotes, parchas, products, banners] = await Promise.all(
        ['/stats', '/orders/all', '/quotes', '/parcha', '/products', '/banners'].map(u => api(u)));
      setS(stats); setD({ orders, quotes, parchas, products, banners }); setMsg('');
    } catch (e) { setMsg(e.message); }
  }
  useEffect(() => {
    load();
    const socket = io();
    socket.on('connect', () => socket.emit('join-admin'));
    socket.on('refresh', load);
    const timer = setInterval(load, 30000);
    return () => { socket.disconnect(); clearInterval(timer); };
  }, []);

  const run = (url, method, body) => api(url, { method, body }).then(load).catch(e => setMsg(e.message));
  const submit = url => e => {
    e.preventDefault();
    const form = e.target;
    run(url, 'POST', url === '/banners' ? new FormData(form) : Object.fromEntries(new FormData(form)));
    form.reset();
  };
  const upload = (id, file) => { const body = new FormData(); body.append('image', file); run(`/products/${id}/image`, 'POST', body); };
  const logout = () => { localStorage.clear(); window.location.href = '/'; };

  const maxDay = Math.max(1, ...(s?.days || []).map(x => x.revenue));
  const orders = (d.orders || []).filter(o => !filter || o.status === filter);
  if (!localStorage.getItem('admin')) { window.location.replace('/'); return null; }

  return (
    <div className="admin">
      <aside>
        <h2>Admin</h2>
        {TABS.map(t => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
        <a href="/">Back to shop</a><button onClick={logout}>Log out</button>
      </aside>
      <section>
        {msg && <p className="msg">{msg}. <a href="/login">Log in</a></p>}

        {tab === 'Dashboard' && s && <>
          <h1>Dashboard <small className="live">● Live</small></h1>
          <div className="kpis">
            <div style={{ background: '#16a34a' }}><small>Revenue today</small><b>{rs(s.today.revenue)}</b></div>
            <div style={{ background: '#1f3a93' }}><small>Total revenue</small><b>{rs(s.revenue)}</b></div>
            <div style={{ background: '#7c3aed' }}><small>Paid orders</small><b>{s.orders}</b></div>
            <div style={{ background: '#f59e0b' }}><small>Awaiting payment</small><b>{s.statuses.find(x => x._id === 'awaiting_payment')?.count || 0}</b></div>
          </div>
          <div className="alerts">
            <span>{s.newQuotes} new quotes</span><span>{s.newParchas} new parchas</span><span>{s.lowStock} low-stock products</span>
          </div>
          <h2>Revenue, last 7 days</h2>
          <div className="chart">{s.days.map(x => <div key={x.day} title={`${rs(x.revenue)}, ${x.orders} orders`}>
            <i style={{ height: `${Math.max(3, x.revenue / maxDay * 100)}%` }} /><small>{x.day.slice(5)}</small>
          </div>)}</div>
          <h2>Orders by status</h2>
          <Bars rows={s.statuses.map(x => ({ name: label(x._id), value: x.count, text: x.count, color: COLORS[x._id] }))} />
          <h2>Top products</h2>
          <Bars rows={s.top.map(x => ({ name: x._id, value: x.revenue, text: `${x.qty} sold, ${rs(x.revenue)}`, color: '#ff7a1a' }))} />
          <h2>Latest orders</h2>
          {s.recent.map(o => <div className="row" key={o._id}><span>{o.site}</span><b>{rs(o.total)}</b><span className="tag" style={{ background: COLORS[o.status] }}>{label(o.status)}</span></div>)}
        </>}

        {tab === 'Orders' && <>
          <h1>Orders</h1>
          <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All statuses</option>{Object.keys(COLORS).map(k => <option key={k} value={k}>{label(k)}</option>)}
          </select>
          {orders.map(o => <div className="row" key={o._id}>
            <span className="grow">{o.site}<br /><small>{new Date(o.createdAt).toLocaleString('en-IN')}</small></span>
            <b>{rs(o.total)}</b><span className="tag" style={{ background: COLORS[o.status] }}>{label(o.status)}</span>
            <a href={`/driver/${o.token}`}>Driver page</a>
          </div>)}
        </>}

        {tab === 'Products' && <>
          <h1>Products</h1>
          <form onSubmit={submit('/products')}>
            {['name', 'category', 'brand', 'price', 'mrp', 'stock'].map(f =>
              <input key={f} name={f} placeholder={f} required={['name', 'category', 'price'].includes(f)} />)}
            <button className="primary">Add product</button>
          </form>
          {(d.products || []).map(p => <div className="row" key={p._id}>
            <img className="thumb" src={p.image || '/dummy.png'} alt="" />
            <span className="grow">{p.name}<br /><small>{p.category}, {rs(p.price)}</small></span>
            <input type="number" defaultValue={p.stock} aria-label="Stock" onBlur={e => run(`/products/${p._id}`, 'PATCH', { stock: Number(e.target.value) })} />
            <input type="file" accept="image/*" onChange={e => e.target.files[0] && upload(p._id, e.target.files[0])} />
            <button onClick={() => run(`/products/${p._id}`, 'DELETE')}>Remove</button>
          </div>)}
        </>}

        {tab === 'Quotes' && <>
          <h1>Custom quotes</h1>
          {(d.quotes || []).map(q => <div className="row" key={q._id}>
            <span className="grow">{q.name}, {q.phone}<br /><small>{q.details}</small></span>
            <select value={q.status} onChange={e => run(`/quotes/${q._id}`, 'PATCH', { status: e.target.value })}>
              {['new', 'contacted', 'quoted', 'closed'].map(x => <option key={x}>{x}</option>)}
            </select>
          </div>)}
        </>}

        {tab === 'Parchas' && <>
          <h1>Parchas</h1>
          {(d.parchas || []).map(p => <div className="row" key={p._id}>
            <span className="grow">{p.contractor?.name}, {p.contractor?.phone}<br /><small>{p.note}</small></span>
            <a href={p.image} target="_blank" rel="noreferrer">Open list</a>
          </div>)}
        </>}

        {tab === 'Banners' && <>
          <h1>Home page banners</h1>
          <p>Wide promo images shown at the top of the shop's home page. Clicking one opens the link you set.</p>
          <form onSubmit={submit('/banners')}>
            <input type="file" name="image" accept="image/*" required /><input name="link" placeholder="Link, such as /products?category=Cement" />
            <button className="primary">Add banner</button>
          </form>
          {(d.banners || []).map(b => <div className="row" key={b._id}>
            <img className="banner-thumb" src={b.image} alt="" /><span className="grow">{b.link}</span>
            <button onClick={() => run(`/banners/${b._id}`, 'DELETE')}>Remove</button>
          </div>)}
        </>}
      </section>
    </div>
  );
}