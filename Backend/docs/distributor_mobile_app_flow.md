# Distributor Mobile App Integration Guide: Measurements Flow

This document details the step-by-step API integration flow required to implement the Measurements creation, listing, and inspection features on the Distributor Mobile Application.

---

## 1. Authentication & Temporary Password Check

### Step 1.1: Login
- **Endpoint**: `POST /api/v1/distributors/auth/login`
- **Request Payload**:
  ```json
  {
    "email": "distributor@example.com",
    "password": "TemporaryPassword123!"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "eyJhbG...",
      "refreshToken": "secure-uuid-string",
      "expiresIn": "24h",
      "user": {
        "id": "c7a82b97-cb19-402b-9398-3ce263940365",
        "email": "distributor@example.com",
        "role": "DISTRIBUTOR",
        "hasChangedTemporaryPassword": false
      }
    }
  }
  ```

### Step 1.2: Password Status Action
When `hasChangedTemporaryPassword` is **`false`**:
- **Show Warning Message**: Display a warning banner/alert on the dashboard or home screen:
  `Temporary Password: You are currently using your temporary password. For your account security, please change your password as soon as possible.`
- **Action Suggestion**: Include a button/link next to the message directing the user to the Change Password screen (`PUT /api/v1/auth/change-password`).

---

## 2. Measurements Submission & Products Flow

To submit a new measurement order, the mobile app must query products, dynamic forms, and submit them in the expected structure.

### Step 2.1: Fetch Main Products
Retrieve the list of main products (e.g. spectacle frame options) to show in the creation form selector.
- **Endpoint**: `GET /api/v1/products/main?page=1&limit=100`
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "products": [
        {
          "id": "d72d7512-2b06-4f36-b6c8-cec9ec078195",
          "name": "Headlight Specs",
          "skuCode": "HD-001",
          "price": 1200,
          "status": "ACTIVE"
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 100,
        "total": 1,
        "totalPages": 1
      }
    }
  }
  ```

### Step 2.2: Fetch Accessories
Retrieve the list of accessory items (e.g. cleaning cloths, cases) to display as optional add-ons.
- **Endpoint**: `GET /api/v1/products/accessories?page=1&limit=100`
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "products": [
        {
          "id": "e93f8211-3fff-47bf-a111-9a0cf9aa0c72",
          "name": "Microfiber Case",
          "skuCode": "MC-01",
          "price": 150,
          "status": "ACTIVE"
        }
      ]
    }
  }
  ```

### Step 2.3: Fetch Product Dynamic Form
Retrieve the dynamic field parameters (e.g. Pupillary Distance (PD), Axis, Sphere) configured for the selected main product.
- **Endpoint**: `GET /api/v1/products/{id}/dynamic-form` (Replace `{id}` with the selected product's ID)
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "product": {
        "id": "d72d7512-2b06-4f36-b6c8-cec9ec078195",
        "skuCode": "HD-001",
        "name": "Headlight Specs"
      },
      "sections": [
        {
          "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
          "name": "Lens Measurements",
          "sortOrder": 1,
          "fields": [
            {
              "id": "f806f843-d90f-4b09-9f54-1940fed54fa4",
              "label": "Pupillary Distance (PD)",
              "fieldType": "NUMBER",
              "isRequired": true,
              "options": null,
              "sortOrder": 1
            }
          ],
          "groups": []
        }
      ]
    }
  }
  ```

### Step 2.3b: Fetch Doctor Details & PD Measurement Form (Global Form)
To render common doctor inputs (Doctor Details) and patient measurements (PD Measurement) that apply globally to all orders, the mobile client must fetch the global form config using the pseudo-product ID:
- **Endpoint**: `GET /api/v1/products/00000000-0000-0000-0000-000000000000/dynamic-form?includeInactive=true`
- **Authorization**: Bearer `accessToken`
- **Description**: This returns the sections and input fields for doctor notes, clinic names, etc. (under the "Doctor Details" section) and Pupillary Distance details (under the "PD Measurement" section). These fields should be rendered globally at the top of the measurement order submission form and their inputs submitted inside the `products` list payload matching the `00000000-0000-0000-0000-000000000000` pseudo-productId.

### Step 2.4: Create Measurement Order
Submit the selected items, customer details, and dynamic form inputs (both global sections and product-specific specs) to create the order.

* **SDK Integration (PD Scanner)**:
  If you are integrating an external Eye/PD Measurement Scanner SDK:
  1. Trigger the scanner to obtain the far/near/left/right PD values.
  2. Populate the scanned values directly into the corresponding **PD Measurement** global form fields automatically. The user can also manually edit them if needed.
  3. Ensure these values (along with all other globally shared doctor details inputs) are merged into the `dynamicFields` list of the **first** product in the `products` array.

* **Endpoint**: `POST /api/v1/measurements`
* **Authorization**: Bearer `accessToken`
* **Request Payload**:
  ```json
  {
    "channel": "INDIRECT",
    "orderType": "NEW",
    "customer": {
      "name": "Atul Kumar",
      "email": "atul@example.com",
      "phone": "9876543210",
      "address": "123 Main Street, Delhi"
    },
    "products": [
      {
        "productId": "d72d7512-2b06-4f36-b6c8-cec9ec078195",
        "quantity": 1,
        "dynamicFields": [
          {
            "fieldId": "doc-name-field-uuid-here",
            "value": "Dr Ajay"
          },
          {
            "fieldId": "doc-email-field-uuid-here",
            "value": "atul@example.com"
          },
          {
            "fieldId": "far-pd-field-uuid-here",
            "value": 63.5
          },
          {
            "fieldId": "near-pd-field-uuid-here",
            "value": 60.2
          },
          {
            "fieldId": "recorded-field-uuid-here",
            "value": true
          },
          {
            "fieldId": "f806f843-d90f-4b09-9f54-1940fed54fa4",
            "value": "64"
          }
        ]
      }
    ],
    "accessories": [
      {
        "productId": "e93f8211-3fff-47bf-a111-9a0cf9aa0c72",
        "quantity": 1
      }
    ]
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "id": "order-uuid-string",
      "orderNumber": "IM-0024",
      "status": "PENDING"
    }
  }
  ```

---

## 3. Order Management & Tracking

### Step 3.1: List Measurements (Distributor Queue)
Retrieve the list of measurements owned by the authenticated distributor. This list supports search, status, and registration date-range filters.
- **Endpoint**: `GET /api/v1/measurements?page=1&limit=10&search=&status=&fromDate=&toDate=`
- **Query Parameters**:
  - `page` (number, default: 1)
  - `limit` (number, default: 10)
  - `search` (string, optional - searches customer name/phone/email/orderNumber)
  - `status` (string, optional - e.g. `PENDING`, `IN_PROGRESS`, `QC`, `COMPLETED`)
  - `fromDate` (string, optional - e.g. `2026-08-01`)
  - `toDate` (string, optional - e.g. `2026-08-15`)
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "measurements": [
        {
          "id": "order-uuid-string",
          "orderNumber": "IM-0024",
          "date": "12-08-2026",
          "type": "New",
          "customerName": "Atul Kumar",
          "contactNo": "9876543210",
          "distributorName": "My Distributor Outlet",
          "channel": "Direct",
          "status": "PENDING",
          "canEdit": true
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "total": 1,
        "totalPages": 1
      }
    }
  }
  ```
  
  > [!NOTE]
  > **Editing Measurements Lock Rules (`canEdit`):**
  > An order can only be edited/modified if `canEdit` returns `true`. The backend evaluates `canEdit = true` ONLY when:
  > 1. The order's status is `PENDING`.
  > 2. No workflow technician has been assigned to it yet (`assignedToId` is `null`).
  > 
  > The mobile client must inspect this `canEdit` property to dynamically show or hide/disable the Edit Order action.

### Step 3.2: Get Measurement Details
View detailed specifications, EAV dynamic fields, and progress level logs for a specific measurement.
- **Endpoint**: `GET /api/v1/measurements/{id}` (Replace `{id}` with the target order ID)
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "id": "order-uuid-string",
      "orderNumber": "IM-0024",
      "orderType": "NEW",
      "channel": "DIRECT",
      "status": "PENDING",
      "createdAt": "2026-08-12T10:45:00.000Z",
      "customer": {
        "name": "Atul Kumar",
        "email": "atul@example.com",
        "phone": "9876543210",
        "address": "123 Main Street, Delhi"
      },
      "doctorDetails": {
        "id": "doctor-details-section-uuid",
        "name": "Doctor Details",
        "sortOrder": -100,
        "fields": [
          {
            "id": "doc-name-field-uuid",
            "label": "Doctor name",
            "fieldType": "TEXT",
            "options": null,
            "isRequired": true,
            "value": "Dr Ajay",
            "sortOrder": 1
          }
        ],
        "groups": []
      },
      "pdMeasurement": {
        "farPdMm": 63.5,
        "nearPdMm": 60.2,
        "leftPdMm": 31.8,
        "rightPdMm": 31.7,
        "recorded": true
      },
      "products": [
        {
          "id": "op-uuid-string",
          "productId": "d72d7512-2b06-4f36-b6c8-cec9ec078195",
          "name": "Headlight Specs",
          "quantity": 1,
          "formSections": [
            {
              "id": "section-uuid-string",
              "name": "Lens Measurements",
              "fields": [
                {
                  "id": "field-uuid-string",
                  "label": "Pupillary Distance (PD)",
                  "value": "64"
                }
              ],
              "groups": []
            }
          ]
        }
      ],
      "accessories": [
        {
          "id": "acc-uuid-string",
          "productId": "e93f8211-3fff-47bf-a111-9a0cf9aa0c72",
          "name": "Microfiber Case",
          "quantity": 1
        }
      ],
      "technicianWorkflow": {
        "status": "PENDING",
        "currentLevel": {
          "id": "level-1-uuid",
          "name": "Lens drilling"
        },
        "levels": [
          {
            "id": "level-1-uuid",
            "levelNumber": 1,
            "name": "Lens drilling",
            "status": "PENDING",
            "assignedEmployee": null,
            "startedAt": null,
            "completedAt": null,
            "durationSeconds": 0
          }
        ]
      }
    }
  }
  ```

---

## 4. Customer Search & Autofill Flow

For repeating customers, the mobile app can search past measurements and retrieve their specifications to autofill the form.

### Step 4.1: Search Previous Customer Measurements
Find past customer records under the distributor's context matching a name/phone query.
- **Endpoint**: `GET /api/v1/measurements/search-customers?q=Atul`
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "order-uuid-string",
        "orderId": "order-uuid-string",
        "measurementId": "IM-0024",
        "doctorName": "Atul Kumar",
        "contactNumber": "9876543210",
        "date": "12-08-2026",
        "productSummary": "Headlight Specs"
      }
    ]
  }
  ```

### Step 4.2: Get Previous Measurement Details for Form Autofill
Retrieve the specifications from a past measurement to prepopulate the customer/doctor details on the new order form.

> [!IMPORTANT]
> **Mobile Client Autofill Logic Rules**:
> When a customer record is selected and `/form-details` details are returned:
> 1. **Do NOT override the selected product or accessories**: The mobile app must **ignore** the returned `products` and `accessories` lists. Do not modify the product selectors or selected accessory items that the distributor is currently adding.
> 2. **Autofill Doctor Details (Global Fields)**: Look at the first item in the returned `products` array. Loop through its `dynamicFields` list. If any `fieldId` matches a field belonging to the **Doctor Details** or **PD Measurement** sections, populate its value into the corresponding input field.
> 3. **Fallback Customer Field Mapping**: Prepopulate the standard Doctor Details inputs using the root customer values from the response payload:
>    * `customer.name` (or `customerName`) => maps to field key `'doctor_name'`
>    * `customer.email` (or `customerEmail`) => maps to field key `'email_address'`
>    * `customer.phone` (or `customerPhone`) => maps to field key `'contact'`
>    * `customer.address` (or `customerAddress`) => maps to field key `'address'`

- **Endpoint**: `GET /api/v1/measurements/{id}/form-details` (Replace `{id}` with the selected order ID from Step 4.1)
- **Authorization**: Bearer `accessToken`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "customer": {
        "name": "Atul Kumar",
        "email": "atul@example.com",
        "phone": "9876543210",
        "address": "123 Main Street, Delhi"
      },
      "products": [
        {
          "productId": "d72d7512-2b06-4f36-b6c8-cec9ec078195",
          "quantity": 1,
          "dynamicFields": [
            {
              "fieldId": "doc-name-field-uuid-here",
              "value": "Dr Ajay"
            },
            {
              "fieldId": "doc-email-field-uuid-here",
              "value": "atul@example.com"
            },
            {
              "fieldId": "far-pd-field-uuid-here",
              "value": 63.5
            },
            {
              "fieldId": "near-pd-field-uuid-here",
              "value": 60.2
            },
            {
              "fieldId": "f806f843-d90f-4b09-9f54-1940fed54fa4",
              "value": "64"
            }
          ]
        }
      ],
      "accessories": [
        {
          "productId": "e93f8211-3fff-47bf-a111-9a0cf9aa0c72",
          "quantity": 1
        }
      ]
    }
  }
  ```

