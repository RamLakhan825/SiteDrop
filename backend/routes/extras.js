import { Router } from 'express';
import { Quote, Banner } from '../models.js';
import { requireAdmin } from '../middleware.js';
import { upload } from './products.js';

export const extraRouter = Router();

extraRouter.get('/pincode/:pin', (req, res) =>
  res.json({ serviceable: /^\d{6}$/.test(req.params.pin) && req.params.pin.startsWith(process.env.PIN_PREFIX) }));

// custom doors, chaukhat and grills
extraRouter.post('/quotes', async (req, res) => {
  const { name, phone, details } = req.body ?? {};
  if (!name || !/^\d{10}$/.test(phone) || !details) return res.status(400).json({ error: 'Name, phone and details required' });
  await Quote.create({ name, phone, details });
  res.status(201).json({ ok: true });
});

extraRouter.get('/quotes', requireAdmin, async (req, res) => res.json(await Quote.find().sort('-createdAt')));

extraRouter.patch('/quotes/:id', requireAdmin, async (req, res) => {
  const { status } = req.body ?? {};
  if (!['new', 'contacted', 'quoted', 'closed'].includes(status)) return res.status(400).json({ error: 'Bad status' });
  res.json(await Quote.findByIdAndUpdate(req.params.id, { status }, { new: true }));
});

// rough estimates, metric units
const calculators = {
  cement: ({ volume }) => ({ bags: Math.ceil(volume * 8.1) }), // M20 concrete, m³
  tiles: ({ area, tileArea }) => ({ tiles: Math.ceil(area / tileArea * 1.1) }), // 10% wastage
  paint: ({ area, coats = 2 }) => ({ litres: Math.ceil(area * coats / 10) }),
  tmt: ({ diameter, length }) => ({ kg: Math.ceil(diameter ** 2 / 162 * length) })
};

extraRouter.get('/calculate/:type', (req, res) => {
  const input = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, Number(v)]));
  const run = Object.hasOwn(calculators, req.params.type) && calculators[req.params.type];
  const result = run && Object.values(input).every(v => v > 0) && run(input);
  result && Object.values(result).every(Number.isFinite)
    ? res.json(result) : res.status(400).json({ error: 'Check your values' });
});

// home page banners
extraRouter.get('/banners', async (req, res) => res.json(await Banner.find({ active: true })));

extraRouter.post('/banners', requireAdmin, upload.single('image'), async (req, res) => {
  const image = req.file ? `/uploads/${req.file.filename}` : req.body?.image;
  if (!image) return res.status(400).json({ error: 'Choose an image' });
  res.status(201).json(await Banner.create({ image, link: req.body?.link }));
});

extraRouter.delete('/banners/:id', requireAdmin, async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});