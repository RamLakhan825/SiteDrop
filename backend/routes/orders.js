import { Router } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Order, Product } from '../models.js';
import { requireAuth } from '../auth.js';
import { requireAdmin, requireDriver } from '../middleware.js';
import { release, close } from '../stock.js';
import { hasPayment } from './payments.js';

function distanceKm(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return NaN;
  const rad = d => d * Math.PI / 180;
  const lat0 = Number(process.env.STORE_LAT), lng0 = Number(process.env.STORE_LNG);
  const a = Math.sin(rad(lat - lat0) / 2) ** 2 +
    Math.cos(rad(lat0)) * Math.cos(rad(lat)) * Math.sin(rad(lng - lng0) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export const orderRouter = io => {
  const router = Router();
  const push = o => io.to(o.token).emit('order', o);
  const fail = (res, code, error) => res.status(code).json({ error });

  router.post('/', requireAuth, async (req, res) => {
    const { site, items } = req.body ?? {};
const pincode = String(site).match(/\b\d{6}\b/)?.[0];
    if (!site || !Array.isArray(items) || !items.length) return fail(res, 400, 'Site and items required');
    if (!pincode?.startsWith(process.env.PIN_PREFIX))
  return fail(res, 400, 'Include a Lucknow pincode in the address, such as 226001');
    if (!items.every(i => mongoose.isValidObjectId(i?.id) && Number.isInteger(i.qty) && i.qty > 0))
      return fail(res, 400, 'Invalid item');

    const lines = [];
    try {
      for (const i of items) {
        const p = await Product.findOneAndUpdate(
          { _id: i.id, active: true, stock: { $gte: i.qty } }, { $inc: { stock: -i.qty } });
        if (!p) { await release(lines); return fail(res, 409, 'An item is out of stock'); }
        lines.push({ productId: p._id, name: p.name, price: p.price, qty: i.qty, gstRate: p.gstRate });
      }
      res.status(201).json(await Order.create({
        contractor: req.userId, site, pincode, items: lines,
        token: crypto.randomBytes(16).toString('hex'),
        total: lines.reduce((s, l) => s + l.price * l.qty, 0),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000)
      }));
    } catch (e) { await release(lines); throw e; }
  });

  router.get('/mine', requireAuth, async (req, res) =>
    res.json(await Order.find({ contractor: req.userId }).sort('-createdAt')));

  router.get('/all', requireAdmin, async (req, res) =>
    res.json(await Order.find().sort('-createdAt').limit(100)));

  router.get('/:token', async (req, res) => {
    const order = await Order.findOne({ token: req.params.token });
    order ? res.json(order) : fail(res, 404, 'Order not found');
  });

  router.get('/:token/invoice', async (req, res) => {
    const o = await Order.findOne({ token: req.params.token, paidAt: { $ne: null }, status: { $ne: 'refund_due' } });
    if (!o) return fail(res, 404, 'No invoice for this order');
    const lines = o.items.map(i => {
      const amount = i.price * i.qty;
      const taxable = +(amount / (1 + i.gstRate / 100)).toFixed(2);
      return { name: i.name, qty: i.qty, gstRate: i.gstRate, taxable, gst: +(amount - taxable).toFixed(2), amount };
    });
    res.json({ number: `INV-${o.id.slice(-8)}`, date: o.paidAt, gstin: process.env.SELLER_GSTIN, site: o.site, lines, total: o.total });
  });

  router.post('/:token/cancel', requireAuth, async (req, res) => {
    const o = await close({ token: req.params.token, contractor: req.userId }, 'cancelled');
    if (await hasPayment(await Order.findOne({ token: req.params.token })))
  return fail(res, 409, 'Payment has already been made for this order');
    if (!o) return fail(res, 409, 'Cannot cancel');
    push(o); res.json(o);
  });

  router.post('/:token/pay', async (req, res) => {
    if (process.env.DEMO_PAY !== 'true') return fail(res, 404, 'Not found');
    const o = await Order.findOneAndUpdate(
      { token: req.params.token, status: 'awaiting_payment', expiresAt: { $gt: new Date() } },
      { status: 'paid', paidAt: new Date() }, { new: true });
    if (!o) return fail(res, 409, 'Link expired or already paid');
    push(o); res.json(o);
  });

  router.patch('/:token', requireDriver, async (req, res) => {
    const { status, location } = req.body ?? {};
    const update = {};
    if (['packed', 'on_the_way', 'delivered'].includes(status)) update.status = status;
    if (location) update.location = location;
    const o = await Order.findOneAndUpdate(
      { token: req.params.token, status: { $in: ['paid', 'packed', 'on_the_way'] } }, update, { new: true });
    if (!o) return fail(res, 409, 'Order cannot be updated');
    push(o); res.json(o);
  });

  return router;
};