# Web-Based Loan Approval System — Implementation Plan

## Goal
Build a full-stack web application that automates loan processing using rule-based evaluation, document verification, mock government database integration, and admin-controlled final approval.

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js + Express.js |
| **Database** | SQLite (via `better-sqlite3`) |
| **Frontend** | Vanilla HTML / CSS / JavaScript |
| **Auth** | JWT (JSON Web Tokens) |
| **Styling** | Premium dark theme with gradients, glassmorphism, micro-animations |
| **Fonts** | Google Fonts (Inter / Outfit) |

---

## Architecture Overview

```mermaid
graph TD
    A["User Browser"] -->|HTTP/REST| B["Express Server"]
    B --> C["Auth Middleware (JWT)"]
    C --> D["API Routes"]
    D --> E["Rule Engine"]
    D --> F["Verification Module"]
    D --> G["Loan Calculator"]
    D --> H["Admin Module"]
    D --> I["Notification Module"]
    E --> J["SQLite Database"]
    F --> J
    G --> J
    H --> J
    I --> J
    F --> K["Mock Govt Database"]
```

---

## Proposed Changes

### 1. Project Setup & Configuration

#### [NEW] [package.json](file:///d:/loan/package.json)
- Project metadata, scripts (`dev`, `start`)
- Dependencies: `express`, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `multer`, `cors`

#### [NEW] [server.js](file:///d:/loan/server.js)
- Express app setup, middleware, static serving
- Route mounting, database initialization
- Server startup on port 3000

---

### 2. Central Database Module

#### [NEW] [database/init.js](file:///d:/loan/database/init.js)
- SQLite database initialization
- Tables:
  - `users` — id, name, email, password_hash, phone, role (user/admin), created_at
  - `loan_applications` — id, user_id, amount, purpose, tenure, income, credit_score, age, existing_loans, employment_type, status, system_suggestion, admin_decision, admin_notes, created_at, updated_at
  - `documents` — id, loan_id, doc_type, file_path, uploaded_at
  - `rule_results` — id, loan_id, rule_name, passed, details
  - `verification_results` — id, loan_id, verified, govt_ref_id, details, verified_at
  - `loan_calculations` — id, loan_id, principal, interest_rate, tenure_months, emi, total_payment, total_interest
  - `notifications` — id, user_id, loan_id, message, type, read, created_at
- Seed a default admin account (`admin@loanapp.com` / `admin123`)

#### [NEW] [database/govt-mock.js](file:///d:/loan/database/govt-mock.js)
- Mock government database with pre-seeded citizen records
- Aadhaar/ID verification lookup function
- Returns verified/not-verified status with reference ID

---

### 3. Backend API Routes

#### [NEW] [routes/auth.js](file:///d:/loan/routes/auth.js)
- `POST /api/auth/register` — User registration with bcrypt password hashing
- `POST /api/auth/login` — Login, returns JWT token + user role
- `GET /api/auth/me` — Get current user from token

#### [NEW] [routes/loans.js](file:///d:/loan/routes/loans.js)
- `POST /api/loans` — Submit new loan application (with file uploads via multer)
- `GET /api/loans` — Get user's loan applications
- `GET /api/loans/:id` — Get single loan application with all details
- `GET /api/loans/:id/rules` — Get rule engine results
- `GET /api/loans/:id/verification` — Get verification results
- `GET /api/loans/:id/calculation` — Get EMI/repayment details

#### [NEW] [routes/admin.js](file:///d:/loan/routes/admin.js)
- `GET /api/admin/loans` — Get all loan applications (with filters)
- `GET /api/admin/loans/:id` — Get full loan details (rules, verification, calculation)
- `POST /api/admin/loans/:id/decide` — Submit final decision (approve/reject with notes)
- `GET /api/admin/stats` — Dashboard statistics

#### [NEW] [routes/notifications.js](file:///d:/loan/routes/notifications.js)
- `GET /api/notifications` — Get user's notifications
- `PUT /api/notifications/:id/read` — Mark notification as read
- `PUT /api/notifications/read-all` — Mark all as read

#### [NEW] [middleware/auth.js](file:///d:/loan/middleware/auth.js)
- JWT verification middleware
- Role-based access control (user vs admin)

---

### 4. Core Business Logic

#### [NEW] [engine/rule-engine.js](file:///d:/loan/engine/rule-engine.js)
- **Parallel rule evaluation** using `Promise.all`:
  - Credit Score Rule: ≥ 650 pass, < 500 fail, 500-649 warning
  - Income Rule: income ≥ 2.5× EMI
  - Age Rule: 21-65 eligible
  - Existing Loans Rule: ≤ 3 active loans
  - Govt Verification Rule: must be verified
- Each rule returns: `{ rule_name, passed, details }`
- System suggestion: "Eligible" if all critical rules pass, "Not Eligible" otherwise

#### [NEW] [engine/verification.js](file:///d:/loan/engine/verification.js)
- Accepts user's ID number (Aadhaar/PAN mock)
- Queries mock govt database
- Simulates processing delay (1-2s)
- Returns verification result with reference ID

#### [NEW] [engine/calculator.js](file:///d:/loan/engine/calculator.js)
- EMI calculation using reducing balance formula
- Interest rate determination based on credit score + loan amount
- Generates month-by-month repayment schedule
- Returns: EMI, total interest, total payment, schedule

---

### 5. Frontend Pages

#### [NEW] [public/index.html](file:///d:/loan/public/index.html)
- Landing page with hero section, features overview, CTA

#### [NEW] [public/css/styles.css](file:///d:/loan/public/css/styles.css)
- Global design system:
  - CSS custom properties (colors, gradients, spacing, shadows)
  - Dark theme with accent colors (indigo/violet palette)
  - Glassmorphism cards, smooth transitions
  - Responsive grid system
  - Button, input, card, badge, modal component styles
  - Micro-animations (fade-in, slide-up, pulse)

#### [NEW] [public/auth.html](file:///d:/loan/public/auth.html)
- Combined login/register page with animated tab switch

#### [NEW] [public/dashboard.html](file:///d:/loan/public/dashboard.html)
- User dashboard:
  - Welcome header with notification bell (badge count)
  - Loan status cards (Pending/Approved/Rejected with color coding)
  - Quick stats (total applications, approved, pending)
  - Recent notifications panel
  - "Apply for Loan" CTA button

#### [NEW] [public/apply.html](file:///d:/loan/public/apply.html)
- Multi-step loan application form:
  - Step 1: Personal Info (name, age, phone, ID number)
  - Step 2: Financial Info (income, employment, credit score, existing loans)
  - Step 3: Loan Details (amount, purpose, tenure)
  - Step 4: Document Upload (ID proof, income proof, address proof)
  - Step 5: Review & Submit
- Progress bar, validation, smooth step transitions

#### [NEW] [public/loan-details.html](file:///d:/loan/public/loan-details.html)
- Detailed view of a single loan application:
  - Application summary
  - Rule engine results (visual pass/fail cards)
  - Verification status
  - EMI & repayment breakdown
  - Current status & admin decision

#### [NEW] [public/admin.html](file:///d:/loan/public/admin.html)
- Admin dashboard:
  - Statistics overview (total, pending, approved, rejected)
  - Filterable/searchable applications table
  - Quick action buttons

#### [NEW] [public/admin-review.html](file:///d:/loan/public/admin-review.html)
- Admin loan review page:
  - Applicant details
  - Rule engine results (all rules with pass/fail visual)
  - Verification status
  - Loan calculation details (EMI, schedule)
  - System suggestion highlight
  - **Final Decision Panel**: Approve/Reject buttons with notes textarea

#### [NEW] [public/js/api.js](file:///d:/loan/public/js/api.js)
- API client utility (fetch wrapper with JWT header injection)
- Auth helpers (store/retrieve token, redirect if unauthorized)

#### [NEW] [public/js/auth.js](file:///d:/loan/public/js/auth.js)
- Login/Register form handlers

#### [NEW] [public/js/dashboard.js](file:///d:/loan/public/js/dashboard.js)
- Load user's loans, stats, notifications

#### [NEW] [public/js/apply.js](file:///d:/loan/public/js/apply.js)
- Multi-step form logic, validation, submission

#### [NEW] [public/js/loan-details.js](file:///d:/loan/public/js/loan-details.js)
- Load and display loan details, rules, calculations

#### [NEW] [public/js/admin.js](file:///d:/loan/public/js/admin.js)
- Admin dashboard logic, filtering, stats

#### [NEW] [public/js/admin-review.js](file:///d:/loan/public/js/admin-review.js)
- Load full loan review data, submit admin decision

---

## System Flow

```mermaid
sequenceDiagram
    participant U as User
    participant S as Server
    participant RE as Rule Engine
    participant V as Verification
    participant LC as Loan Calculator
    participant GDB as Mock Govt DB
    participant A as Admin

    U->>S: Register & Login
    S-->>U: JWT Token
    U->>S: Submit Loan Application
    S->>RE: Evaluate All Rules (Parallel)
    S->>V: Verify Identity
    V->>GDB: Lookup Citizen Record
    GDB-->>V: Verified/Not Verified
    S->>LC: Calculate EMI & Repayment
    RE-->>S: Rule Results + System Suggestion
    V-->>S: Verification Result
    LC-->>S: Calculation Result
    S-->>U: Application Submitted (Pending)
    S->>S: Create Notification
    A->>S: View All Applications
    A->>S: Review Loan Details
    A->>S: Final Decision (Approve/Reject)
    S->>S: Create Notification for User
    S-->>U: Dashboard shows updated status
```

---

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@loanapp.com` | `admin123` |

---

## Verification Plan

### Automated Tests
1. Start server with `npm run dev`
2. Browser test: Register a new user → Login → Apply for loan → Check dashboard
3. Browser test: Login as admin → Review loan → Approve/Reject → Check user notification
4. Verify rule engine produces correct results for edge cases

### Manual Verification
- Walk through the complete loan flow end-to-end in the browser
- Verify all 5 rule engine checks fire in parallel
- Confirm admin decision updates user's dashboard and notification
