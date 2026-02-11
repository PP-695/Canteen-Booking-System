# PES Canteen Ordering System

A comprehensive full-stack web application for campus canteen management with separate interfaces for customers and owners. Built with React, Express.js, and MySQL featuring advanced database concepts including triggers, stored procedures, and functions.

## 📁 Repository Structure

- `backend/` — Express.js REST API with JWT authentication and role-based access control
- `frontend/` — React + Vite application with responsive UI
- `pes_canteen_fixed.sql` — Complete database schema with triggers, procedures, functions, and seed data
- `PROJECT_REPORT.md` — Comprehensive project documentation with all SQL queries and implementation details

## 🚀 Quick Start (Windows PowerShell)

### 1) Database Setup

Import the database schema with triggers, procedures, and seed data:

```powershell
mysql -u root -p < "pes_canteen_fixed.sql"
```

After import, hash the seeded passwords (one-time setup):

```powershell
cd backend
npm install
copy .env.example .env
# Edit .env to set your MySQL password (DB_PASSWORD)
node .\scripts\hash_seeded_passwords.js
```

### 2) Backend Setup

In the `backend/` directory:

```powershell
npm install
# Ensure .env is configured with your DB credentials
npm run dev
```

Backend runs on `http://localhost:4000/api` by default.

### 3) Frontend Setup

In the `frontend/` directory:

```powershell
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` by default.

## 🔐 Demo Accounts

After running the password hashing script, you can login with:

**Customers:**
- arjun.s@example.com / pass123
- priya.s@example.com / pass456

**Owners:**
- vikram.b@canteen.com / ownerpass1
- sunita.w@canteen.com / ownerpass2

## ✨ Key Features

**Customer Features:**
- Browse canteens with ratings and locations
- View detailed menus with descriptions and prices
- Shopping cart with real-time updates
- Place orders with order ID confirmation
- View active and completed orders
- Order details with item breakdown
- Cancel orders (if not yet completed)
- Profile management

**Owner Features:**
- Create and manage canteens
- Add co-owners to canteens
- Menu management (add, edit, delete items)
- View orders by canteen (active/completed)
- Update order status (Pending → Preparing → Ready → Completed)
- Track revenue from completed orders
- Ownership verification for all operations

**Advanced Database Features:**
- 3 Triggers: Automatically recalculate order totals on item changes
- Stored Procedure: `PlaceNewOrder` with JSON parsing and transactions
- Function: `GetCanteenTotalRevenue` for revenue calculation
- Complex multi-table JOINs and aggregate queries
- Foreign key constraints with CASCADE and SET NULL policies

## 🎯 Deletion Behavior

- **Deleting a canteen:** Removes Canteen, Ownership, and Menu_items (CASCADE). Orders are preserved with `canteen_id` set to NULL, displaying as "Deleted canteen" in UI.
- **Owners cannot place orders:** Business logic constraint enforced in both frontend and backend.
- **Menu modifications:** Protected by ownership verification via Ownership table.

## 📚 Documentation

See `PROJECT_REPORT.md` for comprehensive documentation including:
- User requirements specification
- Complete database schema and ER diagram
- All DDL/DML commands
- CRUD operation examples
- All triggers, procedures, and functions
- Complex SQL queries (JOINs, aggregates, subqueries)
- Code implementation details

## 🛡️ Security

- Password hashing with bcrypt (10 rounds)
- JWT authentication with 8-hour expiry
- httpOnly cookies prevent XSS
- Role-based authorization
- Parameterized queries prevent SQL injection
- Server-side ownership verification

---