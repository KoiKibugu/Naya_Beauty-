# Database Schema — NAYA POS (v1)

Tables

1. users
- id PK
- username UNIQUE
- password_hash
- full_name
- role_id FK -> roles.id
- is_active
- created_at
- updated_at

2. roles
- id PK
- name (admin, cashier)

3. categories
- id PK
- name
- description
- created_at

4. suppliers
- id PK
- name
- contact
- phone
- email
- address

5. products
- id PK
- name
- sku UNIQUE NULLABLE
- barcode UNIQUE NULLABLE
- category_id FK
- brand
- description
- unit
- buying_price NUMERIC
- selling_price NUMERIC
- quantity INTEGER
- min_stock INTEGER
- supplier_id FK
- image_path
- is_active BOOLEAN
- created_at
- updated_at

6. stock_movements
- id PK
- product_id FK
- movement_type TEXT
- quantity INTEGER
- previous_quantity INTEGER
- new_quantity INTEGER
- reason TEXT
- user_id FK
- reference TEXT (sale id, purchase id)
- created_at

7. sales
- id PK
- receipt_number UNIQUE
- cashier_id FK -> users.id
- customer_id FK NULLABLE
- subtotal NUMERIC
- discount NUMERIC
- total NUMERIC
- status TEXT (completed, voided)
- created_at

8. sale_items
- id PK
- sale_id FK
- product_id FK
- quantity INTEGER
- unit_price NUMERIC
- discount NUMERIC
- total NUMERIC

9. payments
- id PK
- sale_id FK
- method TEXT (cash, mpesa, card)
- amount NUMERIC
- reference TEXT NULLABLE
- created_at

10. settings
- key
- value

11. audit_logs
- id PK
- user_id FK
- action TEXT
- entity TEXT
- entity_id INTEGER
- details JSON
- created_at

Indexes
- products.sku
- products.barcode
- sales.created_at
- stock_movements.created_at

Transactions
- Sale creation must wrap insert into `sales`, `sale_items`, `payments`, `stock_movements` and update `products.quantity` in a single DB transaction.
