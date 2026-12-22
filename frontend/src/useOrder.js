// import { useEffect, useState } from 'react';
// import { io } from 'socket.io-client';
// import { api } from './api';

// export function useOrder(token) {
//   const [order, setOrder] = useState(null);
//   const [error, setError] = useState('');

//   useEffect(() => {
//     const socket = io();
//     const load = () => api(`/orders/${token}`).then(setOrder).catch(e => setError(e.message));
//     load();
//     socket.on('connect', () => { socket.emit('watch', token); load(); });
//     socket.on('order', setOrder);
//     return () => socket.disconnect();
//   }, [token]);

//   return { order, error, setError };
// }

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from './api';

export function useOrder(token) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const socket = io();
    const load = () => api(`/orders/${token}`).then(setOrder).catch(e => setError(e.message));
    load();
    socket.on('connect', () => { socket.emit('watch', token); load(); });
    socket.on('order', setOrder);
    return () => socket.disconnect();
  }, [token]);
  return { order, error, setError };
}