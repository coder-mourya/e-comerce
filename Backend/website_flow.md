# E-commerce Website — Final Implementation Flow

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
> * **Backend Storefront APIs MUST still be fully created and maintained** as specified in the documented flow so that future Storefront client applications (mobile apps / web storefronts) can consume them seamlessy.
> * **Existing PD Checker Admin MUST remain completely isolated** — Do NOT mix Website Admin functionality into existing PD Checker components, Redux slices, auth, hooks, or permissions.

## 1. Architecture

The e-commerce system will be part of the existing project but must remain logically separate from the existing "Imag" mobile application/admin functionality.

Both systems will use the same overall administration platform, but their business logic, APIs, frontend sections, and data handling must remain independent.

```text
Existing Admin
│
├── Imag / Mobile App Admin
│
└── Website Admin
      │
      ├── Website 1
      ├── Website 2
      └── Website 3
```

The Website Admin must not depend on Imag functionality.

Changes in the e-commerce system must not break or change the existing Imag system.

---

## 2. Multiple Website Structure

The system must support multiple e-commerce websites under the same platform.

All websites will use the same underlying product, customer, order, payment, inventory and other e-commerce structures.

Each website must have its own separate data/content.

```text
Platform
│
├── Website A
│   ├── Products
│   ├── Customers
│   ├── Orders
│   └── Settings
│
├── Website B
│   ├── Products
│   ├── Customers
│   ├── Orders
│   └── Settings
│
└── Website C
```

The admin should select/switch the active website before managing website-specific data.

Do not create a completely different database structure for every website. Use the same structure with website identification/isolation.

---

## 3. Admin Entry Flow

Main admin logs into the existing administration system.

```text
Admin Login
   ↓
Check Last Admin Location
   ↓
Existing Admin OR Website Admin
```

The existing admin sidebar should contain a Website Admin option.

```text
Existing Admin
   ↓
Website Admin
   ↓
Select Website
   ↓
Website Dashboard
```

The Website Admin option must only be available to the main admin.

---

## 4. Remember Last Admin Location

Store the last admin area used.

Possible values:

```text
EXISTING_ADMIN
WEBSITE_ADMIN
```

Example:

```text
Admin logs out from Website Admin
        ↓
Next login
        ↓
Website Admin
```

If the admin logs out from the existing admin:

```text
Admin logs out from Existing Admin
        ↓
Next login
        ↓
Existing Admin
```

---

## 5. Website Subadmin

Website Subadmins are separate from the existing application's employee/role system.

Main admin can create Website Subadmins.

```text
Website Admin
   ↓
Subadmin Management
   ↓
Create Subadmin
   ↓
Enter Details
   ↓
Account Created
   ↓
Credentials Sent by Email
   ↓
Subadmin Login
   ↓
Website Admin
```

Subadmin must not see the option to switch to the existing Imag/admin section.

There should be no complex role/permission matrix for Website Admin.

Default Website Admin access:

```text
Main Admin = Full Website Access
Subadmin   = Full Website Access
```

If later the business wants restricted permissions, this should be added as a separate feature.

---

# 6. Website Admin Sections

Website Admin should contain:

```text
Dashboard
User Management
Product Management
Category Management
Inventory Management
Order Management
Payment Management
Wallet Management
Support Management
Delivery Management
Subadmin Management
Website Settings
```

---

# 7. Website Customer Authentication

Website customers must have a separate customer account system.

Customer flow:

```text
Register
Login
Forgot Password
Reset Password
Profile
Addresses
Orders
Wallet
Support
Logout
```

Customer accounts must not be mixed with existing Imag employees/admin users.

---

# 8. Guest Shopping

The website must support guest users.

A customer can:

```text
Open Website
   ↓
Browse Products
   ↓
Add Product to Cart
   ↓
Continue Shopping
```

without creating an account.

When the guest logs in/signs up:

```text
Guest Cart
   ↓
Customer Login/Signup
   ↓
Merge Guest Cart
   ↓
Customer Cart
```

The guest cart must not be lost.

If the same product/variation exists in both carts, quantities should be merged according to the defined cart-merging rule.

---

# 9. Product Flow

Admin:

```text
Product Management
   ↓
Add Product
   ↓
Basic Information
   ↓
Images
   ↓
Description
   ↓
Specifications
   ↓
Category
   ↓
Variations
   ↓
Price
   ↓
Inventory
   ↓
SEO Information
   ↓
Publish
```

Product should support:

* Product name/title
* URL/slug
* Product description
* Specifications
* Multiple images
* Category
* Brand/vendor where required
* Tags
* Base price
* Compare-at price where required
* Product SKU
* Barcode where required
* Product availability
* Inventory
* Shipping information
* SEO title
* SEO description
* SEO URL/canonical information
* Search information
* Product status
* Product visibility
* Product variations

The product structure must be flexible enough for a Shopify-like e-commerce system.

---

# 10. Product Variations

Products can have multiple variation options.

Examples:

```text
Size
Pack Size
Taper
Length
Color
Model
```

A product can have one or multiple variation types.

Example:

```text
Product
   ↓
Taper: 10°, 15°, 20°
Length: 35mm, 40mm, 45mm
```

Each variation combination may have its own:

* Price
* SKU
* Inventory
* Availability
* Barcode
* Weight
* Image

Customer flow:

```text
Product Details
   ↓
Select Variation
   ↓
Select Quantity
   ↓
Add to Cart / Buy Now
```

---

# 11. Category Flow

Admin:

```text
Category Management
   ↓
Create Category
   ↓
Add Name
   ↓
Add Image/Description
   ↓
Set Visibility
   ↓
Publish
```

Categories should support parent/child structure where required.

Example:

```text
Dental Equipment
   ├── Dental Loupes
   ├── Dental Instruments
   └── Accessories
```

---

# 12. Inventory Flow

Inventory is connected to products and variations.

```text
Admin sets stock
       ↓
Customer places order
       ↓
Stock decreases
```

For cancellation/refund/return:

```text
Order Cancelled / Returned
       ↓
Check configured workflow
       ↓
Stock restored if applicable
```

Admin can:

* View stock
* Add stock
* Reduce stock
* Manually adjust stock
* View low-stock products
* View variation-level stock

Inventory updates must happen through backend logic and must not rely only on frontend calculations.

---

# 13. Cart Flow

```text
Product
   ↓
Select Variation
   ↓
Add to Cart
   ↓
Cart
```

Customer can:

* Increase quantity
* Decrease quantity
* Remove item
* View subtotal
* View applicable discount
* View shipping charge
* View final amount
* Proceed to checkout

Cart must support both:

```text
Guest Cart
Customer Cart
```

---

# 14. Checkout Flow

```text
Cart
   ↓
Checkout
   ↓
Customer Information
   ↓
Shipping Address
   ↓
Order Summary
   ↓
Shipping Charges
   ↓
Final Amount
   ↓
Payment
   ↓
Payment Verification
   ↓
Order Confirmation
```

The backend must calculate/validate the final order amount.

The frontend must not be trusted for:

* Final price
* Discount
* Tax
* Shipping
* Inventory
* Payment success

---

# 15. Payment Flow

Payment gateway must be designed so that the system is not permanently dependent on one provider.

Initial gateway may be Razorpay or another selected provider.

```text
Checkout
   ↓
Create Payment
   ↓
Payment Gateway
   ↓
Customer Pays
   ↓
Backend Verifies Payment
   ↓
Payment Successful
   ↓
Order Confirmed
```

Failed payment:

```text
Payment Failed
   ↓
Order is not treated as successfully paid
   ↓
Customer can retry according to checkout flow
```

Admin can view payment information from Order Management / Payment Management.

---

# 16. Order Flow

Successful checkout creates an order.

```text
Customer
   ↓
Checkout
   ↓
Payment
   ↓
Payment Verification
   ↓
Order Created
   ↓
Admin Order Management
```

Admin can view:

* Order details
* Customer details
* Products
* Selected variations
* Quantity
* Price
* Shipping address
* Billing information
* Payment information
* Delivery information
* Order status

---

# 17. Order Status

Backend controls the available order statuses.

Recommended flow:

```text
PENDING
   ↓
CONFIRMED
   ↓
PROCESSING
   ↓
PACKED
   ↓
SHIPPED
   ↓
OUT_FOR_DELIVERY
   ↓
DELIVERED
```

Alternative states:

```text
CANCELLED
RETURN_REQUESTED
RETURNED
REFUND_REQUESTED
REFUNDED
```

Actual status transitions should be controlled by backend business rules.

---

# 18. Delivery Flow

After an order is successfully placed/confirmed:

```text
Order
   ↓
Delivery Partner
   ↓
Shipment Created
   ↓
Tracking Information
   ↓
Delivery Updates
   ↓
Website/Admin
```

The third-party delivery partner provides:

* Delivery charges
* Delivery options
* Tracking number
* Shipment status
* Delivery updates

Admin can view tracking information from Order Management.

The integration should be designed so the delivery provider can be changed later.

---

# 19. Refund / Cancellation Flow

Customer can request cancellation/refund according to the business rules and terms & conditions.

```text
Customer
   ↓
Cancellation / Refund Request
   ↓
Admin Review
   ↓
Approved / Rejected
```

For approved refund:

```text
Refund Approved
   ↓
Payment Refund
   ↓
Refund Recorded
   ↓
Wallet Credit if applicable
```

Inventory restoration must follow the configured cancellation/return workflow.

---

# 20. Wallet Flow

Customers have a wallet.

Customer can add money to the wallet using an available payment method.

```text
Customer
   ↓
Wallet
   ↓
Add Money
   ↓
Payment
   ↓
Wallet Balance Updated
```

During checkout:

```text
Checkout
   ↓
Select Wallet
   ↓
Use Wallet Balance
   ↓
Purchase
```

If the wallet does not contain enough balance, the system should support the configured additional-payment flow if required.

Refund:

```text
Refund
   ↓
Approved
   ↓
Money Added to Wallet
   ↓
Customer Can Use Balance Later
```

Every wallet movement must have a transaction record.

Admin can:

* View customer wallet
* View wallet transactions
* View money added
* View money used
* View refunds credited
* Block/bar a wallet
* Add a reason for blocking
* Unblock wallet when applicable

---

# 21. Customer Support Flow

Customer:

```text
Support
   ↓
Submit Query/Request
   ↓
Support Ticket Created
```

Admin:

```text
Support Management
   ↓
View Request
   ↓
View Customer
   ↓
Respond
   ↓
Update Status
```

Support status should be controlled by the system.

---

# 22. Customer Management

Admin can:

```text
View Customers
Search Customers
View Customer Profile
View Customer Orders
View Customer Wallet
View Customer Details
Activate Customer
Deactivate Customer
```

Customer order history must remain available even if the customer account is later deactivated.

---

# 23. Website Dashboard

Dashboard should show website-specific information for the currently selected website.

```text
Total Products
Total Orders
Total Customers
Recent Orders
Low Stock Products
Payment Summary
Pending Support Requests
```

Do not mix data from different websites.

---

# 24. Website Switching

If multiple websites exist:

```text
Website Admin
   ↓
Website Switcher
   ↓
Select Website
   ↓
Dashboard / Products / Orders / Customers
```

After selecting a website, all displayed and managed data must belong to that website until the admin switches again.

---

# 25. Important Data Isolation Rule

Every website-specific record must belong to a specific website.

Example:

```text
Website A Product
```

must never accidentally appear on:

```text
Website B
```

The same applies to:

* Customers
* Products
* Categories
* Orders
* Inventory
* Wallets
* Support requests
* Payments
* Delivery information

The database structure can be shared, but the data must remain website-specific.

---

# 26. Final System Flow

```text
                         PLATFORM
                            │
                ┌───────────┴───────────┐
                │                       │
          Imag / Existing          Website Admin
             System                     │
                                       │
                               Select Website
                                       │
                     ┌─────────────────┼─────────────────┐
                     │                 │                 │
                  Products          Customers          Orders
                     │                 │                 │
                Variations           Cart             Payment
                     │                 │                 │
                 Inventory          Checkout         Delivery
                                       │                 │
                                      Wallet          Refunds
                                       │
                                    Support
```

The e-commerce system should be developed as an independent module inside the existing project, with clear separation from the Imag application while allowing the main admin to manage both from the same administration platform.
