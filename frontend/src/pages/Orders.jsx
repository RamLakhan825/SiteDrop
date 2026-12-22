import { useEffect, useState } from 'react';
import { api, rs, label } from '../api';

export function Orders({ setCart }) {
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState('');
  const show = e => setMsg(e.message);
  const load = () => api('/orders/mine').then(setOrders).catch(show);
  useEffect(() => { load(); }, []);
  const reorder = t => api(`/orders/${t}/reorder`).then(items => {
    const next = Object.fromEntries(items.map(i => [i.id, i.qty]));
    localStorage.setItem('cart', JSON.stringify(next)); setCart(next); window.location.href = '/cart';
  }).catch(show);
  const cancel = t => api(`/orders/${t}/cancel`, { method: 'POST' }).then(load).catch(show);
  const otp = t => api(`/orders/${t}/otp`).then(d => setMsg(`Delivery OTP: ${d.otp}`)).catch(show);

  return <>
    <h2>My orders</h2>
    {msg && <p className="msg" role="status">{msg}</p>}
    {!orders.length && <p>No orders yet.</p>}
    {orders.map(o => <div className="row" key={o._id}>
      <a className="grow" href={`/order/${o.token}`}>{o.site}<br /><b>{rs(o.total)}</b></a>
      <span className="chip">{label(o.status)}</span>
      <button onClick={() => reorder(o.token)}>Reorder</button>
      <button onClick={() => { window.location.href = `/order/${o.token}`; }}>Track</button>
      {o.status === 'awaiting_payment' && <button onClick={() => cancel(o.token)}>Cancel</button>}
      {['paid', 'packed', 'on_the_way'].includes(o.status) && <button onClick={() => otp(o.token)}>OTP</button>}
    </div>)}
  </>;
}

export function Parcha() {
  const [msg, setMsg] = useState('');
  function send(e) {
    e.preventDefault();
    const form = e.target;
    api('/parcha', { method: 'POST', body: new FormData(form) })
      .then(() => { setMsg('List sent'); form.reset(); }).catch(err => setMsg(err.message));
  }
  return <div className="box">
    <h2>Upload your parcha</h2><p>Send a photo of your material list.</p>
    <form onSubmit={send}>
      <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required />
      <input name="note" placeholder="Note" /><button className="primary">Send list</button>
    </form>
    <p>{msg}</p>
  </div>;
}