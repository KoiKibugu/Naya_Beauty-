# API Structure — NAYA POS (v1)

Auth
- POST /api/auth/login -> { token/session }
- POST /api/auth/logout

Users
- GET /api/users
- POST /api/users
- GET /api/users/:id
- PUT /api/users/:id
- DELETE /api/users/:id (soft)

Products
- GET /api/products?search=&category=&low_stock=
- POST /api/products
- GET /api/products/:id
- PUT /api/products/:id
- DELETE /api/products/:id (soft)

Categories
- CRUD endpoints

Stock Movements
- GET /api/stock-movements
- POST /api/stock-movements (stock in/out, adjustment)

POS / Sales
- POST /api/sales -> create sale (items, payments)
- GET /api/sales/:id
- GET /api/sales?from=&to=&cashier=&method=
- POST /api/sales/:id/void -> void sale

Payments
- POST /api/payments (for manual MPesa references)

Reports
- GET /api/reports/daily?date=
- GET /api/reports/top-products?from=&to=&limit=

Settings
- GET /api/settings
- PUT /api/settings

Printing
- POST /api/print/receipt -> { sale_id, printer_id, width }

All endpoints require server-side validation and authorization checks.
