import mongoose from 'mongoose';
import crypto from 'crypto';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  name: String, phone: { type: String, unique: true }, passwordHash: String,
  addresses: [{ label: String, site: String, pincode: String, lat: Number, lng: Number }],
  isAdmin: { type: Boolean, default: false }
}));

export const Product = model('Product', new Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  mrp: Number, brand: String, image: String, group: String,
  gstRate: { type: Number, default: 18 },
  active: { type: Boolean, default: true },
  stock: { type: Number, default: 100, min: 0 }
}));

export const Order = model('Order', new Schema({
  contractor: { type: Schema.Types.ObjectId, ref: 'User' },
  token: { type: String, unique: true },
  site: String, pincode: String,
  items: [{ productId: Schema.Types.ObjectId, name: String, price: Number, qty: Number, gstRate: Number }],
  total: Number,
  status: { type: String, default: 'awaiting_payment' },
  rejectReason: String,
  otp: { type: String, select: false, default: () => String(crypto.randomInt(1000, 10000)) },
  expiresAt: Date, paidAt: Date,
  razorpayOrderId: String, razorpayPaymentId: String,
  location: { lat: Number, lng: Number }
}, { timestamps: true }));

export const Quote = model('Quote', new Schema({
  name: String, phone: String, details: String, status: { type: String, default: 'new' }
}, { timestamps: true }));

export const Banner = model('Banner', new Schema({ image: String, link: String, active: { type: Boolean, default: true } }));

export const Parcha = model('Parcha', new Schema({
  contractor: { type: Schema.Types.ObjectId, ref: 'User' },
  image: String, note: String, status: { type: String, default: 'new' }
}, { timestamps: true }));