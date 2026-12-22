import { Router } from 'express';
import { Order, Quote, Parcha, Product } from '../models.js';
import { requireAdmin } from '../middleware.js';

export const statsRouter = Router();
const PAID = { paidAt: { $ne: null }, status: { $in: ['paid', 'packed', 'on_the_way', 'delivered'] } };
const DAY = 864e5;
const dayKey = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

statsRouter.get('/', requireAdmin, async (req, res) => {
  const [totals, daily, top, statuses, newQuotes, newParchas, lowStock, recent] = await Promise.all([
    Order.aggregate([{ $match: PAID }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { ...PAID, paidAt: { $gte: new Date(Date.now() - 7 * DAY) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt', timezone: 'Asia/Kolkata' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([{ $match: PAID }, { $unwind: '$items' },
      { $group: { _id: '$items.name', qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.qty', '$items.price'] } } } },
      { $sort: { revenue: -1 } }, { $limit: 5 }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Quote.countDocuments({ status: 'new' }),
    Parcha.countDocuments({ status: 'new' }),
    Product.countDocuments({ active: true, stock: { $lt: 10 } }),
    Order.find().sort('-createdAt').limit(5)
  ]);
  const byDay = Object.fromEntries(daily.map(d => [d._id, d]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = dayKey(Date.now() - (6 - i) * DAY);
    return { day, revenue: byDay[day]?.revenue || 0, orders: byDay[day]?.orders || 0 };
  });
  res.json({
    revenue: totals[0]?.revenue || 0, orders: totals[0]?.orders || 0, today: days[6],
    days, top, statuses, newQuotes, newParchas, lowStock, recent
  });
});