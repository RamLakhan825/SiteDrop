import { useEffect, useState } from 'react';
import { api, rs } from '../api';

const lines = (products, cart) => products.filter(p => cart[p._id] > 0);
const sum = (list, cart) => list.reduce((s, p) => s + p.price * cart[p._id], 0);

export function Cart({ products, cart, add }) {
  const list = lines(products, cart);
  if (!list.length) return <p>Your cart is empty. <a href="/products">Browse products</a></p>;
  return <>
    <h2>Your cart</h2>
    {list.map(p => <div className="row" key={p._id}>
      <img className="thumb" src={p.image || '/dummy.png'} alt="" />
      <span className="grow">{p.name}<br /><b>{rs(p.price)}</b></span>
      <div className="step">
        <button onClick={() => add(p._id, -1)} aria-label="Remove one">−</button>{cart[p._id]}
        <button disabled={cart[p._id] >= p.stock} onClick={() => add(p._id, 1)} aria-label="Add one">+</button>
      </div>
    </div>)}
    <div className="row"><b>Total</b><b>{rs(sum(list, cart))}</b></div>
    <a className="primary" href="/checkout">Proceed to checkout</a>
  </>;
}

export function Checkout({ products, cart, setCart }) {
  const [site, setSite] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [order, setOrder] = useState(null);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/addresses').then(setAddresses).catch(e => setMsg(e.message)); }, []);
  const list = lines(products, cart);

  async function create() {
    try {
      const o = await api('/orders', { method: 'POST', body: { site, items: list.map(p => ({ id: p._id, qty: cart[p._id] })) } });
      setOrder(o); setCart({}); setMsg('');
    } catch (e) { setMsg(e.message); }
  }
  const save = () => api('/addresses', { method: 'POST', body: { site, label: site } }).then(setAddresses).catch(e => setMsg(e.message));

  if (order) {
    const link = `${window.location.origin}/order/${order.token}`;
    const copy = () => navigator.clipboard.writeText(link)
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })
      .catch(() => setMsg('Could not copy. Use the WhatsApp button instead.'));
    return <div className="box">
      <h2>Order created</h2>
      <p>{rs(order.total)}, payment link valid for 30 minutes</p>
      <a className="primary" href={link}>Pay now</a>
      <a className="primary" href={`https://wa.me/?text=${encodeURIComponent('Please pay: ' + link)}`}>Send to home owner on WhatsApp</a>
      <button onClick={copy}>{copied ? 'Link copied' : 'Copy payment link'}</button>
      <a className="chip" href={link}>Track this order</a>
      {msg && <p className="msg">{msg}</p>}
    </div>;
  }
  if (!list.length) return <p>Your cart is empty. <a href="/products">Browse products</a></p>;
  return <div className="box">
    <h2>Checkout</h2>
    {addresses.map(a => <button className="chip" key={a._id} onClick={() => setSite(a.site)}>{a.label}</button>)}
    <textarea rows="3" placeholder="Delivery address with pincode" value={site} onChange={e => setSite(e.target.value)} />
    <button onClick={save} disabled={!site}>Save address</button>
    <div className="row"><span>{list.length} items</span><b>{rs(sum(list, cart))}</b></div>
    <button className="primary" onClick={create}>Create payment link</button>
    {msg && <p className="msg" role="alert">{msg}</p>}
  </div>;
}