import { Router } from 'express';
import { User } from '../models.js';
import { requireAuth } from '../auth.js';

export const addressRouter = Router();
addressRouter.use(requireAuth);

addressRouter.get('/', async (req, res) => res.json((await User.findById(req.userId)).addresses));

addressRouter.post('/', async (req, res) => {
  const { label, site, pincode, lat, lng } = req.body ?? {};
  const u = await User.findByIdAndUpdate(req.userId, { $push: { addresses: { label, site, pincode, lat, lng } } }, { new: true });
  res.status(201).json(u.addresses);
});

addressRouter.delete('/:id', async (req, res) => {
  const u = await User.findByIdAndUpdate(req.userId, { $pull: { addresses: { _id: req.params.id } } }, { new: true });
  res.json(u.addresses);
});