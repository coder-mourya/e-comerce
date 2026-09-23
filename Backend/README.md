# E-Commerce Multi-Tenant API & Admin Backend

Scalable multi-tenant e-commerce backend platform with multi-website administration, product catalogs, customer authentication (OTP & password), cart/checkout workflows, order snapshotting, wallet transactions, support ticketing, and MinIO/S3 storage.

**Stack:** Node.js 20+ · TypeScript · Fastify 5 · PostgreSQL 16 · Prisma ORM · Redis · MinIO/S3

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js**: >= 20.0.0
- **PostgreSQL**: Running locally or via Docker on port `5432` (or configured in `.env`)
- **Redis**: Optional / fallback to in-memory store
- **MinIO / S3**: For catalog media and asset uploads

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create or configure your `.env` file in `Backend/.env`:

```env
NODE_ENV=development
PORT=3000
API_PREFIX=/api/v1
APP_URL=http://localhost:3000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ecommerce?schema=public"

# JWT Secrets
JWT_ACCESS_SECRET=your_super_secret_access_key_min_32_chars_long
JWT_REFRESH_SECRET=your_super_secret_refresh_key_min_32_chars_long
JWT_ACCESS_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Storage (MinIO / S3)
MINIO_ENDPOINT=https://minioapi.appadvent.in
MINIO_BUCKET=i-mag
MINIO_REGION=ap-south-1
MINIO_ACCESS_KEY=your_minio_key
MINIO_SECRET_KEY=your_minio_secret

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000,http://localhost:3001,http://localhost:7002,https://i-mag.appadvent.in
```

### 4. Database Setup & Seeding
```bash
# Push schema changes to database
npx prisma db push

# (Or create/apply migrations)
npm run db:migrate

# Seed database with super admin, default website, categories, and test customer
npm run db:seed
```

### 5. Start Development Server
```bash
npm run dev
```

---

## 🔑 Default Credentials (Seeded)

| Role | Email | Password | Scope |
|------|-------|----------|-------|
| **Super Admin** | `admin@appadvent.com` | `String@123` | Platform & Multi-Website Manager |
| **Store Subadmin** | `admin@dentalstore.in` | `Admin@123` | Single Website Manager (`dental-in`) |
| **Customer** | `rahul.sharma@example.com` | `Secret@123` | Storefront Customer (`+919876543210`) |

---

## 🌐 API Resources & Documentation

| Resource | URL |
|----------|-----|
| **API Root** | `http://localhost:3000` |
| **Interactive Swagger Docs** | `http://localhost:3000/docs` |
| **Health Check** | `http://localhost:3000/api/v1/health` |
| **WebSocket Stream** | `ws://localhost:3000/api/v1/ws` |

---

## 📦 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload (`tsx watch`) |
| `npm run build` | Generate Prisma client and compile TypeScript to `dist/` |
| `npm run start` | Run production compiled server (`node dist/server.js`) |
| `npm run typecheck` | Run TypeScript validation (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across `src` and `tests` |
| `npm run test` | Run test suite with Vitest |
| `npm run db:generate` | Regenerate Prisma Client |
| `npm run db:migrate` | Apply Prisma database migrations |
| `npm run db:seed` | Seed default accounts, websites, categories, and wallet demo |
| `npm run db:studio` | Launch Prisma Studio GUI |

---

## 🏗️ Architecture & Modules

All endpoints are organized under the `/api/v1` prefix:

### 1. Platform & Authentication
- `POST /api/v1/auth/login` - Super Admin authentication
- `POST /api/v1/auth/refresh` - Rotate JWT tokens
- `POST /api/v1/auth/logout` - Invalidate session
- `GET /api/v1/auth/me` - Authenticated Admin profile
- `PUT /api/v1/auth/change-password` - Admin password update

### 2. Multi-Website Administration (`/api/v1/website-admin/`)
- `GET, POST /api/v1/website-admin/websites` - Manage tenant websites
- `GET, PUT /api/v1/admin/location-preference` - Switch active website workspace
- `GET, POST, PATCH /api/v1/website-admin/subadmins` - Manage website-specific subadmins
- `POST /api/v1/website-admin/subadmins/auth/login` - Subadmin website login

### 3. Product Catalog & Inventory
- `GET, POST, PUT, DELETE /api/v1/website-admin/categories` - Nested categories
- `GET, POST, PUT, DELETE /api/v1/website-admin/products` - Products & variant options
- `GET, PUT /api/v1/website-admin/inventory` - Stock tracking & inventory audit logs
- `POST /api/v1/website-admin/storage/upload` - MinIO image and asset uploads

### 4. Orders, Payments & Customers
- `GET, PATCH /api/v1/website-admin/orders` - Order processing & status timeline
- `GET, POST /api/v1/website-admin/payments` - Transaction ledger & refund management
- `GET, PATCH /api/v1/website-admin/customers` - Customer account management
- `GET /api/v1/website-admin/dashboard/stats` - Analytics, sales, and KPI dashboards

### 5. Storefront Public APIs (`/api/v1/public/`)
- `GET /api/v1/public/products` - Catalog browsing, filters & search
- `POST /api/v1/public/customer/send-otp` - Mobile OTP login & signup
- `POST /api/v1/public/customer/verify-otp` - Verify mobile OTP
- `GET, POST, PUT, DELETE /api/v1/public/cart` - Cart management (Guest & Customer)
- `POST /api/v1/public/checkout/calculate` - Tax, discount & shipping summary
- `POST /api/v1/public/checkout/create-order` - Complete order placement
- `GET, POST /api/v1/public/customer/wallet` - Customer wallet & balance transactions
- `GET, POST /api/v1/public/support/tickets` - Support ticket creation & real-time chat
