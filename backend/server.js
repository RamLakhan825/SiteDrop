import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import {rateLimit} from 'express-rate-limit';
import { connectDB } from './db.js';
import { authRouter } from './auth.js';
import { productRouter } from './routes/products.js';
import { orderRouter } from './routes/orders.js';
import { extraRouter } from './routes/extras.js';
import { addressRouter } from './routes/addresses.js';
import { expireOrders } from './stock.js';
import { orderExtras } from './routes/orderExtras.js';
import { parchaRouter } from './routes/parcha.js';
import { statsRouter } from './routes/stats.js';
import { paymentRouter, webhook, verify } from './routes/payments.js';
import { Order } from './models.js';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const http = createServer(app);
const io = new Server(http);
const limit = () => rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

io.on('connection', socket => {
  socket.on('watch', token => typeof token === 'string' && socket.join(token));
  socket.on('join-admin', () => socket.join('admin')); // receives only a "refresh" ping, never data
});

app.post('/api/webhook', express.raw({ type: 'application/json' }), webhook(io));
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.post(['/api/orders', '/api/quotes'], limit());

app.use('/api/auth', limit(), authRouter);
app.use('/api/products', productRouter);
app.use('/api/orders', orderRouter(io));
app.use('/api/payments', paymentRouter);
app.use('/api/addresses', addressRouter);
app.use('/api/orders', orderExtras(io));
app.post('/api/payments/:token/verify', verify(io));
app.use('/api/stats', statsRouter);
app.use('/api/parcha', parchaRouter);
app.use('/api', extraRouter);
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../frontend/dist');
app.use(express.static(dist));
app.use((req, res, next) => {
  const api = /^\/(api|uploads|socket\.io)/.test(req.path);
  return req.method === 'GET' && !api ? res.sendFile(path.join(dist, 'index.html')) : next();
});
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

await connectDB();
Order.watch()
  .on('change', () => io.to('admin').emit('refresh'))
  .on('error', e => console.error('Live updates off:', e.message));
expireOrders(io);
http.listen(process.env.PORT, () => console.log(`API on ${process.env.PORT}`));