# Database ERD & Documentation — Order & Manufacturing Management System

**Database:** PostgreSQL
**ORM:** Prisma
**Scope:** RBAC & Authentication, Distributors, Products & Inventory, Dynamic Product Forms, Orders, Technician Workflow, QC Workflow

>

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Database Modules](#2-database-modules)
3. [ERD Diagrams (Mermaid)](#3-erd-diagrams-mermaid)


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
| 5 | Technician Workflow      | `technician_assignments`, `technician_steps`                                                     |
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
        uuid role_id FK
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
        uuid role_id FK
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
        string name
        string email UK "unique"
        string phone "nullable"
        string state
        string district
        string password_hash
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

### 3.5 Technician Workflow

```mermaid
erDiagram
    ORDER_PRODUCTS {
        uuid id PK
        enum status "LineItemStatus - see Module 4"
    }

    USERS {
        uuid id PK
        string name "see Module 2"
    }

    TECHNICIAN_ASSIGNMENTS {
        uuid id PK
        uuid order_product_id FK
        uuid technician_id FK
        uuid assigned_by FK
        timestamp assigned_at
        enum status "StepStatus, default PENDING"
    }

    TECHNICIAN_STEPS {
        uuid id PK
        uuid assignment_id FK
        int step_number
        string title
        enum status "StepStatus, default PENDING"
        timestamp completed_at "nullable"
        string remarks "nullable"
    }

    ORDER_PRODUCTS ||--o{ TECHNICIAN_ASSIGNMENTS : "assigned to"
    USERS ||--o{ TECHNICIAN_ASSIGNMENTS : "performs (as technician)"
    USERS ||--o{ TECHNICIAN_ASSIGNMENTS : "creates (as assigner)"
    TECHNICIAN_ASSIGNMENTS ||--o{ TECHNICIAN_STEPS : "has (unique per step_number)"
```

**Notes on this diagram:**
- `TECHNICIAN_ASSIGNMENTS` references `users` twice: once as the technician performing the work, once as the admin/sub-admin who made the assignment.
- `TECHNICIAN_STEPS` is unique on `(assignment_id, step_number)`, so step ordering is enforced at the database level.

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

