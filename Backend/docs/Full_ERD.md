# Database ERD & Documentation — Order & Manufacturing Management System

**Database:** PostgreSQL
**ORM:** Prisma
**Scope:** RBAC & Authentication, Distributors, Products & Inventory, Dynamic Product Forms, Orders, Technician Workflow, QC Workflow

> This document describes the *existing, finalized* schema (see `schema.prisma`). It is documentation only — no models were changed, simplified, or regenerated to produce this file. It is written to be edited by hand as the schema evolves; each table section is self-contained, so you can add/update a table's documentation without touching the rest of the file.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Database Modules](#2-database-modules)
3. [ERD Diagrams (Mermaid)](#3-erd-diagrams-mermaid)
4. [Table Definitions](#4-table-definitions)
5. [Relationship Explanations](#5-relationship-explanations)
6. [Architecture Decisions](#6-architecture-decisions)
7. [Future Scalability Notes](#7-future-scalability-notes)
8. [Suggested Improvements](#8-suggested-improvements)

---

## 1. System Overview

The system is an **order and manufacturing management platform** built for a manufacturer that fabricates and repairs custom medical/optical devices (loupes, headlights, and related accessories) on a per-order, per-patient basis.

It serves five user-facing surfaces:

| Surface | Users | Primary Actions |
|---|---|---|
| Mobile app (Android/iOS) | Distributors | Place indirect orders, submit measurements/forms, track order status |
| Admin panel | Admin | Full system configuration, direct order creation, dashboards, RBAC management |
| Sub-admin panel | Sub Admin | Scoped administrative operations per assigned permissions |
| Distributor portal | Distributor | Profile management, password reset, order history |
| Technician / QC views | Technician, QC | Work queues, checklists, status updates |

The database is the single source of truth across all five surfaces — the same `product_form_sections` / `product_form_fields` structure that renders a dynamic form in the mobile app is what renders it in the admin panel, and the same `orders` / `order_products` lifecycle drives both the technician queue and the QC queue.

**Core design pillars:**

- **Role- and permission-based access control**, with dynamic, admin-defined permissions and per-employee overrides — not a hardcoded role enum with fixed capabilities.
- **A dynamic form engine** (`product_form_sections` → `product_form_fields` → `order_product_field_values`) that lets the business add new products and new measurement fields (e.g. a new lens parameter) without a code deployment or a database migration.
- **A dual-channel order model** (Direct vs Indirect) that cleanly distinguishes admin-created and distributor-created orders while feeding the same downstream technician/QC pipeline.
- **Full audit trails** for order status, QC decisions, and inventory movement, so every state transition is reconstructable after the fact.

---

## 2. Database Modules

The schema is organized into six modules. Each has its own ERD diagram in Section 3 and its own table group in Section 4.

| # | Module | Tables |
|---|---|---|
| # | Module                   | Tables                                                                                           | ------------------------------------------------------------------------------------------------ |
| 1 | Authentication & RBAC    | `roles`, `permissions`, `role_permissions`, `users`, `user_permissions`, `password_reset_tokens` |
| 2 | Users & Distributors     | `users`, `distributors`                                                                          |
| 3 | Products & Dynamic Forms | `categories`, `variations`, `products`, `product_form_sections`, `product_form_fields`           |
| 4 | Orders                   | `orders`, `order_products`, `order_product_field_values`, `order_status_history`                 |
| 5 | Dynamic Workflow         | `role_levels`, `employee_levels`, `measurement_workflow_histories`                               |
| 6 | QC Workflow              | `qc_checklist_templates`, `qc_assignments`, `qc_results`, `qc_history`                           |


---

## 3. ERD Diagrams (Mermaid)

### 3.1 Authentication & RBAC

```mermaid
erDiagram
    ROLES {
        uuid id PK
        string name UK "unique"
        string description "nullable"
        boolean is_system_role "default false"
        enum status "ProductStatus, default ACTIVE"
        timestamp created_at
        timestamp updated_at
    }

    PERMISSIONS {
        uuid id PK
        string module
        string action
        string code UK "unique"
        timestamp created_at
    }

    ROLE_PERMISSIONS {
        uuid role_id PK,FK
        uuid permission_id PK,FK
    }

    USERS {
        uuid id PK
        string name
        string email UK "unique"
        string phone "nullable"
        string password_hash
        enum user_type "UserType: ADMIN / EMPLOYEE / DISTRIBUTOR"
        uuid role_id FK "nullable"
        enum status "UserStatus, default ACTIVE"
        timestamp created_at
        timestamp updated_at
    }

    USER_PERMISSIONS {
        uuid id PK
        uuid user_id FK
        uuid permission_id FK
        enum override_type "GRANT / DENY"
        timestamp created_at
    }

    PASSWORD_RESET_TOKENS {
        uuid id PK
        uuid user_id FK "nullable"
        uuid distributor_id FK "nullable"
        string token_hash UK "unique"
        timestamp expires_at
        timestamp used_at "nullable"
        timestamp created_at
    }

    DISTRIBUTORS {
        uuid id PK
        string email UK "see Module 2 for full definition"
    }

    ROLES ||--o{ USERS : "has"
    ROLES ||--o{ ROLE_PERMISSIONS : "grants (composite PK role_id+permission_id)"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted via"
    USERS ||--o{ USER_PERMISSIONS : "overrides with"
    PERMISSIONS ||--o{ USER_PERMISSIONS : "overridden as"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "requests (nullable FK)"
    DISTRIBUTORS ||--o{ PASSWORD_RESET_TOKENS : "requests (nullable FK)"
```

**Notes on this diagram:**
- `ROLE_PERMISSIONS` and `USER_PERMISSIONS` are the two many-to-many resolvers: role-level defaults vs. per-employee overrides.
- `PASSWORD_RESET_TOKENS` has two nullable FKs (`user_id`, `distributor_id`) — exactly one is populated per row, enforced by a Postgres `CHECK` constraint (see Section 4).

---

### 3.2 Users & Distributors

```mermaid
erDiagram
    USERS {
        uuid id PK
        string name
        string email UK
        string phone "nullable"
        string password_hash
        enum user_type "UserType"
        uuid role_id FK "nullable"
        enum status "UserStatus"
        timestamp created_at
        timestamp updated_at
    }

    ROLES {
        uuid id PK
        string name UK "see Module 1"
    }

    DISTRIBUTORS {
        uuid id PK
        string distributor_custom_id UK "unique display code"
        uuid user_id FK "nullable, unique"
        string name
        string email UK "unique"
        string phone "nullable"
        string country "default India"
        string_array states
        string_array districts
        string password_hash "nullable"
        enum status "DistributorStatus, default ACTIVE"
        timestamp created_at
        timestamp updated_at
    }

    ORDERS {
        uuid id PK
        string order_number UK "see Module 4"
        uuid distributor_id FK "nullable"
        uuid created_by_user_id FK "nullable"
        uuid assigned_technician_id FK "nullable"
    }

    ROLES ||--o{ USERS : "assigned to"
    DISTRIBUTORS ||--o{ ORDERS : "places (indirect channel)"
    USERS ||--o{ ORDERS : "creates (direct channel)"
    USERS ||--o{ ORDERS : "assigned as technician"
```

**Notes on this diagram:**
- `users` and `distributors` are **two separate tables**, not a single polymorphic "accounts" table — see rationale in Section 5.
- `users` has two distinct relationships into `orders` (creator vs. assigned technician), implemented as two separate named foreign keys.

---

### 3.3 Products & Dynamic Forms

```mermaid
erDiagram

    CATEGORIES {
        uuid id PK
        string name UK "unique"
        enum status "Status"
        timestamp created_at
        timestamp updated_at
    }

    VARIATIONS {
        uuid id PK
        string name UK "unique"
        enum status "Status"
        timestamp created_at
        timestamp updated_at
    }

    PRODUCTS {
        uuid id PK
        string sku_code UK "unique"
        string name
        uuid category_id FK
        uuid variation_id FK
        enum status "Status"
        timestamp created_at
        timestamp updated_at
    }

    PRODUCT_FORM_SECTIONS {
        uuid id PK
        uuid product_id FK
        string name
        int sort_order
        enum status "Status"
        timestamp created_at
        timestamp updated_at
    }

    PRODUCT_FORM_FIELDS {
        uuid id PK
        uuid section_id FK
        string field_key
        string label
        enum field_type "FieldType"
        json options "nullable"
        boolean is_required
        boolean is_active
        int sort_order
        timestamp created_at
        timestamp updated_at
    }

    CATEGORIES ||--o{ PRODUCTS : "contains"
    VARIATIONS ||--o{ PRODUCTS : "assigned to"
    PRODUCTS ||--o{ PRODUCT_FORM_SECTIONS : "has"
    PRODUCT_FORM_SECTIONS ||--o{ PRODUCT_FORM_FIELDS : "contains"
```

**Notes on this diagram:**

- Each product belongs to exactly one category through `products.category_id`.
- Each product is associated with exactly one variation through `products.variation_id`. A variation (such as "3.5X", "5X", or "Standard") can be reused by multiple products, creating a one-to-many relationship between `variations` and `products`.
- `product_form_sections` defines the logical sections displayed on the product order form (for example, "Doctor Details", "Loupes Specifications", or "Doctor Measurements").
- `product_form_fields` defines the fields within each section, including their type, validation rules, display order, and whether they are required or active.
- The combination of `products`, `product_form_sections`, and `product_form_fields` allows the mobile app and admin panel to render product-specific forms dynamically without requiring database schema changes when new products, sections, or fields are introduced.

---

### 3.4 Orders & Dynamic Forms

```mermaid
erDiagram
    ORDERS {
        uuid id PK
        string order_number UK "unique"
        enum type "OrderType: NEW / REPAIR"
        enum channel "OrderChannel: DIRECT / INDIRECT"
        enum status "OrderStatus, default PENDING"
        uuid distributor_id FK "nullable"
        uuid created_by_user_id FK "nullable"
        uuid assigned_technician_id FK "nullable"
        timestamp order_date
        timestamp created_at
        timestamp updated_at
    }

    ORDER_PRODUCTS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        int quantity "default 1"
        enum status "LineItemStatus, default PENDING"
        timestamp created_at
        timestamp updated_at
    }

    ORDER_PRODUCT_FIELD_VALUES {
        uuid id PK
        uuid order_product_id FK
        uuid field_id FK
        string value_text "nullable"
        float value_number "nullable"
        string file_url "nullable"
        timestamp created_at
    }

    PRODUCT_FORM_FIELDS {
        uuid id PK
        string field_key "see Module 3"
    }

    ORDER_STATUS_HISTORY {
        uuid id PK
        uuid order_id FK
        enum from_status "OrderStatus"
        enum to_status "OrderStatus"
        uuid changed_by_user_id FK
        string remarks "nullable"
        timestamp created_at
    }

    PRODUCTS {
        uuid id PK
        string sku_code UK "see Module 3"
    }

    ORDERS ||--o{ ORDER_PRODUCTS : "contains"
    PRODUCTS ||--o{ ORDER_PRODUCTS : "ordered as"
    ORDER_PRODUCTS ||--o{ ORDER_PRODUCT_FIELD_VALUES : "has (EAV)"
    PRODUCT_FORM_FIELDS ||--o{ ORDER_PRODUCT_FIELD_VALUES : "defines value for"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "logs"
```

**Notes on this diagram:**
- `ORDER_PRODUCT_FIELD_VALUES` is the EAV (Entity-Attribute-Value) table that stores every dynamic form answer (doctor details, loupe specs, eye measurements, prescription file, case/accessory notes) as a row referencing the `product_form_field` it answers, unique per `(order_product_id, field_id)`.
- `ORDERS.channel` (`DIRECT`/`INDIRECT`) plus the two nullable creator FKs together model "who placed this order" without a polymorphic association.

---

### 3.5 Dynamic Workflow & Role Levels

```mermaid
erDiagram
    ORDER_PRODUCTS {
        uuid id PK
        uuid current_level_id FK "nullable"
        uuid current_assigned_employee_id FK "nullable"
    }

    ROLE_LEVELS {
        uuid id PK
        uuid role_id FK
        string name
        string level_code
        int sort_order
    }

    EMPLOYEE_LEVELS {
        uuid id PK
        uuid employee_id FK
        uuid level_id FK
    }

    MEASUREMENT_WORKFLOW_HISTORIES {
        uuid id PK
        uuid order_product_id FK
        uuid level_id FK
        uuid employee_id FK "nullable"
        timestamp started_at
        timestamp completed_at "nullable"
        enum status "StepStatus"
        string remarks "nullable"
    }

    USERS {
        uuid id PK
    }

    ROLES {
        uuid id PK
    }

    ROLES ||--o{ ROLE_LEVELS : "has"
    ROLE_LEVELS ||--o{ EMPLOYEE_LEVELS : "assigned via"
    USERS ||--o{ EMPLOYEE_LEVELS : "has level"
    ORDER_PRODUCTS ||--o{ MEASUREMENT_WORKFLOW_HISTORIES : "tracks workflow"
    ROLE_LEVELS ||--o{ MEASUREMENT_WORKFLOW_HISTORIES : "at level"
    USERS ||--o{ MEASUREMENT_WORKFLOW_HISTORIES : "completed by"
    ROLE_LEVELS ||--o{ ORDER_PRODUCTS : "currently at"
    USERS ||--o{ ORDER_PRODUCTS : "currently assigned to"
```

**Notes on this diagram:**
- `ROLE_LEVELS` defines dynamic verification and tracking steps associated with specific Roles.
- `EMPLOYEE_LEVELS` supports assigning multiple dynamic capability levels to employees.
- `MEASUREMENT_WORKFLOW_HISTORIES` records historical state progression for each order line item (measurement) moving from one level to the next.

---

### 3.6 QC Workflow

```mermaid
erDiagram
    ORDER_PRODUCTS {
        uuid id PK
        enum status "LineItemStatus - see Module 4"
    }

    PRODUCTS {
        uuid id PK
        string sku_code "see Module 3"
    }

    USERS {
        uuid id PK
        string name "see Module 2"
    }

    QC_CHECKLIST_TEMPLATES {
        uuid id PK
        uuid product_id FK "nullable - null means global template"
        string item_name
        string particulars "nullable"
        int sort_order "default 0"
        enum status "ProductStatus"
    }

    QC_ASSIGNMENTS {
        uuid id PK
        uuid order_product_id FK
        uuid qc_user_id FK
        uuid assigned_by FK
        timestamp assigned_at
        enum status "StepStatus, default PENDING"
    }

    QC_RESULTS {
        uuid id PK
        uuid qc_assignment_id FK
        uuid checklist_item_id FK
        enum result "QcResultValue: OK / NOT_OK"
        string remarks "nullable"
    }

    ORDERS {
        uuid id PK
        string order_number "see Module 4"
    }

    QC_HISTORY {
        uuid id PK
        uuid order_id FK
        enum action "QcAction: APPROVED / REJECTED / REVERTED"
        uuid performed_by FK
        string remarks "nullable"
        timestamp created_at
    }

    PRODUCTS ||--o{ QC_CHECKLIST_TEMPLATES : "defines (nullable = global)"
    ORDER_PRODUCTS ||--o{ QC_ASSIGNMENTS : "sent for QC"
    USERS ||--o{ QC_ASSIGNMENTS : "verifies (as QC user)"
    USERS ||--o{ QC_ASSIGNMENTS : "creates (as assigner)"
    QC_ASSIGNMENTS ||--o{ QC_RESULTS : "produces"
    QC_CHECKLIST_TEMPLATES ||--o{ QC_RESULTS : "evaluated against"
    ORDERS ||--o{ QC_HISTORY : "logs"
    USERS ||--o{ QC_HISTORY : "performs"
```

**Notes on this diagram:**
- `QC_CHECKLIST_TEMPLATES.product_id` is nullable — a null value means the checklist item is a global default applied to every product; a populated value means it's product-specific. Resolution of "specific overrides global" happens in the application layer.
- `QC_RESULTS` is unique per `(qc_assignment_id, checklist_item_id)` — one filled-in answer per checklist line, per assignment.

---

## 4. Table Definitions

### Module 1 — Authentication & RBAC

#### `roles`

##### Purpose
Holds dynamic, custom roles that an Admin creates at runtime. There are no predefined or seeded roles. All roles created from the admin panel can be modified, renamed, or deleted.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `name` | string | No | Role display name |
| `description` | string | Yes | Free-text explanation of the role's purpose |
| `is_system_role` | boolean | No | Always `false`. There are no system-locked roles in the dynamic architecture. |
| `status` | enum (`ProductStatus`) | No | `ACTIVE` / `INACTIVE` |
| `created_at` | timestamp | No | Row creation time |
| `updated_at` | timestamp | No | Auto-updated on change |

##### Primary Keys
`id`

##### Foreign Keys
None

##### Unique Constraints
`name`

##### Indexes
None beyond the implicit PK/unique indexes

##### Enums Used
`ProductStatus` (reused here for role status rather than a dedicated `RoleStatus` enum)

##### Relationships
- `roles` → `users` (one-to-many): every user has exactly one role; a role can be assigned to many users.
- `roles` → `role_permissions` (one-to-many): a role's default permission set.
- **Cardinality rationale:** a user needs exactly one role at any time (single source of default permissions); permission overrides, not multiple roles, handle exceptions.
- **Trade-off:** reusing `ProductStatus` for role status avoids an extra enum type but couples two conceptually unrelated domains to the same enum values (`ACTIVE`/`INACTIVE`) — acceptable since both only ever need those two states, but worth renaming to a shared `ActiveStatus` enum if a third domain needs different values later.

---

#### `permissions`

##### Purpose
The dynamic catalog of module × action permission pairs (e.g. `Products:Create`). New modules (e.g. "Reports") can be added as new rows with zero schema change.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `module` | string | No | e.g. `Dashboard`, `Team Management`, `Distributors`, `Measurements`, `Products`, `Inventory`, `QC` |
| `action` | string | No | e.g. `View`, `Create`, `Edit`, `Delete` |
| `code` | string | No | Machine-readable identifier, e.g. `products.create` |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
None

##### Unique Constraints
`code`; composite `(module, action)`

##### Indexes
Implicit via the two unique constraints

##### Enums Used
None — `module` and `action` are free-text by design (see Architecture Decisions)

##### Relationships
- `permissions` → `role_permissions` (one-to-many): every role-level grant references one permission.
- `permissions` → `user_permissions` (one-to-many): every per-user override references one permission.
- **Cardinality rationale:** a single permission (e.g. `Products:Edit`) is meaningful to many roles and many individual override rows — hence two separate join tables rather than a single shared one, since role-level and user-level grants have different lifecycles and different extra columns (`override_type` only exists at the user level).

---

#### `role_permissions`

##### Purpose
Resolves the many-to-many relationship between roles and their default permission set.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `role_id` | uuid | No | FK to `roles.id` |
| `permission_id` | uuid | No | FK to `permissions.id` |

##### Primary Keys
Composite: `(role_id, permission_id)`

##### Foreign Keys
- `role_id → roles.id` (`ON DELETE CASCADE`)
- `permission_id → permissions.id` (`ON DELETE CASCADE`)

##### Unique Constraints
Implicit via composite PK (no duplicate grant of the same permission to the same role)

##### Indexes
Composite PK index covers both lookup directions partially; consider a secondary index on `permission_id` alone if "which roles have permission X" becomes a frequent query (see Suggested Improvements)

##### Enums Used
None

##### Relationships
- Pure junction table between `roles` and `permissions`. `ON DELETE CASCADE` on both sides means deleting a role or a permission automatically cleans up its grants — appropriate since a grant has no meaning without both sides existing.

---

#### `users`

##### Purpose
Every internal actor in the system: Admin, Sub Admin, Technician, QC staff. (Distributors are intentionally a separate table — see `distributors` below.)

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `name` | string | No | Display name |
| `email` | string | No | Login identifier |
| `phone` | string | Yes | Contact number |
| `password_hash` | string | No | Hashed credential |
| `user_type` | enum (`UserType`) | No | `ADMIN` / `EMPLOYEE` / `DISTRIBUTOR` |
| `role_id` | uuid | Yes | FK to `roles.id` |
| `status` | enum (`UserStatus`) | No | `ACTIVE` / `INACTIVE` / `SUSPENDED` |
| `created_at` | timestamp | No | Row creation time |
| `updated_at` | timestamp | No | Auto-updated on change |

##### Primary Keys
`id`

##### Foreign Keys
`role_id → roles.id`

##### Unique Constraints
`email`

##### Indexes
`role_id`; `status`

##### Enums Used
`UserStatus`

##### Relationships
- `roles` → `users`: many-to-one, every user has exactly one role.
- `users` → `user_permissions`: one-to-many, override rows.
- `users` → `password_reset_tokens`: one-to-many.
- `users` → `orders` (twice, via two named relations): `createdOrders` (direct-channel creator) and `technicianOrders` (assigned technician on the order header — separate from the per-line-item `technician_assignments`).
- `users` → `order_status_history`, `technician_assignments` (×2 roles), `qc_assignments` (×2 roles), `qc_history`, `inventory_logs`: `users` is the actor referenced by essentially every audit/assignment table in the system.
- **Trade-off:** because `users` is referenced from so many places with multiple named relations (e.g. technician vs. assigner), Prisma requires explicit relation names (`@relation("...")`) to disambiguate — this is more verbose in the schema but avoids ambiguity about which FK means what.

---

#### `user_permissions`

##### Purpose
Per-employee permission overrides on top of the role default — either granting something the role doesn't have, or denying something it does.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `user_id` | uuid | No | FK to `users.id` |
| `permission_id` | uuid | No | FK to `permissions.id` |
| `override_type` | enum (`PermissionOverrideType`) | No | `GRANT` or `DENY` |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
- `user_id → users.id` (`ON DELETE CASCADE`)
- `permission_id → permissions.id` (`ON DELETE CASCADE`)

##### Unique Constraints
`(user_id, permission_id)` — a user can only have one override per permission

##### Indexes
Implicit via unique constraint

##### Enums Used
`PermissionOverrideType`

##### Relationships
- Effective permission for a user = role's default permission set, then flipped by any matching row here. This resolution logic lives in the application/service layer, not in SQL, because it requires set-difference logic (role permissions ∪ GRANT overrides − DENY overrides) that's simpler to express and unit-test in code than in a view or stored procedure.
- **Trade-off:** storing only the *deltas* (not every resolved permission per user) keeps this table small — most employees never need an override — at the cost of needing that resolution step at read time. An index-only lookup (`user_id`) is cheap enough that this is the right trade for a system where overrides are the exception, not the rule.

---

#### `password_reset_tokens`

##### Purpose
Backs the forgot-password flow for both internal users and distributors from a single table.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `user_id` | uuid | Yes | FK to `users.id` — set only for internal-user resets |
| `distributor_id` | uuid | Yes | FK to `distributors.id` — set only for distributor resets |
| `token_hash` | string | No | Hashed reset token sent to the user |
| `expires_at` | timestamp | No | Expiry cutoff |
| `used_at` | timestamp | Yes | Set once the token is consumed; null = still valid |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
- `user_id → users.id` (`ON DELETE CASCADE`, nullable)
- `distributor_id → distributors.id` (`ON DELETE CASCADE`, nullable)

##### Unique Constraints
`token_hash`

##### Indexes
`expires_at` (supports scheduled cleanup of expired rows)

##### Enums Used
None

##### Relationships
- Two nullable FKs into two different actor tables. **Exactly one must be set per row** — this is enforced with a Postgres `CHECK` constraint at the database level (not expressible in Prisma's schema syntax directly, so it must be added via a raw migration alongside the Prisma-generated one).
- **Trade-off:** this avoids a full polymorphic-association pattern (`ownerType` + `ownerId` string columns, no real FK integrity) in exchange for two nullable columns — a small amount of "wasted" column space per row in return for real referential integrity on both possible owners.

---

### Module 2 — Users & Distributors

#### `distributors`

##### Purpose
External mobile-app users who place indirect orders and submit measurements on behalf of doctors/customers in the field.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `name` | string | No | Distributor name |
| `email` | string | No | Login identifier |
| `phone` | string | Yes | Contact number |
| `state` | string | No | Used for dashboard geographic filtering |
| `district` | string | No | Used for dashboard geographic filtering |
| `password_hash` | string | No | Hashed credential |
| `status` | enum (`DistributorStatus`) | No | `ACTIVE` / `INACTIVE` / `SUSPENDED` |
| `created_at` | timestamp | No | Row creation time |
| `updated_at` | timestamp | No | Auto-updated on change |

##### Primary Keys
`id`

##### Foreign Keys
None (distributors is a root actor table)

##### Unique Constraints
`email`

##### Indexes
`(state, district)`; `status`

##### Enums Used
`DistributorStatus`

##### Relationships
- `distributors` → `orders` (one-to-many): every indirect order has exactly one placing distributor.
- `distributors` → `password_reset_tokens` (one-to-many).
- **Why a separate table from `users` rather than a shared "accounts" table with a `type` discriminator:** distributors and internal users have materially different attribute sets (`state`/`district` are meaningless for internal staff; `role_id`/RBAC is meaningless for distributors, who have a single fixed capability set defined by the mobile app itself, not by the permission system). Splitting avoids a wide table full of nullable columns and keeps each table's constraints (e.g. `email` uniqueness) scoped correctly. The cost is that any future "distributor sees a permission-gated view" feature would need its own parallel permission mechanism (flagged in Future Scalability Notes).

---

*(See `users` table definition in Module 1 — it is documented once and referenced from both modules per the module table in Section 2.)*

---

### Module 3 — Products & Inventory

#### `categories`

##### Purpose
Top-level classification for products (e.g. "Loupes", "Headlights", "Accessories").

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `name` | string | No | Category name |
| `status` | enum (`ProductStatus`) | No | `ACTIVE` / `INACTIVE` |

##### Primary Keys
`id`

##### Foreign Keys
None

##### Unique Constraints
`name`

##### Indexes
None beyond implicit

##### Enums Used
`ProductStatus`

##### Relationships
- `categories` → `products` (one-to-many): every product belongs to exactly one category, matching the stated requirement "one product belongs to one category."

---

#### `variations`

##### Purpose
Reusable variation labels (e.g. size, color, style) that products can be tagged with.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `name` | string | No | Variation label |
| `status` | enum (`ProductStatus`) | No | `ACTIVE` / `INACTIVE` |

##### Primary Keys
`id`

##### Foreign Keys
None

##### Unique Constraints
`name`

##### Indexes
None beyond implicit

##### Enums Used
`ProductStatus`

##### Relationships
- `variations` → `product_variations` (one-to-many): resolves the many-to-many with `products`.

---

#### `products`

##### Purpose
The catalog of manufacturable/sellable SKUs (Loupes, Headlights, Accessories, Cases, etc.) — the anchor entity for inventory, dynamic forms, orders, and QC checklists.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `sku_code` | string | No | Unique SKU identifier |
| `name` | string | No | Product display name |
| `category_id` | uuid | No | FK to `categories.id` |
| `status` | enum (`ProductStatus`) | No | `ACTIVE` / `INACTIVE` |
| `created_at` | timestamp | No | Row creation time |
| `updated_at` | timestamp | No | Auto-updated on change |

##### Primary Keys
`id`

##### Foreign Keys
`category_id → categories.id`

##### Unique Constraints
`sku_code`

##### Indexes
`category_id`; `status`

##### Enums Used
`ProductStatus`

##### Relationships
- `categories` → `products`: many-to-one (see above).
- `products` ↔ `variations` via `product_variations`: many-to-many.
- `products` → `product_form_sections`: one-to-many — the dynamic form structure for this product.
- `products` → `inventory`: one-to-one.
- `products` → `order_products`: one-to-many — every time this product appears as a line item on an order.
- `products` → `qc_checklist_templates`: one-to-many (nullable FK on the template side, so this is "products may optionally define QC templates").
- **Trade-off:** `products` is the single most-referenced table in the schema after `users`. Keeping it lean (no mutable stock counts, no form data inline) is what allows it to stay small and cache-friendly despite being joined from nearly every module.

---

#### `product_variations`

##### Purpose
Many-to-many junction between `products` and `variations`.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `product_id` | uuid | No | FK to `products.id` |
| `variation_id` | uuid | No | FK to `variations.id` |

##### Primary Keys
Composite: `(product_id, variation_id)`

##### Foreign Keys
- `product_id → products.id` (`ON DELETE CASCADE`)
- `variation_id → variations.id` (`ON DELETE CASCADE`)

##### Unique Constraints
Implicit via composite PK

##### Indexes
Composite PK index

##### Enums Used
None

##### Relationships
- Pure junction table. Matches the requirement "one product may have multiple variations," implemented as full M2M (rather than a single `variation_id` column on `products`) so a variation label can be shared across multiple products.

---

#### `product_form_sections`

##### Purpose
Groups of dynamic fields per product (e.g. "Doctor Details", "Specifications", "Measurements") — the mid-level structural layer of the dynamic form engine.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `product_id` | uuid | No | FK to `products.id` |
| `name` | string | No | Section title, shown as a form group heading |
| `sort_order` | int | No | Display order within the product's form |
| `status` | enum (`ProductStatus`) | No | Enables/disables the whole section |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
`product_id → products.id` (`ON DELETE CASCADE`)

##### Unique Constraints
None

##### Indexes
`(product_id, sort_order)`

##### Enums Used
`ProductStatus`

##### Relationships
- `products` → `product_form_sections`: one-to-many.
- `product_form_sections` → `product_form_fields`: one-to-many.
- **Why sections are a separate table rather than a `section_name` string column on fields:** the grouping and its order are themselves admin-configurable structure (an admin can reorder or rename "Specifications" independent of any individual field), so it needs its own identity, not just a label repeated on every field row.

---

#### `product_form_fields`

##### Purpose
Individual dynamic fields inside a section — the leaf level of the dynamic form engine, rendered identically by the mobile app and the admin panel.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `section_id` | uuid | No | FK to `product_form_sections.id` |
| `field_key` | string | No | Machine name, e.g. `spherical_power_right` |
| `label` | string | No | Human-readable label shown in the UI |
| `field_type` | enum (`FieldType`) | No | `TEXT` / `NUMBER` / `DROPDOWN` / `CHECKBOX` / `FILE_UPLOAD` / `DATE` |
| `options` | json | Yes | Choice list for `DROPDOWN`/`CHECKBOX` types |
| `is_required` | boolean | No | Form validation flag |
| `is_active` | boolean | No | Enables/disables the field without deleting history |
| `sort_order` | int | No | Display order within the section |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
`section_id → product_form_sections.id` (`ON DELETE CASCADE`)

##### Unique Constraints
`(section_id, field_key)`

##### Indexes
`(section_id, sort_order)`; `is_active`

##### Enums Used
`FieldType`

##### Relationships
- `product_form_sections` → `product_form_fields`: one-to-many.
- `product_form_fields` → `order_product_field_values`: one-to-many — this is the core EAV mechanism (see Section 5 for full rationale).
- **Trade-off:** `options` is the *only* JSON column in the dynamic-forms area of the schema. Everything downstream of a field definition (the actual answers) is normalized, not JSON — see Architecture Decisions for why.

---

#### `inventory`

##### Purpose
Current stock level for a product — deliberately a separate table from `products` (a 1:1 "hot data" table) rather than columns on `products` itself.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `product_id` | uuid | No | FK to `products.id`, unique — enforces 1:1 |
| `quantity` | int | No | Current stock count |
| `threshold` | int | No | Low-stock alert trigger point |
| `updated_at` | timestamp | No | Auto-updated on every change |

##### Primary Keys
`id`

##### Foreign Keys
`product_id → products.id` (`ON DELETE CASCADE`), unique

##### Unique Constraints
`product_id`

##### Indexes
Implicit via unique constraint

##### Enums Used
None

##### Relationships
- `products` ↔ `inventory`: one-to-one, enforced by the unique constraint on `product_id`.
- `inventory` → `inventory_logs`: one-to-many, append-only movement history.
- `inventory` → `inventory_alerts`: one-to-many, threshold-breach records.
- **Rationale:** separating hot-write stock data from cold-reference product data reduces lock contention — every order completion or restock updates a row here, not on `products`, so product catalog reads never contend with inventory writes.

---

#### `inventory_logs`

##### Purpose
Immutable, append-only audit trail of every stock movement (restock, consumption, manual adjustment).

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `inventory_id` | uuid | No | FK to `inventory.id` |
| `change_type` | enum (`InventoryChangeType`) | No | `STOCK_IN` / `STOCK_OUT` / `ADJUSTMENT` / `ORDER_CONSUMPTION` |
| `quantity_delta` | int | No | Signed change amount |
| `reference_order_id` | uuid | Yes | FK to `orders.id` when the movement was caused by an order |
| `note` | string | Yes | Free-text explanation |
| `created_by_id` | uuid | Yes | FK to `users.id`, who triggered the change |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
- `inventory_id → inventory.id` (`ON DELETE CASCADE`)
- `reference_order_id → orders.id` (nullable, no cascade)
- `created_by_id → users.id` (nullable, no cascade)

##### Unique Constraints
None

##### Indexes
`(inventory_id, created_at)`

##### Enums Used
`InventoryChangeType`

##### Relationships
- `inventory` → `inventory_logs`: one-to-many.
- `orders` → `inventory_logs`: one-to-many (optional back-reference — an order can generate several log rows, e.g. one per consumed product).
- `users` → `inventory_logs`: one-to-many (optional — system-triggered adjustments may have no `created_by_id`).
- **Trade-off:** logs are never updated or deleted, which is exactly what makes them safe to partition by `created_at` as volume grows (see Future Scalability Notes) without touching the current-state `inventory` table.

---

#### `inventory_alerts`

##### Purpose
Records threshold-breach events so the dashboard can surface "low stock" notifications and track resolution.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `inventory_id` | uuid | No | FK to `inventory.id` |
| `threshold_at_trigger` | int | No | Snapshot of the threshold value at the time of trigger (so later threshold edits don't rewrite history) |
| `triggered_at` | timestamp | No | When the breach occurred |
| `resolved_at` | timestamp | Yes | Null while the alert is still open |

##### Primary Keys
`id`

##### Foreign Keys
`inventory_id → inventory.id` (`ON DELETE CASCADE`)

##### Unique Constraints
None

##### Indexes
`(inventory_id, resolved_at)`

##### Enums Used
None

##### Relationships
- `inventory` → `inventory_alerts`: one-to-many.
- **Design note:** snapshotting `threshold_at_trigger` rather than joining live to `inventory.threshold` is a deliberate trade-off — it costs one extra int column but guarantees the alert record stays historically accurate even if an admin later changes the product's threshold.

---

### Module 4 — Orders & Dynamic Forms

#### `orders`

##### Purpose
Header record for a customer order — either a new fabrication or a repair — and the anchor for the entire technician/QC pipeline.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_number` | string | No | Human-readable order identifier |
| `type` | enum (`OrderType`) | No | `NEW` / `REPAIR` |
| `channel` | enum (`OrderChannel`) | No | `DIRECT` / `INDIRECT` — drives the dashboard's Direct vs Indirect chart |
| `status` | enum (`OrderStatus`) | No | `PENDING` / `IN_PROGRESS` / `QC` / `QC_REVERT` / `COMPLETED` |
| `distributor_id` | uuid | Yes | FK to `distributors.id`, set for `INDIRECT` orders |
| `created_by_user_id` | uuid | Yes | FK to `users.id`, set for `DIRECT` orders |
| `assigned_technician_id` | uuid | Yes | FK to `users.id`, the technician assigned at the order level |
| `order_date` | timestamp | No | Business date of the order (used for month/year dashboard filters) |
| `created_at` | timestamp | No | Row creation time |
| `updated_at` | timestamp | No | Auto-updated on change |

##### Primary Keys
`id`

##### Foreign Keys
- `distributor_id → distributors.id` (nullable)
- `created_by_user_id → users.id` (nullable, named relation `OrderCreatedByUser`)
- `assigned_technician_id → users.id` (nullable, named relation `OrderAssignedTechnician`)

##### Unique Constraints
`order_number`

##### Indexes
`status`; `channel`; `distributor_id`; `assigned_technician_id`; `order_date`

##### Enums Used
`OrderType`, `OrderChannel`, `OrderStatus`

##### Relationships
- `distributors` → `orders` and `users` → `orders` (creator): mutually exclusive by convention — exactly one should be populated, matching `channel`. **Not currently enforced by a database `CHECK` constraint** in the reviewed schema (see Suggested Improvements — this is a gap relative to the equivalent pattern used correctly in `password_reset_tokens`).
- `users` → `orders` (technician): a second, independent relationship — the order-level assigned technician, distinct from the per-line-item `technician_assignments` (an order can have multiple products each independently assigned; this column is a convenience/summary field, likely reflecting the technician for single-product orders or the primary technician overall).
- `orders` → `order_products`: one-to-many.
- `orders` → `order_status_history`: one-to-many.
- `orders` → `qc_history`: one-to-many.
- `orders` → `inventory_logs`: one-to-many (optional back-reference for stock consumed by this order).

---

#### `order_products`

##### Purpose
Line items — a specific product ordered within an order, carrying its own independent sub-status as it moves through the technician and QC pipeline.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_id` | uuid | No | FK to `orders.id` |
| `product_id` | uuid | No | FK to `products.id` |
| `quantity` | int | No | Default 1 |
| `status` | enum (`LineItemStatus`) | No | `PENDING` / `IN_PROGRESS` / `QC` / `QC_REVERT` / `COMPLETED` |
| `created_at` | timestamp | No | Row creation time |
| `updated_at` | timestamp | No | Auto-updated on change |

##### Primary Keys
`id`

##### Foreign Keys
- `order_id → orders.id` (`ON DELETE CASCADE`)
- `product_id → products.id`

##### Unique Constraints
None

##### Indexes
`order_id`; `product_id`

##### Enums Used
`LineItemStatus` (a dedicated enum, distinct in name from `OrderStatus` even though the value sets currently match — see Architecture Decisions)

##### Relationships
- `orders` → `order_products`: one-to-many. Kept as a separate table from `orders` because an order can contain multiple products, each independently assigned to a technician, independently sent to QC, and independently carrying its own dynamic field values.
- `products` → `order_products`: many-to-one.
- `order_products` → `order_product_field_values`: one-to-many.
- `order_products` → `technician_assignments`: one-to-many.
- `order_products` → `qc_assignments`: one-to-many.
- **Trade-off:** `LineItemStatus` and `OrderStatus` are separate enum types with identical current members. This duplication costs a small amount of schema surface area but avoids silently coupling order-header lifecycle to line-item lifecycle — if a future requirement needs a line-item-only status (e.g. `ON_HOLD`) that doesn't apply to the order header, the two can diverge without a breaking migration.

---

#### `order_product_field_values`

##### Purpose
The EAV table storing every dynamic form answer captured against an order — doctor details, loupe specs (type, magnification, working distance, IPD, frame), headlight specs (intensity, battery type), eye measurements (spherical/cylindrical/reading power, left and right), prescription image upload, case/accessory notes, and any future measurement field — all without requiring a schema migration to add new ones.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_product_id` | uuid | No | FK to `order_products.id` |
| `field_id` | uuid | No | FK to `product_form_fields.id` — defines what this value *means* |
| `value_text` | string | Yes | Populated for `TEXT`/`DROPDOWN`/`DATE`-type answers |
| `value_number` | float | Yes | Populated for `NUMBER`-type answers (e.g. spherical power, IPD) |
| `file_url` | string | Yes | Populated for `FILE_UPLOAD`-type answers (e.g. prescription image) |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
- `order_product_id → order_products.id` (`ON DELETE CASCADE`)
- `field_id → product_form_fields.id`

##### Unique Constraints
`(order_product_id, field_id)` — one answer per field per line item

##### Indexes
`field_id` (plus the unique index covering `order_product_id`)

##### Enums Used
None directly (the *meaning* of each row's type is governed by the referenced field's `field_type`)

##### Relationships
- `order_products` → `order_product_field_values`: one-to-many.
- `product_form_fields` → `order_product_field_values`: one-to-many — this is the relationship that makes "unlimited custom fields without schema changes" possible: a new measurement type is just a new `product_form_fields` row; no DDL required.
- **Trade-off (deliberate, documented in the original design):** three typed value columns (`value_text`, `value_number`, `file_url`) instead of one JSON blob. This keeps numeric measurements queryable, sortable, and aggregatable directly in SQL (e.g. `AVG(value_number)` for IPD across orders) while remaining schema-flexible at the field-definition level. The cost is wider rows (two of the three value columns are always null for any given row) and the need to know which column to read based on the joined field's `field_type` — an acceptable trade given the explicit requirement for unlimited dynamic fields.

---

#### `order_status_history`

##### Purpose
Audit trail of the order-header lifecycle (`PENDING → IN_PROGRESS → QC → QC_REVERT → COMPLETED`).

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_id` | uuid | No | FK to `orders.id` |
| `from_status` | enum (`OrderStatus`) | No | Prior status |
| `to_status` | enum (`OrderStatus`) | No | New status |
| `changed_by_user_id` | uuid | No | FK to `users.id` |
| `remarks` | string | Yes | Optional note on why the change happened |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
- `order_id → orders.id` (`ON DELETE CASCADE`)
- `changed_by_user_id → users.id`

##### Unique Constraints
None

##### Indexes
`(order_id, created_at)`

##### Enums Used
`OrderStatus`

##### Relationships
- `orders` → `order_status_history`: one-to-many, append-only.
- `users` → `order_status_history`: one-to-many.
- **Rationale:** storing both `from_status` and `to_status` per row (rather than just the new status) makes each row self-describing for audit/reporting without needing to look at the previous row — useful for "how long did this order spend in QC_REVERT" style queries.

---

### Module 5 — Dynamic Workflow & Role Levels

#### `role_levels`

##### Purpose
Defines dynamic workflow stages/levels associated with a user Role.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `role_id` | uuid | No | FK to `roles.id` |
| `name` | string | No | Label name (e.g. "Level 1") |
| `level_code` | string | No | Level identifier code (unique within the role) |
| `sort_order` | int | No | Progression sort order |
| `created_at` | timestamp | No | Creation timestamp |
| `updated_at` | timestamp | No | Modification timestamp |

##### Foreign Keys
- `role_id → roles.id` (`ON DELETE CASCADE`)

##### Unique Constraints
- `(role_id, name)`
- `(role_id, level_code)`

---

#### `employee_levels`

##### Purpose
Join table for many-to-many relationship mapping employees (Users) to one or more Role Levels.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `employee_id` | uuid | No | FK to `users.id` |
| `level_id` | uuid | No | FK to `role_levels.id` |
| `created_at` | timestamp | No | Assignment creation time |

##### Foreign Keys
- `employee_id → users.id` (`ON DELETE CASCADE`)
- `level_id → role_levels.id` (`ON DELETE CASCADE`)

##### Unique Constraints
- `(employee_id, level_id)`

---

#### `measurement_workflow_histories`

##### Purpose
Records the history and transitions of order items (measurements) progressing through different validation/role levels.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_product_id` | uuid | No | FK to `order_products.id` |
| `level_id` | uuid | No | FK to `role_levels.id` |
| `employee_id` | uuid | Yes | FK to `users.id` (assignee) |
| `started_at` | timestamp | No | Progression started timestamp |
| `completed_at` | timestamp | Yes | Completion timestamp |
| `status` | enum (`StepStatus`) | No | `PENDING` / `IN_PROGRESS` / `COMPLETED` |
| `remarks` | string | Yes | Notes |
| `created_at` | timestamp | No | Row creation timestamp |

##### Foreign Keys
- `order_product_id → order_products.id` (`ON DELETE CASCADE`)
- `level_id → role_levels.id` (`ON DELETE CASCADE`)
- `employee_id → users.id` (`ON DELETE SET NULL`)

---

### Module 6 — QC Workflow

#### `qc_checklist_templates`

##### Purpose
Reusable checklist definitions (Item Name / Particulars) — either global (`product_id` is null) or specific to one product.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `product_id` | uuid | Yes | FK to `products.id`; null = applies globally |
| `item_name` | string | No | Checklist item title |
| `particulars` | string | Yes | Additional detail/instructions for the checker |
| `sort_order` | int | No | Display order |
| `status` | enum (`ProductStatus`) | No | Enables/disables the template item |

##### Primary Keys
`id`

##### Foreign Keys
`product_id → products.id` (nullable, no cascade specified)

##### Unique Constraints
None

##### Indexes
`product_id`

##### Enums Used
`ProductStatus`

##### Relationships
- `products` → `qc_checklist_templates`: one-to-many, optional. Resolution of "use product-specific template items if any exist, else fall back to global items" happens in the application layer, not via a database default — this keeps the schema simple at the cost of requiring that logic to live consistently in one place in the codebase (flagged as a maintenance risk in Suggested Improvements).
- `qc_checklist_templates` → `qc_results`: one-to-many.

---

#### `qc_assignments`

##### Purpose
A QC reviewer assigned to a line item once the technician has submitted it for verification.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_product_id` | uuid | No | FK to `order_products.id` |
| `qc_user_id` | uuid | No | FK to `users.id` — the reviewing QC staff member |
| `assigned_by` | uuid | No | FK to `users.id` — who made the assignment |
| `assigned_at` | timestamp | No | Assignment time |
| `status` | enum (`StepStatus`) | No | `PENDING` / `IN_PROGRESS` / `COMPLETED` |

##### Primary Keys
`id`

##### Foreign Keys
- `order_product_id → order_products.id` (`ON DELETE CASCADE`)
- `qc_user_id → users.id` (named relation `QcAssignmentQcUser`)
- `assigned_by → users.id` (named relation `QcAssignmentAssignedBy`)

##### Unique Constraints
None

##### Indexes
`order_product_id`; `qc_user_id`

##### Enums Used
`StepStatus` (reused from the technician workflow — see Architecture Decisions)

##### Relationships
- `order_products` → `qc_assignments`: one-to-many.
- `users` → `qc_assignments` (twice): reviewer and assigner.
- `qc_assignments` → `qc_results`: one-to-many.

---

#### `qc_results`

##### Purpose
The filled-in checklist for one QC assignment — one row per checklist item evaluated.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `qc_assignment_id` | uuid | No | FK to `qc_assignments.id` |
| `checklist_item_id` | uuid | No | FK to `qc_checklist_templates.id` |
| `result` | enum (`QcResultValue`) | No | `OK` / `NOT_OK` |
| `remarks` | string | Yes | Optional reviewer note |

##### Primary Keys
`id`

##### Foreign Keys
- `qc_assignment_id → qc_assignments.id` (`ON DELETE CASCADE`)
- `checklist_item_id → qc_checklist_templates.id`

##### Unique Constraints
`(qc_assignment_id, checklist_item_id)`

##### Indexes
Implicit via unique constraint

##### Enums Used
`QcResultValue`

##### Relationships
- `qc_assignments` → `qc_results`: one-to-many.
- `qc_checklist_templates` → `qc_results`: one-to-many. Template (reusable master data, defined once per product) is kept separate from result (a specific filled-in answer tied to one assignment) — the same normalization pattern used for `product_form_fields` vs. `order_product_field_values`.

---

#### `qc_history`

##### Purpose
Audit trail of approve/reject/revert decisions at the order level — the source of the `QC_REVERT` order status.

##### Columns
| Column | Type | Nullable | Description |
|---|---|---|---|
| `id` | uuid | No | Primary key |
| `order_id` | uuid | No | FK to `orders.id` |
| `action` | enum (`QcAction`) | No | `APPROVED` / `REJECTED` / `REVERTED` |
| `performed_by` | uuid | No | FK to `users.id` |
| `remarks` | string | Yes | Optional reviewer note |
| `created_at` | timestamp | No | Row creation time |

##### Primary Keys
`id`

##### Foreign Keys
- `order_id → orders.id` (`ON DELETE CASCADE`)
- `performed_by → users.id`

##### Unique Constraints
None

##### Indexes
`(order_id, created_at)`

##### Enums Used
`QcAction`

##### Relationships
- `orders` → `qc_history`: one-to-many.
- `users` → `qc_history`: one-to-many.
- **Design note:** this table records order-level QC *decisions* (approve/reject/revert), distinct from `qc_results`, which records line-item-level checklist *answers*. The two operate at different granularities and answer different questions ("was this order reverted, and why" vs. "did this specific product pass this specific checklist item").

---

## 5. Relationship Explanations

**Role ↔ Permission (M2M via `role_permissions`)**
A role can have many permissions and a permission (e.g. `Products:Edit`) applies to many roles — a classic many-to-many that needs its own join table rather than a foreign key on either side.

**User ↔ Permission (M2M with metadata, via `user_permissions`)**
Not a plain M2M — each row carries an `override_type`. Employee-level exceptions are rare relative to the full permission set, so storing only the *deltas* here (rather than materializing every permission per user) keeps the table small and keeps "the role's default" as the single source of truth.

**User/Distributor → Order (one-to-many, mutually exclusive)**
An order has exactly one creator, but that creator is one of two different actor types (internal user for Direct, distributor for Indirect). Two nullable FKs plus a `channel` enum model this cleanly in a relational database without polymorphic-association hacks, and directly power the Direct vs. Indirect dashboard chart as a `GROUP BY channel` rather than a computed join.

**Product → ProductFormSection → ProductFormField (one-to-many chain)**
Sections and fields are separated into two tables (rather than one flat "fields" table) because the UI groups fields visually and that grouping is itself something admins configure and reorder — it's structural, not cosmetic, so it deserves its own row and `sort_order`.

**ProductFormField → OrderProductFieldValue (one-to-many, EAV)**
The core "unlimited custom fields without schema changes" mechanism. Rather than a `loupes_details`, `headlight_details`, `eye_measurements` table per product type (each requiring a migration whenever a new product or field is introduced), every answer is a row referencing which field it answers. New measurement types are just new `product_form_fields` rows — zero DDL. The trade-off (harder cross-field SQL aggregation, more rows) is the right one given the explicit requirement for unlimited dynamic products and fields.

**Order → OrderProduct (one-to-many)**
Kept separate from `orders` because an order can contain multiple products, each with an independent lifecycle sub-state, independent technician assignment, and independent QC assignment. Modeling status only at the order level would force every product in an order to share one status, contradicting the requirement that products carry their own dynamic field values and workflow state.

**OrderProduct → TechnicianAssignment → TechnicianStep (one-to-many chain)**
Assignment and steps are split because a line item is assigned to a technician once (or reassigned, tracked as a new row) but progresses through many checklist steps. Keeping steps in their own table lets each step carry independent status and timestamps for progress tracking.

**OrderProduct → QCAssignment → QCResult (one-to-many chain)**
Same reasoning as technician steps: one assignment, many checklist line results. `QcChecklistTemplate` is separated from `QcResult` because the template is reusable master data (defined once per product, or globally) while the result is a specific filled-in answer tied to one assignment — the same normalization pattern used for `ProductFormField` vs. `OrderProductFieldValue`.

**Product ↔ Inventory (one-to-one)**
Every product has at most one stock record. Kept as a separate table (rather than columns on `products`) because inventory numbers mutate constantly (every order, every restock) while product definitions change rarely — separating hot-write data from cold reference data reduces lock contention and keeps `products` cache-friendly.

**Inventory → InventoryLog (one-to-many)**
Logs are append-only and historical; `inventory` itself is a mutable current-state snapshot. Splitting these means the "current stock" query never has to scan history, and the log table can be partitioned or archived independently as it grows.

---

## 6. Architecture Decisions

### Dynamic vs. static tables

**Dynamic** (extend the business without a schema change):
`permissions` (new modules/actions are just new rows), `product_form_sections` and `product_form_fields` (new products and measurement fields are new rows), `order_product_field_values` (new answers are new rows against existing field definitions), `qc_checklist_templates` (new checklist items are new rows). These five tables are the entire "flexibility layer" of the system — every other table is standard normalized relational structure sized to a known, stable domain.

**Static** (structure is defined by the business domain, not runtime-configurable):
`roles` (technically editable, but the *shape* of RBAC — role → permission → override — is fixed), `categories`, `variations`, `products`, `orders`, `order_products`, `technician_assignments`, `technician_steps`, `qc_assignments`, `qc_results`, `qc_history`, `inventory`, `inventory_logs`, `inventory_alerts`.

### Tables supporting custom fields

`product_form_fields` is the definition layer; `order_product_field_values` is the value layer. Together they are the only place in the schema where "custom fields" exist — no other table has ad hoc extensibility, by design, so that the EAV pattern doesn't leak into places that don't need it.

### EAV usage

`order_product_field_values` is the schema's one deliberate EAV table. It is scoped tightly: it only stores answers to fields defined in `product_form_fields`, and it uses **typed** value columns (`value_text`, `value_number`, `file_url`) rather than a single generic `value` column, so numeric data stays queryable in SQL. EAV is *not* used anywhere else in the schema (e.g. QC results, technician steps, and inventory logs are all normal typed columns), because those domains have fixed, known shapes that don't need runtime extensibility.

### JSON usage

Exactly one column uses JSON: `product_form_fields.options` (the choice list for `DROPDOWN`/`CHECKBOX` fields). This is appropriate because:
- its shape is genuinely variable (a different number of choices per field),
- it's read as a whole and rendered as-is by the form engine — never filtered, sorted, or aggregated in SQL,
- it lives at the *definition* layer (one row per field), not the *value* layer (thousands of rows per order), so its JSON cost is paid once per field, not once per answer.

Everywhere else that might look tempting for JSON — especially `order_product_field_values` — deliberately uses normalized columns instead, so that:
- numeric measurement fields stay sortable/aggregable (e.g. average IPD, min/max spherical power) without JSONB path queries,
- required/active/type validation lives once with the field definition, reused by every order,
- reporting queries can join on `field_key` without needing a GIN index on JSONB.

### Enum usage

Enums are used for every fixed, small, code-meaningful vocabulary: `UserStatus`, `DistributorStatus`, `ProductStatus`, `FieldType`, `OrderType`, `OrderChannel`, `OrderStatus`, `LineItemStatus`, `StepStatus`, `QcResultValue`, `QcAction`, `InventoryChangeType`, `PermissionOverrideType`. These are stable business vocabularies, not user-editable data, and gain type safety and storage efficiency from being native Postgres enums via Prisma.

Two design notes worth calling out for future maintainers:
- `roles.status` and `categories.status`/`variations.status`/`products.status`/`qc_checklist_templates.status` all reuse `ProductStatus` rather than each having a dedicated enum. This reduces the number of enum types at the cost of a slightly misleading name (`ProductStatus` used outside the product domain).
- `LineItemStatus` and `OrderStatus` are distinct enum types with currently identical members (`PENDING`/`IN_PROGRESS`/`QC`/`QC_REVERT`/`COMPLETED`). This is intentional — it lets line-item and order-header lifecycles diverge later without a breaking change — but the duplication should be understood as a deliberate one, not an oversight, when read cold.

### Rapid-growth tables

Expected to grow fastest, roughly in order:
1. `order_product_field_values` — every dynamic form answer, on every product, on every order.
2. `inventory_logs` — every stock movement.
3. `order_status_history` / `qc_history` — every status transition.
4. `order_products` and `orders` — one row per line item / order.

### Tables likely to need partitioning

`inventory_logs` and `order_product_field_values` are the strongest partitioning candidates (both append-only, both unbounded growth tied directly to order volume). Range-partitioning by `created_at` (monthly) is the natural strategy for both — see Future Scalability Notes for specifics.

### Tables that should support soft deletes

`products`, `categories`, `variations`, and `product_form_fields` are all referenced by historical orders via foreign key. Hard-deleting any of them would either break referential integrity for old orders or silently orphan historical data. None of these currently has a `deleted_at` column in the reviewed schema — this is called out as a gap in Section 8.

---

## 7. Future Scalability Notes

### Performance & query optimization
- Composite indexes already in place cover the highest-traffic filter paths: `orders(status, channel, order_date)`-style filtering for the dashboard (via the individual `status`, `channel`, `order_date` indexes — see note on composite indexing below), `order_products(order_id, product_id)`, and `order_product_field_values(order_product_id, field_id)` via its unique constraint.
- **Gap:** the individual indexes on `orders.status`, `orders.channel`, and `orders.order_date` are separate single-column indexes, not one composite index. For dashboard queries that filter on more than one of these simultaneously (the common case — "pending indirect orders this month"), a genuine composite index (`status, channel, order_date`) would let Postgres satisfy the query from a single index scan instead of combining bitmap scans across three.

### Dashboard analytics
- `orders.channel` + `GROUP BY` already makes Direct vs. Indirect a cheap live query today. As order volume grows into the hundreds of thousands, move this and "measurement volume by month" to a nightly rollup table (e.g. `dashboard_stats_daily`) or a Postgres materialized view refreshed on a schedule, so dashboard load time stops scaling with total order history.
- "Total Measurements", "Active Distributors", "Pending Orders", "QC Passed" are all currently simple `COUNT`/`WHERE` queries against indexed columns — fine at current scale, but candidates for the same rollup treatment once historical volume is large.

### Inventory growth
- `inventory_logs` should be range-partitioned by `created_at` (monthly partitions) once volume grows — this keeps the hot `inventory` table (current stock) small and fast, while archived partitions of old logs can be moved to cheaper storage or dropped per a retention policy without touching live data.
- Consider a periodic materialized snapshot (`inventory_daily_snapshot`) if historical "stock level as of date X" reporting becomes a common query — recomputing that from `inventory_logs` live gets more expensive as log volume grows.

### Order growth
- `orders` and `order_products` will scale linearly with business volume and are already indexed on the right filter columns. No immediate action needed; revisit composite indexing (above) as the first lever before considering partitioning `orders` itself.
- If `orders` eventually needs partitioning, `order_date` (range-partitioned by year or quarter) is the natural key, since almost every dashboard and reporting query already filters on it.

### Dynamic form growth
- `order_product_field_values` grows with (orders × products per order × fields per product) — the fastest-growing table in the schema by row count. It's already indexed correctly for its primary access pattern (fetch all answers for one line item, or all answers for one field across orders). If aggregate reporting across `value_number` becomes heavy (e.g. analytics on measurement distributions), consider the documented escalation path already noted in the original design: a `snapshot_json` column on `order_products` that caches the fully-resolved answer set for read-heavy views (the order detail screen), while `order_product_field_values` remains the source of truth for writes and structured queries.
- This table is also the strongest partitioning candidate alongside `inventory_logs`, for the same reason: append-only, unbounded, and safely partitionable by `created_at` without affecting foreign key integrity to `order_products` or `product_form_fields`.

### QC & technician workflows
- `technician_assignments` and `qc_assignments` intentionally allow multiple rows per `order_product_id` (reassignment history). As reassignment frequency grows, a partial index or a `is_current` boolean (maintained by application logic or a trigger) would speed up "find the current assignee" queries, which otherwise require a `MAX(assigned_at)` or `ORDER BY ... LIMIT 1` per lookup.
- `qc_checklist_templates` resolution (product-specific overrides global) currently lives entirely in application code. If more than one service or codepath ever needs to resolve "effective checklist for product X," consider a database view (`effective_qc_checklist`) to centralize that logic and prevent drift between implementations.

### Future modules
- `permissions.module` growing over time (e.g. adding a "Reports" module) requires zero migration — just new rows — which is exactly the intended benefit of keeping `module`/`action` as free strings rather than enums.
- If distributors eventually need their own sub-permission system (e.g. a distributor's own field staff with scoped access), the `role_permissions`/`user_permissions` pattern can be extended to a parallel `distributor_permissions` table using the same shape, without touching the existing RBAC tables.

### Potential bottlenecks to watch
1. **`orders` composite filtering** (see Performance note above) — the most immediate, lowest-effort win.
2. **`order_product_field_values` row volume** — highest-growth table; monitor row count and query latency on the `field_id` index as a leading indicator for when partitioning becomes necessary rather than optional.
3. **Missing `CHECK` constraint on `orders`** for the distributor/creator exclusivity (see Suggested Improvements) — not a performance bottleneck, but a data-integrity risk that grows more expensive to clean up the longer it goes unenforced.
4. **Assignment history lookups** on `technician_assignments`/`qc_assignments` without a "current" flag — a correctness/performance bottleneck that gets linearly worse as reassignment frequency increases.

---

## 8. Suggested Improvements

These are observations against the schema as reviewed — none are applied to `schema.prisma`; they're flagged here for the team to evaluate and action separately.

1. **Enforce creator exclusivity on `orders` at the database level.** `password_reset_tokens` correctly documents a `CHECK` constraint ensuring exactly one of `user_id`/`distributor_id` is set. The equivalent constraint for `orders.distributor_id` / `orders.created_by_user_id` (matching `channel`) isn't present in the reviewed migration/schema. Recommend adding it via a raw SQL migration alongside the Prisma schema, for consistency and to prevent orphaned/ambiguous order records.

2. **Add soft-delete support** (`deleted_at timestamp?`) to `products`, `categories`, `variations`, and `product_form_fields`. All four are referenced by historical orders via foreign key; a hard delete either breaks that history or silently orphans it. `status` (`ACTIVE`/`INACTIVE`) currently serves a similar purpose informally, but a dedicated `deleted_at` distinguishes "temporarily disabled" from "discontinued/removed" more explicitly for reporting.

3. **Add a composite index on `orders(status, channel, order_date)`** rather than relying solely on three single-column indexes, for the dashboard's most common multi-filter query pattern.

4. **Add an `is_current` flag (or equivalent) to `technician_assignments` and `qc_assignments`.** Both tables intentionally support multiple rows per line item to preserve reassignment history, but every "who is currently assigned" query has to do extra work (latest-row lookup) that a maintained boolean or partial unique index would make O(1).

5. **Add a secondary index on `role_permissions.permission_id` alone.** The composite PK index efficiently answers "permissions for role X" but is less efficient for the reverse "roles with permission Y" — useful for an admin UI that shows "which roles currently grant Delete on Inventory."

6. **Centralize QC checklist resolution logic in a database view** (`effective_qc_checklist`) if more than one application surface needs to resolve "product-specific overrides global" — reduces the risk of two codepaths disagreeing on the effective checklist for a product.

7. **Consider renaming `ProductStatus`** to a more generic name (e.g. `ActiveStatus`) given it's reused across `roles`, `categories`, `variations`, `products`, and `qc_checklist_templates` — purely a naming clarity improvement, no functional change.

8. **Plan the `order_product_field_values` and `inventory_logs` partitioning migration proactively** (monthly range partitions on `created_at`) rather than reactively — retrofitting partitioning onto a large, live, foreign-key-referenced table is significantly more disruptive than partitioning it before it becomes a problem.

9. **Document the `LineItemStatus` vs. `OrderStatus` duplication explicitly in code comments** near the enum definitions in `schema.prisma`, since the two enums currently sharing identical members could otherwise look like an accidental oversight to a future maintainer rather than the deliberate decoupling it is.

---

*Document generated from the reviewed `schema.prisma` and design notes. Update this file by hand as the schema evolves — each table section is independent and can be edited in isolation.*