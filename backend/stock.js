import { Order, Product } from './models.js';

export const release = async items => {
  for (const i of items) await Product.updateOne({ _id: i.productId }, { $inc: { stock: i.qty } });
};

export async function close(filter, status) {
  const o = await Order.findOneAndUpdate({ ...filter, status: 'awaiting_payment' }, { status }, { new: true });
  if (o) await release(o.items);
  return o;
}

export const expireOrders = io => setInterval(async () => {
  try {
    for (const { _id } of await Order.find({ status: 'awaiting_payment', expiresAt: { $lt: new Date() } })) {
      const o = await close({ _id }, 'expired');
      if (o) io.to(o.token).emit('order', o);
    }
  } catch (e) { console.error(e); }
}, 60000);