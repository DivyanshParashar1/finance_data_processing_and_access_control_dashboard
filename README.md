# Finance Data Processing and Access Control Backend

## Overview

This project is a backend implementation for a finance dashboard system with:

- user and role management
- financial record management
- category management
- dashboard summary APIs
- backend-level access control

The project was built as part of an assignment focused on backend architecture, API design, business logic, access control, validation, and maintainability.

The backend is implemented using:

- Node.js
- Express
- Prisma ORM
- PostgreSQL
- JWT-based authentication

## Assignment Goals Covered

This backend addresses the main assignment requirements:

- User and role management with `VIEWER`, `ANALYST`, and `ADMIN`
- Active and inactive user status using `isActive`
- Financial record CRUD APIs
- Record filtering by type, category, and date range
- Dashboard APIs for:
  - total income
  - total expenses
  - net balance
  - category-wise breakdown
  - recent activity
  - trends
- Backend access control through middleware
- Input validation and structured error handling
- Persistent storage using PostgreSQL and Prisma

## Tech Stack

- Runtime: Node.js
- Framework: Express
- ORM: Prisma
- Database: PostgreSQL
- Authentication: JWT + HTTP-only cookies
- Password hashing: bcryptjs

## Project Structure

```text
src/
  app.js
  index.js
  config/
    prismaConfig.js
  controllers/
    auth.controller.js
    users.controller.js
    categories.controller.js
    records.controller.js
    dashboard.controller.js
  middlewares/
    auth.middleware.js
    allowRoles.middleware.js
  routes/
    auth.route.js
    users.route.js
    categories.route.js
    records.route.js
    dashboard.route.js
  utils/
    apiError.util.js
    apiResponse.util.js
    asyncHandler.util.js
    hashPassword.util.js
    token.util.js

prisma/
  schema.prisma
  migrations/
  seed.js
```

## Data Model

The system contains three main entities:

### User

Stores application users and access control information.

Key fields:

- `name`
- `email`
- `password`
- `role`
- `isActive`
- `refreshToken`

### Category

Represents reusable finance categories.

Key fields:

- `name`
- `type`

`type` matches the financial record type:

- `INCOME`
- `EXPENSE`

There is a unique constraint on:

- `name + type`

This allows categories like:

- `Salary` as `INCOME`
- `Food` as `EXPENSE`

### FinancialRecord

Represents a finance entry in the system.

Key fields:

- `amount`
- `type`
- `description`
- `date`
- `categoryId`
- `userId`

Each record belongs to:

- a user
- optionally a category

## Roles and Access Control

The system uses role-based access control with three roles:

### VIEWER

Can:

- access dashboard APIs
- read category APIs

Cannot:

- manage users
- manage records
- manage categories

### ANALYST

Can:

- access dashboard APIs
- read records
- read categories

Cannot:

- create/update/delete records
- manage users
- create/update/delete categories

### ADMIN

Can:

- manage users
- manage categories
- create/update/delete records
- access dashboard APIs

## Active and Inactive Users

User status is managed using the `isActive` field.

- `true` means the account is active
- `false` means the account is disabled

Inactive users are blocked from protected routes even if they have a valid role.

This is used as a soft-disable mechanism instead of deleting user data.

## Authentication Design

Authentication is implemented using:

- email and password login
- JWT access token
- JWT refresh token
- HTTP-only cookies

Available auth APIs:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

### Authentication Flow

1. User logs in with email and password
2. Password is validated using `bcryptjs`
3. Access and refresh tokens are generated
4. Tokens are stored in cookies
5. Protected routes use `verifyJWT`
6. Role checks are enforced using `allowRoles`

## API Modules

### 1. Auth APIs

Base path: `/api/v1/auth`

- `POST /login`
- `POST /logout`
- `GET /me`

### 2. User APIs

Base path: `/api/v1/users`

- `POST /`
- `GET /`
- `GET /:id`
- `PATCH /:id`
- `PATCH /:id/status`
- `PATCH /:id/role`

These endpoints are admin-only.

### 3. Category APIs

Base path: `/api/v1/categories`

- `POST /`
- `GET /`
- `GET /:id`
- `PATCH /:id`
- `DELETE /:id`

Access:

- `GET` routes: `VIEWER`, `ANALYST`, `ADMIN`
- write routes: `ADMIN`

### 4. Financial Record APIs

Base path: `/api/v1/records`

- `POST /`
- `GET /`
- `GET /:id`
- `PATCH /:id`
- `DELETE /:id`

Filtering supported on:

- `GET /api/v1/records`

Supported query parameters:

- `type`
- `categoryId`
- `startDate`
- `endDate`

### 5. Dashboard APIs

Base path: `/api/v1/dashboard`

- `GET /summary`
- `GET /category-breakdown`
- `GET /recent-activity`
- `GET /trends`

Access:

- `VIEWER`
- `ANALYST`
- `ADMIN`

## Dashboard API Behavior

### Summary

Returns:

- total income
- total expenses
- net balance

### Category Breakdown

Returns grouped totals by:

- category
- type

### Recent Activity

Returns the latest financial records.

Optional query:

- `limit`

### Trends

Returns month-wise:

- total income
- total expense
- net balance

## Validation and Error Handling

The project includes:

- request validation inside controllers
- custom error class using `apiError`
- consistent response wrapper using `apiResponse`
- async controller wrapper using `asyncHandler`
- Express global error middleware

Examples of validations currently implemented:

- required fields
- valid email shape
- valid enum values
- positive amount
- valid date parsing
- boolean validation for user status
- duplicate prevention for users and categories

## Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root.

Example:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/finance_dashboard"
PORT=2000
CORS_ORIGIN=http://localhost:3000

ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=7d

NODE_ENV=development

SEED_ADMIN_NAME=System Admin
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=Admin@12345
```

### 3. Run Prisma migrations

```bash
npx prisma migrate dev
```

### 4. Seed the first admin user

```bash
npm run seed
```

This creates or updates the bootstrap admin user.

Default values if env vars are not provided:

- name: `System Admin`
- email: `admin@example.com`
- password: `Admin@12345`

### 5. Start the development server

```bash
npm run dev
```

Server default:

- `http://localhost:2000`

## Bootstrap Admin Strategy

There is no public admin registration endpoint.

Instead, the project uses a bootstrap seed script to create the first admin user. After that, only admins can create other users through protected APIs.

This was chosen intentionally to keep the access control model clean and closer to a real admin-managed backend.

## Example Testing Flow

1. Run migrations
2. Seed the admin user
3. Login with the seeded admin credentials
4. Create additional users
5. Create categories
6. Create financial records
7. Access dashboard APIs

Recommended role verification flow:

1. Login as admin and create test users
2. Change a user role to `VIEWER`
3. Confirm viewer cannot manage users or records
4. Change another user role to `ANALYST`
5. Confirm analyst can read records and dashboard data
6. Deactivate a user and confirm protected access is blocked

## Assumptions Made

- The first admin is bootstrapped through a seed script
- Categories are reusable and managed separately
- Financial records may have a nullable category
- Dashboard APIs represent overall system financial data
- Auth is cookie-based for simplicity
- `Float` is used for amount to keep the implementation simple for the assignment

## Tradeoffs

- `Float` is used for financial amounts for simplicity, although `Decimal` would be better for production finance systems
- Validation is implemented manually inside controllers instead of using a dedicated validation library
- Refresh tokens are stored on the user model to keep the auth flow straightforward
- No test suite has been added yet
- No pagination has been added yet

## What Is Implemented

- Prisma data model
- auth module
- user module
- category module
- record module
- dashboard module
- RBAC middleware
- admin seed script

## What Can Be Improved Further

- automated tests
- Swagger / OpenAPI documentation
- pagination for list endpoints
- better Prisma error translation
- request validation with a dedicated library like Zod or Joi
- `Decimal` for financial precision
- refresh-token rotation

## Scripts

```bash
npm run dev
npm run seed
```

## Author

Divyansh Parashar
