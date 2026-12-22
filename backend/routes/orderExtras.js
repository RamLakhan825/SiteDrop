import { Router } from 'express';
import {rateLimit} from 'express-rate-limit';
import { Order } from '../models.js';
import { requireAuth } from '../auth.js';
import { requireDriver } from '../middleware.js';
import { close } from '../stock.js';
import { hasPayment } from './payments.js';

export const orderExtras = io => {
  const router = Router();
  const push = o => io.to(o.token).emit('order', o);
  const fail = (res, code, error) => res.status(code).json({ error });
  const mine = req => Order.findOne({ token: req.params.token, contractor: req.userId });

  // returns cart items; the normal create route rechecks price and stock
  router.get('/:token/reorder', requireAuth, async (req, res) => {
    const o = await mine(req);
    o ? res.json(o.items.map(i => ({ id: i.productId, qty: i.qty }))) : fail(res, 404, 'Order not found');
  });

  router.post('/:token/reject', async (req, res) => {
    const o = await close({ token: req.params.token }, 'rejected');
    if (!o) return fail(res, 409, 'Order can no longer be rejected');
    if (await hasPayment(await Order.findOne({ token: req.params.token })))
  return fail(res, 409, 'Payment has already been made for this order');
    o.rejectReason = String(req.body?.reason ?? '').slice(0, 300);
    await o.save();
    push(o); res.json(o);
  });

  router.get('/:token/otp', requireAuth, async (req, res) => {
    const o = await mine(req).select('+otp');
    o ? res.json({ otp: o.otp }) : fail(res, 404, 'Order not found');
  });

  router.post('/:token/deliver', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), requireDriver, async (req, res) => {
    const o = await Order.findOneAndUpdate(
      { token: req.params.token, otp: String(req.body?.otp), status: 'on_the_way' },
      { status: 'delivered' }, { new: true });
    if (!o) return fail(res, 409, 'Wrong OTP or order is not on the way');
    push(o); res.json(o);
  });

  // everything paid for the same site by the same contractor
  router.get('/:token/project', async (req, res) => {
    const o = await Order.findOne({ token: req.params.token });
    if (!o) return fail(res, 404, 'Order not found');
    const orders = await Order.find(
      { contractor: o.contractor, site: o.site, paidAt: { $ne: null }, status: { $ne: 'refund_due' } },
      'items total status paidAt -_id').sort('-paidAt');
    res.json({ total: orders.reduce((s, x) => s + x.total, 0), orders });
  });

  return router;
};