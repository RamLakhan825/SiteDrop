import { Router } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { Order } from '../models.js';

export const paymentRouter = Router();

paymentRouter.post('/:token', async (req, res) => {
  const o = await Order.findOne({ token: req.params.token, status: 'awaiting_payment', expiresAt: { $gt: new Date() } });
  if (!o) return res.status(409).json({ error: 'Link expired or already paid' });
  if (!o.razorpayOrderId) {
    const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const created = await rzp.orders.create({ amount: Math.round(o.total * 100), currency: 'INR', receipt: o.id });
    o.razorpayOrderId = created.id;
    await o.save();
  }
  res.json({ key: process.env.RAZORPAY_KEY_ID, orderId: o.razorpayOrderId, amount: Math.round(o.total * 100) });
});

export const webhook = io => async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return res.sendStatus(503);
  const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
  const given = req.get('x-razorpay-signature') ?? '';
  if (given.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected)))
    return res.sendStatus(400);

  const event = JSON.parse(req.body);
  if (event.event === 'order.paid') {
    const payment = event.payload.payment.entity;
    const match = { razorpayOrderId: payment.order_id, paidAt: null };
    const paid = { paidAt: new Date(), razorpayPaymentId: payment.id };
    const o =
      await Order.findOneAndUpdate({ ...match, status: 'awaiting_payment' }, { ...paid, status: 'paid' }, { new: true }) ??
      await Order.findOneAndUpdate({ ...match, status: { $in: ['cancelled', 'expired'] } }, { ...paid, status: 'refund_due' }, { new: true });
    if (o) io.to(o.token).emit('order', o);
  }
  res.sendStatus(200);
};

const razorpay = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

export async function hasPayment(o) {
  if (!o?.razorpayOrderId) return false;
  const { items } = await razorpay().orders.fetchPayments(o.razorpayOrderId);
  return items.some(p => ['authorized', 'captured'].includes(p.status));
}

export const verify = io => async (req, res) => {
  const fail = error => res.status(400).json({ error });
  const order = await Order.findOne({ token: req.params.token });
  const { razorpay_payment_id: id, razorpay_signature: given } = req.body ?? {};
  if (!order?.razorpayOrderId || !id) return fail('Payment not found');

  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${order.razorpayOrderId}|${id}`).digest('hex');
  if (given !== expected) return fail('Payment could not be verified');

  let payment = await razorpay().payments.fetch(id);
  if (payment.status === 'authorized') payment = await razorpay().payments.capture(id, payment.amount, 'INR');
  if (payment.status !== 'captured') return fail('Payment is not complete');

  const paid = { paidAt: new Date(), razorpayPaymentId: id };
  const match = { _id: order._id, paidAt: null };
  const o =
    await Order.findOneAndUpdate({ ...match, status: 'awaiting_payment' }, { ...paid, status: 'paid' }, { new: true }) ??
    await Order.findOneAndUpdate({ ...match, status: { $in: ['cancelled', 'expired', 'rejected'] } }, { ...paid, status: 'refund_due' }, { new: true });
  if (o) io.to(o.token).emit('order', o);
  res.json({ ok: true });
};