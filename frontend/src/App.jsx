import { useEffect, useState } from 'react';
import { api } from './api';
import { Search } from './ui';
import { Home, Products, Product } from './pages/Shop';
import { Cart, Checkout } from './pages/Cart';
import { Orders, Parcha } from './pages/Orders';
import Login from './pages/Login';
import Track from './pages/Track';
import Driver from './pages/Driver';
import Tools from './pages/Tools';
import Admin from './pages/Admin';

const BRAND = 'SiteDrop';

export default function App() {
  const [, page, id] = window.location.pathname.split('/');
  const [products, setProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [error, setError] = useState('');
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart') || '{}'));
  const loggedIn = !!localStorage.getItem('jwt');

  useEffect(() => {
    api('/products').then(setProducts).catch(e => setError(e.message));
    api('/banners').then(setBanners).catch(() => {});
  }, []);
  useEffect(() => { localStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);

  if (page === 'driver') return <Driver token={id} />;
  if (page === 'admin') return <Admin />;
  if (page === 'login' && loggedIn) { window.location.replace('/'); return null; }

  const add = (pid, d) => setCart(c => {
  const stock = products.find(p => p._id === pid)?.stock ?? 0;
  return { ...c, [pid]: Math.min(stock, Math.max(0, (c[pid] || 0) + d)) };
});
  const props = { products, cart, add, setCart };
  const count = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const needLogin = el => loggedIn ? el : <Login onLogin={() => window.location.reload()} />;
  const views = {
    '': <Home {...props} banners={banners} />,
    products: <Products {...props} />,
    product: <Product {...props} id={id} />,
    cart: <Cart {...props} />,
    checkout: needLogin(<Checkout {...props} />),
    orders: needLogin(<Orders {...props} />),
    parcha: needLogin(<Parcha />),
    order: <Track token={id} />,
    tools: <Tools />,
    login: <Login onLogin={() => window.location.reload()} />
  };
  const logout = () => {
    localStorage.removeItem('jwt');
    localStorage.removeItem('admin');
    window.location.href = '/';
  };

  useEffect(() => {
  if (!products.length) return;
  setCart(c => {
    const next = {};
    for (const [id, qty] of Object.entries(c)) {
      const q = Math.min(qty, products.find(p => p._id === id)?.stock ?? 0);
      if (q > 0) next[id] = q;
    }
    return JSON.stringify(next) === JSON.stringify(c) ? c : next;
  });
}, [products]);

  return (
    <>
      <div className="strip">Delivery across Lucknow</div>
      <header>
        <a className="logo" href="/">{BRAND}</a>
        <Search products={products} />
        <a href="/cart">Cart ({count})</a>
        
        {loggedIn ? <button onClick={logout}>Log out</button> : <a href="/login">Log in</a>}
      </header>
      <main>{error && <p className="msg">{error}</p>}{views[page] || <p>Page not found</p>}</main>
      <nav>
        <a href="/">Home</a><a href="/products">Categories</a><a href="/parcha">Parcha</a>
        <a href="/orders">Orders</a><a href="/tools">Tools</a>
      </nav>
    </>
  );
}