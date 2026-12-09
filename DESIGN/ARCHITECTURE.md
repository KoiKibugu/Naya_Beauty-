# Naya-pos — System Architecture (v1)

Overview
- Frontend: React (create-react-app or Vite) + TypeScript + Tailwind CSS, built as a PWA for offline resilience and fast cashier flow.
- Backend: Node.js + Express (TypeScript optional). MVP uses SQLite (better-sqlite3) for simple local deployment; migrate to PostgreSQL in v2.
- DB: Relational schema with normalized tables for products, stock_movements, sales, sale_items, payments, users, roles, suppliers, settings, audit_logs.
- Auth: Session-based auth (Express sessions) or JWT for API. Role-based access control (Admin, Cashier).
- Printing: ESC/POS printing via server-side library (node-escpos or thermal-printer) exposing a print endpoint. Support USB/Bluetooth/LAN via host OS drivers.
- Frontend ⇄ Backend communication: REST JSON API. Use optimistic UI for speed but server-side validation required.
- Transactions: Use DB transactions (BEGIN / COMMIT / ROLLBACK) on sale creation to ensure atomicity.

Separation of Concerns
- UI: React components, routing, local cache for fast POS.
- API: Express routes implement business logic, validations, and transactions.
- Data: SQLite file (migratable to PostgreSQL). Provide migrations folder.
- Printing: Printer adapter module that formats ESC/POS output and sends to OS-level print queue or connected device.

Scalability
- Design repositories/services to allow swapping SQLite → PostgreSQL.
- Include `branch_id` column in core tables for multi-branch readiness.

Deployment
- V1: Run on shop PC/tablet. Single-process Node server plus browser-based PWA client.
- V2: Optional cloud-hosted API with local kiosk syncing to central DB.
