# Storefront & E-Commerce Mobile App Integration Guide

This document is the comprehensive, production-ready integration guide for the **Storefront / Mobile Application**. It provides detailed step-by-step instructions, request headers, payload body schemas, response objects, business rules, Razorpay development bypass instructions, and error conditions for every feature.

---

## Table of Contents
1. [App Initialization & Configuration](#1-app-initialization--configuration)
2. [Category Navigation & Tree Hierarchy](#2-category-navigation--tree-hierarchy)
3. [Product Catalog Browsing & Search](#3-product-catalog-browsing--search)
4. [Product Detail Page (PDP) & Variant Matrix](#4-product-detail-page-pdp--variant-matrix)
5. [Mobile OTP Authentication Flow](#5-mobile-otp-authentication-flow)
6. [Customer Profile & Address Book Management](#6-customer-profile--address-book-management)
7. [Guest & Customer Cart Management](#7-guest--customer-cart-management)
8. [Checkout & Order Placement Flow](#8-checkout--order-placement-flow)
9. [Razorpay Payment Gateway & Development Bypass Mode](#9-razorpay-payment-gateway--development-bypass-mode)
10. [Standard API Response Format & Error Codes](#10-standard-api-response-format--error-codes)

---

## 1. App Initialization & Configuration

### Endpoint
`GET /api/v1/website-admin/websites`

### Description
Called on mobile app launch to fetch default website configuration, currency (`INR`), website code, branding details, and active status.

### Request Headers
```http
Content-Type: application/json
```

### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "e2c34918-6701-4475-8025-a2267b140da8",
      "name": "Imag Dental Store",
      "code": "dental-in",
      "domain": "dentalstore.in",
      "currency": "INR",
      "logoUrl": "https://cdn.example.com/logo.png",
      "supportEmail": "support@dentalstore.in",
      "supportPhone": "+91-9876543210",
      "isActive": true
    }
  ]
}
```

### Mobile Integration Rules
- Store the default `websiteId` and `code` locally in app state / local storage.
- Use `code` as the `websiteCode` query parameter in subsequent public APIs.

---

## 2. Category Navigation & Tree Hierarchy

### Endpoint
`GET /api/v1/website-admin/categories?websiteId={websiteId}&isVisible=true`

### Description
Fetches all active storefront categories to build the multi-level app sidebar, category tabs, and navigation menus.

### Query Parameters
- `websiteId` *(string, optional)*: Filter by website ID.
- `isVisible` *(boolean, optional)*: Pass `true` to filter only visible customer-facing categories.

### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
        "name": "Optical Loupes",
        "slug": "optical-loupes",
        "parentId": null,
        "position": 1,
        "isVisible": true,
        "children": []
      }
    ]
  }
}
```

---

## 3. Product Catalog Browsing & Search

### Endpoint
`GET /api/v1/public/products`

### Query Parameters
- `websiteCode` *(string, required)*: E.g., `dental-in`.
- `categorySlug` *(string, optional)*: Filter products by category slug (e.g. `optical-loupes`).
- `search` *(string, optional)*: Search term for product title or SKU.
- `isFeatured` *(boolean, optional)*: Pass `true` for homepage featured grid.
- `page` *(number, optional, default: 1)*: Page index.
- `limit` *(number, optional, default: 20)*: Page size.

### Sample Request
`GET /api/v1/public/products?websiteCode=dental-in&categorySlug=optical-loupes&page=1&limit=20`

### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "c1f72d41-4567-4890-a123-b456789abcde",
        "title": "Ergonomic 3.5x TTL Loupe",
        "slug": "ergo-ttl-loupe-35x",
        "description": "Ultra-lightweight ergonomic flip-up optics for surgical precision",
        "price": 24999,
        "compareAtPrice": 29999,
        "sku": "LOUPE-35X-01",
        "isFeatured": true,
        "images": [
          {
            "url": "https://cdn.example.com/products/loupe-front.jpg",
            "altText": "Front view",
            "position": 1
          }
        ]
      }
    ],
    "meta": {
      "total": 1,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    }
  }
}
```

---

## 4. Product Detail Page (PDP) & Variant Matrix

### Endpoint
`GET /api/v1/public/products/:slug`

### Query Parameters
- `websiteCode` *(string, required)*: E.g., `dental-in`.

### Sample Request
`GET /api/v1/public/products/ergo-ttl-loupe-35x?websiteCode=dental-in`

### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "c1f72d41-4567-4890-a123-b456789abcde",
    "title": "Ergonomic 3.5x TTL Loupe",
    "slug": "ergo-ttl-loupe-35x",
    "description": "Ultra-lightweight ergonomic flip-up optics for surgical precision",
    "price": 24999,
    "compareAtPrice": 29999,
    "sku": "LOUPE-35X-01",
    "images": [
      { "url": "https://cdn.example.com/products/loupe-front.jpg", "position": 1 }
    ],
    "specifications": [
      { "key": "Magnification", "value": "3.5x" },
      { "key": "Working Distance", "value": "420mm" }
    ],
    "options": [
      {
        "id": "opt-1",
        "name": "Frame Color",
        "values": ["Matte Black", "Silver Gray"]
      }
    ],
    "variants": [
      {
        "id": "var-101",
        "sku": "LOUPE-35X-BLK",
        "price": 24999,
        "compareAtPrice": 29999,
        "optionValues": { "Frame Color": "Matte Black" },
        "inventory": {
          "quantity": 15,
          "allowBackorder": false,
          "isOutOfStock": false
        }
      }
    ]
  }
}
```

---

## 5. Mobile OTP Authentication Flow

E-commerce customers authenticate using **Mobile Number + OTP only**. Password login is not required.

### 5.1 Request Mobile OTP
`POST /api/v1/public/customer/auth/send-otp`

#### Request Body
```json
{
  "mobileNumber": "8979226642"
}
```

#### Validation & Rules
- `mobileNumber` must be a valid 10-digit numeric string.
- OTP valid for 5 minutes (`expiresIn: 300`).
- For testing/mobile integration without SMS gateway, the generated 6-digit `otp` is returned in response.

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "mobileNumber": "8979226642",
    "otp": "615923",
    "expiresIn": 300,
    "message": "OTP sent successfully"
  }
}
```

---

### 5.2 Verify Mobile OTP
`POST /api/v1/public/customer/auth/verify-otp`

#### Request Body
```json
{
  "mobileNumber": "8979226642",
  "otp": "615923"
}
```

#### Response Cases

##### Case A: Existing Customer (Instant Login)
```json
{
  "success": true,
  "data": {
    "isNewUser": false,
    "isSignupRequired": false,
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "customer": {
      "id": "cust-99123",
      "websiteId": "e2c34918-6701-4475-8025-a2267b140da8",
      "firstName": "Ajay",
      "lastName": "Kumar",
      "email": "ajay@example.com",
      "phone": "8979226642",
      "status": "ACTIVE"
    }
  }
}
```

##### Case B: New Customer (Signup Required)
```json
{
  "success": true,
  "data": {
    "isNewUser": true,
    "isSignupRequired": true,
    "signupToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "mobileNumber": "8979226642"
  }
}
```

---

### 5.3 Complete Customer Signup
`POST /api/v1/public/customer/auth/complete-signup`

#### Request Body
```json
{
  "signupToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "firstName": "Ajay",
  "lastName": "Kumar",
  "email": "ajay@example.com"
}
```

#### Sample Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "customer": {
      "id": "cust-99123",
      "websiteId": "e2c34918-6701-4475-8025-a2267b140da8",
      "firstName": "Ajay",
      "lastName": "Kumar",
      "email": "ajay@example.com",
      "phone": "8979226642",
      "status": "ACTIVE"
    }
  }
}
```

---

## 6. Customer Profile & Address Book Management

All endpoints require Header:
```http
Authorization: Bearer <accessToken>
```

### 6.1 Get Customer Profile
`GET /api/v1/customer/profile`

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "cust-99123",
    "firstName": "Ajay",
    "lastName": "Kumar",
    "email": "ajay@example.com",
    "phone": "8979226642",
    "addresses": [
      {
        "id": "addr-101",
        "fullName": "Ajay Kumar",
        "phone": "8979226642",
        "addressLine1": "123 Dental Clinic Road",
        "city": "Delhi",
        "state": "Delhi",
        "postalCode": "110001",
        "country": "India",
        "isDefault": true
      }
    ]
  }
}
```

---

### 6.2 Add Saved Address
`POST /api/v1/customer/addresses`

#### Request Body
```json
{
  "fullName": "Ajay Kumar",
  "phone": "8979226642",
  "addressLine1": "Plot 45, Sector 15",
  "addressLine2": "Near Central Hospital",
  "city": "Noida",
  "state": "Uttar Pradesh",
  "postalCode": "201301",
  "country": "India",
  "isDefault": true
}
```

#### Sample Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "addr-102",
    "fullName": "Ajay Kumar",
    "phone": "8979226642",
    "addressLine1": "Plot 45, Sector 15",
    "addressLine2": "Near Central Hospital",
    "city": "Noida",
    "state": "Uttar Pradesh",
    "postalCode": "201301",
    "country": "India",
    "isDefault": true
  }
}
```

---

### 6.3 Update Saved Address
`PUT /api/v1/customer/addresses/:id`

#### Request Body
```json
{
  "addressLine1": "Plot 45, Suite B, Sector 15",
  "isDefault": true
}
```

---

### 6.4 Delete Saved Address
`DELETE /api/v1/customer/addresses/:id`

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "Address deleted successfully"
  }
}
```

---

## 7. Guest & Customer Cart Management

Cart APIs support both guest visitors (via `X-Guest-Token`) and authenticated customers (via `Authorization: Bearer <accessToken>`).

### 7.1 Fetch Cart
`GET /api/v1/public/cart`

#### Headers
- `X-Website-Id` *(required)*: Website ID
- `X-Guest-Token` *(required for guests)*: Client-generated unique UUID string (e.g. `gst_123456789`)
- `Authorization` *(required for logged-in customers)*: `Bearer <accessToken>`

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "cart-5501",
    "guestToken": "gst_123456789",
    "customerId": null,
    "items": [
      {
        "id": "item-01",
        "productId": "c1f72d41-4567-4890-a123-b456789abcde",
        "variantId": "var-101",
        "quantity": 2,
        "unitPrice": 25000,
        "totalPrice": 50000,
        "product": {
          "title": "Ergonomic 3.5x TTL Loupe",
          "sku": "LOUPE-35X-01"
        }
      }
    ],
    "summary": {
      "subtotal": 50000,
      "totalItems": 2
    }
  }
}
```

---

### 7.2 Add Item to Cart
`POST /api/v1/public/cart/items`

#### Request Body
```json
{
  "productId": "c1f72d41-4567-4890-a123-b456789abcde",
  "variantId": "var-101",
  "quantity": 1
}
```

---

### 7.3 Update Cart Item Quantity
`PATCH /api/v1/public/cart/items/:itemId`

#### Request Body
```json
{
  "quantity": 3
}
```

---

### 7.4 Remove Cart Item
`DELETE /api/v1/public/cart/items/:itemId`

---

### 7.5 Merge Guest Cart Upon Login
`POST /api/v1/public/cart/merge`

#### Headers
```http
Authorization: Bearer <accessToken>
```

#### Request Body
```json
{
  "guestToken": "gst_123456789"
}
```

#### Description
Merges all items from guest cart into authenticated customer cart and clears guest token session.

---

## 8. Checkout & Order Placement Flow

### 8.1 Calculate Checkout Totals
`POST /api/v1/checkout/calculate`

#### Request Body
```json
{
  "items": [
    {
      "productId": "c1f72d41-4567-4890-a123-b456789abcde",
      "quantity": 1
    }
  ],
  "couponCode": "WELCOME10",
  "useWallet": false
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "subtotalAmount": 24999,
    "taxAmount": 4500,
    "shippingAmount": 0,
    "discountAmount": 0,
    "totalAmount": 29499,
    "currency": "INR",
    "items": [
      {
        "productId": "c1f72d41-4567-4890-a123-b456789abcde",
        "productName": "Ergonomic 3.5x TTL Loupe",
        "unitPrice": 24999,
        "quantity": 1,
        "totalAmount": 24999
      }
    ]
  }
}
```

---

### 8.2 Create Order (Place Order)
`POST /api/v1/checkout/create-order`

#### Request Body
```json
{
  "customerEmail": "customer@example.com",
  "customerPhone": "9876543210",
  "paymentMethod": "RAZORPAY",
  "items": [
    {
      "productId": "c1f72d41-4567-4890-a123-b456789abcde",
      "quantity": 1
    }
  ],
  "shippingAddress": {
    "fullName": "Ajay Kumar",
    "phone": "9876543210",
    "addressLine1": "123 Dental Clinic Road",
    "city": "Delhi",
    "state": "Delhi",
    "postalCode": "110001",
    "country": "India"
  }
}
```

#### Sample Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "ord-88123",
    "orderNumber": "ORD-20260908-4123",
    "status": "PENDING",
    "paymentStatus": "PENDING",
    "totalAmount": 29499,
    "items": [
      {
        "productName": "Ergonomic 3.5x TTL Loupe",
        "price": 24999,
        "quantity": 1,
        "totalAmount": 24999
      }
    ]
  }
}
```

---

## 9. Razorpay Payment Gateway & Development Bypass Mode

### 9.1 Initiate Payment Gateway Order
`POST /api/v1/public/payments/create-order`

#### Request Body
```json
{
  "orderId": "ord-88123",
  "paymentMethod": "RAZORPAY"
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "paymentId": "pay-101",
    "orderId": "ord-88123",
    "orderNumber": "ORD-20260908-4123",
    "amount": 29499,
    "currency": "INR",
    "gatewayOrderId": "rzp_mock_ord_1757342800123",
    "razorpayKeyId": "rzp_test_bypass_key",
    "isBypassMode": true
  }
}
```

---

### 9.2 Verify Payment Signature
`POST /api/v1/public/payments/verify`

#### Request Body (Bypass Mode Testing)
```json
{
  "orderId": "ord-88123",
  "gatewayOrderId": "rzp_mock_ord_1757342800123",
  "gatewayPaymentId": "rzp_mock_pay_998877",
  "gatewaySignature": "bypass_signature"
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "verified": true,
    "orderId": "ord-88123",
    "orderNumber": "ORD-20260908-4123",
    "paymentStatus": "PAID",
    "orderStatus": "CONFIRMED",
    "isBypassMode": true
  }
}
```

---

### 9.3 Website Admin - Payments & Audit Ledger APIs

#### List Payments & Financial Metrics
`GET /api/v1/website-admin/payments?websiteId={websiteId}&status=PAID`

##### Headers
```http
Authorization: Bearer <adminJwtToken>
```

##### Query Parameters
- `websiteId` (string, required): Active Website UUID
- `status` (string, optional): Filter by payment status (`PAID`, `PENDING`, `FAILED`, `REFUNDED`)
- `search` (string, optional): Search by Gateway Order ID, Payment ID, Order Number, or Customer Email
- `page` (integer, optional): Page number (default: 1)
- `limit` (integer, optional): Items per page (default: 20)

##### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": "pay-101",
        "websiteId": "web-001",
        "orderId": "ord-88123",
        "paymentMethod": "RAZORPAY",
        "gatewayName": "RAZORPAY",
        "gatewayOrderId": "rzp_mock_ord_1757342800123",
        "gatewayPaymentId": "rzp_mock_pay_998877",
        "amount": 29499,
        "currency": "INR",
        "status": "PAID",
        "createdAt": "2026-09-08T18:00:00.000Z",
        "order": {
          "id": "ord-88123",
          "orderNumber": "ORD-20260908-4123",
          "customerEmail": "customer@example.com",
          "customerPhone": "9876543210",
          "totalAmount": 29499,
          "currency": "INR"
        }
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    },
    "summary": {
      "totalRevenue": 29499,
      "paidCount": 1,
      "failedCount": 0,
      "pendingCount": 0
    }
  }
}
```

---

#### Get Payment Details & Transaction Audit Ledger
`GET /api/v1/website-admin/payments/{id}?websiteId={websiteId}`

##### Headers
```http
Authorization: Bearer <adminJwtToken>
```

##### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "payment": {
      "id": "pay-101",
      "websiteId": "web-001",
      "orderId": "ord-88123",
      "paymentMethod": "RAZORPAY",
      "gatewayName": "RAZORPAY",
      "gatewayOrderId": "rzp_mock_ord_1757342800123",
      "gatewayPaymentId": "rzp_mock_pay_998877",
      "amount": 29499,
      "currency": "INR",
      "status": "PAID",
      "transactions": [
        {
          "id": "tx-001",
          "transactionType": "PAYMENT_INITIATED",
          "amount": 29499,
          "currency": "INR",
          "status": "PENDING",
          "payload": { "isBypassMode": true },
          "createdAt": "2026-09-08T18:00:00.000Z"
        },
        {
          "id": "tx-002",
          "transactionType": "PAYMENT_SUCCESS",
          "amount": 29499,
          "currency": "INR",
          "status": "PAID",
          "payload": { "verified": true, "gatewayPaymentId": "rzp_mock_pay_998877" },
          "createdAt": "2026-09-08T18:00:05.000Z"
        }
      ]
    }
  }
}
```

---

## 10. Customer Digital Wallet & Transaction Ledger APIs

### 10.1 Get Customer Wallet Balance & Status
`GET /api/v1/public/customer/wallet?websiteId={websiteId}`

#### Headers
```http
Authorization: Bearer <customerJwtToken>
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "wallet": {
      "id": "wal-101",
      "websiteId": "web-001",
      "customerId": "cust-501",
      "balance": 1500,
      "currency": "INR",
      "isBlocked": false,
      "blockedReason": null,
      "createdAt": "2026-09-09T10:00:00.000Z"
    }
  }
}
```

---

### 10.2 Get Customer Wallet Transaction History
`GET /api/v1/public/customer/wallet/transactions?websiteId={websiteId}&page=1&limit=20`

#### Headers
```http
Authorization: Bearer <customerJwtToken>
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "wtx-001",
        "walletId": "wal-101",
        "transactionType": "TOPUP",
        "amount": 500,
        "balanceBefore": 1000,
        "balanceAfter": 1500,
        "description": "Wallet top-up via gateway order rzp_topup_17573428",
        "createdAt": "2026-09-09T11:00:00.000Z"
      },
      {
        "id": "wtx-002",
        "walletId": "wal-101",
        "transactionType": "ORDER_PAYMENT",
        "amount": 500,
        "balanceBefore": 1500,
        "balanceAfter": 1000,
        "referenceOrderId": "ord-88123",
        "description": "Payment for order ORD-20260908-4123",
        "createdAt": "2026-09-09T11:15:00.000Z"
      }
    ],
    "pagination": {
      "total": 2,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    }
  }
}
```

---

### 10.3 Initiate Wallet Top-Up Order
`POST /api/v1/public/customer/wallet/topup?websiteId={websiteId}`

#### Headers
```http
Authorization: Bearer <customerJwtToken>
```

#### Request Body
```json
{
  "amount": 500,
  "paymentMethod": "RAZORPAY"
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "walletId": "wal-101",
    "amount": 500,
    "currency": "INR",
    "gatewayOrderId": "rzp_topup_1757342800999",
    "razorpayKeyId": "rzp_test_bypass_key",
    "isBypassMode": true
  }
}
```

---

### 10.4 Verify Wallet Top-Up Signature
`POST /api/v1/public/customer/wallet/topup/verify?websiteId={websiteId}`

#### Headers
```http
Authorization: Bearer <customerJwtToken>
```

#### Request Body
```json
{
  "gatewayOrderId": "rzp_topup_1757342800999",
  "gatewayPaymentId": "rzp_pay_mock_887766",
  "gatewaySignature": "bypass_signature"
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "verified": true,
    "wallet": {
      "id": "wal-101",
      "balance": 2000,
      "currency": "INR"
    },
    "transaction": {
      "id": "wtx-003",
      "transactionType": "TOPUP",
      "amount": 500,
      "balanceBefore": 1500,
      "balanceAfter": 2000,
      "description": "Wallet top-up via gateway order rzp_topup_1757342800999"
    }
  }
}
```

---

### 10.5 Website Admin - Customer Wallets APIs

#### List Customer Wallets & Aggregates
`GET /api/v1/website-admin/wallets?websiteId={websiteId}&search=john`

##### Headers
```http
Authorization: Bearer <adminJwtToken>
```

##### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "wallets": [
      {
        "id": "wal-101",
        "websiteId": "web-001",
        "customerId": "cust-501",
        "balance": 2000,
        "currency": "INR",
        "isBlocked": false,
        "customer": {
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com"
        }
      }
    ],
    "summary": {
      "totalBalance": 2000,
      "totalWallets": 1,
      "blockedWallets": 0,
      "activeWallets": 1
    }
  }
}
```

---

#### Admin Manual Wallet Adjustment
`POST /api/v1/website-admin/wallets/adjust`

##### Headers
```http
Authorization: Bearer <adminJwtToken>
```

##### Request Body
```json
{
  "websiteId": "web-001",
  "customerId": "cust-501",
  "amount": 100,
  "type": "CREDIT",
  "reason": "Goodwill gesture credit for shipping delay"
}
```

##### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "wallet": {
      "id": "wal-101",
      "balance": 2100
    },
    "transaction": {
      "id": "wtx-004",
      "transactionType": "ADMIN_ADJUSTMENT",
      "amount": 100,
      "balanceBefore": 2000,
      "balanceAfter": 2100
    }
  }
}
```

---

#### Block / Unblock Customer Wallet
`POST /api/v1/website-admin/wallets/block`

##### Headers
```http
Authorization: Bearer <adminJwtToken>
```

##### Request Body
```json
{
  "websiteId": "web-001",
  "customerId": "cust-501",
  "isBlocked": true,
  "reason": "Investigating suspicious chargeback request"
}
```

##### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "wal-101",
    "isBlocked": true,
    "blockedReason": "Investigating suspicious chargeback request"
  }
}
```

---

## 11. Customer Support Inquiries & Email Replies APIs

### 11.1 Submit Customer Support Inquiry (Public)
`POST /api/v1/public/support/inquire`

#### Description
Allows storefront visitors / customers to submit support inquiries with name, email, phone, subject, and message without requiring account authentication.

#### Request Body
```json
{
  "websiteId": "862c6d42-f35a-4734-90c0-73fc4f1234a6",
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "phone": "9876543210",
  "subject": "Inquiry regarding 3.5x TTL Loupe warranty",
  "message": "Hi, does this product come with an extended warranty option for optical lenses?",
  "orderId": null
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "tick-101",
    "websiteId": "862c6d42-f35a-4734-90c0-73fc4f1234a6",
    "ticketNumber": "TICK-20260909-4123",
    "subject": "Inquiry regarding 3.5x TTL Loupe warranty",
    "status": "OPEN",
    "createdAt": "2026-09-09T17:50:00.000Z",
    "customer": {
      "id": "cust-501",
      "firstName": "Rahul",
      "lastName": "Sharma",
      "email": "rahul@example.com",
      "phone": "9876543210"
    }
  }
}
```

---

### 11.2 Website Admin - List Support Inquiries
`GET /api/v1/website-admin/support/inquiries?websiteId={websiteId}&status=OPEN`

#### Headers
```http
Authorization: Bearer <adminJwtToken>
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "tickets": [
      {
        "id": "tick-101",
        "ticketNumber": "TICK-20260909-4123",
        "subject": "Inquiry regarding 3.5x TTL Loupe warranty",
        "status": "OPEN",
        "createdAt": "2026-09-09T17:50:00.000Z",
        "customer": {
          "firstName": "Rahul",
          "lastName": "Sharma",
          "email": "rahul@example.com",
          "phone": "9876543210"
        },
        "messages": [
          {
            "id": "msg-001",
            "senderType": "CUSTOMER",
            "message": "Hi, does this product come with an extended warranty option for optical lenses?",
            "createdAt": "2026-09-09T17:50:00.000Z"
          }
        ]
      }
    ],
    "summary": {
      "totalTickets": 1,
      "openTickets": 1,
      "inProgressTickets": 0,
      "resolvedTickets": 0
    }
  }
}
```

---

### 11.3 Website Admin - Reply to Customer via Email
`POST /api/v1/website-admin/support/reply`

#### Headers
```http
Authorization: Bearer <adminJwtToken>
```

#### Request Body
```json
{
  "ticketId": "tick-101",
  "replyMessage": "Hello Rahul, yes! All our TTL surgical loupes come with a 3-year limited warranty, and extended optical coverage is available upon request.",
  "updateStatus": "RESOLVED"
}
```

#### Sample Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "ticket": {
      "id": "tick-101",
      "ticketNumber": "TICK-20260909-4123",
      "status": "RESOLVED"
    },
    "emailSent": true
  }
}
```

---

## 12. Standard API Response Format & Error Codes

### Success Response Wrapper
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response Wrapper
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Valid 10-digit phone number is required",
    "details": []
  }
}
```

### Standard Error Codes
| Code | HTTP Status | Description |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | `400` | Input payload validation failed |
| `UNAUTHORIZED` | `401` | Missing / invalid JWT token or incorrect OTP |
| `FORBIDDEN` | `403` | Customer account suspended or access denied |
| `NOT_FOUND` | `404` | Requested product, variant, category, or order not found |
| `INTERNAL_SERVER_ERROR` | `500` | Server exception error |
