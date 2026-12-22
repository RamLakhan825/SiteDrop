
import { useState } from 'react';
import { api } from '../api';

const calculators = { cement: ['volume'], tiles: ['area', 'tileArea'], paint: ['area', 'coats'], tmt: ['diameter', 'length'] };
const hints = { volume: 'Concrete volume (m³)', area: 'Area (m²)', tileArea: 'One tile (m²)', coats: 'Coats', diameter: 'Diameter (mm)', length: 'Total length (m)' };

export default function Tools() {
  const [type, setType] = useState('cement');
  const [result, setResult] = useState('');
  const [msg, setMsg] = useState('');

  function calculate(e) {
    e.preventDefault();
    api(`/calculate/${type}?${new URLSearchParams(new FormData(e.target))}`)
      .then(r => setResult(Object.entries(r).map(([k, v]) => `${v} ${k}`).join()))
      .catch(err => setResult(err.message));
  }
  function quote(e) {
  e.preventDefault();
  const form = e.target;
  const body = Object.fromEntries(new FormData(form));
  body.phone = String(body.phone).replace(/\D/g, '').slice(-10);
  api('/quotes', { method: 'POST', body })
    .then(() => { setMsg('Request sent. We will call you.'); form.reset(); })
    .catch(err => setMsg(err.message));
}

  return (
    <div className="box">
      <h2>How much material do I need?</h2>
      <select value={type} onChange={e => { setType(e.target.value); setResult(''); }}>
        {Object.keys(calculators).map(c => <option key={c}>{c}</option>)}
      </select>
      <form key={type} onSubmit={calculate}>
        {calculators[type].map(f => <input key={f} name={f} type="number" step="any" placeholder={hints[f]} required />)}
        <button>Calculate</button>
      </form>
      <p>{result}</p>
      <h2>Custom doors, chaukhat and grills</h2>
      <form onSubmit={quote}>
        <input name="name" placeholder="Name" required />
        <input name="phone" placeholder="10-digit phone" required />
        <input name="details" placeholder="Sizes and details" required />
        <button className="primary">Request quote</button>
      </form>
      <p>{msg}</p>
    </div>
  );
}