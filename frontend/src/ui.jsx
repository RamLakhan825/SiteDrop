import { rs } from './api';
import { useState } from 'react';

export function Search({ products }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const term = q.trim().toLowerCase();
  const hits = term
    ? products.filter(p => `${p.name} ${p.category} ${p.brand || ''}`.toLowerCase().includes(term)).slice(0, 6)
    : [];
  return (
    <form action="/products" className="searchbox" autoComplete="off">
      <input name="q" placeholder="Search for cement, pipes, paint" value={q}
        onChange={e => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
      {open && hits.length > 0 && (
        <div className="suggest" onMouseDown={e => e.preventDefault()}>
          {hits.map(p => (
            <a key={p._id} href={`/product/${p._id}`}>
              <img src={p.image || '/dummy.png'} alt="" />
              <span>{p.name}<small>{p.category}, {rs(p.price)}</small></span>
            </a>
          ))}
          <a href={`/products?q=${encodeURIComponent(q)}`}>See all results for “{q}”</a>
        </div>
      )}
    </form>
  );
}

export function Card({ p, cart, add }) {
  const qty = cart[p._id] || 0;
  return (
    <article>
      {p.mrp > p.price && <span className="off">{Math.round((1 - p.price / p.mrp) * 100)}% OFF</span>}
      <a href={`/product/${p._id}`}>
        <div className="pic"><img src={p.image || '/dummy.png'} alt="" /></div>
        <p>{p.name}</p>
      </a>
      <div><b>{rs(p.price)}</b> {p.mrp > p.price && <s>{rs(p.mrp)}</s>}</div>
      {p.stock <= 0 ? <em>Out of stock</em> : <>
  {p.stock < 10 && <small>Only {p.stock} left</small>}
  {qty
    ? <div className="step">
        <button onClick={() => add(p._id, -1)} aria-label="Remove one">−</button>{qty}
        <button disabled={qty >= p.stock} onClick={() => add(p._id, 1)} aria-label="Add one">+</button>
      </div>
    : <button className="add" onClick={() => add(p._id, 1)}>Add</button>}
</>}
    </article>
  );
}