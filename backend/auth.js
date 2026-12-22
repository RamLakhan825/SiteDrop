import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';

export const authRouter = Router();
const sign = u => ({ token: jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' }), name: u.name, isAdmin: !!u.isAdmin });

authRouter.post('/register', async (req, res) => {
  const { name, phone, password } = req.body ?? {};
  if (!name || !/^\d{10}$/.test(phone) || typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ error: 'Name, 10-digit phone and 8+ character password required' });
  if (await User.exists({ phone })) return res.status(409).json({ error: 'Phone already registered' });
  const user = await User.create({ name, phone, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json(sign(user));
});

authRouter.post('/login', async (req, res) => {
  const { phone, password } = req.body ?? {};
  const user = await User.findOne({ phone: String(phone) });
  if (!user || !await bcrypt.compare(String(password), user.passwordHash))
    return res.status(401).json({ error: 'Wrong phone or password' });
  res.json(sign(user));
});

export function requireAuth(req, res, next) {
  try {
    req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}