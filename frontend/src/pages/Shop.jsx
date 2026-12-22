import { useEffect, useState } from 'react';
import { api } from '../api';
import { Card } from '../ui';

const categoriesOf = products => [...new Set(products.map(p => p.category))];
const Tiles = ({ products }) => <div className="tiles">{categoriesOf(products).map(c =>
  <a key={c} href={`/products?category=${encodeURIComponent(c)}`}><div className="pic"><img src="/dummy.png" alt="" /></div>{c}</a>)}</div>;
const Grid = ({ list, ...props }) => <div className="grid">{list.map(p => <Card key={p._id} p={p} {...props} />)}</div>;
const off = p => p.mrp > p.price ? 1 - p.price / p.mrp : 0;

export function Home({ products, banners = [], ...props }) {
  const deals = products.filter(off).sort((a, b) => off(b) - off(a)).slice(0, 4);
  return <>
    <a className="hero" href="/products"><h1>Building materials, delivered to your site</h1><span>Shop now</span></a>
    {banners.map(b => <a key={b._id} href={b.link || '/products'}><img className="banner" src={b.image} alt="Offer" /></a>)}
    <h2>Shop by category</h2><Tiles products={products} />
    <h2>Top deals</h2><Grid list={deals} {...props} />
    {categoriesOf(products).map(c => <section key={c}>
      <h2>{c}<a href={`/products?category=${encodeURIComponent(c)}`}>View all</a></h2>
      <Grid list={products.filter(p => p.category === c).slice(0, 4)} {...props} />
    </section>)}
    <div className="why"><span>Fast delivery</span><span>GST invoice</span><span>Pay by link</span><span>Bulk orders</span></div>
  </>;
}

export function Products({ products, ...props }) {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category'), q = (params.get('q') || '').toLowerCase();
  const list = products.filter(p => (!category || p.category === category) && p.name.toLowerCase().includes(q));
  return <>
    <Tiles products={products} />
    <h2>{category || (q ? `Results for “${q}”` : 'All products')}</h2>
    {list.length ? <Grid list={list} {...props} /> : <p>No products found.</p>}
  </>;
}

export function Product({ id, cart, add }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/products/${id}`).then(setData).catch(e => setError(e.message)); }, [id]);
  if (!data) return <p>{error || 'Loading'}</p>;
  return <div className="single">
    <Card p={data.product} cart={cart} add={add} />
    {data.options.length > 1 && <p>Options: {data.options.map(o => <a className="chip" key={o._id} href={`/product/${o._id}`}>{o.name}</a>)}</p>}
  </div>;
}