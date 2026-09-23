# E-Commerce Platform — Implementation Flow in Phases

> [!IMPORTANT]
> ## PROJECT SCOPE / IMPLEMENTATION RULE
>
> In the current implementation phase of this project, we are building **ONLY**:
> 1. **Backend APIs** (for Website Admin, Storefront/Customer API consumption, and System Operations).
> 2. **Website Admin Panel** (frontend interface under `@/app/website-admin/` & `@/components/website-admin/`).
>
> ### Strict Implementation Rules:
> * **The Storefront / customer-facing website UI will NOT be implemented in this project phase** (the Storefront will be built as a separate project/mobile app in the future).
> * **Do NOT write or add Storefront frontend code** — Do NOT create Storefront pages, customer shopping screens, customer catalog browsing UI, customer checkout UI, customer cart components, Storefront Redux slices/hooks, or customer-facing frontend layouts.
> * **Backend Storefront APIs MUST still be fully created and maintained** as specified in the documented flow so that future Storefront client applications (mobile apps / web storefronts) can consume them seamlessly.
> * **Existing PD Checker Admin MUST remain completely isolated** — Do NOT mix Website Admin functionality into existing PD Checker components, Redux slices, auth, hooks, or permissions.

This document breaks down the complete E-commerce requirements from `website_flow.md` into **12 logical, sequential development phases**. Each phase is self-contained with clear scope, database tables involved, backend tasks, frontend tasks (Website Admin ONLY), dependencies, and verification milestones.

---

```text
 Phase 1: Core Platform Architecture & Website Admin Foundation
    │
 Phase 2: Category & Product Management (Catalog Engine)
    │
 Phase 3: Inventory Management & Stock Audit Trail
    │
 Phase 4: Customer Account System & Address Book
    │
 Phase 5: Guest Shopping, Cart System & Cart Merging
    │
 Phase 6: Checkout, Order Placement & Immutable Snapshots
    │
 Phase 7: Payment Gateway Integration & Transaction Logging
    │
 Phase 8: Customer Wallet & Transaction Ledger
    │
 Phase 9: Cancellation, Returns & Refund Engine
    │
 Phase 10: Delivery, Shipment Tracking & Logistics
    │
 Phase 11: Customer Support Ticketing System
    │
 Phase 12: Website Dashboard Analytics & End-to-End Testing
```

---

## Phase 1: Core Architecture, Single-Website Admin Flow & Subadmin Setup

### Objective
Establish the multi-website database/backend foundation, main admin location switcher, website subadmin authentication, and website dynamic configuration settings. 
**Note on UX**: In Phase 1, the admin interface operates as a **single website system** (no visible website switcher or multiple website picker). All backend APIs and database tables maintain the `websiteId` multi-tenant structure under the hood for future multi-website expansion.

### Database Tables Involved
- `Website`
- `WebsiteSetting`
- `WebsiteAdminPreference`
- `WebsiteSubadmin`

### Backend Deliverables
1. **Website CRUD & Switcher APIs**:
   - `POST /api/v1/website-admin/websites` — Create new website.
   - `GET /api/v1/website-admin/websites` — List all websites.
   - `GET /api/v1/website-admin/websites/:id` — Get website details.
   - `PUT /api/v1/website-admin/websites/:id` — Update website info/settings.
2. **Main Admin Preference API**:
   - `GET /api/v1/admin/location-preference` — Fetch last location (`EXISTING_ADMIN` vs `WEBSITE_ADMIN`).
   - `POST /api/v1/admin/location-preference` — Update location preference.
3. **Subadmin Authentication & Management APIs**:
   - `POST /api/v1/website-admin/subadmins` — Create subadmin (sends welcome email).
   - `GET /api/v1/website-admin/subadmins` — List subadmins per website.
   - `POST /api/v1/subadmin/auth/login` — Subadmin login endpoint.

### Frontend / Admin Deliverables
- Sidebar switcher between Existing Admin and Website Admin.
- Active Website dropdown selector (persists selected website context in session/local storage).
- Website list & settings UI.
- Subadmin management table & creation modal.

### Milestone Verification
- Main admin can toggle location and remember choice across logins.
- Subadmins can log in and are isolated strictly to Website Admin view.

---

## Phase 2: Category & Product Management (Catalog Engine)

### Objective
Build the product catalog system flexible enough for dental products, multi-level categories, options (Taper, Length, Pack Size, Color, Model), product variations (SKU combinations), images, specifications, and SEO metadata.

### Database Tables Involved
- `WebsiteCategory`
- `WebsiteProduct`
- `WebsiteProductImage`
- `WebsiteProductOption`
- `WebsiteProductOptionValue`
- `WebsiteProductVariant`

### Backend Deliverables
1. **Category Management APIs**:
   - Hierarchy support (parent/child categories).
   - Category CRUD, slug generation, SEO metadata, display sorting.
2. **Product Catalog APIs**:
   - Product creation with title, slug, HTML/markdown description, JSON specifications, brand, tags, status (`DRAFT`, `ACTIVE`, `ARCHIVED`), and SEO fields.
   - Image upload and gallery re-ordering APIs.
   - Option creation (e.g. Option: "Taper", Values: ["10°", "15°", "20°"]).
   - Variant generation (matrix combination SKUs with specific price, compare-at price, barcode, weight, option values map).
3. **Storefront Product Discovery APIs**:
   - `GET /api/v1/public/products` — Filterable by website, category, price range, brand, availability.
   - `GET /api/v1/public/products/:slug` — Product detail page endpoint with variant tree.

### Frontend / Admin Deliverables
- Category tree builder UI with drag-and-drop / sort order.
- Rich product creation form (specs builder, image gallery uploader, variant generator table).
- *(Storefront UI is excluded from current frontend scope; Storefront Product APIs provided for mobile app/client consumption).*

---

## Phase 3: Inventory Management & Stock Audit Trail

### Objective
Connect inventory tracking to products and variant SKUs, with low-stock alerts and an immutable audit log for all stock movements.

### Database Tables Involved
- `WebsiteInventory`
- `WebsiteInventoryLog`

### Backend Deliverables
1. **Inventory Control APIs**:
   - Stock initialization per variant/product upon creation.
   - Manual stock adjustment API (`STOCK_IN`, `STOCK_OUT`, `ADJUSTMENT`) with mandatory audit note and user ID.
2. **Low-Stock Alert System**:
   - `GET /api/v1/website-admin/inventory/low-stock` — List items below threshold.
3. **Audit Log API**:
   - `GET /api/v1/website-admin/inventory/logs` — Filterable stock change history.

### Frontend / Admin Deliverables
- Inventory management dashboard view with quick stock inline editor.
- Low-stock alert badge notifications in admin header/dashboard.
- Stock movement history modal.

---

## Phase 4: Customer Account System & Address Book

### Objective
Implement isolated website customer authentication, profile management, and customer shipping/billing address book.

### Database Tables Involved
- `WebsiteCustomer`
- `WebsiteCustomerAddress`

### Backend Deliverables
1. **Customer Auth APIs**:
   - `POST /api/v1/customer/auth/register` — Customer sign up.
   - `POST /api/v1/customer/auth/login` — Customer sign in (JWT).
   - `POST /api/v1/customer/auth/forgot-password` & `reset-password`.
2. **Customer Profile & Address APIs**:
   - `GET` & `PUT /api/v1/customer/profile` — View/update profile.
   - `GET`, `POST`, `PUT`, `DELETE /api/v1/customer/addresses` — Manage multi-address book with default flags.

### Frontend / Admin Deliverables
- Website Admin Customer list view with search, filter, and status toggle.
- *(Storefront customer auth UI is excluded from current frontend scope; Mobile OTP Auth APIs provided for mobile app/client consumption).*

---

## Phase 5: Guest Shopping, Cart System & Cart Merging

### Objective
Provide seamless cart functionality for guest visitors (`guestToken`) and automatically merge guest cart items into customer cart upon login/signup.

### Database Tables Involved
- `WebsiteCart`
- `WebsiteCartItem`

### Backend Deliverables
1. **Guest & Customer Cart APIs**:
   - `GET /api/v1/cart` — Fetch cart (handles guest header token or authenticated user).
   - `POST /api/v1/cart/items` — Add product/variant to cart.
   - `PUT /api/v1/cart/items/:id` — Update quantity.
   - `DELETE /api/v1/cart/items/:id` — Remove item.
2. **Cart Merging Logic**:
   - Execute cart merge rule upon successful customer login/registration (combine quantities for matching `variantId`/`productId`, transition guest cart items to customer cart).

### Frontend / Admin Deliverables
- *(Storefront cart UI is excluded from current frontend scope; Guest & Customer Cart APIs provided for mobile app/client consumption).*

---

## Phase 6: Checkout, Order Placement & Immutable Snapshots

### Objective
Implement secure server-side checkout validation, order creation, and immutable snapshots of products, prices, variants, and addresses at order time.

### Database Tables Involved
- `WebsiteOrder`
- `WebsiteOrderItem`
- `WebsiteOrderAddress`
- `WebsiteOrderStatusHistory`

### Backend Deliverables
1. **Checkout Calculation API**:
   - `POST /api/v1/checkout/calculate` — Validates stock availability, computes subtotal, shipping charge, taxes, discounts, and total payable strictly on backend.
2. **Order Creation & Snapshot Service**:
   - Lock inventory temporarily during checkout.
   - Create `WebsiteOrder` record.
   - Create `WebsiteOrderItem` records containing raw JSON snapshots of product title, variant combinations, SKU, and locked unit price.
   - Create `WebsiteOrderAddress` snapshots for shipping and billing addresses.
   - Log initial `WebsiteOrderStatusHistory` (`PENDING`).

### Frontend / Admin Deliverables
- Admin Order Management list & order detail view.
- *(Storefront checkout UI is excluded from current frontend scope; Checkout & Order APIs provided for mobile app/client consumption).*

---

## Phase 7: Payment Gateway Integration & Transaction Logging

### Objective
Implement a gateway-agnostic payment processing framework supporting Razorpay, Stripe, COD, and Wallet payments with full transaction audit logs.

### Database Tables Involved
- `WebsitePayment`
- `WebsitePaymentTransaction`

### Backend Deliverables
1. **Payment Initiation API**:
   - `POST /api/v1/payments/create-order` — Generates gateway order ID (e.g. Razorpay Order ID).
2. **Payment Verification & Webhook Handler**:
   - `POST /api/v1/payments/verify` — Verifies HMAC signatures and marks order status as `CONFIRMED` / payment status `PAID`.
   - Webhook endpoint handling asynchronous payment callbacks (`PAYMENT_SUCCESS`, `PAYMENT_FAILED`).
3. **Transaction Logging**:
   - Record every payment attempt and gateway callback payload in `WebsitePaymentTransaction`.

### Frontend / Admin Deliverables
- Admin Order Payment status & transaction log view.
- *(Storefront payment checkout UI is excluded from current frontend scope; Payment APIs & webhooks provided for mobile app/client consumption).*

---

## Phase 8: Customer Wallet & Transaction Ledger

### Objective
Provide customers with a digital wallet for adding funds, using balance at checkout, receiving refunds, and viewing complete transaction logs.

### Database Tables Involved
- `WebsiteWallet`
- `WebsiteWalletTransaction`

### Backend Deliverables
1. **Wallet APIs**:
   - `GET /api/v1/customer/wallet` — Fetch wallet balance and status.
   - `POST /api/v1/customer/wallet/topup` — Initiate gateway payment to add funds.
   - `GET /api/v1/customer/wallet/transactions` — Transaction ledger history.
2. **Wallet Checkout Integration**:
   - Allow partial or full wallet balance deduction during order checkout with balance validation and debit transaction creation (`ORDER_PAYMENT`).
3. **Admin Wallet Operations**:
   - Block/unblock wallet with audit reason (`isBlocked`, `blockedReason`).
   - Manual balance adjustments (`ADMIN_ADJUSTMENT`).

### Frontend / Admin Deliverables
- Admin Customer Wallet view & block/unblock control.
- *(Storefront customer wallet UI is excluded from current frontend scope; Wallet APIs provided for mobile app/client consumption).*

---

## Phase 9: Cancellation, Returns & Refund Engine

### Objective
Handle customer order cancellation/return requests, admin approval workflows, refund destination routing (original payment method or wallet credit), and inventory restoration.

### Database Tables Involved
- `WebsiteRefund`
- `WebsiteInventoryLog`
- `WebsiteOrderStatusHistory`

### Backend Deliverables
1. **Cancellation & Return Request APIs**:
   - Customer submission endpoints for cancellation/return requests.
2. **Admin Review & Refund Approval Service**:
   - Admin approval/rejection API.
   - Refund processor: trigger gateway refund API or credit customer `WebsiteWallet`.
   - Auto-restock inventory according to configured return workflow policies and record `RETURN_RESTOCK` inventory log.

### Frontend / Admin Deliverables
- Admin Refund & Cancellation management queue.
- *(Storefront customer return UI is excluded from current frontend scope; Cancellation/Refund APIs provided for mobile app/client consumption).*

---

## Phase 10: Delivery, Shipment Tracking & Logistics

### Objective
Integrate delivery logistics providers (e.g., BlueDart, Delhivery), manage order shipment records, generate tracking URLs, and handle milestone tracking updates.

### Database Tables Involved
- `WebsiteShipment`
- `WebsiteShipmentTracking`

### Backend Deliverables
1. **Shipment Management APIs**:
   - `POST /api/v1/website-admin/shipments` — Create shipment record with carrier name, tracking number, shipping cost.
   - Webhook or scheduled sync for carrier tracking updates.
2. **Customer Tracking API**:
   - `GET /api/v1/orders/:id/tracking` — Returns micro-milestones (`LABEL_CREATED`, `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`).

### Frontend / Admin Deliverables
- Admin Order Management shipment dispatch modal.
- *(Storefront customer tracking UI is excluded from current frontend scope; Shipment tracking APIs provided for mobile app/client consumption).*

---

## Phase 11: Customer Support Ticketing System

### Objective
Build a dedicated customer support ticket portal with optional order context linkage, ticket priority, status control, and threaded customer-admin messaging.

### Database Tables Involved
- `WebsiteSupportTicket`
- `WebsiteSupportMessage`

### Backend Deliverables
1. **Customer Ticket APIs**:
   - `POST /api/v1/customer/support/tickets` — Submit ticket with subject, category, priority, optional order ID.
   - `GET /api/v1/customer/support/tickets` — List customer tickets.
   - `POST /api/v1/customer/support/tickets/:id/messages` — Send message / attachment.
2. **Admin Support Queue APIs**:
   - `GET /api/v1/website-admin/support/tickets` — Filter by status (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), website, priority.
   - `PUT /api/v1/website-admin/support/tickets/:id/status` — Update ticket status.

### Frontend / Admin Deliverables
- Admin Support Management inbox.
- *(Storefront support ticketing UI is excluded from current frontend scope; Support Ticket APIs provided for mobile app/client consumption).*

---

## Phase 12: Website Dashboard Analytics & End-to-End Integration

### Objective
Aggregate website-specific operational metrics for the Website Admin Dashboard and execute end-to-end user testing across the entire system.

### Database Tables Involved
- All E-Commerce Tables

### Backend Deliverables
1. **Website Analytics Dashboard API**:
   - `GET /api/v1/website-admin/dashboard/stats` — Returns site-isolated total revenue, total orders, active customer count, low-stock count, pending support tickets count, and recent orders feed.

### Frontend / Admin Deliverables
- Website Admin Dashboard overview screen with cards, charts, and alert tables strictly scoped to the active website.
- Final end-to-end verification of website switching, guest cart merging, order snapshot preservation, payment, wallet, delivery, and support flows.

---

## Summary Phase Matrix

| Phase | Core Domain | Key Tables | Primary Role |
| --- | --- | --- | --- |
| **Phase 1** | Foundation & Admin Auth | `Website`, `WebsiteSetting`, `WebsiteSubadmin`, `WebsiteAdminPreference` | System Setup |
| **Phase 2** | Catalog & Variations | `WebsiteCategory`, `WebsiteProduct`, `WebsiteProductOption`, `WebsiteProductVariant` | Core Catalog |
| **Phase 3** | Inventory & Stock Logs | `WebsiteInventory`, `WebsiteInventoryLog` | Stock Control |
| **Phase 4** | Customer Accounts | `WebsiteCustomer`, `WebsiteCustomerAddress` | User Auth |
| **Phase 5** | Cart & Guest Merging | `WebsiteCart`, `WebsiteCartItem` | Shopping Cart |
| **Phase 6** | Checkout & Order Snapshots | `WebsiteOrder`, `WebsiteOrderItem`, `WebsiteOrderAddress` | Order Engine |
| **Phase 7** | Payments & Gateway Logs | `WebsitePayment`, `WebsitePaymentTransaction` | Financial Processing |
| **Phase 8** | Customer Wallet | `WebsiteWallet`, `WebsiteWalletTransaction` | Wallet Ledger |
| **Phase 9** | Refunds & Restock | `WebsiteRefund`, `WebsiteInventoryLog` | Returns Engine |
| **Phase 10** | Logistics & Tracking | `WebsiteShipment`, `WebsiteShipmentTracking` | Fulfillment |
| **Phase 11** | Customer Support | `WebsiteSupportTicket`, `WebsiteSupportMessage` | Customer Service |
| **Phase 12** | Analytics & E2E Testing | All E-Commerce Tables | Dashboard & Verification |
