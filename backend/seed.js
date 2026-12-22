import mongoose from 'mongoose';
import { connectDB } from './db.js';
import { Product } from './models.js';

await connectDB();
await Product.deleteMany();
await Product.insertMany([
  ['PPC cement 50 kg', 'Cement', 385, 420], ['OPC cement 50 kg', 'Cement', 400, 430],
  ['TMT bar 12 mm', 'Steel', 720, 800], ['Red bricks (100)', 'Masonry', 850, 950],
  ['CPVC pipe 3 m', 'Plumbing', 320, 637], ['Ball valve', 'Plumbing', 97, 168],
  ['FR wire 90 m', 'Electrical', 2056, 3808], ['Junction box', 'Electrical', 49, 90],
  ['Exterior paint 4 L', 'Paint', 1100, 1500], ['Tile adhesive 20 kg', 'Tiling', 340, 450]
].map(([name, category, price, mrp]) => ({ name, category, price, mrp })));
console.log('Seeded', await Product.countDocuments());
await mongoose.disconnect();