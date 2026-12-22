import { useState } from 'react';
import { api } from '../api';

export default function Login({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const field = key => ({ value: form[key], onChange: e => setForm({ ...form, [key]: e.target.value }) });

  async function submit(e) {
  e.preventDefault();
  try {
    const data = await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body: form });
    localStorage.setItem('jwt', data.token);
    localStorage.setItem('admin', data.isAdmin ? '1' : '');
    if (data.isAdmin) { window.location.href = '/admin'; return; }
    onLogin();
  } catch (err) { setError(err.message); }
}

  return (
    <form className="box" onSubmit={submit}>
      <h2>Contractor {isNew ? 'sign up' : 'login'}</h2>
      {isNew && <input placeholder="Name" {...field('name')} />}
      <input placeholder="10-digit phone" {...field('phone')} />
      <input placeholder="Password (8+ characters)" type="password" {...field('password')} />
      <button className="primary">{isNew ? 'Sign up' : 'Log in'}</button>
      <button type="button" onClick={() => setIsNew(!isNew)}>{isNew ? 'I have an account' : 'Create account'}</button>
      {error && <p className="msg" role="alert">{error}</p>}
    </form>
  );
}