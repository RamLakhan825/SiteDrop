// import { useEffect, useState } from 'react';
// import { api, label } from '../api';
// import { useOrder } from '../useOrder';

// export default function Driver({ token }) {
//   const { order, error, setError } = useOrder(token);
//   const [key, setKey] = useState('');
//   const [otp, setOtp] = useState('');
//   const [sharing, setSharing] = useState(false);

//   const send = (body, path = '', method = 'PATCH') =>
//     api(`/orders/${token}${path}`, { method, body, headers: { 'x-admin-key': key } })
//       .then(() => setError('')).catch(e => setError(e.message));

//   useEffect(() => {
//     if (!sharing || order?.status === 'delivered') return;
//     const id = navigator.geolocation.watchPosition(
//       p => send({ location: { lat: p.coords.latitude, lng: p.coords.longitude } }),
//       () => setError('Allow location access'));
//     return () => navigator.geolocation.clearWatch(id);
//   }, [sharing, key, order?.status]);

//   return (
//     <div>
//       <h1>Driver: {label(order?.status)}</h1>
//       <input type="password" placeholder="Driver key" value={key} onChange={e => setKey(e.target.value)} />
//       <button onClick={() => send({ status: 'packed' })}>Packed</button>
//       <button onClick={() => send({ status: 'on_the_way' })}>On the way</button>
//       <button onClick={() => setSharing(!sharing)}>{sharing ? 'Stop sharing' : 'Share my location'}</button>
//       <input placeholder="Delivery OTP" value={otp} onChange={e => setOtp(e.target.value)} />
//       <button onClick={() => send({ otp }, '/deliver', 'POST')}>Mark delivered</button>
//       <p>{error}</p>
//     </div>
//   );
// }

import { useEffect, useState } from 'react';
import { api, label } from '../api';
import { useOrder } from '../useOrder';

export default function Driver({ token }) {
  const { order, error, setError } = useOrder(token);
  const [key, setKey] = useState('');
  const [otp, setOtp] = useState('');
  const [sharing, setSharing] = useState(false);

  const send = (body, path = '', method = 'PATCH') =>
    api(`/orders/${token}${path}`, { method, body, headers: { 'x-admin-key': key } })
      .then(() => setError('')).catch(e => setError(e.message));

  useEffect(() => {
    if (!sharing || order?.status === 'delivered') return;
    const id = navigator.geolocation.watchPosition(
      p => send({ location: { lat: p.coords.latitude, lng: p.coords.longitude } }),
      () => setError('Allow location access'));
    return () => navigator.geolocation.clearWatch(id);
  }, [sharing, key, order?.status]);

  return (
    <main className="box">
      <h1>Driver: {label(order?.status)}</h1>
      <input type="password" placeholder="Driver key" value={key} onChange={e => setKey(e.target.value)} />
      <button onClick={() => send({ status: 'packed' })}>Packed</button>
      <button onClick={() => send({ status: 'on_the_way' })}>On the way</button>
      <button onClick={() => setSharing(!sharing)}>{sharing ? 'Stop sharing' : 'Share my location'}</button>
      <input placeholder="Delivery OTP" value={otp} onChange={e => setOtp(e.target.value)} />
      <button className="primary" onClick={() => send({ otp }, '/deliver', 'POST')}>Mark delivered</button>
      {error && <p className="msg">{error}</p>}
    </main>
  );
}