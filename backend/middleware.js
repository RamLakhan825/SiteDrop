// import jwt from 'jsonwebtoken';
// import { User } from './models.js';

// async function isAdmin(req) {
//   try {
//     const id = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET).id;
//     return !!(await User.exists({ _id: id, isAdmin: true }));
//   } catch {
//     return false;
//   }
// }

// export const requireAdmin = async (req, res, next) =>
//   (await isAdmin(req)) ? next() : res.status(401).json({ error: 'Admin login required' });

// // a driver can use the shared driver key, and an admin needs no key at all
// export const requireDriver = async (req, res, next) => {
//   if (process.env.DRIVER_KEY && req.get('x-admin-key') === process.env.DRIVER_KEY) return next();
//   if (await isAdmin(req)) return next();
//   res.status(401).json({ error: 'Log in as admin or enter the driver key' });
// };

import jwt from 'jsonwebtoken';
import { User } from './models.js';

async function isAdmin(req) {
  try {
    const id = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET).id;
    return !!(await User.exists({ _id: id, isAdmin: true }));
  } catch (e) {
    console.error('Admin check failed:', e.message);
    return false;
  }
}

export const requireAdmin = async (req, res, next) =>
  (await isAdmin(req)) ? next() : res.status(401).json({ error: 'Admin login required' });

// a driver can use the shared driver key, and an admin needs no key at all
export const requireDriver = async (req, res, next) => {
  if (process.env.DRIVER_KEY && req.get('x-admin-key') === process.env.DRIVER_KEY) return next();
  if (await isAdmin(req)) return next();
  res.status(401).json({ error: 'Log in as admin or enter the driver key' });
};