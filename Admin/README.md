# E-Commerce Multi-Website Admin Panel

A comprehensive, multi-tenant e-commerce administration and management dashboard built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Redux Toolkit (RTK Query)**, **Ant Design**, **Tailwind CSS**, and **Lucide Icons**.

---

## 🚀 Key Features

- **Multi-Tenant Website Switching**: Seamlessly manage multiple storefront websites from a unified super admin workspace.
- **Product & Variant Catalog**: Manage nested categories, product variations (color, size, optics), rich specifications, and asset galleries.
- **Inventory & Stock Management**: Real-time stock levels, low-stock alerts, backorder limits, and comprehensive audit logs.
- **Order & Fulfillment Pipeline**: Manage orders, tracking status progressions, customer addresses, invoice generation, and status logs.
- **Payments, Refunds & Wallets**: Track incoming payments (Razorpay, Stripe, COD, Wallet), issue manual or automated refunds, and adjust customer wallet balances.
- **Customer Management**: Customer directories, address books, account status controls (Active, Inactive, Suspended, Blocked).
- **Subadmin Delegation**: Manage scoped subadmins with website-level isolation and permission controls.
- **Support Ticketing**: Integrated ticket system with conversational messaging.
- **Responsive & Modern UI**: Built with modern UI design principles, glassmorphism, dynamic data tables, filters, and charts.

---

## 📋 Prerequisites

- **Node.js**: >= 18.0.0 (Node 20+ recommended)
- **Backend API**: Running on port `3000` (Fastify E-Commerce Backend)

---

## 🛠️ Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Create or verify your `.env.local` in the `Admin/` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

### 3. Run the Development Server
```bash
npm run dev
```

The application will start on **[http://localhost:7002](http://localhost:7002)**.

---

## 🔐 Credentials (Development)

Use the credentials seeded in the backend:

- **Super Administrator**:
  - **Email**: `admin@appadvent.com`
  - **Password**: `String@123`
- **Store Subadmin**:
  - **Email**: `admin@dentalstore.in`
  - **Password**: `Admin@123`

---

## 📁 Project Structure

```
Admin/
├── app/                        # Next.js App Router
│   ├── dashboard/              # Dashboard root & nested modules
│   │   ├── page.tsx            # Analytics, KPIs & revenue charts
│   │   ├── websites/           # Multi-website manager
│   │   ├── categories/         # Catalog category hierarchy
│   │   ├── products/           # Products, variants & inventory
│   │   ├── orders/             # Order processing & timeline
│   │   ├── payments/           # Transactions & refund requests
│   │   ├── customers/          # Customer profiles & wallet balances
│   │   ├── subadmins/          # Delegated website managers
│   │   └── support/            # Customer support tickets
│   ├── login/                  # Super Admin / Subadmin login
│   ├── layout.tsx              # Root layout with Redux & Theme providers
│   └── globals.css             # Tailwind CSS & design system tokens
├── components/                 # Reusable UI & Layout components
│   ├── layout/                 # Sidebar, Header, Website Switcher
│   ├── dashboard/              # Metrics cards, charts, status badges
│   └── ui/                     # Form elements, tables, dialogs
├── lib/
│   ├── api/                    # RTK Query & Fetch clients
│   ├── redux/                  # Redux store, auth slice & API endpoints
│   └── utils.ts                # Formatting, date & currency helpers
├── types/                      # TypeScript definitions & API response contracts
├── package.json
└── tsconfig.json
```

---

## 📦 Build & Production

```bash
# Build production bundle
npm run build

# Start production server on port 7002
npm run start
```
