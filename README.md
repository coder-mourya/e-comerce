# E-Commerce Multi-Tenant API & Admin Panel Platform

A full-stack, enterprise-grade, multi-tenant e-commerce solution comprising a high-performance **Fastify 5 + Prisma + PostgreSQL** backend API and a **Next.js 16 + React 19 + Redux Toolkit** multi-store administration panel.

---

## 🏗️ Architecture Overview

The repository is structured as a monorepo workspace containing two main components:

```
E-commerce/
├── Admin/                     # Next.js 16 Admin Panel Dashboard (Port 7002)
│   ├── app/                   # App router pages (Websites, Products, Orders, etc.)
│   ├── components/            # UI components, layout, and theme providers
│   ├── lib/                   # RTK Query API slices and state management
│   └── package.json
│
├── Backend/                   # Fastify 5 REST API & WebSocket Server (Port 3000)
│   ├── prisma/                # Prisma schema, migrations, and seed script
│   │   ├── schema/
│   │   │   └── ecommerce.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── modules/ecommerce/ # Multi-tenant e-commerce domains
│   │   ├── modules/auth/      # Super Admin authentication
│   │   ├── services/          # MinIO/S3 storage & OTP services
│   │   ├── docs/              # Swagger & OpenAPI documentation
│   │   └── server.ts          # Server entry point
│   └── package.json
│
└── README.md                  # Main project documentation (This file)
```

---

## ⚡ Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Backend API** | Node.js 20+, TypeScript, Fastify 5, Prisma ORM, PostgreSQL 16, Redis, MinIO/S3, Zod, Swagger UI |
| **Admin Panel** | Next.js 16 (App Router), React 19, TypeScript, Redux Toolkit (RTK Query), Tailwind CSS, Ant Design, Lucide Icons |
| **Authentication** | JWT (Access & Refresh Tokens), Bcrypt, Mobile OTP (Redis/In-Memory fallback) |

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: `>= 20.0.0`
- **PostgreSQL**: Running on `localhost:5432` with database created (e.g. `ecommerce`)
- **MinIO / S3**: (Optional) For product image storage

---

### Step 1: Setup Backend API

1. Navigate to the `Backend` directory:
   ```bash
   cd Backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables in `Backend/.env`:
   ```env
   NODE_ENV=development
   PORT=3000
   API_PREFIX=/api/v1
   APP_URL=http://localhost:3000
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ecommerce?schema=public"

   JWT_ACCESS_SECRET=your_super_secret_access_key_min_32_chars_long
   JWT_REFRESH_SECRET=your_super_secret_refresh_key_min_32_chars_long
   JWT_ACCESS_EXPIRES_IN=7d
   JWT_REFRESH_EXPIRES_IN=30d

   MINIO_ENDPOINT=https://minioapi.appadvent.in
   MINIO_BUCKET=i-mag
   MINIO_REGION=ap-south-1
   MINIO_ACCESS_KEY=your_minio_key
   MINIO_SECRET_KEY=your_minio_secret

   CORS_ORIGINS=http://localhost:5173,http://localhost:3000,http://localhost:3001,http://localhost:7002
   ```

4. Run Database Migrations and Seed:
   ```bash
   # Push schema to database and generate Prisma Client
   npx prisma db push

   # Seed database with super admin, default website, categories, and customer
   npm run db:seed
   ```

5. Start the backend development server:
   ```bash
   npm run dev
   ```
   * Backend runs on **http://localhost:3000**
   * Swagger Documentation is available at **http://localhost:3000/docs**

---

### Step 2: Setup Admin Dashboard

1. Navigate to the `Admin` directory:
   ```bash
   cd ../Admin
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables in `Admin/.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
   ```

4. Start the admin panel development server:
   ```bash
   npm run dev
   ```
   * Admin dashboard runs on **http://localhost:7002**

---

## 🔑 Default Seeded Credentials

| Role | Email | Password | Purpose |
|------|-------|----------|---------|
| **Super Administrator** | `admin@appadvent.com` | `String@123` | Platform & Multi-Website Super Admin |
| **Store Subadmin** | `admin@dentalstore.in` | `Admin@123` | Single Tenant Admin (`dental-in` store) |
| **Demo Customer** | `rahul.sharma@example.com` | `Secret@123` | Storefront Customer (`+919876543210`) |

---

## 🌟 Key Functional Features

1. **Multi-Tenant Website Administration**:
   - Manage separate storefronts under one master control panel.
   - Dedicated branding, domains, currencies, and scoped subadmin assignments.

2. **Catalog & Inventory Management**:
   - Multi-level nested categories with slug management and SEO metadata.
   - Dynamic product options (colors, sizes, configurations) and SKUs.
   - Stock tracking with low-stock thresholds, backorder limits, and change audit trails.

3. **Orders & Checkout**:
   - Instant checkout calculation (taxes, dynamic discounts, shipping charges, wallet redemption).
   - Immutable snapshot data per ordered item for accurate order history.
   - Real-time order status lifecycle: `PENDING` ➔ `CONFIRMED` ➔ `PROCESSING` ➔ `PACKED` ➔ `SHIPPED` ➔ `DELIVERED`.

4. **Payments, Wallets & Refunds**:
   - Gateway integration ready (Razorpay, Stripe, COD, Wallet).
   - Customer digital wallet with top-ups, debit on checkout, and refund credits.
   - Multi-destination refunds (original payment method or instant store wallet).

5. **Customer Management & Authentication**:
   - Mobile OTP-based passwordless signup & login alongside standard password login.
   - Multiple address book management (Billing / Shipping / Default).

6. **Customer Support & Ticketing**:
   - Integrated support tickets with category tagging and real-time messaging.

---

## 📄 Sub-project Documentation

- 🔗 [Backend API Documentation & Endpoints](./Backend/README.md)
- 🔗 [Admin Dashboard Documentation & Guide](./Admin/README.md)

---

## 📜 License

Private and proprietary. All rights reserved.
