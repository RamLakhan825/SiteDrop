

import { useState } from 'react';
import { api, rs, label } from '../api';
import { useOrder } from '../useOrder';

const loadRazorpay = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = resolve; s.onerror = reject;
  document.body.appendChild(s);
});

export default function Track({ token }) {
  const { order, error, setError } = useOrder(token);
  const [reason, setReason] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [project, setProject] = useState(null);
  const STEPS = [['paid', 'Paid'], ['packed', 'Packed'], ['on_the_way', 'On the way'], ['delivered', 'Delivered']];
  if (!order) return <p>{error || 'Loading'}</p>;

  const show = e => setError(e.message || 'Something went wrong');
  const post = (path, body) => api(`/orders/${token}/${path}`, { method: 'POST', body }).catch(show);
  const get = (path, set) => api(`/orders/${token}/${path}`).then(set).catch(show);
  async function payRazorpay() {
    try {
      const p = await api(`/payments/${token}`, { method: 'POST' });
      await loadRazorpay();
      new window.Razorpay({
        key: p.key, order_id: p.orderId, amount: p.amount, currency: 'INR', name: 'SiteDrop',
        handler: r => api(`/payments/${token}/verify`, { method: 'POST', body: r })
          .then(() => setError('Payment confirmed')).catch(show)
      }).open();
    } catch (e) { show(e); }
  }
  const { lat, lng } = order.location || {};
  const step = STEPS.findIndex(([s]) => s === order.status);

  return (
    <div className="box">
      <h1>{label(order.status)}</h1>
      {step >= 0 && <ol className="steps">
  {STEPS.map(([s, t], i) => <li key={s} className={i <= step ? 'done' : ''}>{t}</li>)}
</ol>}
{order.status === 'on_the_way' && lat == null && <p>Your order is on the way. The live map appears when the driver shares location.</p>}
      <p>Deliver to: {order.site}</p>
      {order.items.map(i => <div className="row" key={i._id}><span>{i.qty} × {i.name}</span><span>{rs(i.qty * i.price)}</span></div>)}
      <h2>Total {rs(order.total)}</h2>

      {order.status === 'awaiting_payment' && <>
        <button className="primary" onClick={payRazorpay}>Pay {rs(order.total)}</button>
        {import.meta.env.DEV && <button onClick={() => post('pay')}>Test pay (development only)</button>}
        <details>
          <summary>Something wrong with this order?</summary>
          <input placeholder="Tell the contractor why" value={reason} onChange={e => setReason(e.target.value)} />
          <button onClick={() => post('reject', { reason })}>Reject order</button>
        </details>
      </>}
      {order.rejectReason && <p>Reason: {order.rejectReason}</p>}
      {order.status === 'on_the_way' && lat != null && <iframe title="Driver location"
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - .01},${lat - .01},${lng + .01},${lat + .01}&marker=${lat},${lng}`} />}

      {order.paidAt && <>
        <button onClick={() => get('invoice', setInvoice)}>View invoice</button>
        <button onClick={() => get('project', setProject)}>Total spent on this site</button>
      </>}
      {invoice && <div>
        <h3>{invoice.number}</h3>
        {invoice.lines.map((l, n) => <p key={n}>{l.qty} × {l.name}: {rs(l.amount)} (GST {rs(l.gst)})</p>)}
        <button onClick={() => window.print()}>Print</button>
      </div>}
      {project && <p>{rs(project.total)} across {project.orders.length} paid orders</p>}
      {error && <p className="msg">{error}</p>}
    </div>
  );
}