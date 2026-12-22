import { Router } from 'express';
import { Product } from '../models.js';
import { requireAdmin } from '../middleware.js';
import multer from 'multer';
import fs from 'fs';


export const productRouter = Router();
const escape = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


fs.mkdirSync('uploads', { recursive: true });
const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.${types[file.mimetype]}`)
  }),
  fileFilter: (req, file, cb) => cb(null, Object.hasOwn(types, file.mimetype)),
  limits: { fileSize: 2 * 1024 * 1024 }
});

productRouter.get('/deals', async (req, res) => {
  const list = await Product.find({ active: true, $expr: { $gt: ['$mrp', '$price'] } }).lean();
  res.json(list.sort((a, b) => a.price / a.mrp - b.price / b.mrp).slice(0, 12));
});

productRouter.post('/:id/image', requireAdmin, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'JPG, PNG or WebP required' });
  res.json(await Product.findByIdAndUpdate(req.params.id, { image: `/uploads/${req.file.filename}` }, { new: true }));
});

productRouter.get('/', async (req, res) => {
  const { q, category, brand } = req.query;
  const filter = { active: true };
  if (q) filter.name = new RegExp(escape(q), 'i');
  if (category) filter.category = String(category);
  if (brand) filter.brand = String(brand);
  res.json(await Product.find(filter).sort('category name'));
});

productRouter.get('/categories', async (req, res) =>
  res.json(await Product.distinct('category', { active: true })));

productRouter.get('/:id', async (req, res) => {
  const product = await Product.findById(req.params.id).catch(() => null);
  if (!product?.active) return res.status(404).json({ error: 'Not found' });
  const options = product.group ? await Product.find({ group: product.group, active: true }) : [];
  res.json({ product, options });
});

productRouter.post('/', requireAdmin, async (req, res) =>
  res.status(201).json(await Product.create(req.body)));

productRouter.patch('/:id', requireAdmin, async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })));

productRouter.delete('/:id', requireAdmin, async (req, res) => {
  await Product.findByIdAndUpdate(req.params.id, { active: false });
  res.json({ ok: true });
});