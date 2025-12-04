# Crazy Dragon API# 🐉 Crazy Dragon API# 🐉 Crazy Dragon API



Backend REST API for Crazy Dragon food delivery platform.



## Tech StackProfessional REST API for a modern food delivery platform. Built with Node.js, Express, MongoDB, and Socket.IO.RESTful API server for Crazy Dragon food delivery platform built with Node.js, Express, MongoDB, and Socket.IO.



- Node.js & Express.js

- MongoDB & Mongoose

- JWT Authentication[![Node.js](https://img.shields.io/badge/Node.js-16+-green.svg)](https://nodejs.org/)---

- Stripe Payment Gateway

- Socket.IO (Real-time)[![Express](https://img.shields.io/badge/Express-4.x-blue.svg)](https://expressjs.com/)

- Cloudinary (Image Storage)

[![MongoDB](https://img.shields.io/badge/MongoDB-5.0+-success.svg)](https://www.mongodb.com/)

## Quick Start



```bash

# Install dependencies---## 📋 Table of Contents

npm install



# Create .env file

cp .env.example .env## 📋 Table of Contents- [Features](#-features)



# Seed database- [Tech Stack](#-tech-stack)

npm run seed

- [Features](#-features)- [Quick Start](#-quick-start)

# Start server

npm start- [Tech Stack](#-tech-stack)- [Project Structure](#-project-structure)

```

- [Quick Start](#-quick-start)- [Environment Setup](#-environment-setup)

## Environment Variables

- [API Documentation](#-api-documentation)- [API Endpoints](#-api-endpoints)

```env

PORT=5050- [Environment Configuration](#-environment-configuration)- [Authentication](#-authentication)

MONGO_URI=mongodb://localhost:27017/crazy-dragon

JWT_ACCESS_KEY=your_secret_key- [Database Seeding](#-database-seeding)- [Payment Integration](#-payment-integration)

STRIPE_SECRET_KEY=sk_test_xxx

CLOUDINARY_CLOUD_NAME=your_cloud_name- [Deployment](#-deployment)- [Deployment](#-deployment)

CLIENT_URL=http://localhost:5173

```



## API Endpoints------



### Authentication

- `POST /api/v1/auth/register` - Register user

- `POST /api/v1/auth/login` - Login user## ✨ Features## ✨ Features

- `GET /api/v1/auth/logout` - Logout user



### Products

- `GET /api/v1/products` - Get all products### Authentication & Security### Core Functionality

- `GET /api/v1/products/:id` - Get single product

- `POST /api/v1/products` - Create product (Admin)- JWT-based authentication with httpOnly cookies- 🔐 JWT-based authentication with httpOnly cookies



### Cart- OAuth 2.0 integration (Google, Facebook)- 🌐 OAuth integration (Google, Facebook)

- `GET /api/v1/cart` - Get user cart

- `POST /api/v1/cart/add` - Add to cart- Role-based access control (Customer, Admin, Super Admin)- 💳 Stripe payment processing (iDEAL, Cards, Apple Pay, Google Pay)

- `DELETE /api/v1/cart/clear` - Clear cart

- Password encryption with bcrypt- 🏪 Multi-store management with geospatial queries

### Orders

- `POST /api/v1/orders` - Create order- Secure password reset via email- 📍 Location-based delivery validation

- `GET /api/v1/orders/orders` - Get user orders

- `GET /api/v1/orders/:id` - Get order details- 🔔 Real-time notifications via Socket.IO



### Payment### Product Management- 📦 Product inventory management

- `POST /api/v1/payment/create-intent` - Create payment

- `POST /api/v1/payment/webhook` - Stripe webhook- Full product catalog with categories- 📋 Comprehensive order processing system



### Reviews- Product variations and customizations- 👥 User management with role-based access control

- `POST /api/v1/reviews` - Create review

- `GET /api/v1/reviews/product/:id` - Get product reviews- Recommended add-ons system- 📊 Analytics and reporting

- `GET /api/v1/reviews/admin/all` - Get all reviews (Admin)

- Image upload and management via Cloudinary- 🖼️ Image upload via Cloudinary

## Features

- Stock tracking and inventory management- 📧 Email notifications

- User authentication with JWT

- Product catalog with categories- Search and filtering capabilities- 💰 Digital wallet system

- Shopping cart management

- Order processing- ⭐ Product review system with admin moderation

- Stripe payment integration

- Product reviews & ratings### Order System

- Real-time notifications

- Admin dashboard- Complete order lifecycle management### Product Management

- Store management

- Wallet system- Real-time order status updates via Socket.IO- Full product catalog with categories



## License- Delivery and collection options- Recommended addons (product-based suggestions)



All rights reserved © 2025 Crazy Dragon- Scheduled orders with time slots- Product search and filtering


- Dynamic service fees and tax rates- Featured products support

- Order history and tracking- Stock management

- Dynamic pricing with discounts

### Payment Processing

- Stripe integration with multiple payment methods:### Shopping Cart

  - iDEAL (Dutch bank payments)- Persistent cart per user

  - Credit/Debit Cards- Add items with full customization

  - Apple Pay & Google Pay- Special instructions/notes support

- Cash on delivery option- Automatic price calculation

- Digital wallet system- Delivery fee calculation

- Secure webhook handling

- Automatic payment confirmation### Order Management

- Create orders from cart

### Store Management- Delivery & Collection options

- Multi-store support- Schedule collection time or ASAP

- Geospatial delivery validation- Order status tracking (pending → confirmed  → delivered)

- Location-based store finder- Order history and details

- Configurable delivery zones- Cancel order functionality

- Operating hours management- Real-time order updates

- Store settings and customization

### Payment System

### Review System- Multiple payment methods (Stripe, Cash, Wallet)

- Customer product reviews- Secure payment intent creation

- Admin moderation (activate/deactivate)- Payment confirmation via webhooks

- Admin response functionality- Refund processing

- Verified purchase badges- Payment history

- Rating aggregation and display- Wallet transactions



### Additional Features---

- Real-time notifications

- Email notifications for orders## 🛠 Tech Stack

- Analytics and reporting

- User wallet with transaction history- **Node.js** v16+ - Runtime environment

- Thermal printer integration for receipts- **Express.js** - Web framework

- Comprehensive error handling- **MongoDB** - NoSQL database

- Request logging and monitoring- **Mongoose** - ODM for MongoDB

- **Socket.IO** - Real-time WebSocket server

---- **Passport.js** - Authentication middleware

- **JWT** - Token-based authentication

## 🛠 Tech Stack- **Stripe** - Payment processing

- **Cloudinary** - Image storage and management

**Backend Framework:**- **Nodemailer** - Email service

- Node.js v16+- **Bcrypt** - Password hashing

- Express.js v4.x- **Cookie-parser** - Cookie handling

- **CORS** - Cross-origin resource sharing

**Database:**

- MongoDB v5.0+---

- Mongoose ODM

## 🚀 Quick Start

**Authentication:**

- JSON Web Tokens (JWT)### Controllers (4 new)

- Passport.js

- OAuth 2.0### Prerequisites```



**Payment:**controller/

- Stripe API

- Node.js v16 or higher├── productController.js  - Product & category operations

**Real-time Communication:**

- Socket.IO- MongoDB (local or Atlas)├── cartController.js     - Cart management



**File Storage:**- npm or yarn├── orderController.js    - Order processing

- Cloudinary

└── paymentController.js  - Stripe payment integration

**Email:**

- Nodemailer### Installation```



**Other Libraries:**

- bcryptjs - Password hashing

- cookie-parser - Cookie handling1. **Install dependencies**### Routes (4 new)

- cors - Cross-origin resource sharing

- dotenv - Environment configuration```bash```

- express-validator - Input validation

- http-errors - HTTP error handlingnpm installroutes/



---```├── productRouter.js  - /api/v1/products/* & /api/v1/categories/*



## 🚀 Quick Start├── cartRouter.js     - /api/v1/cart/*



### Prerequisites2. **Setup environment variables**├── orderRouter.js    - /api/v1/orders/*



- Node.js v16 or higher└── paymentRouter.js  - /api/v1/payment/*

- MongoDB v5.0 or higher

- npm or yarn package managerCreate `.env` file:```



### Installation```env



1. **Clone the repository**# Server Configuration### Middleware (1 new)



```bashPORT=5050```

git clone https://github.com/DEVELOPERxSAJIB/crazydragonapi.git

cd crazydragonapiNODE_ENV=developmentmiddleware/

```

CLIENT_URL=http://localhost:5173└── isAdmin.js  - Admin role verification

2. **Install dependencies**

```

```bash

npm install# Database

```

MONGO_URI=mongodb://localhost:27017/crazy-dragon### Utilities (1 new)

3. **Configure environment variables**

```

Create a `.env` file in the root directory (see [Environment Configuration](#-environment-configuration))

# JWT Secretsutils/

4. **Seed the database**

JWT_ACCESS_KEY=your_super_secret_access_key_here└── validateVoucher.js  - Voucher validation logic

```bash

# Seed storesJWT_REFRESH_KEY=your_super_secret_refresh_key_here```

node seeds/storeSeeder.js



# Seed all data (categories, products, users)

node seed.js# OAuth - Google### Documentation (4 files)

```

GOOGLE_CLIENT_ID=your_google_client_id```

5. **Start the server**

GOOGLE_CLIENT_SECRET=your_google_client_secretcrazy-dragon-api/

```bash

# Development mode with hot reload├── API_DOCUMENTATION.md      - Complete API reference

npm run dev

# OAuth - Facebook├── IMPLEMENTATION_SUMMARY.md - Architecture & features

# Production mode

npm startFACEBOOK_APP_ID=your_facebook_app_id├── QUICK_START.md           - Setup guide

```

FACEBOOK_APP_SECRET=your_facebook_app_secret└── .env.example             - Environment variables template

6. **Verify the server**



```bash

curl http://localhost:5050/health# Stripe Paymentcrazy-dragon/

```

STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key└── CHECKLIST.md  - Implementation checklist

Server should be running at `http://localhost:5050`

STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret```

---



## 📚 API Documentation

# Cloudinary### Scripts

### Base URL

CLOUDINARY_CLOUD_NAME=your_cloud_name```

```

http://localhost:5050/api/v1CLOUDINARY_API_KEY=your_api_keyseed.js  - Database seeding with 5 categories & 11 products

```

CLOUDINARY_API_SECRET=your_api_secret```

### Main Endpoints



**Authentication**

```# Email Configuration## 🔢 By The Numbers

POST   /auth/register          - Register new user

POST   /auth/login             - Login userEMAIL_USER=your_email@gmail.com

GET    /auth/logout            - Logout user

POST   /auth/forgot-password   - Request password resetEMAIL_PASS=your_app_specific_password- **40+** API endpoints

POST   /auth/reset-password    - Reset password

GET    /auth/google            - Google OAuth login```- **4** new database models

GET    /auth/facebook          - Facebook OAuth login

```- **4** new controllers



**Products**3. **Seed the database**- **6** payment methods supported

```

GET    /products               - Get all products```bash- **5** sample categories

GET    /products/:id           - Get single product

POST   /products               - Create product (Admin)# Seed stores- **11** sample products

PUT    /products/:id           - Update product (Admin)

DELETE /products/:id           - Delete product (Admin)node seeds/storeSeeder.js- **8** order statuses

```

- **3** documentation files

**Cart**

```# Seed all data (users, products, categories)- **1** complete payment integration

GET    /cart                   - Get user cart

POST   /cart/add               - Add item to cartnode seed.js

PUT    /cart/update/:id        - Update cart item

DELETE /cart/remove/:id        - Remove cart item```## 📊 API Endpoints Overview

DELETE /cart/clear             - Clear cart

```



**Orders**4. **Start the server**### Products & Categories (Public)

```

GET    /orders/orders          - Get user orders```bash```

GET    /orders/:id             - Get order details

POST   /orders                 - Create order# Development mode (with nodemon)GET  /api/v1/products              - All products (with filters)

PUT    /orders/:id/cancel      - Cancel order

GET    /orders/all/orders      - Get all orders (Admin)npm run devGET  /api/v1/products/:id          - Single product

```

GET  /api/v1/products/category/:slug - Products by category

**Payment**

```# Production modeGET  /api/v1/categories            - All categories

POST   /payment/create-intent  - Create payment intent

POST   /payment/confirm        - Confirm paymentnpm start```

POST   /payment/webhook        - Stripe webhook

GET    /payment/methods        - Get payment methods```

```

### Cart (Authenticated)

**Reviews**

```5. **Verify server is running**```

GET    /reviews/product/:id    - Get product reviews

POST   /reviews                - Create review```bashGET    /api/v1/cart               - Get user cart

PUT    /reviews/:id            - Update review

DELETE /reviews/:id            - Delete reviewcurl http://localhost:5050/healthPOST   /api/v1/cart/add          - Add to cart

GET    /reviews/admin/all      - Get all reviews (Admin)

PATCH  /reviews/:id/toggle-status - Toggle review status (Admin)```PUT    /api/v1/cart/update/:id   - Update quantity

```

DELETE /api/v1/cart/remove/:id   - Remove item

**Stores**

```Server should be running on http://localhost:5050DELETE /api/v1/cart/clear        - Clear cart

GET    /stores                 - Get all stores

GET    /stores/:id             - Get store by ID```

POST   /stores/nearest         - Find nearest store

POST   /stores/validate-delivery - Validate delivery address---

```

### Orders (Authenticated)

**Users**

```## 📁 Project Structure```

GET    /users/profile          - Get user profile

PUT    /users/profile          - Update profilePOST   /api/v1/orders             - Create order

GET    /users/admin/all        - Get all users (Admin)

``````GET    /api/v1/orders/orders   - User's orders



For complete API documentation with request/response examples, see the Postman collection in the `docs/` folder.crazy-dragon-api/GET    /api/v1/orders/:id         - Order details



---├── config/PUT    /api/v1/orders/:id/cancel  - Cancel order



## ⚙️ Environment Configuration│   ├── connectDB.js           # MongoDB connection```



Create a `.env` file in the root directory with the following variables:│   └── passport.js            # OAuth strategies



```env├── controller/### Payment (Authenticated)

# Server Configuration

PORT=5050│   ├── authController.js      # Authentication logic```

NODE_ENV=development

CLIENT_URL=http://localhost:5173│   ├── productController.js   # Product CRUDPOST   /api/v1/payment/create-intent  - Create Stripe payment



# Database│   ├── orderController.js     # Order managementPOST   /api/v1/payment/confirm        - Confirm payment

MONGO_URI=mongodb://localhost:27017/crazy-dragon

│   ├── storeController.js     # Store operationsGET    /api/v1/payment/methods        - Available methods

# JWT Secrets

JWT_ACCESS_KEY=your_jwt_access_secret_key_here│   ├── paymentController.js   # Payment processingPOST   /api/v1/payment/webhook        - Stripe webhook

JWT_REFRESH_KEY=your_jwt_refresh_secret_key_here

│   ├── userController.js      # User management```

# OAuth - Google

GOOGLE_CLIENT_ID=your_google_client_id│   ├── cartController.js      # Shopping cart

GOOGLE_CLIENT_SECRET=your_google_client_secret

│   ├── reviewController.js    # Product reviews### Admin Only

# OAuth - Facebook

FACEBOOK_APP_ID=your_facebook_app_id│   ├── walletController.js    # Wallet operations```

FACEBOOK_APP_SECRET=your_facebook_app_secret

│   ├── analyticsController.js # Analytics dataPOST   /api/v1/admin/products        - Create product

# Stripe Payment

STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key│   └── notificationController.jsPUT    /api/v1/admin/products/:id    - Update product

STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

├── middleware/DELETE /api/v1/admin/products/:id    - Delete product

# Cloudinary

CLOUDINARY_CLOUD_NAME=your_cloud_name│   ├── tokenVerifyed.js       # Auth middlewarePOST   /api/v1/admin/categories      - Create category

CLOUDINARY_API_KEY=your_api_key

CLOUDINARY_API_SECRET=your_api_secret│   └── isAdmin.js             # Admin guardGET    /api/v1/orders/all/orders     - All orders



# Email Configuration├── models/POST   /api/v1/payment/refund        - Process refund

EMAIL_USER=your_email@gmail.com

EMAIL_PASS=your_app_password│   ├── User.js                # User schema```

```

│   ├── Product.js             # Product schema

### Generating JWT Secrets

│   ├── Order.js               # Order schema## 🔧 Technologies Used

```bash

node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"│   ├── Store.js               # Store schema

```

│   ├── Cart.js                # Cart schema- **Node.js & Express** - Backend framework

---

│   ├── Review.js              # Review schema- **MongoDB & Mongoose** - Database

## 🌱 Database Seeding

│   ├── Wallet.js              # Wallet schema- **Stripe** - Payment processing

### Seed Stores

│   ├── Category.js            # Category schema- **JWT** - Authentication

```bash

node seeds/storeSeeder.js│   └── Notification.js        # Notification schema- **Nodemailer** - Email notifications

```

├── routes/- **bcryptjs** - Password hashing

Creates initial store configuration with:

- Store locations with GPS coordinates│   ├── authRouter.js          # Auth endpoints

- Delivery settings and zones

- Operating hours│   ├── productRouter.js       # Product endpoints## 🎯 Order Flow Example

- Contact information

│   ├── orderRouter.js         # Order endpoints

### Seed Complete Database

│   ├── storeRouter.js         # Store endpoints```

```bash

node seed.js│   ├── paymentRouter.js       # Payment endpoints1. Browse Products → GET /api/v1/products

```

│   ├── userRouter.js          # User endpoints2. Add to Cart → POST /api/v1/cart/add

Seeds:

- 5 product categories (Burgers, Sandwiches, Chicken, Sides, Drinks)│   ├── cartRouter.js          # Cart endpoints3. View Cart → GET /api/v1/cart

- 11 sample products with images

- Admin user (email: admin@example.com, password: admin123)│   ├── reviewRouter.js        # Review endpoints4. Login/Register → POST /api/v1/auth/login

- Sample orders for testing

│   ├── walletRouter.js        # Wallet endpoints5. Create Order → POST /api/v1/orders

---

│   ├── analyticsRouter.js     # Analytics endpoints6. Create Payment → POST /api/v1/payment/create-intent

## 🚀 Deployment

│   └── notificationRouter.js  # Notification endpoints7. Complete Payment → (Stripe Elements on frontend)

### Production Checklist

├── seeds/8. Confirm Payment → POST /api/v1/payment/confirm

- [ ] Set `NODE_ENV=production` in environment variables

- [ ] Use production MongoDB database (MongoDB Atlas recommended)│   └── storeSeeder.js         # Store data seeder9. Order Confirmed → Status updated to "confirmed"

- [ ] Generate and set strong JWT secrets

- [ ] Configure production OAuth redirect URIs├── utils/```

- [ ] Set up Stripe webhook with production URL

- [ ] Enable HTTPS│   ├── sendEmail.js           # Email utility

- [ ] Configure secure cookie options

- [ ] Set CORS for production domain│   ├── validateVoucher.js     # Voucher validation## 📦 Sample Data Included

- [ ] Set up error logging and monitoring

- [ ] Configure database backups│   └── verifyResetToken.js    # Token verification

- [ ] Set up environment variables on hosting platform

├── public/Running `npm run seed` creates:

### Recommended Hosting Platforms

│   └── images/

- **Heroku** - Easy deployment with add-ons

- **DigitalOcean** - Full control with App Platform│       └── products/          # Uploaded product images### Categories (5)

- **AWS EC2** - Scalable cloud hosting

- **Railway** - Modern deployment platform├── app.js                     # Express app configuration1. Burgers

- **Render** - Simple and fast deployment

├── server.js                  # Server entry point2. Sandwiches

### Docker Deployment

├── seed.js                    # Main seeder3. Chicken

```dockerfile

FROM node:16-alpine└── package.json               # Dependencies4. Sides

WORKDIR /app

COPY package*.json ./```5. Drinks

RUN npm ci --only=production

COPY . .

EXPOSE 5050

CMD ["node", "server.js"]---### Products (11)

```

1. **Smash Beef Burger** (€11.75) - with menu options & addons

Build and run:

## ⚙️ Environment Setup2. **Classic Cheeseburger** (€9.50)

```bash

docker build -t crazy-dragon-api .3. **Chicken Sub Sandwich** (€12.50)

docker run -p 5050:5050 --env-file .env crazy-dragon-api

```### Required Environment Variables4. **Crispy Chicken Wings** (€10.95)



---5. **Grilled Chicken Breast** (€13.50)



## 🧪 Testing| Variable | Description | Example |6. **Chips** (€3.00)



### Manual Testing|----------|-------------|---------|7. **6 Mozzarella Sticks** (€4.70)



```bash| `PORT` | Server port | `5050` |8. **Onion Rings** (€3.50)

# Health check

curl http://localhost:5050/health| `NODE_ENV` | Environment | `development` or `production` |9. **Coca-Cola 330ml** (€2.55)



# Get products| `CLIENT_URL` | Frontend URL | `http://localhost:5173` |10. **Coca-Cola Zero Sugar 330ml** (€2.55)

curl http://localhost:5050/api/v1/products

| `MONGO_URI` | MongoDB connection | `mongodb://localhost:27017/crazy-dragon` |11. **Fanta Orange 330ml** (€2.55)

# Login (save the cookie)

curl -X POST http://localhost:5050/api/v1/auth/login \| `JWT_ACCESS_KEY` | JWT access token secret | Random string (32+ chars) |

  -H "Content-Type: application/json" \

  -d '{"email":"admin@example.com","password":"admin123"}' \| `JWT_REFRESH_KEY` | JWT refresh token secret | Random string (32+ chars) |## 🚀 Quick Start

  -c cookies.txt

| `GOOGLE_CLIENT_ID` | Google OAuth ID | From Google Console |

# Protected route (use saved cookie)

curl http://localhost:5050/api/v1/users/profile \| `GOOGLE_CLIENT_SECRET` | Google OAuth secret | From Google Console |```bash

  -b cookies.txt

```| `FACEBOOK_APP_ID` | Facebook App ID | From Facebook Developers |# 1. Install dependencies



### Stripe Testing| `FACEBOOK_APP_SECRET` | Facebook App secret | From Facebook Developers |cd crazy-dragon-api



Use these test cards:| `STRIPE_SECRET_KEY` | Stripe secret key | `sk_test_...` |npm install

- **Success:** 4242 4242 4242 4242

- **Declined:** 4000 0000 0000 0002| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | `whsec_...` |

- **3D Secure:** 4000 0027 6000 3184

| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Your cloud name |# 2. Create .env file (see .env.example)

---

| `CLOUDINARY_API_KEY` | Cloudinary API key | From Cloudinary dashboard |

## 📁 Project Structure

| `CLOUDINARY_API_SECRET` | Cloudinary API secret | From Cloudinary dashboard |# 3. Seed database

```

crazydragonapi/| `EMAIL_USER` | Email address | `your_email@gmail.com` |npm run seed

├── config/              # Configuration files

│   ├── connectDB.js     # MongoDB connection| `EMAIL_PASS` | Email app password | Gmail app password |

│   ├── passport.js      # OAuth strategies

│   └── cloudinary.js    # Cloudinary setup# 4. Start server

├── controller/          # Route controllers

│   ├── authController.js### Generating JWT Secretsnpm start

│   ├── productController.js

│   ├── orderController.js```

│   ├── cartController.js

│   ├── paymentController.js```bash

│   ├── storeController.js

│   ├── reviewController.js# Generate random secret keysServer runs on: `http://localhost:5050`

│   ├── userController.js

│   ├── walletController.jsnode -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

│   ├── notificationController.js

│   └── analyticsController.js```## 📚 Documentation Files

├── middleware/          # Custom middleware

│   ├── tokenVerifyed.js

│   ├── isAdmin.js

│   └── upload.js---1. **QUICK_START.md** - Step-by-step setup instructions

├── models/             # Mongoose schemas

│   ├── User.js2. **API_DOCUMENTATION.md** - Complete endpoint reference with examples

│   ├── Product.js

│   ├── Category.js## 📚 API Endpoints3. **IMPLEMENTATION_SUMMARY.md** - Architecture details and features

│   ├── Cart.js

│   ├── Order.js4. **CHECKLIST.md** - Implementation progress tracker

│   ├── Store.js

│   ├── Review.js### Base URL

│   ├── Wallet.js

│   └── Notification.js```## ✅ What's Complete

├── routes/             # API routes

│   ├── authRouter.jshttp://localhost:5050/api/v1

│   ├── productRouter.js

│   ├── orderRouter.js```- ✅ All backend models

│   ├── cartRouter.js

│   ├── paymentRouter.js- ✅ All backend controllers

│   ├── storeRouter.js

│   ├── reviewRouter.js### Authentication Endpoints- ✅ All backend routes

│   ├── userRouter.js

│   ├── walletRouter.js- ✅ Stripe payment integration

│   ├── notificationRouter.js

│   └── analyticsRouter.js```http- ✅ Admin role system

├── seeds/              # Database seeders

│   └── storeSeeder.jsPOST   /auth/register          # Register new user- ✅ Sample data seeding

├── utils/              # Utility functions

│   ├── sendEmail.jsPOST   /auth/verify            # Verify email token- ✅ Complete documentation

│   ├── cloudinaryUpload.js

│   ├── socketManager.jsPOST   /auth/login             # Login user- ✅ Error handling

│   ├── thermalPrinter.js

│   └── validateVoucher.jsGET    /auth/logout            # Logout user- ✅ Authentication & authorization

├── public/             # Static files

│   └── images/POST   /auth/forgot-password   # Request password reset

├── app.js             # Express app configuration

├── server.js          # Server entry pointPOST   /auth/reset-password    # Reset password## ⏳ What's Next (Frontend)

├── seed.js            # Main database seeder

└── package.json       # DependenciesGET    /auth/google            # Google OAuth login

```

GET    /auth/google/callback   # Google OAuth callback1. Install Stripe on frontend: `npm install @stripe/stripe-js @stripe/react-stripe-js`

---

GET    /auth/facebook          # Facebook OAuth login2. Create product listing pages

## 🔒 Security

GET    /auth/facebook/callback # Facebook OAuth callback3. Connect CartSidebar to real API

- All sensitive data encrypted in transit (HTTPS in production)

- Passwords hashed using bcrypt (10 salt rounds)```4. Build checkout flow

- JWT tokens stored in httpOnly cookies

- CORS configured for specific origins5. Integrate Stripe Elements for payment

- Input validation and sanitization

- Rate limiting on authentication endpoints### Product Endpoints6. Create order confirmation page

- SQL injection prevention via Mongoose

- XSS protection with helmet middleware7. Build order history page



---```http



## 🤝 ContributingGET    /products               # Get all products (with filters)## 🔐 Environment Variables Required



This is a private project. For internal development team only.GET    /products/:id           # Get single product



---POST   /products               # Create product (Admin)```env



## 📄 LicensePUT    /products/:id           # Update product (Admin)PORT=5050



Copyright © 2025 Crazy Dragon. All rights reserved.DELETE /products/:id           # Delete product (Admin)MONGO_URI=mongodb://localhost:27017/crazy-dragon



---GET    /products/category/:id  # Get products by categoryJWT_ACCESS_KEY=your_secret



## 📞 Support```STRIPE_SECRET_KEY=sk_test_xxx



For technical support or questions:STRIPE_WEBHOOK_SECRET=whsec_xxx

- Email: support@crazydragon.com

- Documentation: See `docs/` folder### Order Endpoints# ... see .env.example for complete list

- Issues: Contact development team

```

---

```http

**Built with ❤️ by the Crazy Dragon Development Team**

GET    /orders                 # Get user's orders## 🧪 Testing

GET    /orders/:id             # Get order details

POST   /orders                 # Create orderUse these Stripe test cards:

PATCH  /orders/:id/status      # Update order status (Admin)- **Success**: 4242 4242 4242 4242

DELETE /orders/:id             # Cancel order- **Requires Auth**: 4000 0027 6000 3184

GET    /orders/admin/all       # Get all orders (Admin)- **Declined**: 4000 0000 0000 0002

```

For iDEAL: Select any test bank in test mode

### Store Endpoints

## 💡 Key Design Decisions

```http

GET    /stores                 # Get all stores1. **Cart per User** - Each user has their own persistent cart

GET    /stores/:id             # Get store by ID2. **Order Creation Clears Cart** - Automatic cart cleanup after order

POST   /stores/nearest         # Find nearest store3. **Menu Options as Objects** - Flexible structure for meal deals

POST   /stores/validate-delivery # Validate delivery address4. **Addons Array** - Support for multiple customizations

POST   /stores                 # Create store (Admin)5. **Payment Status Separate** - Track payment independently from order status

PUT    /stores/:id             # Update store (Admin)6. **Auto-generated Order Numbers** - ORD-XXXXXXXX-XXX format

DELETE /stores/:id             # Delete store (Admin)7. **Webhook Support** - Automatic payment confirmation via Stripe

PATCH  /stores/:id/toggle-active # Toggle store status (Admin)

```## 🎨 Matches Your Reference Design



### Payment EndpointsBased on your Thuisbezorgd.nl screenshots:

- ✅ Product modal with options and addons

```http- ✅ Menu meal deals (fries + drink)

POST   /payment/create-payment-intent # Create payment- ✅ Shopping basket with items

POST   /payment/webhook        # Stripe webhook- ✅ Recommendations section

GET    /payment/history        # Payment history- ✅ Order details collection

POST   /payment/verify         # Verify payment- ✅ Collection time scheduling

```- ✅ Multiple payment methods

- ✅ Voucher support structure

### Cart Endpoints- ✅ Order summary with fees



```http## 🎉 Summary

GET    /cart                   # Get user's cart

POST   /cart/add               # Add item to cartYou now have a **production-ready food ordering API** with:

PUT    /cart/update/:itemId    # Update cart item- Complete product catalog system

DELETE /cart/remove/:itemId    # Remove cart item- Shopping cart with full customization

DELETE /cart/clear             # Clear entire cart- Order management with tracking

```- Stripe payment integration (iDEAL + cards)

- Admin capabilities

### Review Endpoints- Comprehensive documentation

- Sample data for testing

```http

GET    /reviews/product/:id    # Get product reviews**The backend is 100% complete and ready for frontend integration!**

POST   /reviews                # Create review

PUT    /reviews/:id            # Update review## 📞 Next Steps

DELETE /reviews/:id            # Delete review

```1. Read `QUICK_START.md` to set up and test the API

2. Read `API_DOCUMENTATION.md` for endpoint details

### User Endpoints3. Start building your frontend using the existing React app

4. Test the complete flow end-to-end

```http5. Deploy to production when ready

GET    /users/profile          # Get user profile

PUT    /users/profile          # Update profile---

GET    /users/admin/all        # Get all users (Admin)

PUT    /users/admin/:id/role   # Update user role (Admin)**Happy coding! 🚀**

DELETE /users/admin/:id        # Delete user (Admin)
```

### Wallet Endpoints

```http
GET    /wallet/balance         # Get wallet balance
POST   /wallet/add-funds       # Add funds
POST   /wallet/withdraw        # Withdraw funds
GET    /wallet/transactions    # Get transaction history
```

### Analytics Endpoints

```http
GET    /analytics/dashboard    # Dashboard stats (Admin)
GET    /analytics/sales        # Sales analytics (Admin)
GET    /analytics/products     # Product analytics (Admin)
GET    /analytics/users        # User analytics (Admin)
```

---

## 🔐 Authentication

### JWT Cookie-Based Authentication

The API uses **httpOnly cookies** for secure authentication:

**Login Response:**
```javascript
// Cookie is set automatically
res.cookie("accessToken", token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 24 * 60 * 60 * 1000 // 24 hours
});
```

**Protected Route Example:**
```javascript
router.get("/profile", isAuthenticatedUser, getUserProfile);
```

**Admin-Only Route Example:**
```javascript
router.post("/products", isAuthenticatedUser, isAdmin, createProduct);
```

### Middleware Usage

**isAuthenticatedUser:**
- Verifies JWT token from cookies
- Attaches user to `req.user`
- Returns 401 if not authenticated

**isAdmin:**
- Checks if `req.user.role` is "admin" or "super_admin"
- Returns 403 if not authorized

### User Roles

- `customer` - Regular user (default)
- `admin` - Store administrator
- `super_admin` - Platform administrator

---

## 💳 Payment Integration

### Stripe Setup

1. **Get Stripe API Keys**
   - Sign up at https://stripe.com
   - Get test keys from Dashboard
   - Add to `.env` file

2. **Configure Webhook**
   - URL: `http://localhost:5050/api/v1/payment/webhook`
   - Events to listen:
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
   - Get webhook secret and add to `.env`

### Payment Flow

```
1. Customer adds items to cart
2. Frontend creates payment intent
   POST /payment/create-payment-intent
   {
     "amount": 2500, // in cents
     "orderId": "order_id_here"
   }

3. Backend creates Stripe payment intent
   Returns: { clientSecret: "pi_xxx" }

4. Frontend handles payment with Stripe.js
5. Stripe sends webhook to backend
6. Backend updates order status
7. Customer receives confirmation
```

### Test Cards

```
Success:       4242 4242 4242 4242
Decline:       4000 0000 0000 0002
3D Secure:     4000 0027 6000 3184
Insufficient:  4000 0000 0000 9995
```

---

## 🏪 Store Management

### Store Schema

```javascript
{
  name: String,              // Store name
  storeId: String,           // Unique identifier
  location: {
    type: "Point",
    coordinates: [lng, lat]  // GeoJSON format
  },
  address: {
    street: String,
    city: String,
    postalCode: String,
    country: String,
    fullAddress: String
  },
  contact: {
    phone: String,
    email: String
  },
  deliverySettings: {
    radiusKm: Number,        // Delivery radius
    deliveryFee: Number,     // Base delivery fee
    minimumOrderAmount: Number
  },
  operatingHours: {
    monday: { open, close, isOpen },
    // ... all days
  },
  coverageAreas: {
    includedCities: [String],
    excludedPostalCodes: [String]
  },
  isActive: Boolean
}
```

### Geospatial Queries

**Find nearest store:**
```javascript
POST /stores/nearest
{
  "lat": 52.0907,
  "lng": 5.1214
}

// Uses MongoDB $near operator
Store.findOne({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [lng, lat] },
      $maxDistance: 100000 // 100km
    }
  }
})
```

**Validate delivery:**
```javascript
POST /stores/validate-delivery
{
  "lat": 52.0907,
  "lng": 5.1214,
  "address": "Utrecht"
}

// Returns:
{
  "canDeliver": true,
  "store": { /* store details */ },
  "distance": 2.5 // km
}
```

---

## 🔔 Real-time Features

### Socket.IO Setup

**Server Configuration:**
```javascript
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true
  }
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);
  
  // Join user room
  socket.on("join", (userId) => {
    socket.join(`user:${userId}`);
  });
  
  // Join admin room
  socket.on("joinAdmin", () => {
    socket.join("admin");
  });
});
```

### Events

**Customer Events:**
```javascript
// Order status update
io.to(`user:${userId}`).emit("orderStatusUpdated", {
  orderId,
  status,
  message
});

// Payment confirmation
io.to(`user:${userId}`).emit("paymentSuccess", {
  orderId,
  amount
});

// Delivery update
io.to(`user:${userId}`).emit("deliveryUpdate", {
  orderId,
  location: { lat, lng }
});
```

**Admin Events:**
```javascript
// New order alert
io.to("admin").emit("newOrder", {
  orderId,
  customerName,
  total
});

// Payment received
io.to("admin").emit("paymentReceived", {
  orderId,
  amount
});
```

---

## 🌱 Database Seeding

### Seed Stores

```bash
node seeds/storeSeeder.js
```

Creates initial stores with:
- GPS coordinates
- Delivery settings
- Operating hours
- Coverage areas

### Seed All Data

```bash
node seed.js
```

Seeds:
- Admin user (email: admin@example.com, password: admin123)
- Product categories
- Sample products
- Test orders

### Custom Seeding

Create your own seeder:

```javascript
const mongoose = require("mongoose");
const Store = require("../models/Store");

mongoose.connect(process.env.MONGO_URI);

const stores = [
  {
    name: "Store 1",
    storeId: "store-001",
    location: {
      type: "Point",
      coordinates: [5.4813, 52.2215]
    },
    // ... other fields
  }
];

Store.insertMany(stores)
  .then(() => console.log("✅ Stores seeded"))
  .catch(err => console.error("❌ Error:", err))
  .finally(() => mongoose.disconnect());
```

---

## 🧪 Testing

### Manual Testing Scripts

**Test Payment:**
```bash
./test-payment.sh
```

**Test Store API:**
```bash
# Get all stores
curl http://localhost:5050/api/v1/stores

# Create store (with auth)
curl -X POST http://localhost:5050/api/v1/stores \
  -H "Content-Type: application/json" \
  --cookie "accessToken=YOUR_TOKEN" \
  -d '{
    "name": "Test Store",
    "storeId": "test-001",
    "location": {
      "type": "Point",
      "coordinates": [5.1214, 52.0907]
    }
  }'

# Validate delivery
curl -X POST http://localhost:5050/api/v1/stores/validate-delivery \
  -H "Content-Type: application/json" \
  -d '{
    "lat": 52.0907,
    "lng": 5.1214,
    "address": "Utrecht"
  }'
```

### API Testing with Postman

1. Import collection from `postman/` directory
2. Set environment variables
3. Run authentication endpoints first to get cookie
4. Test other endpoints

### Unit Testing

```bash
npm test
```

---

## 🚀 Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use production MongoDB URI
- [ ] Set secure JWT secrets
- [ ] Configure production OAuth redirect URIs
- [ ] Set up Stripe webhook with production URL
- [ ] Enable HTTPS
- [ ] Set secure cookie options
- [ ] Configure CORS for production domain
- [ ] Set up environment variables on server
- [ ] Enable logging and monitoring
- [ ] Set up backup strategy

### Production Environment Variables

```env
NODE_ENV=production
PORT=5050
CLIENT_URL=https://yourdomain.com
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
# ... other variables with production values
```

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5050
CMD ["node", "server.js"]
```

```bash
docker build -t crazy-dragon-api .
docker run -p 5050:5050 --env-file .env crazy-dragon-api
```

---

## 🐛 Troubleshooting

### Common Issues

**MongoDB Connection Failed:**
```bash
# Check MongoDB is running
sudo systemctl status mongodb

# Check connection string
echo $MONGO_URI
```

**Port Already in Use:**
```bash
# Kill process on port 5050
lsof -ti:5050 | xargs kill -9
```

**JWT Token Invalid:**
- Check JWT secrets are set
- Clear cookies and login again
- Verify token hasn't expired

**Stripe Webhook Not Working:**
- Check webhook URL is accessible
- Verify webhook secret matches
- Check Stripe logs in dashboard
- Test with Stripe CLI: `stripe listen --forward-to localhost:5050/api/v1/payment/webhook`

**Socket.IO Not Connecting:**
- Verify CORS configuration
- Check client Socket.IO version matches server
- Ensure server is running

### Debug Mode

```bash
# Enable detailed logs
DEBUG=* npm start

# Test specific endpoint
curl -v http://localhost:5050/api/v1/stores
```

---

## 📊 Performance Optimization

### Database Indexing

```javascript
// Store location index (already in schema)
storeSchema.index({ location: "2dsphere" });

// Product indexes
productSchema.index({ category: 1 });
productSchema.index({ name: "text", description: "text" });

// Order indexes
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
```

### Caching Strategy

```javascript
// Redis cache example
const redis = require("redis");
const client = redis.createClient();

// Cache store data
app.get("/stores", async (req, res) => {
  const cached = await client.get("stores:all");
  if (cached) return res.json(JSON.parse(cached));
  
  const stores = await Store.find();
  await client.setex("stores:all", 300, JSON.stringify(stores));
  res.json(stores);
});
```

---

## 📄 License

This project is proprietary and confidential.

---

## 🤝 Contributing

Internal development team only.

---

## 📞 Support

For issues or questions, contact the development team.

---

**Built with ❤️ using Node.js, Express, and MongoDB**
