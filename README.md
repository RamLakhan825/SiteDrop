# SiteDrop
 
A construction-materials store for contractors, built with **MongoDB, Express, React and Node.js**.
 
A contractor builds an order and sends a **payment link** to the home owner. The owner pays online, and both can **track the delivery live**. This replaces the usual round of phone calls about who pays for what.
 
SiteDrop is an original project. It is not affiliated with any other store, and the name, colours and sample products are placeholders you can change.
 
## Features
 
**Shop**
- Home page with banners, category tiles, top deals and a row per category
- Search with suggestions, category pages and product pages with options
- Cart with stock limits, saved in the browser
- Out-of-stock items cannot be added
 
**Contractor accounts**
- Sign up and log in with phone number and password
- Checkout with a delivery address (the pincode is read from the address)
- Payment link to send to the home owner by WhatsApp, or copy it
- Order history with Track, Reorder, Cancel and delivery OTP
- Upload a photo of a material list (parcha)
- Saved delivery addresses
 
**Home owner (no account needed)**
- Opens the payment link, reviews the items and pays with Razorpay
- Can reject an unpaid order with a reason
- After payment: progress bar, live map while the order is on the way, GST invoice and total spent on the site
 
**Delivery**
- Driver page to mark an order packed or on the way and share live location
- Delivery is completed with a 4-digit OTP
 
**Admin dashboard**
- Live revenue cards, a 7-day chart, orders by status and top products
- Manage orders, products (price, stock, photos), custom quotes, parchas and home page banners
 
**Extras**
- Calculators for cement, tiles, paint and TMT bars
- Custom quote requests for doors, chaukhat and grills
- Stock is held when an order is created and returned if it is cancelled, rejected or expires after 30 minutes
 
## Tech stack
 
| Part | Tools |
|---|---|
| Frontend | React 18, Vite, socket.io-client |
| Backend | Node.js 20+, Express 5, Mongoose, Socket.IO |
| Database | MongoDB (Atlas or local) |
| Payments | Razorpay |
| Security | bcryptjs, JSON Web Tokens, express-rate-limit |
| Uploads | multer (stored in `backend/uploads`) |
 
## Project structure
 
```
conmart/
├── backend/
│   ├── server.js          app, Socket.IO and route setup
│   ├── db.js              MongoDB connection
│   ├── auth.js            register, login, requireAuth
│   ├── middleware.js      requireAdmin, requireDriver
│   ├── models.js          User, Product, Order, Quote, Banner, Parcha
│   ├── stock.js           stock release and order expiry
│   ├── seed.js            sample products
│   ├── makeAdmin.js       creates the admin account
│   └── routes/
│       ├── products.js    catalogue, deals, image upload
│       ├── orders.js      create, list, invoice, cancel, driver updates
│       ├── orderExtras.js reorder, reject, OTP, delivery, site spend
│       ├── payments.js    Razorpay order, verify, webhook
│       ├── extras.js      quotes, banners, calculators, pincode check
│       ├── addresses.js   saved addresses
│       ├── parcha.js      material-list uploads
│       └── stats.js       dashboard figures
└── frontend/
    ├── public/dummy.png   placeholder product image
    └── src/
        ├── App.jsx        page routing, cart, header
        ├── api.js         fetch helper
        ├── useOrder.js    live order hook (Socket.IO)
        ├── ui.jsx         product card and search box
        ├── index.css
        └── pages/         Shop, Cart, Orders, Login, Track, Driver, Tools, Admin
```
 
## Getting started
 
You need Node.js 20 or newer and a MongoDB database. The commands below are for Windows PowerShell, which does not accept `&&`, so run them one per line.
 
### 1. Backend
 
```powershell
cd backend
npm install
```
 
Create `backend/.env`:
 
```
PORT=4000
MONGO_URL=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/sitedrop
JWT_SECRET=use-a-long-random-string
DRIVER_KEY=a-key-you-give-to-drivers
ADMIN_PHONE=9876543210
ADMIN_PASSWORD=change-this-password
PIN_PREFIX=226
DEMO_PAY=true
SELLER_GSTIN=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```
 
Then load the sample products, create the admin account and start the server:
 
```powershell
node --env-file=.env seed.js
node --env-file=.env makeAdmin.js
npm run dev
```
 
Wait for `API on 4000`.
 
### 2. Frontend
 
In a second terminal:
 
```powershell
cd frontend
npm install
npm run dev
```
 
Open http://localhost:5173. Keep both terminals running. The frontend sends `/api`, `/uploads` and `/socket.io` to port 4000 through the proxy in `vite.config.js`.
 
## Environment variables
 
| Name | Purpose |
|---|---|
| `PORT` | Backend port |
| `MONGO_URL` | MongoDB connection string |
| `JWT_SECRET` | Signs login tokens. Changing it logs everyone out |
| `DRIVER_KEY` | Shared key for the driver page. An admin login also works |
| `ADMIN_PHONE`, `ADMIN_PASSWORD` | Used by `makeAdmin.js` to create or reset the admin |
| `PIN_PREFIX` | Deliveries are accepted only for pincodes starting with this (Lucknow is `226`) |
| `DEMO_PAY` | `true` enables the test pay button. Set `false` in production |
| `SELLER_GSTIN` | Printed on invoices |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay API keys. Use test keys while developing |
| `RAZORPAY_WEBHOOK_SECRET` | A secret you choose when adding the webhook in Razorpay |
 
Never commit `.env` to Git, and never paste its contents into chats or issues.
 
## How an order works
 
1. The contractor adds items to the cart and enters a delivery address that includes a six-digit pincode.
2. The server checks the pincode and stock, takes the prices from the database, and creates an order that expires in 30 minutes.
3. The contractor sends the link `/order/<token>` to the owner.
4. The owner pays. The server verifies Razorpay's signature before marking the order as paid.
5. An admin or driver marks it packed, then on the way, and can share location.
6. The contractor gives the driver the OTP from **Orders**, and the driver marks it delivered.
 
Order statuses: `awaiting_payment`, `paid`, `packed`, `on_the_way`, `delivered`, `cancelled`, `expired`, `rejected`, `refund_due`.
 
`refund_due` means money arrived after an order was cancelled or expired. Refund it manually in the Razorpay dashboard.
 
## Razorpay setup
 
1. Create a Razorpay account and switch the dashboard to **Test Mode**.
2. Open **Account and Settings, then API Keys**, generate a key and put both values in `.env`.
3. Restart the backend.
4. Test card: `4111 1111 1111 1111`, any future expiry and any CVV.
5. For the webhook, expose your backend with a tunnel such as ngrok, add `https://<your-tunnel>/api/webhook` under **Webhooks** with the event `order.paid`, and use the same secret as `RAZORPAY_WEBHOOK_SECRET`.
 
While `DEMO_PAY=true` and you run `npm run dev`, a **Test pay** button on the order page marks an order paid without Razorpay.
 
## API overview
 
| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Products | `GET /api/products`, `/categories`, `/deals`, `/:id`; admin: `POST`, `PATCH`, `DELETE`, `POST /:id/image` |
| Orders | `POST /api/orders`, `GET /mine`, `GET /:token`, `/:token/invoice`, `/:token/project`, `/:token/reorder`, `/:token/otp`; `POST /:token/cancel`, `/reject`, `/deliver`; `PATCH /:token` (driver) |
| Payments | `POST /api/payments/:token`, `POST /api/payments/:token/verify`, `POST /api/webhook` |
| Other | `/api/addresses`, `/api/parcha`, `/api/quotes`, `/api/banners`, `/api/calculate/:type`, `/api/pincode/:pin` |
| Admin | `GET /api/stats`, `GET /api/orders/all` |
 
## Pages
 
`/` home, `/products`, `/product/:id`, `/cart`, `/checkout`, `/orders`, `/parcha`, `/tools`, `/login`, `/order/:token` (payment and tracking), `/driver/:token`, `/admin`.
 
There is no Admin link for customers. The admin logs in with the admin phone and password and is taken to `/admin`. The server checks the admin flag on every admin request.
 
## Troubleshooting
 
| Problem | Fix |
|---|---|
| Frontend shows `ECONNREFUSED` or `ECONNRESET` | The backend is not running or is restarting. Check that its terminal shows `API on 4000` |
| MongoDB `SSL alert number 80` | Add your current IP under **Network Access** in Atlas |
| White screen | Open the browser console (F12) and read the red error. Usually a misplaced hook or a file with another file's code in it |
| "Request failed (404) at /something" | That route file is missing or not registered in `server.js` |
| `Order is not defined` and similar | A missing import at the top of the file named in the error |
| Admin pages say "Admin login required" | Log out, log in again, and run `makeAdmin.js` if needed |
| Payment window does not open | Check the Razorpay keys in `.env` and restart the backend |
| Order stays unpaid after paying | The payment was not verified. Check the backend terminal for `Razorpay error` |
 
## Before going live
 
- Set `DEMO_PAY=false`, use live Razorpay keys, and configure the webhook on a real HTTPS address.
- Change `ADMIN_PASSWORD` to a strong one and run `makeAdmin.js` again.
- Use new random values for `JWT_SECRET` and `DRIVER_KEY`.
- Restrict the MongoDB network access to your server and rotate any password that was ever shared.
- Serve the site over HTTPS. Browsers only allow location sharing on HTTPS or `localhost`.
- Set `SELLER_GSTIN` and have an accountant check the invoice format.
- Add privacy, terms, refund and delivery pages.
- Move image uploads to cloud storage, since `backend/uploads` is lost when some hosts restart.
- Delivery is accepted by pincode prefix only. Add a real distance check if you need a 20 km radius.
 
## Not built yet
 
WhatsApp status messages, Hindi language option, refunds from the dashboard, product reviews, discount codes and automated tests.
 