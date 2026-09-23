# i-Mag Distributor Mobile App API Integration Guide

This guide is designed for the mobile development team to integrate authentication and profile endpoints for Distributor accounts in the **i-Mag** application.

---

## 1. Common Specifications

### Base API URL
- **Development**: `http://localhost:3000/api/v1` (replace with local backend IP for emulator/device testing, e.g., `http://192.168.x.x:3000/api/v1`)
- **Headers**: All authenticated requests require the standard Bearer token:
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  Content-Type: application/json
  ```

### Standard Response Formats

#### Success Envelope
```json
{
  "success": true,
  "data": { ... }
}
```

#### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "User-friendly error explanation."
  }
}
```

---

## 2. Authentication APIs

### 2.1. Distributor Login
Authenticates distributor accounts specifically. Admins and employees will be rejected.

- **Endpoint**: `POST /api/v1/distributors/auth/login`
- **Authentication**: None (Public)

#### Request Body
```json
{
  "email": "distributor@example.com",
  "password": "Password@123"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "7c9f8d...",
    "expiresIn": "15m",
    "user": {
      "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "email": "distributor@example.com",
      "firstName": "Ajay",
      "lastName": "Kumar",
      "role": "DISTRIBUTOR",
      "permissions": ["distributor.full_access"]
    },
    "distributor": {
      "id": "f8e7d6c5-b4a3-2f1e-0d9c-8b7a6f5e4d3c",
      "distributorId": "DT000001",
      "name": "Ajay Kumar",
      "email": "distributor@example.com",
      "phone": "+918979226642",
      "country": "India",
      "states": ["UP", "DL"],
      "districts": ["Noida", "New Delhi"],
      "status": "ACTIVE"
    }
  }
}
```

#### Key Client Steps
1. Securely save `accessToken` and `refreshToken` in local storage (e.g. keychain/encrypted shared preferences).
2. Append `Authorization: Bearer <accessToken>` header on all subsequent API requests.

---

### 2.2. Forgot Password
Initiates a password reset process. Sends a branded reset email if the account exists.

- **Endpoint**: `POST /api/v1/auth/forgot-password`
- **Authentication**: None (Public)

#### Request Body
```json
{
  "email": "distributor@example.com"
}
```

#### Response (`200 OK` - Always returns a generic response)
```json
{
  "success": true,
  "data": {
    "message": "If an account exists for this email, a reset link has been sent."
  }
}
```

---

### 2.3. Change Password
Allows authenticated distributors to change their password.

- **Endpoint**: `PUT /api/v1/auth/change-password`
- **Authentication**: Required

#### Request Body
```json
{
  "currentPassword": "OldPassword@123",
  "newPassword": "NewPassword@123",
  "confirmPassword": "NewPassword@123"
}
```

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "Password changed successfully."
  }
}
```

---

## 3. Profile Management APIs

### 3.1. Get My Profile
Retrieves detailed profile information for the currently authenticated distributor.

- **Endpoint**: `GET /api/v1/distributors/profile`
- **Authentication**: Required

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "f8e7d6c5-b4a3-2f1e-0d9c-8b7a6f5e4d3c",
    "distributorId": "DT000001",
    "userId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "name": "Ajay Kumar",
    "email": "distributor@example.com",
    "phone": "+918979226642",
    "country": "India",
    "states": ["UP", "DL"],
    "districts": ["Noida", "New Delhi"],
    "status": "ACTIVE"
  }
}
```

---

### 3.2. Update My Profile
Updates specific editable profile details of the distributor.

- **Endpoint**: `PUT /api/v1/distributors/profile`
- **Authentication**: Required

#### Request Body (All fields optional)
```json
{
  "name": "Ajay Kumar Edited",
  "phone": "+918979220000"
}
```
*Note: Location arrays (`states` / `districts`) cannot be changed directly by the distributor on the mobile app. These can only be modified by administrators via the Admin Portal.*

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "message": "Profile updated successfully."
  }
}
```

---

## 4. Deactivation & Error Handling

### Deactivated Account Response
If an account is deactivated by an administrator, the API immediately revokes access and returns:

- **HTTP Status**: `403 Forbidden`
- **Response Payload**:
  ```json
  {
    "success": false,
    "error": {
      "code": "DISTRIBUTOR_ACCOUNT_DEACTIVATED",
      "message": "Your distributor account has been deactivated. Please contact your administrator."
    }
  }
  ```

### Required Mobile App Behavior
1. Check for `DISTRIBUTOR_ACCOUNT_DEACTIVATED` in any API error response hook or interceptor.
2. If intercepted:
   - Clear all saved JWT tokens and session variables from secure local storage.
   - Force-redirect the user immediately to the Login screen.
   - Display a prominent warning message:
     > *"Your account has been deactivated. Please contact your administrator."*
