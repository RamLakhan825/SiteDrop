import { Router } from 'express';
import { Parcha } from '../models.js';
import { requireAuth } from '../auth.js';
import { requireAdmin } from '../middleware.js';
import { upload } from './products.js';

export const parchaRouter = Router();

parchaRouter.post('/', requireAuth, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'JPG, PNG or WebP required' });
  res.status(201).json(await Parcha.create({
    contractor: req.userId, image: `/uploads/${req.file.filename}`, note: req.body?.note
  }));
});

parchaRouter.get('/', requireAdmin, async (req, res) =>
  res.json(await Parcha.find().populate('contractor', 'name phone').sort('-createdAt')));